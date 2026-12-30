export type SecretProviderKind =
  | 'os-keyring'
  | '1password-cli'
  | 'bitwarden-cli'
  | 'env-readonly'

export interface SecretRefMeta {
  refId: string
  provider: SecretProviderKind
  allowedHosts: readonly string[]
  allowedPlugins: readonly string[]
  updatedAt: string
  expiresAt?: string
  chunked?: boolean
  chunkCount?: number
  status?: 'active' | 'expired'
}

export interface SecretLease {
  readonly refId: string
  /** Host-side only: resolves secret inside callback and never serializes plaintext. */
  use<T>(fn: (secretValue: string) => Promise<T> | T): Promise<T>
  toJSON(): string
  toString(): string
}

export interface AcquireLeaseParams {
  refId: string
  callerPluginId: string
  targetHost: string
  purpose: string
}

export interface ProviderHealth {
  provider: SecretProviderKind
  available: boolean
  reason?: string
  platform: NodeJS.Platform
}

export interface HydrateSecretParams {
  refId: string
  provider: SecretProviderKind
  allowedHosts: readonly string[]
  allowedPlugins: readonly string[]
  /** Host-side only: supplied interactively by the user; never serialized or returned. */
  value: string
  /** Explicit user confirmation gate required before writing a migrated ref. */
  confirmedByUser: boolean
  expiresAt?: string
}

export interface HydrateSecretResult {
  meta: SecretRefMeta
  nativeCredentialAlias: string
  nativeCredentialPlaceholder: string
  zeroPlaintext: true
}

export interface NativeCredentialBridgeEntry {
  keyseamRef: string
  keyseamPlaceholder: string
  nativeCredentialAlias: string
  nativeCredentialPlaceholder: string
}

export interface PerrylinkSecretService {
  listRefs(callerPluginId: string): Promise<SecretRefMeta[]>
  checkHealth(): Promise<ProviderHealth[]>
  acquireLease(params: AcquireLeaseParams): Promise<SecretLease>
  registerMaskFingerprint?: (fingerprint: string) => void
  hydrateRef?(params: HydrateSecretParams): Promise<HydrateSecretResult>
  exportNativeCredentialBridgePlan?(refs: readonly string[]): NativeCredentialBridgeEntry[]
}

export interface SecretSeamConfig {
  enabled: boolean
  defaultProvider: SecretProviderKind
  windowsChunkBytes: number
  allowEnvFallback: boolean
  strictHostBinding: boolean
}

export const DEFAULT_SECRET_SEAM_CONFIG: SecretSeamConfig = {
  enabled: true,
  defaultProvider: 'os-keyring',
  windowsChunkBytes: 2048,
  allowEnvFallback: true,
  strictHostBinding: true,
}

export class SecretSeamError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(`${code}: ${message}`)
    this.name = 'SecretSeamError'
    this.code = code
  }
}
