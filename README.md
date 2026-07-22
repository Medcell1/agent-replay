# agent-replay

A terminal timeline for your Claude Code (or any compatible coding-agent) sessions.
It reads the session log the agent already writes to your disk and replays it as a
scrollable, color-coded timeline: every message, every tool it called, every file it
touched, and how many tokens it burned along the way.

```
╭──────────────────────────────────────────────────────────╮
│ agent-replay · 7d435f41                                  │
│ ⏱ 12m 45s   💬 1 user / 88 assistant   🔧 55 tool calls   │
│ 🪙 7.6M tokens   📄 11 files touched                      │
╰──────────────────────────────────────────────────────────╯

09:00:00 › USER    Refactor the auth module to use async/await…
09:00:05 → TOOL    Read {"file_path":"src/auth.js"}
09:00:06 ✓ RESULT  function login(cb) { db.find(cb); }...
09:00:10 → TOOL    Edit {"file_path":"src/auth.js", ...}
09:00:22 ✗ ERROR   Cannot find module 'auth.test.js'
09:00:26 → TOOL    Write {"file_path":"src/auth.test.js"}
09:00:32 ◆ CLAUDE  Done — auth.js now uses async/await...
```

## Why this exists

Coding agents like Claude Code write a transcript of everything they do to a
`.jsonl` file on your machine (one JSON object per line). Nobody publishes an
official schema for this format — it's an internal implementation detail. This
tool reverse-engineers that format and turns it into something a human can
actually read, instead of scrolling through raw JSON.

A couple of terms if they're new to you:
- **JSONL** just means "a file where each line is its own small JSON object,"
  as opposed to one big JSON document. It's a common way to stream logs.
- **Tokens** are the units an AI model is billed and measured in — roughly
  chunks of a word. The summary totals show you how much of that budget a
  session used, split into what was freshly processed vs. read from cache
  (cache reads are much cheaper).

## Install

```bash
git clone <this-repo-url>
cd agent-replay
npm install
npm run build
```

## Usage

```bash
# Replay your most recently modified session (auto-discovered under ~/.claude/projects)
node dist/cli.js

# Replay a specific transcript
node dist/cli.js path/to/session.jsonl

# Just the numbers, no interactive UI (good for scripts / CI)
node dist/cli.js path/to/session.jsonl --summary

# Full structured data as JSON, for piping into your own tools
node dist/cli.js path/to/session.jsonl --json
```

Try it immediately without any real session data:

```bash
node dist/cli.js fixtures/sample-session.jsonl --summary
node dist/cli.js fixtures/sample-session.jsonl
```

Optionally link it globally so you can just type `agent-replay` anywhere:

```bash
npm link
agent-replay
```

### Keyboard controls (interactive mode)

| Key | Action |
| --- | --- |
| `↑` / `k` | scroll up one line |
| `↓` / `j` | scroll down one line |
| `Page Up` / `Page Down` | scroll a full page |
| `g` / `G` | jump to top / bottom |
| `q` / `Esc` | quit |

## How it works

`src/parser.ts` reads the transcript line by line. Each line is tagged with a
`type`: `user`, `assistant`, `attachment`, `queue-operation`, or `last-prompt`.
The interesting ones are `user` and `assistant`:

- `assistant` lines carry a `message.content` array of blocks — `thinking`,
  `text`, or `tool_use` — plus a `usage` object with token counts for that turn.
- `user` lines are either a plain string (something you typed) or an array
  containing `tool_result` blocks that answer a previous `tool_use`.

The parser turns all of that into a flat list of timeline events plus a single
stats object (duration, token totals, tool-call counts, files touched), and the
terminal UI (built with [ink](https://github.com/vadimdemedes/ink), which lets
you build terminal interfaces the same way you'd build a React app) renders it.

## Limitations

- This format is undocumented and internal, so it can change without notice —
  this tool may need updates to keep up.
- Only tested against Claude Code–style transcripts. Other agents that don't
  use this exact JSONL shape won't parse cleanly (yet).

## License

MIT
