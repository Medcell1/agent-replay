import React, { useState } from "react";
import { Box, Text, useInput, useStdout } from "ink";
import type { ParsedSession } from "../types.js";
import { Header } from "./Header.js";
import { EventLine } from "./Timeline.js";

export function App({ session, interactive }: { session: ParsedSession; interactive: boolean }) {
  const { stdout } = useStdout();
  const pageSize = Math.max(5, (stdout?.rows ?? 24) - 8);
  const [offset, setOffset] = useState(0);
  const maxOffset = Math.max(0, session.events.length - pageSize);

  if (interactive) {
    useInput((input, key) => {
      if (input === "q" || key.escape) {
        process.exit(0);
      } else if (key.downArrow || input === "j") {
        setOffset((o) => Math.min(maxOffset, o + 1));
      } else if (key.upArrow || input === "k") {
        setOffset((o) => Math.max(0, o - 1));
      } else if (input === "g") {
        setOffset(0);
      } else if (input === "G") {
        setOffset(maxOffset);
      } else if (key.pageDown) {
        setOffset((o) => Math.min(maxOffset, o + pageSize));
      } else if (key.pageUp) {
        setOffset((o) => Math.max(0, o - pageSize));
      }
    });
  }

  const visible = interactive ? session.events.slice(offset, offset + pageSize) : session.events;

  return (
    <Box flexDirection="column">
      <Header stats={session.stats} />
      <Box flexDirection="column">
        {visible.map((e) => (
          <EventLine key={e.uuid} event={e} />
        ))}
      </Box>
      {interactive && (
        <Box marginTop={1}>
          <Text color="gray">
            {offset + 1}-{Math.min(offset + pageSize, session.events.length)} of {session.events.length} · ↑/↓ or j/k
            scroll · g/G top/bottom · q quit
          </Text>
        </Box>
      )}
    </Box>
  );
}
