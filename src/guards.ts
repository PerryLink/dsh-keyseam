import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import { SecretSeamError } from './contracts.js'

const WINDOWS_CRED_MAX_BLOB_BYTES = 2560
export const SAFE_WINDOWS_CHUNK_BYTES = 2048
export const MAX_SUMMARY_BYTES = 8 * 1024

export function normalizeHost(raw: string): string {
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) {
    throw new SecretSeamError('E_SECRET_INVALID_HOST', 'targetHost must be non-empty')
  }
  if (trimmed.includes('://')) {
    const parsed = new URL(trimmed)
    return parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  }
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']')
    if (end > 0) return trimmed.slice(1, end)
  }
  if (isIP(trimmed) === 6) return trimmed
  const colon = trimmed.indexOf(':')
  return colon >= 0 ? trimmed.slice(0, colon) : trimmed
}

export function isBlockedInternalHost(host: string): boolean {
  const h = normalizeHost(host)
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0') return true
  if (h === '169.254.169.254' || h === 'metadata.google.internal') return true
  const mappedMatch = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(h)
  const ipv4 = mappedMatch ? mappedMatch[1] : isIP(h) === 4 ? h : undefined
  if (ipv4) {
    const parts = ipv4.split('.').map(Number)
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true
    if (parts[0] === 169 && parts[1] === 254) return true
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true
    if (parts[0] === 192 && parts[1] === 168) return true
  }
  if (isIP(h) === 6 && (h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80'))) {
    return true
  }
  return false
}

export function hostMatchesPattern(targetHost: string, pattern: string): boolean {
  const host = normalizeHost(targetHost)
  const pat = pattern.trim().toLowerCase()
  if (!pat || pat === '*') return false
  if (pat.startsWith('*.')) {
    const suffix = pat.slice(1)
    return host.endsWith(suffix) && host.length > suffix.length
  }
  return host === normalizeHost(pat)
}

export function assertPluginAndHostAllowed(
  refId: string,
  callerPluginId: string,
  targetHost: string,
  allowedPlugins: readonly string[],
  allowedHosts: readonly string[],
  strictHostBinding = true,
): void {
  if (!callerPluginId || !allowedPlugins.includes(callerPluginId)) {
    throw new SecretSeamError(
      'E_SECRET_PLUGIN_DENIED',
      `Caller plugin "${callerPluginId}" is not authorized for secretRef "${refId}"`,
    )
  }
  if (strictHostBinding) {
    const hostOk = allowedHosts.some((p) => hostMatchesPattern(targetHost, p))
    if (!hostOk) {
      throw new SecretSeamError(
        'E_SECRET_HOST_MISMATCH',
        `Target host "${normalizeHost(targetHost)}" is not bound to secretRef "${refId}"`,
      )
    }
  }
}

export function chunkSecretForWindows(
  secretValue: string,
  chunkBytes: number = SAFE_WINDOWS_CHUNK_BYTES,
): string[] {
  const effectiveMax = Math.min(Math.max(256, chunkBytes), WINDOWS_CRED_MAX_BLOB_BYTES - 128)
  const buf = Buffer.from(secretValue, 'utf8')
  if (buf.byteLength <= effectiveMax) return [buf.toString('base64')]
  const chunks: string[] = []
  for (let offset = 0; offset < buf.byteLength; offset += effectiveMax) {
    chunks.push(buf.subarray(offset, offset + effectiveMax).toString('base64'))
  }
  return chunks
}

export function reassembleWindowsChunks(chunks: readonly string[]): string {
  const buffers = chunks.map((chunk) => Buffer.from(chunk, 'base64'))
  return Buffer.concat(buffers).toString('utf8')
}

export function redactText(text: string, secrets: readonly string[]): string {
  let out = text
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      out = out.split(secret).join('[REDACTED:secretRef]')
    }
  }
  return out
}

export function secretFingerprint(secretValue: string): string {
  return createHash('sha256').update(secretValue, 'utf8').digest('hex').slice(0, 16)
}

export function enforceSummaryBudget(payload: string): string {
  if (Buffer.byteLength(payload, 'utf8') <= MAX_SUMMARY_BYTES) return payload
  const buf = Buffer.from(payload, 'utf8').subarray(0, MAX_SUMMARY_BYTES - 64)
  return `${buf.toString('utf8')}\n...[truncated to <=8 KB budget]`
}
