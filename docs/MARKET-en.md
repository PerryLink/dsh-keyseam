# Secret Seam (dsh-keyseam)

`dsh-keyseam` is a **host-side zero-plaintext credential resolution and handle injection layer** for Digital Staff Hub (DSH), exposed via the Cordis service `perrylinkSecret`. It isolates secret storage from downstream plugins so passwords, API tokens, and certificates stay strictly inside the host boundary and never enter model context, tool output, or error stack traces.

## Key Capabilities

- **Zero-Plaintext `SecretLease` Handles**: Consumers receive scoped lease handles whose `toJSON()`, `toString()`, and `util.inspect` always serialize to `[REDACTED:secretRef]`, while error stacks are automatically scrubbed of plaintext.
- **Bidirectional Caller & Host Binding**: `acquireLease` enforces strict `callerPluginId`, `targetHost`, and `purpose` binding to prevent cross-plugin or cross-host credential replay.
- **Windows Credential Manager Chunking**: Built-in lossless 2,048-byte chunking bypasses the 2,560-byte Windows Credential Manager limit, supporting 4 KB+ certificates and large JSON tokens.
- **Multi-Backend & Redaction Synergy**: Supports `os-keyring`, 1Password CLI, Bitwarden CLI, and `env-readonly` with zero runtime dependencies, zero network egress, zero `postinstall` scripts, and dynamic redaction fingerprints for `dsh-mask`.
- **Clear Dual-Credential Boundary**: PerryLink connectors (such as `dsh-sqlbox`) resolve secrets via `dsh-keyseam`, while `dsh-mcp-panel` uses DSH native `${credential:REF}`.

## Ideal For

- Teams running SQL, API, or automation plugins that require host-side secret injection without exposing plaintext to LLMs.
- Windows desktop DSH users storing long certificates or JSON service-account credentials in the OS keyring.
- Security-conscious workspaces enforcing zero `postinstall` and zero unexpected network egress.

## Quick Install

```bash
dsh plugin --profile <name> add dsh-keyseam
```

After installation, run `secret_list_refs` to inspect registered secret references or `secret_check_health` to verify backend readiness.
