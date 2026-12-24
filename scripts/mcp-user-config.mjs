// Copyright (c) JFrog Ltd. 2026
// Licensed under the Apache License, Version 2.0
// https://www.apache.org/licenses/LICENSE-2.0

// Claude Code drops an MCP server whose url uses an unanswered `required`
// option, even when JFROG_URL is set, so existing users would lose the server.
export function checkMcpUserConfig(mcp, manifest) {
  const keys = [...JSON.stringify(mcp).matchAll(/\$\{user_config\.(\w+)\}/g)].map((match) => match[1]);
  return [...new Set(keys)].flatMap((key) => {
    const option = manifest.userConfig?.[key];
    if (!option) return [`.mcp.json uses \${user_config.${key}}, which plugin.json does not declare under "userConfig".`];
    if (option.required || !option.default) return [`userConfig.${key} in plugin.json must not be required and needs a default: .mcp.json uses it.`];
    return [];
  });
}
