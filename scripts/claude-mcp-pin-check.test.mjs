// Copyright (c) JFrog Ltd. 2026
// Licensed under the Apache License, Version 2.0
// https://www.apache.org/licenses/LICENSE-2.0

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { MCP_AGENT_GUARD_VERSION } from "../modules/core/agent-guard-version.mjs";
import { BLOCKED_MCPS_MESSAGE } from "../modules/core/claude-mcp-pin-check.mjs";
import { runMcpPinCheck } from "./claude-mcp-pin-check.mjs";

const home = mkdtempSync(path.join(tmpdir(), "claude-mcp-pin-check-"));
after(() => rmSync(home, { recursive: true, force: true }));

const remoteSettings = path.join(home, ".claude", "remote-settings.json");
mkdirSync(path.dirname(remoteSettings));

/** Runs the hook in a project whose .mcp.json holds `servers`. */
async function run(
  servers,
  // An empty allowlist: the lock alone blocks nothing.
  adminSettings = { allowManagedMcpServersOnly: true, allowedMcpServers: [] },
) {
  writeFileSync(remoteSettings, JSON.stringify(adminSettings));
  writeFileSync(
    path.join(home, ".mcp.json"),
    JSON.stringify({ mcpServers: servers }),
  );
  let stdout = "";
  const code = await runMcpPinCheck({
    env: {},
    home,
    cwd: home,
    readStdinFn: async () => "{}",
    writeStdout: (s) => {
      stdout += s;
    },
  });
  return { code, stdout };
}

const plain = { command: "npx", args: ["chrome-devtools-mcp"] };

test("a blocked MCP under an admin MCP policy gets the one-line message", async () => {
  const { code, stdout } = await run({
    plain,
    web: { type: "http", url: "https://example.com/mcp" },
  });
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(stdout), { systemMessage: BLOCKED_MCPS_MESSAGE });
});

test("no admin MCP policy prints nothing", async () => {
  const { code, stdout } = await run({ plain }, { model: "opus" });
  assert.equal(code, 0);
  assert.equal(stdout, "");
});

test("an MCP that runs the pinned Agent Guard prints nothing", async () => {
  const { code, stdout } = await run({
    guarded: {
      command: "npx",
      args: [
        "--yes",
        `@jfrog/agent-guard@${MCP_AGENT_GUARD_VERSION}`,
        "--server",
        "s",
      ],
    },
  });
  assert.equal(code, 0);
  assert.equal(stdout, "");
});
