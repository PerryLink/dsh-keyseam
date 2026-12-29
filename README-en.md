# dsh-keyseam

[简体中文](README.md) · [English](README-en.md)

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

English | [简体中文](README-zh.md)

**Zero-plaintext host-side credential injection seam for DeepSeek Harness — resolves `SecretLease` handles in host memory with host/plugin binding and Windows Credential Manager 2,560-byte chunking.**

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

## Overview

`dsh-keyseam` (profile ID `perrylink-secret-seam`, service `perrylinkSecret`) provides a unified host-side credential resolution and `SecretLease` injection layer (`ctx.provide('perrylinkSecret', service)`) for all PerryLink connectors (SQL, email, calendar, GitLab/Gitee, PKM, API, SSH, and Kubernetes). Plaintext secrets stay strictly in host memory: `SecretLease` redacts `toJSON()`, `toString()`, and `util.inspect` to `[REDACTED:secretRef]`, strips plaintext from error stacks, enforces bidirectional `callerPluginId`/`targetHost`/`purpose` binding, and splits 4 KB+ certificates or JSON tokens into lossless 2,048-byte chunks for Windows Credential Manager's 2,560-byte limit.

## Quick Start

> **Credential Boundary (Read First)**: PerryLink connectors (`dsh-sqlbox`, `dsh-cal`, `dsh-forge-git`, `dsh-mailgate`, `dsh-api-lab`, `dsh-issues`, `dsh-ops-pilot`) use **`dsh-keyseam` (`perrylinkSecret`)**. By contrast, `dsh-mcp-panel` uses DSH's native `credentials` service (`${credential:REF}`).

### 1. Install the plugin

```bash
dsh plugin --profile <name> add dsh-keyseam
# Replace <name> with `desktop` (DSH Desktop) or `web` (CLI/Web); Desktop and CLI plugin lists are independent.
```

### 2. Store your first secret (pick the fastest path)

- **Path A — 10-second `env-readonly` smoke test (recommended first run)**:
  ```sh
  # macOS / Linux
  export MY_API_TOKEN="your-secret-value"
  # Windows (PowerShell)
  $env:MY_API_TOKEN = "your-secret-value"
  ```
- **Path B — Persistent OS Keyring (`os-keyring`)**:
  - **macOS Keychain**: `security add-generic-password -a "$USER" -s "dsh-keyseam:<refId>" -w`
  - **Windows Credential Manager**: Store under target `dsh-keyseam:<refId>` (note: Windows caps each entry at 2,560 bytes; for 4 KB+ certs/JSON tokens, use the programmatic chunking API or `env-readonly` rather than pasting manually in the GUI).

### 3. Add profile config & verify in 5 seconds

```yaml
- insert:
    - id: perrylink-secret-seam
      name: 'dsh-keyseam'
      config:
        enabled: true
        defaultProvider: os-keyring
        windowsChunkBytes: 2048
        allowEnvFallback: true
        strictHostBinding: true
```

After restarting your profile, ask DSH to run `secret_check_health` (checks OS Keyring / 1Password CLI / Bitwarden CLI / `env-readonly`) and `secret_list_refs` (lists registered handles with zero plaintext).

## Core Capabilities

- **Zero-plaintext LLM isolation**: Exposes only two read-only metadata tools (`secret_list_refs`, `secret_check_health`); `SecretLease` instances serialize as `[REDACTED:secretRef]` across `toJSON()`, `toString()`, and `util.inspect`, and scrub plaintext from callback stack traces.
- **Host & plugin bidirectional binding**: `acquireLease` validates `callerPluginId`, `targetHost`, and `purpose`, blocking SSRF-based credential redirection across plugins or domains.
- **Windows Credential Manager chunking**: Automatically splits credentials larger than 2,048 bytes (such as 4 KB+ TLS certificates or JSON OAuth tokens) to fit within the 2,560-byte Windows Credential Manager ceiling and reassembles them losslessly.
- **Dynamic redaction sync**: Supports registering live sensitive-value fingerprints with `dsh-mask` for outbound leak prevention.

## How It Works

Downstream connector plugins request a `SecretLease` from `ctx.perrylinkSecret.acquireLease({ refId, callerPluginId, targetHost, purpose })`. `dsh-keyseam` verifies the caller and destination host binding, resolves the secret from the configured backend (reassembling Windows Credential Manager chunks when applicable), injects the value strictly inside the host-side callback, and redacts any serialization or exception output.

## Commands, Tools & UI

| Tool | Access | Purpose |
|---|---|---|
| `secret_list_refs` | Read-only | List registered secret handles (`refId`, provider, allowed hosts, expiration) with zero plaintext |
| `secret_check_health` | Read-only | Check availability of OS Keyring, 1Password CLI, Bitwarden CLI, and `env-readonly` backends |

## Configuration

Configurable options include `enabled` (`true`), `defaultProvider` (`os-keyring`), `windowsChunkBytes` (`2048`), `allowEnvFallback` (`true`), and `strictHostBinding` (`true`). See [docs/configuration.md](docs/configuration.md) for the complete schema.

## Security Boundaries, Permissions & Known Limitations

- **Zero network access & zero native builds**: Runs completely locally with zero runtime dependencies and zero `postinstall` native compilation.
- **Host-only secret resolution**: Plaintext values are never returned by any tool or printed to logs; models only see handle metadata (`refId`, provider, allowed hosts, expiration).
- **Strict host/plugin binding**: With `strictHostBinding: true`, a credential bound to one connector or host cannot be leased by another plugin or redirected to an unauthorized domain.
- **Not a GUI password vault**: Provides a programmatic credential seam for DSH plugins rather than a standalone desktop password manager UI.

## Compatibility

- **DeepSeek Harness**: `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Peer dependencies**: `@deepseek-ai/cordis ^4.2.1 || ~4.2.2-alpha.3`, `@deepseek-ai/dsh-tools >=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`
- **Runtime dependencies**: None (zero dependencies)

## Extensions & Advanced Usage

- **Pair with `dsh-mask`**: Register dynamic secret fingerprints so accidental echoes in tool outputs are automatically redacted before entering model context.
- **Multi-connector shared foundation**: Install once and share across `dsh-cal`, `dsh-mailgate`, `dsh-forge-git`, `dsh-pkm`, and `dsh-sqlbox`.

## FAQ

**Can the LLM ever read a raw password or API key from `dsh-keyseam`?**
No. Both model-facing tools (`secret_list_refs`, `secret_check_health`) return only handle metadata, and `SecretLease` objects always redact themselves to `[REDACTED:secretRef]`.

**Why does `dsh-keyseam` chunk secrets at 2,048 bytes on Windows?**
Windows Credential Manager caps individual credential blobs at 2,560 bytes; 2,048-byte chunking lets 4 KB+ certificates and JSON tokens store and reassemble cleanly without native binaries.

**Does `dsh-keyseam` require native C++ compilation during install?**
No. It ships zero runtime dependencies and zero `postinstall` scripts.

## Ecosystem & Interoperability

`dsh-keyseam` (`perrylink-secret-seam`) is the core Wave 1 credential foundation powering `dsh-cal`, `dsh-mailgate`, `dsh-forge-git`, `dsh-pkm`, and `dsh-mask`. Browse the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run check
```

Licensed under the [Apache-2.0](LICENSE) license.

<!-- automd:footer -->
<!-- /automd:footer -->
