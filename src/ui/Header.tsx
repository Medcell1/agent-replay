import React from "react";
import { Box, Text } from "ink";
import type { SessionStats } from "../types.js";
import { formatDuration, formatNumber } from "../format.js";

export function Header({ stats }: { stats: SessionStats }) {
  const totalTokens =
    stats.tokens.input + stats.tokens.output + stats.tokens.cacheRead + stats.tokens.cacheCreation;

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="magenta" paddingX={1} marginBottom={1}>
      <Text bold color="magenta">
        agent-replay {stats.sessionId ? `· ${stats.sessionId.slice(0, 8)}` : ""}
      </Text>
      <Box gap={3}>
        <Text>
          ⏱ <Text bold>{formatDuration(stats.durationMs)}</Text>
        </Text>
        <Text>
          💬 <Text bold>{stats.userMessages}</Text> user / <Text bold>{stats.assistantMessages}</Text> assistant
        </Text>
        <Text>
          🔧 <Text bold>{stats.toolCalls}</Text> tool calls
          {stats.toolErrors > 0 ? <Text color="red"> ({stats.toolErrors} errors)</Text> : null}
        </Text>
        <Text>
          🪙 <Text bold>{formatNumber(totalTokens)}</Text> tokens
        </Text>
        <Text>
          📄 <Text bold>{stats.filesTouched.length}</Text> files touched
        </Text>
      </Box>
    </Box>
  );
}
