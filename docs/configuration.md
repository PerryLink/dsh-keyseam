# Configuration — dsh-keyseam (`perrylink-secret-seam`)

This document describes the configuration schema and registered tools for `dsh-keyseam` (Cordis Row ID: `perrylink-secret-seam`).

## Profile Configuration (`cordis.patch.yml`)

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

## Parameters

| Key | Type | Default | Description |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Enable or disable the host-side credential injection seam (`ctx.provide('perrylinkSecret', service)`). |
| `defaultProvider` | `string` | `os-keyring` | Default credential backend (`os-keyring`, 1Password CLI, Bitwarden CLI, or `env-readonly`). |
| `windowsChunkBytes` | `number` | `2048` | Chunk size in bytes used to split large credentials (4 KB+ certificates or JSON tokens) within the Windows Credential Manager 2,560-byte entry limit and reassemble them losslessly. |
| `allowEnvFallback` | `boolean` | `true` | Allows read-only fallback to explicitly registered environment-variable secret references when the primary keyring backend is unavailable. |
| `strictHostBinding` | `boolean` | `true` | Enforces bidirectional `callerPluginId`, `targetHost`, and `purpose` verification on every `acquireLease` call to prevent SSRF credential redirection. |

## Registered Tools

| Tool | Access | Purpose |
|---|---|---|
| `secret_list_refs` | Read-only | List registered secret handles (`refId`, provider, allowed hosts, expiration status) with zero plaintext. |
| `secret_check_health` | Read-only | Check availability of OS Keyring, 1Password CLI, Bitwarden CLI, and `env-readonly` backends. |
