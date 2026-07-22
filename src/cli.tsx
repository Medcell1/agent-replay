#!/usr/bin/env node
import React from "react";
import { render } from "ink";
import { Command } from "commander";
import chalk from "chalk";
import { existsSync } from "node:fs";
import { parseSessionFile } from "./parser.js";
import { findLatestSession } from "./discover.js";
import { formatDuration, formatNumber } from "./format.js";
import { App } from "./ui/App.js";

const program = new Command();

program
  .name("agent-replay")
  .description(
    "Replay a Claude Code (or compatible) agent session transcript as a terminal timeline.\n" +
      "Reverse-engineered from the on-disk JSONL format -- no official schema exists for it."
  )
  .argument("[file]", "path to a .jsonl session transcript (defaults to your most recent session)")
  .option("-s, --summary", "print only the summary stats, no timeline")
  .option("-j, --json", "print the fully parsed session (events + stats) as JSON")
  .version("0.1.0");

program.parse();

const opts = program.opts<{ summary?: boolean; json?: boolean }>();
const [fileArg] = program.args;

const filePath = fileArg ?? findLatestSession();

if (!filePath) {
  console.error(
    chalk.red("No session file given and none found under ~/.claude/projects.\n") +
      "Usage: agent-replay <path-to-session.jsonl>"
  );
  process.exit(1);
}

if (!existsSync(filePath)) {
  console.error(chalk.red(`File not found: ${filePath}`));
  process.exit(1);
}

const session = parseSessionFile(filePath);

if (opts.json) {
  console.log(JSON.stringify(session, null, 2));
  process.exit(0);
}

if (opts.summary) {
  const { stats } = session;
  const totalTokens =
    stats.tokens.input + stats.tokens.output + stats.tokens.cacheRead + stats.tokens.cacheCreation;
  console.log(chalk.magenta.bold(`\nagent-replay summary — ${filePath}`));
  console.log(`  session id      ${stats.sessionId ?? "unknown"}`);
  console.log(`  duration        ${formatDuration(stats.durationMs)}`);
  console.log(`  user messages   ${stats.userMessages}`);
  console.log(`  assistant turns ${stats.assistantMessages}`);
  console.log(`  tool calls      ${stats.toolCalls} (${stats.toolErrors} errors)`);
  console.log(`  tokens          ${formatNumber(totalTokens)} (in ${formatNumber(stats.tokens.input)} / out ${formatNumber(stats.tokens.output)} / cache-read ${formatNumber(stats.tokens.cacheRead)} / cache-write ${formatNumber(stats.tokens.cacheCreation)})`);
  console.log(`  files touched   ${stats.filesTouched.length}`);
  if (stats.filesTouched.length) {
    for (const f of stats.filesTouched.slice(0, 20)) console.log(`    - ${f}`);
    if (stats.filesTouched.length > 20) console.log(`    … and ${stats.filesTouched.length - 20} more`);
  }
  console.log(chalk.gray("\n  top tools:"));
  const topTools = Object.entries(stats.toolCounts).sort((a, b) => b[1] - a[1]);
  for (const [name, count] of topTools.slice(0, 10)) {
    console.log(`    ${String(count).padStart(3)}  ${name}`);
  }
  process.exit(0);
}

const interactive = Boolean(process.stdout.isTTY) && Boolean(process.stdin.isTTY);
render(<App session={session} interactive={interactive} />);
