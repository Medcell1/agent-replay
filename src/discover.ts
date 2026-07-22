import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Claude Code stores session transcripts under ~/.claude/projects/<escaped-cwd>/<session-id>.jsonl
 * This walks that directory and returns the most recently modified transcript,
 * so `agent-replay` with no arguments "just works" against your latest session.
 */
export function findLatestSession(root = join(homedir(), ".claude", "projects")): string | null {
  if (!existsSync(root)) return null;

  let best: { path: string; mtime: number } | null = null;

  const projectDirs = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory());
  for (const dir of projectDirs) {
    const dirPath = join(root, dir.name);
    let files: string[];
    try {
      files = readdirSync(dirPath).filter((f) => f.endsWith(".jsonl"));
    } catch {
      continue;
    }
    for (const file of files) {
      const filePath = join(dirPath, file);
      try {
        const mtime = statSync(filePath).mtimeMs;
        if (!best || mtime > best.mtime) {
          best = { path: filePath, mtime };
        }
      } catch {
        continue;
      }
    }
  }

  return best?.path ?? null;
}
