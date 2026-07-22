import { readFileSync } from "node:fs";
import type { ParsedSession, SessionStats, TimelineEvent } from "./types.js";

const FILE_ARG_KEYS = ["file_path", "path", "notebook_path"];

function truncate(s: string, n: number): string {
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length > n ? clean.slice(0, n - 1) + "…" : clean;
}

function extractToolResultText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && typeof block === "object") {
          if ("text" in block && typeof (block as any).text === "string") {
            return (block as any).text;
          }
          if ("tool_name" in block) return `[tool: ${(block as any).tool_name}]`;
        }
        return "";
      })
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

function findFilePath(input: unknown): string | undefined {
  if (!input || typeof input !== "object") return undefined;
  for (const key of FILE_ARG_KEYS) {
    const v = (input as Record<string, unknown>)[key];
    if (typeof v === "string") return v;
  }
  return undefined;
}

/**
 * Parses a Claude Code style session transcript (JSONL: one JSON object per
 * line, with "user" / "assistant" / "attachment" / "queue-operation" /
 * "last-prompt" entries). The format isn't publicly documented -- this is
 * reverse-engineered from real transcripts on disk.
 */
export function parseSessionFile(filePath: string): ParsedSession {
  const raw = readFileSync(filePath, "utf-8");
  const lines = raw.split("\n").filter((l) => l.trim().length > 0);

  const events: TimelineEvent[] = [];
  const toolCounts: Record<string, number> = {};
  const filesTouched = new Set<string>();
  const tokens = { input: 0, output: 0, cacheRead: 0, cacheCreation: 0 };
  let sessionId: string | null = null;
  let userMessages = 0;
  let assistantMessages = 0;
  let toolCalls = 0;
  let toolErrors = 0;
  let firstTimestamp: string | null = null;
  let lastTimestamp: string | null = null;

  // toolUseId -> toolName, so tool_result lines can show which tool they belong to
  const toolNameByUseId = new Map<string, string>();

  for (const line of lines) {
    let entry: any;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }

    const ts: string | undefined = entry.timestamp;
    if (ts) {
      if (!firstTimestamp) firstTimestamp = ts;
      lastTimestamp = ts;
    }
    if (entry.sessionId && !sessionId) sessionId = entry.sessionId;

    if (entry.type === "user") {
      const content = entry.message?.content;
      const uuid = entry.uuid ?? `u-${events.length}`;
      const parentUuid = entry.parentUuid ?? null;

      if (typeof content === "string") {
        userMessages++;
        events.push({
          uuid,
          parentUuid,
          kind: "user_message",
          timestamp: ts ?? "",
          summary: truncate(content, 140),
          detail: content,
        });
      } else if (Array.isArray(content)) {
        for (const block of content) {
          if (block?.type === "tool_result") {
            const text = extractToolResultText(block.content);
            const toolName = toolNameByUseId.get(block.tool_use_id) ?? "tool";
            const isError = Boolean(block.is_error) || /error/i.test(text.slice(0, 60));
            events.push({
              uuid: `${uuid}-${block.tool_use_id ?? events.length}`,
              parentUuid,
              kind: isError ? "tool_error" : "tool_result",
              timestamp: ts ?? "",
              summary: truncate(text || "(empty result)", 140),
              detail: text,
              toolName,
              toolUseId: block.tool_use_id,
            });
            if (isError) toolErrors++;
          }
        }
      }
    } else if (entry.type === "assistant") {
      assistantMessages++;
      const uuid = entry.uuid ?? `a-${events.length}`;
      const parentUuid = entry.parentUuid ?? null;
      const content = entry.message?.content;
      const usage = entry.message?.usage;

      if (usage) {
        tokens.input += usage.input_tokens ?? 0;
        tokens.output += usage.output_tokens ?? 0;
        tokens.cacheRead += usage.cache_read_input_tokens ?? 0;
        tokens.cacheCreation += usage.cache_creation_input_tokens ?? 0;
      }

      if (Array.isArray(content)) {
        for (const block of content) {
          if (block?.type === "thinking") {
            if (block.thinking && block.thinking.trim().length > 0) {
              events.push({
                uuid: `${uuid}-think`,
                parentUuid,
                kind: "thinking",
                timestamp: ts ?? "",
                summary: truncate(block.thinking, 140),
                detail: block.thinking,
              });
            }
          } else if (block?.type === "text") {
            events.push({
              uuid: `${uuid}-text`,
              parentUuid,
              kind: "assistant_text",
              timestamp: ts ?? "",
              summary: truncate(block.text ?? "", 140),
              detail: block.text,
            });
          } else if (block?.type === "tool_use") {
            toolCalls++;
            toolCounts[block.name] = (toolCounts[block.name] ?? 0) + 1;
            if (block.id) toolNameByUseId.set(block.id, block.name);
            const filePath = findFilePath(block.input);
            if (filePath) filesTouched.add(filePath);
            const inputPreview = truncate(JSON.stringify(block.input ?? {}), 100);
            events.push({
              uuid: `${uuid}-${block.id ?? events.length}`,
              parentUuid,
              kind: "tool_call",
              timestamp: ts ?? "",
              summary: `${block.name} ${inputPreview}`,
              detail: JSON.stringify(block.input ?? {}, null, 2),
              toolName: block.name,
              toolUseId: block.id,
            });
          }
        }
      }
    }
    // "attachment", "queue-operation", "last-prompt" are metadata, not shown in the timeline.
  }

  const durationMs =
    firstTimestamp && lastTimestamp
      ? new Date(lastTimestamp).getTime() - new Date(firstTimestamp).getTime()
      : 0;

  const stats: SessionStats = {
    sessionId,
    firstTimestamp,
    lastTimestamp,
    durationMs,
    userMessages,
    assistantMessages,
    toolCalls,
    toolErrors,
    toolCounts,
    filesTouched: Array.from(filesTouched),
    tokens,
  };

  return { events, stats };
}
