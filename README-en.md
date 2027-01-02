<div align="center">

# dsh-keyseam

**Host-side zero-plaintext credential seam for DSH: bidirectional host/plugin binding, lossless Windows keyring chunking, zero runtime deps**

> Built for Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · Service `perrylinkSecret`

[简体中文](README.md) · **English** · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Highlights

- **Zero-Plaintext `SecretLease` Handles**: Secrets stay inside the host boundary as scoped lease handles; `toJSON()`, `toString()`, and `util.inspect` always return `[REDACTED:secretRef]`, and plaintext is stripped from error stacks.
- **Bidirectional Caller & Host Binding**: `acquireLease` enforces `callerPluginId`, `targetHost`, and `purpose` verification to block cross-plugin or cross-host credential replay.
- **Bypass Windows Credential Manager 2,560-Byte Limit**: Lossless `2048`-byte chunking supports 4 KB+ certificates and large JSON tokens natively on Windows.
- **Zero Dependencies, Zero Egress, Zero `postinstall`**: Supports `os-keyring`, 1Password CLI, Bitwarden CLI, and `env-readonly`, and publishes dynamic redaction fingerprints for `dsh-mask`.

## Quick Start

Install the plugin into your DSH profile:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

Run `secret_check_health` to verify backend readiness, or `secret_list_refs` to inspect registered secret reference metadata without exposing plaintext.

## Built-in Read-Only Tools

| Tool | Purpose |
| --- | --- |
| `secret_list_refs` | Lists registered secret references, provider types, and binding metadata without returning plaintext. |
| `secret_check_health` | Checks default provider availability and Windows chunking readiness with structured diagnostics. |

## Configuration

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Enables or disables the `dsh-keyseam` plugin. |
| `defaultProvider` | `string` | `os-keyring` | Default secret backend (`os-keyring`, `env-readonly`, or CLI provider). |
| `windowsChunkBytes` | `number` | `2048` | Chunk size in bytes for lossless Windows Credential Manager splitting (under 2,560-byte cap). |
| `allowEnvFallback` | `boolean` | `true` | Allows read-only environment variable fallback when the primary provider misses. |
| `strictHostBinding` | `boolean` | `true` | Enforces strict `callerPluginId`, `targetHost`, and `purpose` binding validation. |

See [docs/configuration.md](docs/configuration.md) for full provider and binding options.

## Ecosystem & Security Boundary

- **Cordis Service Provision**: Registers `ctx.provide('perrylinkSecret', service)` for downstream connectors and feeds dynamic redaction fingerprints to `dsh-mask`.
- **Dual-Credential Separation**: PerryLink connectors (such as `dsh-sqlbox`) resolve credentials via `dsh-keyseam`, while `dsh-mcp-panel` uses DSH native `${credential:REF}`.

## Development & License

```bash
pnpm run check
```

Runs typecheck, build, unit tests, `G1–G8` quality gates, and 11-language README synchronization checks. See [docs/MARKET-en.md](docs/MARKET-en.md) for the marketplace brief and [LICENSE](LICENSE) for license terms.
