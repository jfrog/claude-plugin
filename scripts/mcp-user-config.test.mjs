// Copyright (c) JFrog Ltd. 2026
// Licensed under the Apache License, Version 2.0
// https://www.apache.org/licenses/LICENSE-2.0

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { checkMcpUserConfig } from "./mcp-user-config.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const mcp = { mcpServers: { jfrog: { url: "${JFROG_URL:-https://${user_config.jfrog_host}}/mcp" } } };
const unsafe = ["userConfig.jfrog_host in plugin.json must not be required and needs a default: .mcp.json uses it."];

test("the shipped plugin passes", () => {
  assert.deepEqual(checkMcpUserConfig(read(".mcp.json"), read(".claude-plugin/plugin.json")), []);
});

test("an address without a setup question passes", () => {
  assert.deepEqual(checkMcpUserConfig({ mcpServers: { jfrog: { url: "${JFROG_URL}/mcp" } } }, {}), []);
});

test("a required option is an error, even with a default", () => {
  assert.deepEqual(checkMcpUserConfig(mcp, { userConfig: { jfrog_host: { required: true, default: "x.invalid" } } }), unsafe);
});

test("an option without a default is an error", () => {
  assert.deepEqual(checkMcpUserConfig(mcp, { userConfig: { jfrog_host: {} } }), unsafe);
});

test("an undeclared option is an error", () => {
  assert.deepEqual(checkMcpUserConfig(mcp, {}), [
    '.mcp.json uses ${user_config.jfrog_host}, which plugin.json does not declare under "userConfig".',
  ]);
});
