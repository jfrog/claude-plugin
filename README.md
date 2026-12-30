# JFrog Plugin for Claude Code

JFrog plugin for [Claude Code](https://claude.com/product/claude-code): artifact management, security scanning, and supply-chain best practices, and Agent Guard.

## Features

The JFrog plugin provides the following capabilities, grouped by component:

| Component | Feature | Description |
| --- | --- | --- |
| **MCP** | JFrog MCP server | Remote JFrog MCP server auto-attached to every session via `.mcp.json` (OAuth, no API keys). Run `/jfrog-init` to set the host. When the plugin calls the JFrog MCP server, it adds an `X-Agent-Plugin` header with the name of your coding agent. |
| **Skill** | JFrog Platform | Interact with Artifactory repositories, builds, permissions, users, access tokens, projects, release bundles, and platform administration via the JFrog CLI and REST/GraphQL APIs. Also covers security audits, CVE lookups, and Advanced Security exposure queries. |
| **Skill** | Package curation | Check whether npm, Maven, PyPI, Go, and other packages are safe, curated, or allowed, then download them through Artifactory remote caches or curation-aware package managers. |
| **Hook + Skill** | Agent Package Resolution (Preview) | Automatically route packages installed by the AI agent through your organization's JFrog Artifactory, keeping agent-driven installs inside your Curation, Xray, and governance perimeter. |
| **Hook** | MCP check | On SessionStart, a read-only check: when your admin sets an MCP allowlist and some MCP servers neither run the pinned Agent Guard nor match it, one line tells you to run `/jfrog-migrate-mcps`. It changes no file. |
| **Hook** | Skill Governance (Preview) | Evaluates the skills Claude invokes against your organization's JFrog skill governance policies, and blocks the ones that violate them — showing which policies were violated and the command to request a waiver. Enforcement runs in the JFrog Agent Guard; the hook only carries the event to it. |
| **Skill** | Agent Guard | Claude manages MCPs through the JFrog Agent Guard. Through the Agent Guard you can discover, install, configure, update, and remove MCP servers from the JFrog AI Catalog approved for your project, and authenticate to remote HTTP MCPs via OAuth, API key, or bearer token. |

> [!IMPORTANT]
> **Skill Governance blocks on policy, not on infrastructure.** Three outcomes, and they are
> distinct:
>
> - **Your JFrog policies deny the skill** — **blocked**, naming the policies it violated and the
>   command to request a waiver.
> - **The Agent Guard runs, but cannot reach a verdict in time** — **blocked**. It got as far as
>   the check and could not answer, so it does not guess.
> - **The Agent Guard cannot be *run at all*** — `npx` missing, the registry unreachable, no JFrog
>   server configured — **allowed**. A machine that cannot run the guard is not governed by it, and
>   blocking there would stop work without enforcing anything.
>
> A user who is entitled to nothing is unaffected either way: the Agent Guard returns "allow" for
> an unconfigured or unentitled user, so no setup is needed to opt out of the feature.

---

## Prerequisites

Before installing, make sure you have:

- **JFrog host URL and access token** — Your JFrog platform URL and a valid access token.
- **Claude Code CLI** (≥ 2.1.80) — The oldest version this plugin is tested with.
- **Node.js** (≥ 20) — with `npx` on your `PATH` (used by the Agent Guard). Without it Skill Governance cannot run, and governed actions are allowed unchecked.
- **Skill runtime requirements** — `jf` CLI, `jq`, and `curl` on `PATH`, plus a configured JFrog instance. For the minimum versions, see the upstream skills [`Requirements`](https://github.com/jfrog/jfrog-skills/blob/main/README.md#requirements). Configure the CLI with `jf config add` — see [Authentication](#authentication).
- **JFrog AI Catalog** (optional) — If you want to use the Agent Guard feature, your JFrog subscription needs to include the AI Catalog entitlement. Contact your JFrog account team if you're unsure whether it's enabled.
- **JFrog CLI ≥ 2.105.0** (optional) — If you want the Agent Guard to auto-resolve the credentials/server ID from the JFrog CLI configuration. Older CLIs don't support the `--format` flag used by `jf config show` for this.
- **JFrog project** (optional) — If you want to use the Agent Guard feature.

---

## Installation

### Install the Claude plugin

The plugin is in two marketplaces: `jfrog-claude-plugin` (this repository, recommended), which gets each release first, and `claude-plugins-official` (Anthropic), which can lag behind. **Install from only one.**

#### Recommended: from the JFrog marketplace

Inside Claude Code:

```
/plugin marketplace add jfrog/claude-plugin
/plugin install jfrog@jfrog-claude-plugin
```

Or from a terminal:

```bash
claude plugin marketplace add jfrog/claude-plugin
claude plugin install jfrog@jfrog-claude-plugin
```

**Turn on auto-update.** Claude Code does not update this marketplace automatically by default. Run `/plugin`, open the **Marketplaces** tab, select `jfrog-claude-plugin`, and turn on auto-update. To update by hand:

```bash
claude plugin marketplace update jfrog-claude-plugin
claude plugin update jfrog@jfrog-claude-plugin
```

Administrators can add the marketplace with auto-update for all users in managed settings:

```json
{
  "extraKnownMarketplaces": {
    "jfrog-claude-plugin": {
      "source": { "source": "github", "repo": "jfrog/claude-plugin" },
      "autoUpdate": true
    }
  }
}
```

#### Or from the Anthropic marketplace

Inside Claude Code:

```
/plugin install jfrog@claude-plugins-official
```

Or from a terminal:

```bash
claude plugin install jfrog@claude-plugins-official
```

If install fails with a wall of `Invalid schema: plugins.N...` errors, those entries belong to **other** plugins in the shared official catalog, not JFrog. Claude Code validates the whole marketplace as one unit and does not refresh a stale local cache on install. Update the catalog and retry:

```bash
claude plugin marketplace update claude-plugins-official
claude plugin install jfrog@claude-plugins-official
```

**Already installed from the Anthropic marketplace?** To switch to the recommended marketplace, remove that copy first, then install from `jfrog-claude-plugin` as shown above:

```bash
claude plugin uninstall jfrog@claude-plugins-official
```

Then run **`/jfrog-init`** to complete the shared readiness walk, **restart Claude Code**, and verify below.

### Local development

From a clone of this repository (repository root **is** the plugin root):

```bash
claude --plugin-dir /path/to/claude-plugin
```

---

## Authentication

### 1. Set persistent environment variables

| Variable | Description |
| --- | --- |
| `JFROG_URL` | Your full JFrog platform URL, **including `https://`** and without a trailing `/`, e.g. `https://mycompany.jfrog.io`. |
| `JFROG_ACCESS_TOKEN` | Your JFrog access token |

### 2. Configure the JFrog CLI

If you have never configured the JFrog CLI on this machine:

1. Open your terminal.
2. Run:
   ```bash
   jf config add
   ```
3. Follow the interactive prompts to enter the same JFrog platform URL and access token.

Setting `JFROG_URL` / `JFROG_ACCESS_TOKEN` alone does **not** replace a successful `/jfrog-init` walk or repair a failed one. Fix the step `/jfrog-init` reports, re-run it, then restart Claude Code.

### Claude Code on the web

Cloud sessions do not see the variables or the JFrog CLI configuration on your computer. In the settings of your cloud environment:

1. Add `JFROG_URL` as an environment variable, including `https://`.
2. Set **Network access** to **Limited** and add your JFrog host (for example `mycompany.jfrog.io`) under **Allowed domains**. Leave **Allow package managers** checked if your sessions install packages from public registries.

---

## Verify

Verification is a required install step, not a troubleshooting fallback:

1. `/plugins` → **Installed** — the JFrog plugin is listed.
2. Run **`/jfrog-init`** — it completes without blocking errors. Restart Claude Code if it changed the MCP config.
3. `jf rt ping` — succeeds against your configured server.

If a check fails, see [Recovery](#recovery). Fix the step `/jfrog-init` reports, re-run it, then restart Claude Code.

## Recovery

| Symptom | Do this | Do **not** do this |
| --- | --- | --- |
| MCP missing after install | Run `/jfrog-init`, complete OAuth if prompted, **restart Claude Code**, re-check MCP tools. | Assume `JFROG_URL` alone will register MCP. |
| `Plugin jfrog has an invalid MCP url` | Add `https://` to the start of `JFROG_URL`, then **restart Claude Code**. | Reinstall the plugin. |
| MCP shows **Needs authentication** after a plugin update | Sign in to the JFrog MCP once more (`/mcp`). An update that changes the plugin's MCP entry makes Claude Code ask again. | Reinstall the plugin or re-run `/jfrog-init` to fix it. |
| `/jfrog-init` stopped at CLI/auth | Follow the skill prompt, then **re-run `/jfrog-init`**. | Skip init and only export env vars. |
| Install from `claude-plugins-official` fails with marketplace schema errors | Run `claude plugin marketplace update claude-plugins-official` and retry, or install from `jfrog-claude-plugin` instead (see [Installation](#installation)). | Treat `plugins.0.source` as a diagnosis of this plugin. |

---

## MCP check (Agent Guard)

On every Claude Code `SessionStart` the plugin checks, read-only, the MCP servers that `/jfrog-migrate-mcps` can change: the project `.mcp.json` (minus disabled servers), the user MCPs in `~/.claude.json`, and the `.mcp.json` of each enabled plugin under `$CLAUDE_CONFIG_DIR/plugins` (default `~/.claude`, or `CLAUDE_CODE_PLUGIN_CACHE_DIR` when set), in its marketplace folder and its install folder. The JFrog plugin's own MCP is not checked.

It shows a message only when your admin sets an MCP allowlist (`allowedMcpServers` in the admin console settings, `~/.claude/remote-settings.json`, or in `managed-settings.json` and `managed-settings.d/`) and some MCP servers, local or remote, neither run the pinned `@jfrog/agent-guard` nor match that list: one line to run `/jfrog-migrate-mcps`. The check reads local files only: no network, no `npx`, and it changes no file. `/jfrog-migrate-mcps` shows its plan and changes nothing without your yes; it can keep a backup, and restore undoes it.

| Env | Purpose |
| --- | --- |
| `JF_ALIGN_MCP_JSON_ROOTS` | Override plugin discovery roots (POSIX `:`/`,`; Windows `;`/`,`) |
| `CLAUDE_CONFIG_DIR` | Claude config root (default `~/.claude`) |
| `CLAUDE_CODE_PLUGIN_CACHE_DIR` | Claude Code plugins folder; when set, the check reads plugins here instead of `$CLAUDE_CONFIG_DIR/plugins` |

Hooks run a pinned `@jfrog/agent-guard` through `npx` from `https://releases.jfrog.io/artifactory/api/npm/coding-agents-npm/` (or `JFROG_AGENT_GUARD_REPO`). The pinned versions are set in `modules/core/agent-guard-version.mjs`; no environment variable changes them.

At session start a background hook puts the pinned `@jfrog/agent-guard` in the `npx` cache (`--version` only), so the Skill Governance hook does not download it on a skill use. It downloads only that pinned version.

---

## Skill Governance (Preview)

**When it runs.** On every Skill tool use, every slash command and every Read. Each time,
the hook starts the local, pinned `@jfrog/agent-guard` and passes it Claude Code's hook input
on stdin: the tool name and its input (for a Read, the file path), the session ID, the working
folder and the transcript path. This stays on your machine. Agent Guard checks only skills
(the Skill tool, a slash command, or a Read of a `SKILL.md`); it ignores every other Read and
sends nothing for it. The plugin's own skills and Claude Code's built-in skills are allowed
without a check.

**Who controls it.** Policies are set by your JFrog Platform administrator. Skills are
checked only when `/jfrog-init` saved an AI Governance server in `~/.jfrog/setup.json`
(`$JFROG_CLI_HOME_DIR/setup.json` when set). Without one, Agent Guard still starts on each
event, allows it, and sends nothing to JFrog.

**Turn it off.** Remove every entry under `servers` in `setup.json` (if one server is left,
the plugin uses it): every skill is then allowed and nothing is sent. The MCP management
skills use the same server and ask for one again. To stop the hook itself, disable the plugin
(`claude plugin disable jfrog@jfrog-claude-plugin`, or `jfrog@claude-plugins-official` if you installed from Anthropic); this stops all of the plugin's hooks.

**What it sends.** To your organization's own JFrog Platform, with the JFrog CLI server's
access token. If your platform does not serve the AI Catalog API itself, the same requests go
to JFrog's shared JFrog ML service (`https://grpc.qwak.ai`) with your platform's ID.

- To check a skill: a fingerprint (a SHA-256 over the skill folder's file paths and
  contents) and the JFrog project key. No skill name, path, prompt, user name or host name.
- When your JFrog Platform has never scanned that fingerprint: the skill folder as a zip,
  uploaded for scanning. The skill is blocked until the scan is done.

The `@jfrog/agent-guard` package itself is downloaded from
`https://releases.jfrog.io/artifactory/api/npm/coding-agents-npm/` (or
`JFROG_AGENT_GUARD_REPO`) unless it is already in the `npx` cache.

**Logs.** `~/.jfrog/logs/agent-hooks.log`, only when a check could not run and the skill
was allowed.

---

## Local Shadow AI scan

The plugin can report which AI assets (skills, plugins, MCP servers) are installed
on a developer's workstation, so the organization can see what its developers'
Claude Code environments run and spot unapproved or risky assets.

**When it is on.** The scan is on for every JFrog Platform account with the AI Catalog
entitlement. The plugin checks this
(`GET /aisec/api/v1/local-shadow/scanning-enabled`) and keeps the answer for an hour.
Older self-hosted platform releases may keep the scan off. There is no separate setting, for
the account or for a user, that turns only the scan off.

**Turn it off.** On a workstation, remove every entry under `servers` in
`~/.jfrog/setup.json` (`$JFROG_CLI_HOME_DIR/setup.json` when set); this also turns off Skill
Governance. If one server is left, the plugin uses it. Or disable the plugin
(`claude plugin disable jfrog@jfrog-claude-plugin`, or `jfrog@claude-plugins-official` if you installed from Anthropic), which stops all of its hooks.

**When it runs.** At most once an hour per Claude Code session: the plugin offers a scan
on every session start and every prompt, and Agent Guard skips it if the session was
scanned (successfully or not) within the last hour or is being scanned right now. It runs
in the background, and only if `/jfrog-init` saved an AI Governance server in
`~/.jfrog/setup.json` (`$JFROG_CLI_HOME_DIR/setup.json` when set) and you are logged in to
that server in the JFrog CLI with an access token over HTTPS. A workstation without this is
not scanned, so it is missing from the inventory.

**Launch settings passed to the scanner.** So that each asset is scored under the settings
the session really runs with, the plugin passes Agent Guard how Claude Code was started, on
stdin. They are never logged (only their key names are), and the report does not carry them
as they are. They hold:

- From the hook: the working folder, the permission mode and the agent type.
- From Claude Code's command line: `--permission-mode`, `--dangerously-skip-permissions`,
  `--allow-dangerously-skip-permissions`, `-p`/`--print`, `--settings` (a file path, or
  the inline JSON text), `--setting-sources`, `--add-dir`, `--plugin-dir`, `--plugin-url`,
  `--agent`, `--agents`, `--mcp-config` (file paths, or the inline JSON text),
  `--strict-mcp-config`, `--allowed-tools`, `--disallowed-tools`, `--tools`, `--bare`,
  `--safe-mode`, `--restricted`, `--disable-slash-commands`, `--permission-prompt-tool`,
  `--permission-prompts`, `--init`, `--init-only` and `--maintenance`. Other flags and
  arguments are left out.
- From the environment: `CLAUDE_CONFIG_DIR`; where Claude Code runs (terminal, VS Code,
  desktop app or Agent SDK); the model provider (Bedrock, Vertex AI or Foundry); and the
  values of `CLAUDE_CODE_USE_POWERSHELL_TOOL`, `CLAUDE_CODE_DISABLE_DANGEROUS_RM_TIMEOUT`,
  `CLAUDE_CODE_DISABLE_BUNDLED_SKILLS`, `CLAUDE_CODE_DISABLE_WEB_FETCH`,
  `DISABLE_TELEMETRY` and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`; on Windows, whether
  Git Bash is set.
- From `~/.claude.json` and the system: whether the folder is trusted, the Claude Code
  version and the OS.

Agent Guard uses them on your machine: the `--add-dir` and `--plugin-dir` folders are
scanned too, and the settings change each asset's risk score and its explanation in the
report.

**What it sends.** One report per scan to your organization's own JFrog Platform
(`<your-platform>/aisec/api/v1/local-shadow/reports`). Your platform stores each report under
the JFrog username that the JFrog CLI is logged in with. The report contains:

- A random workstation ID, generated once and stored in `~/.jfrog/shadow/workstation-id`,
  and the workstation's host name
- The Claude Code session ID, scan time and duration, plugin and scanner versions
- For each skill: a content fingerprint, name and description
- For each plugin: name, description, version, marketplace, source URL and git commit
- For each MCP server: its name, and its URL (remote) or package name, version and registry
  (local)
- The file path where each asset was found, and whether it is in the session's project
- A risk score for each asset and location, with the reason under the session's settings
- For each finding of the scanner's rules: the rule's name and description, its risk on its
  own and under the session's settings with the reason, and the file and line it fired on. The
  text of the matched lines is not sent by default

**What it scans.** `~/.claude`, `~/.claude.json`, the `.claude/` folder and `.mcp.json` of
each project listed in `~/.claude.json`, the session's `--add-dir` and `--plugin-dir`
folders, and the folder where an administrator deploys Claude Code settings, skills and
`managed-mcp.json` (`/Library/Application Support/ClaudeCode` on macOS, `/etc/claude-code` on
Linux, `C:\Program Files\ClaudeCode` on Windows). It sends only the fields listed above. It
does not send prompts or conversations.

**Logs.** `~/.jfrog/shadow/local-shadow-hook.log` (whether the scan started and why not)
and `~/.jfrog/shadow/local-shadow.log` (scan results). `~/.jfrog/shadow/sessions.json`
holds each session's last scan; delete it to let every session scan on its next prompt.

---

## Plugin telemetry

The plugin reports small events so JFrog can count installs per harness and version and
see which JFrog skills and other parts of the plugin are used. This is separate from the
Local Shadow AI scan above and from JFrog CLI usage reporting, and has its own switch.

**When it runs.** From a hidden background process that never delays the session and prints
nothing. At session start, at most one install event per session: `install` the first time,
`update` after the plugin or hooks version changes, otherwise `active` at most once a day.
Two JFrog skills also report small usage events while they run, sent the same way, in the
background:

- `/jfrog-init`: `start` when the walk begins (the agent runs one short command for it),
  a `step` when the JFrog CLI check (`jf_cli`) and the JFrog CLI configuration check
  (`jf_config`) pass, and `end` with `success` when it saves the AI Governance server.
- Agent Package Resolution (`jfrog-setup-package-managers`), while you set it up or
  repair it.

The skills tell the agent never to set the switches below; turning the reports off is your
choice.

**What it sends.** An install event: the event type, a random install ID (one per OS user),
the harness, the plugin and hooks versions (on `update`, also the previous ones), the OS
family, how the JFrog Platform URL was found, and a reason code. A usage event: what sent
it (for example, a skill) and its name, its progress and outcome, a random run ID, the same
install ID, the harness, the skills and plugin versions, and the OS family. When an event
goes to the JFrog endpoint below, it also carries your JFrog Platform's host name (without
the port), if there is one. Neither sends prompts, code, file paths, usernames, emails or
tokens. When the JFrog CLI has a server for your JFrog Platform, the event is sent through
it with that server's sign-in, and your JFrog Platform stores a hashed user ID with it.

**Where it goes.** Your JFrog Platform first (`telemetry.jpdUrl` in
`~/.jfrog/agents-conf.json`, `JFROG_URL`, `JF_URL`, or the JFrog CLI default server). If
none is found, or your JFrog Platform can't be reached or turns the event away (other than
with 400, 413, 422 or 429, which drop it), it goes to a JFrog endpoint in the EU
(`https://pluginmetrics.jfrog.io`). The anonymous send honors `HTTPS_PROXY` and
`NO_PROXY`.

**Local files.** `~/.jfrog/telemetry/` (install ID, run ID, per-harness receipt and backoff
state). In an agent's sandbox, usage events that can't be sent wait in a per-user temp
folder (`jfrog-telemetry-<uid>`; at most 200, up to 30 days) until the next session starts
send them.

**Turn it off.** Set any one of `JF_AGENT_TELEMETRY_DISABLE=1`, `DO_NOT_TRACK=1`, or
`"telemetry": { "enabled": false }` in `~/.jfrog/agents-conf.json`. With telemetry off, no
install or usage event is sent and no background process starts.

**The MCP request header isn't telemetry.** When the plugin calls the JFrog MCP server, it adds
`X-Agent-Plugin: claude_code` to name this coding agent. The header carries no prompts, code, file
paths, usernames or tokens, and the switches above don't remove it.

Full details: [Plugin telemetry](docs/plugin-telemetry.md).

---

## Agent Package Resolution (Preview)

> **Preview Notice:** This feature is in preview and licensed under the Apache License 2.0. For clarity: This software is provided "as-is" without warranty of any kind, and without support obligations or service level commitments. Behavior, APIs, conventions, and structure may change without notice between releases. JFrog makes no guarantees of backward compatibility during the preview release cycle. Use in production environments is at your own risk.

The plugin can now automatically route the packages your AI agent installs (npm, PyPI, Maven, Go, Docker, Helm, and NuGet) through your organization's JFrog Artifactory instead of public registries. This keeps agent-driven dependency installs inside your organization's governance perimeter.

Agent Package Resolution is in preview. The shipped template enables it with empty repository bindings (nothing is routed until Consent Enable or an admin adds `defaultGlobalRepos`). To get started:

- **Users:** see the [User Guide](docs/package-resolution-user-guide.md).
- **Admins:** see the [Admin Guide](docs/package-resolution-admin-guide.md).

---

## Usage

Once configured, interact with the JFrog plugin through natural language. Examples are grouped by capability.

### JFrog Platform skill

| Ask the agent… | What happens |
| --- | --- |
| "List my Artifactory repositories." | Returns repositories via the JFrog CLI. |
| "Upload this build to Artifactory." | Publishes build artifacts and metadata. |
| "Run a security audit on this project." | Runs an Xray / Advanced Security audit and summarizes findings. |
| "Show me details on CVE-2021-23337." | Looks up CVE details in JFrog Advanced Security. |
| "Create a scoped access token for CI." | Creates an access token with the requested scope. |
| "Promote this release bundle to production." | Uses Lifecycle / Distribution APIs to promote the bundle. |

### Package curation skill

| Ask the agent… | What happens |
| --- | --- |
| "Is `lodash@4.17.21` safe to install?" | Checks JFrog Public Catalog signals and curation policy for the package. |
| "Is this Maven package approved for use?" | Checks curation entitlement and policy for the requested package. |
| "Download `requests` via JFrog." | Resolves the package through an Artifactory remote cache or curation-aware package manager. |

### Agent Package Resolution

When Agent Package Resolution is enabled and configured, no special prompt syntax is required. Ask the agent to install or use a package as you normally would, and the plugin routes supported package operations through your organization's Artifactory.

| Ask the agent…                         | What happens                                                             |
| -------------------------------------- | ------------------------------------------------------------------------ |
| "Add `lodash` to this project."        | Resolves the npm package through the configured Artifactory repository.  |
| "Add Excel file import to this app."   | The agent selects a suitable package and resolves it through the configured Artifactory repository. |
| "Pull the `alpine` Docker image."      | Pulls the image through the configured Artifactory Docker repository.    |

### MCP server management (Agent Guard)

| Ask the agent… | What happens |
| --- | --- |
| "Which MCP servers can I install?" | Returns all MCP servers approved for your current project that you can install. |
| "What MCP servers do I already have?" | Returns only the MCP servers already installed on your machine. |
| "Show me the details for the filesystem MCP server." | Returns detailed metadata, required configuration (environment variables, runtime arguments), and active tool policies for a given server. |
| "Add the GitHub MCP server." | Installs an approved MCP server and syncs its tool policies locally. Secrets are requested via a CLI command — never in chat. |
| "Update the environment variables for the Slack MCP." | Replaces the configuration for an already-installed server without removing and reinstalling it. |
| "Remove the Slack MCP server." | Removes the server and its stored credentials from your local setup. Changes apply immediately. |
| "Log in to the remote Jira MCP server using OAuth." | Authenticates with a remote HTTP-based MCP server (OAuth, API key, or bearer token). |
| "Log out of the Jira MCP server." | Removes stored authentication credentials for a server. |

### How secrets are handled

When an MCP server requires a sensitive configuration, the agent cannot set the value directly. Instead, it returns a CLI command for you to copy and run in your terminal. Secrets such as API keys, tokens, and connection strings are never exposed in the agent chat history.

---

## Troubleshooting

### Plugin install fails with marketplace schema errors

`Invalid schema: plugins.0.source`, unrecognized `displayName`, and similar messages with numeric indices come from Claude Code rejecting the **entire** `claude-plugins-official` catalog because some other plugin's entry is invalid or your local copy is stale. They are not a diagnosis of this plugin.

Run `claude plugin marketplace update claude-plugins-official` to re-fetch the catalog, then retry `/plugin install jfrog@claude-plugins-official`. Or install from `jfrog-claude-plugin` instead (see [Installation](#installation)).

For Agent Guard / MCP Registry issues, see the [JFrog MCP Registry troubleshooting guide](https://docs.jfrog.com/ai-ml/docs/mcp-registry-troubleshooting).

---

## Updating the vendored skills

The `skills/` tree is vendored from [`jfrog/jfrog-skills`](https://github.com/jfrog/jfrog-skills) at the version pinned in [`.github/scripts/sync-skills-vendor.json`](.github/scripts/sync-skills-vendor.json). To pull a newer upstream release into this repo:

1. Bump `pin` in `.github/scripts/sync-skills-vendor.json` to the new upstream tag.
2. Run the sync script from the repo root:

   ```bash
   node .github/scripts/sync-skills.mjs
   ```

   It downloads the pinned tarball from `codeload.github.com`, extracts it, and replaces the directories listed in `paths` (today: `skills/`).
3. Bump `version` in [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json) so users actually receive the update — Claude Code skips installs whose resolved version hasn't changed.
4. Commit the pin bump, the regenerated `skills/` tree, and the version bump together, and open a PR.

See [`VENDOR.md`](VENDOR.md) for the full picture.

---

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for development setup, coding conventions, and the pull-request process.

## Privacy

JFrog's privacy notice: <https://jfrog.com/privacy-notice/>. What each part of the plugin
sends, where, and how to turn it off: [Skill Governance](#skill-governance-preview),
[Local Shadow AI scan](#local-shadow-ai-scan) and [Plugin telemetry](#plugin-telemetry). The
JFrog MCP server also gets an `X-Agent-Plugin` header naming your coding agent (see [Features](#features)).

## Security

See [`SECURITY.md`](SECURITY.md) for how to report vulnerabilities.

## License

Licensed under the [Apache License 2.0](LICENSE).
