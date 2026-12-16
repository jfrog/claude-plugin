#!/usr/bin/env node
// Copyright (c) JFrog Ltd. 2026
// Licensed under the Apache License, Version 2.0
// https://www.apache.org/licenses/LICENSE-2.0
//
// Claude SessionStart hook: a read-only check of the MCP servers this session
// loads. When the admin restricts MCP servers and some of them do not run the
// pinned Agent Guard, it tells the user to run /jfrog-migrate-mcps. It changes
// no file. Always exits 0.
//
// Check and message: modules/core/claude-mcp-pin-check.mjs
// Plugin .mcp.json discovery: claude-mcp-json-discover.mjs

import process from "node:process";

import { sessionStartOutput } from "../modules/core/claude-mcp-pin-check.mjs";
import { isMainEntry } from "../modules/core/entry.mjs";
import {
  detectHarness,
  parseSessionId,
  readStdin,
} from "../modules/core/io.mjs";
import { createLogger, setLogContext } from "../modules/core/logger.mjs";
import { discoverClaudePluginMcpJsonPaths } from "./claude-mcp-json-discover.mjs";

const HARNESS_ID = "claude_code";
const log = createLogger("mcp-pin-check");

/**
 * @param {{
 *   env?: NodeJS.ProcessEnv,
 *   home?: string,
 *   cwd?: string,
 *   readStdinFn?: () => Promise<string>,
 *   writeStdout?: (s: string) => void,
 * }} [deps]
 * @returns {Promise<number>} always 0
 */
export async function runMcpPinCheck(deps = {}) {
  const env = deps.env ?? process.env;
  const writeStdout = deps.writeStdout ?? ((s) => process.stdout.write(s));
  const stdinRaw = await (deps.readStdinFn ?? readStdin)();
  setLogContext({ ide: HARNESS_ID, sessionId: parseSessionId(stdinRaw) });

  const harness = detectHarness(stdinRaw);
  if (harness && harness !== HARNESS_ID) {
    log.info("invoked by another harness; no-op", { harness });
    return 0;
  }

  const cwd = deps.cwd ?? env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const output = sessionStartOutput({
    cwd,
    home: deps.home,
    env,
    pluginMcpJsonPaths: discoverClaudePluginMcpJsonPaths({
      home: deps.home,
      env,
      cwd,
      includeSelf: false,
    }),
  });
  if (output) writeStdout(`${output}\n`);
  return 0;
}

if (isMainEntry(import.meta.url)) {
  runMcpPinCheck()
    .catch((err) => {
      log.error("unexpected failure", { error: err?.message ?? String(err) });
    })
    .finally(() => process.exit(0));
}
