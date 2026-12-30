import { inspect } from 'node:util'
import {
  DEFAULT_SECRET_SEAM_CONFIG,
  SecretSeamError,
  type AcquireLeaseParams,
  type HydrateSecretParams,
  type HydrateSecretResult,
  type NativeCredentialBridgeEntry,
  type PerrylinkSecretService,
  type ProviderHealth,
  type SecretLease,
  type SecretProviderKind,
  type SecretRefMeta,
  type SecretSeamConfig,
} from './contracts.js'
import {
  assertPluginAndHostAllowed,
  chunkSecretForWindows,
  reassembleWindowsChunks,
  redactText,
  secretFingerprint,
} from './guards.js'

export interface SecretRecordInput {
  refId: string
  provider: SecretProviderKind
  allowedHosts: readonly string[]
  allowedPlugins: readonly string[]
  value: string
  expiresAt?: string
  updatedAt?: string
}

interface StoredSecretRecord {
  meta: SecretRefMeta
  chunks: string[]
}

export class HostSecretVault implements PerrylinkSecretService {
  readonly #records = new Map<string, StoredSecretRecord>()
  readonly #config: SecretSeamConfig
  readonly #maskFingerprints = new Set<string>()
  readonly #onRegisterMask?: (fingerprint: string) => void

  constructor(
    config: Partial<SecretSeamConfig> = {},
    options: { onRegisterMask?: (fingerprint: string) => void } = {},
  ) {
    this.#config = { ...DEFAULT_SECRET_SEAM_CONFIG, ...config }
    this.#onRegisterMask = options.onRegisterMask
  }

