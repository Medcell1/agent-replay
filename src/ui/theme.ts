import type { EventKind } from "../types.js";

export const KIND_META: Record<EventKind, { icon: string; color: string; label: string }> = {
  user_message: { icon: "›", color: "cyan", label: "USER" },
  assistant_text: { icon: "◆", color: "white", label: "CLAUDE" },
  thinking: { icon: "…", color: "gray", label: "THINK" },
  tool_call: { icon: "→", color: "yellow", label: "TOOL" },
  tool_result: { icon: "✓", color: "green", label: "RESULT" },
  tool_error: { icon: "✗", color: "red", label: "ERROR" },
};
