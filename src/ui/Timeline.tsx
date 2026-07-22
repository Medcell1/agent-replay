import React from "react";
import { Box, Text } from "ink";
import type { TimelineEvent } from "../types.js";
import { KIND_META } from "./theme.js";
import { formatTime } from "../format.js";

export function EventLine({ event }: { event: TimelineEvent }) {
  const meta = KIND_META[event.kind];
  return (
    <Box>
      <Text color="gray">{formatTime(event.timestamp)} </Text>
      <Text color={meta.color} bold>
        {meta.icon} {meta.label.padEnd(6)}
      </Text>
      <Text> {event.summary}</Text>
    </Box>
  );
}

export function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <Box flexDirection="column">
      {events.map((e) => (
        <EventLine key={e.uuid} event={e} />
      ))}
    </Box>
  );
}