  /** Host-side registration; stores secret in Windows-safe base64 chunks. */
  putSecret(input: SecretRecordInput): SecretRefMeta {
    const chunks = chunkSecretForWindows(input.value, this.#config.windowsChunkBytes)
    const meta: SecretRefMeta = {
      refId: input.refId,
      provider: input.provider,
      allowedHosts: [...input.allowedHosts],
      allowedPlugins: [...input.allowedPlugins],
      updatedAt: input.updatedAt ?? new Date().toISOString(),
      expiresAt: input.expiresAt,
      chunked: chunks.length > 1,
      chunkCount: chunks.length,
      status: input.expiresAt && Date.parse(input.expiresAt) < Date.now() ? 'expired' : 'active',
    }
    this.#records.set(input.refId, { meta, chunks })
    const fp = secretFingerprint(input.value)
    this.#maskFingerprints.add(fp)
    this.#onRegisterMask?.(fp)
    return { ...meta }
  }

  /** Register an environment-backed readonly secret ref (value read lazily from env). */
  registerEnvRef(
    refId: string,
    envVar: string,
    allowedHosts: readonly string[],
    allowedPlugins: readonly string[],
    env: NodeJS.ProcessEnv = process.env,
  ): SecretRefMeta {
    if (!this.#config.allowEnvFallback) {
      throw new SecretSeamError('E_SECRET_ENV_DISABLED', 'Environment fallback is disabled by config')
    }
    const val = env[envVar]
    if (!val) {
      throw new SecretSeamError('E_SECRET_ENV_MISSING', `Environment variable "${envVar}" is not set`)
    }
    return this.putSecret({
      refId,
      provider: 'env-readonly',
      allowedHosts,
      allowedPlugins,
      value: val,
    })
  }

  async listRefs(callerPluginId: string): Promise<SecretRefMeta[]> {
    const results: SecretRefMeta[] = []
    const now = Date.now()
    for (const { meta } of this.#records.values()) {
      if (callerPluginId === '*' || meta.allowedPlugins.includes(callerPluginId)) {
        const status = meta.expiresAt && Date.parse(meta.expiresAt) < now ? 'expired' : 'active'
        results.push({ ...meta, status })
      }
    }
    return results
  }

  async checkHealth(): Promise<ProviderHealth[]> {
    const platform = process.platform
    return [
      {
        provider: 'os-keyring',
        available: true,
        reason: platform === 'win32'
          ? `Windows Credential Manager ready (chunk limit ${this.#config.windowsChunkBytes}B)`
          : `OS keyring ready on ${platform}`,
        platform,
      },
      {
        provider: '1password-cli',
        available: Boolean(process.env.OP_SERVICE_ACCOUNT_TOKEN),
        reason: process.env.OP_SERVICE_ACCOUNT_TOKEN ? 'OP_SERVICE_ACCOUNT_TOKEN configured' : 'op CLI not configured',
        platform,
      },
      {
        provider: 'bitwarden-cli',
        available: Boolean(process.env.BW_SESSION),
        reason: process.env.BW_SESSION ? 'BW_SESSION configured' : 'bw CLI not configured',
        platform,
      },
      {
        provider: 'env-readonly',
        available: this.#config.allowEnvFallback,
        reason: this.#config.allowEnvFallback ? 'Read-only env binding enabled' : 'Disabled by config',
        platform,
      },
    ]
  }

  async acquireLease(params: AcquireLeaseParams): Promise<SecretLease> {
    if (!params.purpose?.trim()) {
      throw new SecretSeamError('E_SECRET_PURPOSE_REQUIRED', 'purpose is required to acquire a secret lease')
    }
    const record = this.#records.get(params.refId)
    if (!record) {
      throw new SecretSeamError('E_SECRET_NOT_FOUND', `Secret ref "${params.refId}" does not exist`)
    }
    if (record.meta.expiresAt && Date.parse(record.meta.expiresAt) < Date.now()) {
      throw new SecretSeamError('E_SECRET_EXPIRED', `Secret ref "${params.refId}" has expired`)
    }
    assertPluginAndHostAllowed(
      params.refId,
      params.callerPluginId,
      params.targetHost,
      record.meta.allowedPlugins,
      record.meta.allowedHosts,
      this.#config.strictHostBinding,
    )

    const chunks = [...record.chunks]
    const refId = params.refId
    const lease: SecretLease = {
      refId,
      async use<T>(fn: (secretValue: string) => Promise<T> | T): Promise<T> {
        const plain = reassembleWindowsChunks(chunks)
        try {
          return await fn(plain)
        } catch (err) {
          const msg = err instanceof Error ? redactText(err.message, [plain]) : '[REDACTED:secretRef]'
          const sanitized = new SecretSeamError('E_SECRET_USE_FAILED', msg)
          throw sanitized
        }
      },
      toJSON(): string {
        return '[REDACTED:secretRef]'
      },
      toString(): string {
        return '[REDACTED:secretRef]'
      },
    }

    Object.defineProperty(lease, inspect.custom, {
      value: () => `[SecretLease ${refId}: REDACTED]`,
      enumerable: false,
    })

    return Object.freeze(lease)
  }

  async hydrateRef(params: HydrateSecretParams): Promise<HydrateSecretResult> {
    if (params.confirmedByUser !== true) {
      throw new SecretSeamError(
        'E_SECRET_CONFIRMATION_REQUIRED',
        'hydrateRef requires explicit confirmedByUser=true',
      )
    }
    if (this.#config.strictHostBinding && params.allowedHosts.length === 0) {
      throw new SecretSeamError(
        'E_SECRET_HOST_BINDING_REQUIRED',
        'strictHostBinding requires at least one allowed host when hydrating a secret ref',
      )
    }
    const meta = this.putSecret({
      refId: params.refId,
      provider: params.provider,
      allowedHosts: params.allowedHosts,
      allowedPlugins: params.allowedPlugins,
      value: params.value,
      expiresAt: params.expiresAt,
    })
    const alias = toNativeCredentialAlias(params.refId)
    return {
      meta,
      nativeCredentialAlias: alias,
      nativeCredentialPlaceholder: `\${credential:${alias}}`,
      zeroPlaintext: true,
    }
  }

  exportNativeCredentialBridgePlan(refs: readonly string[]): NativeCredentialBridgeEntry[] {
    return refs.map((ref) => {
      const alias = toNativeCredentialAlias(ref)
      return {
        keyseamRef: ref,
        keyseamPlaceholder: `\${KEYSEAM_REF:${ref}}`,
        nativeCredentialAlias: alias,
        nativeCredentialPlaceholder: `\${credential:${alias}}`,
      }
    })
  }

  get registeredMaskCount(): number {
    return this.#maskFingerprints.size
  }
}

export function toNativeCredentialAlias(refId: string): string {
  const normalized = refId
    .replace(/^keyseam:\/\//i, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase()
    .slice(0, 64)
  return normalized.length > 0 ? normalized : 'KEYSEAM_CREDENTIAL'
}
