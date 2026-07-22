export type EventKind =
  | "user_message"
  | "assistant_text"
  | "thinking"
  | "tool_call"
  | "tool_result"
  | "tool_error";

export interface TimelineEvent {
  uuid: string;
  parentUuid: string | null;
  kind: EventKind;
  timestamp: string;
  summary: string;
  detail?: string;
  toolName?: string;
  toolUseId?: string;
}

export interface TokenTotals {
  input: number;
  output: number;
  cacheRead: number;
  cacheCreation: number;
}

export interface SessionStats {
  sessionId: string | null;
  firstTimestamp: string | null;
  lastTimestamp: string | null;
  durationMs: number;
  userMessages: number;
  assistantMessages: number;
  toolCalls: number;
  toolErrors: number;
  toolCounts: Record<string, number>;
  filesTouched: string[];
  tokens: TokenTotals;
}

export interface ParsedSession {
  events: TimelineEvent[];
  stats: SessionStats;
}
