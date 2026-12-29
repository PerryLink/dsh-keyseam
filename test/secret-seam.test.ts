import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from 'node:util'
import { HostSecretVault } from '../lib/core.js'
import { chunkSecretForWindows, isBlockedInternalHost, reassembleWindowsChunks } from '../lib/guards.js'
import { apply, createTools } from '../lib/index.js'

test('secret_list_refs returns metadata only without plaintext', async () => {
  const vault = new HostSecretVault()
  const secretValue = 'super-secret-api-token-998877'
  vault.putSecret({
    refId: 'pg-prod-ro',
    provider: 'os-keyring',
    allowedHosts: ['db.corp.example'],
    allowedPlugins: ['dsh-sqlbox'],
    value: secretValue,
  })

  const refs = await vault.listRefs('dsh-sqlbox')
  assert.equal(refs.length, 1)
  assert.equal(refs[0].refId, 'pg-prod-ro')
  assert.ok(!JSON.stringify(refs).includes(secretValue))
})

test('authorized plugin acquires lease with host binding and never leaks plaintext via JSON or error stack', async () => {
  const vault = new HostSecretVault()
  const secretValue = ['glpat', 'SensitiveToken123456'].join('-')
  vault.putSecret({
    refId: 'gitlab-corp',
    provider: 'os-keyring',
    allowedHosts: ['*.corp.example'],
    allowedPlugins: ['dsh-forge-git'],
    value: secretValue,
  })

  const lease = await vault.acquireLease({
    refId: 'gitlab-corp',
    callerPluginId: 'dsh-forge-git',
    targetHost: 'git.corp.example',
    purpose: 'fetch-mr-diff',
  })

  assert.equal(JSON.stringify(lease), '"[REDACTED:secretRef]"')
  assert.equal(String(lease), '[REDACTED:secretRef]')
  assert.ok(!inspect(lease).includes(secretValue))

  const len = await lease.use(async (plain) => plain.length)
  assert.equal(len, secretValue.length)

  await assert.rejects(
    () => lease.use(async (plain) => { throw new Error(`Auth failed with ${plain}`) }),
    (err: Error) => {
      assert.ok(!err.message.includes(secretValue), 'Error message must not leak plaintext secret')
      assert.ok(err.message.includes('[REDACTED:secretRef]'))
      return true
    },
  )
})

test('unauthorized plugin or mismatched host is rejected (fail-closed)', async () => {
  const vault = new HostSecretVault()
  vault.putSecret({
    refId: 'mail-imap',
    provider: 'os-keyring',
    allowedHosts: ['imap.corp.example'],
    allowedPlugins: ['dsh-mailgate'],
    value: 'mail-pass-12345',
  })

  await assert.rejects(
    () => vault.acquireLease({
      refId: 'mail-imap',
      callerPluginId: 'untrusted-plugin',
      targetHost: 'imap.corp.example',
      purpose: 'steal',
    }),
    /E_SECRET_PLUGIN_DENIED/,
  )

  await assert.rejects(
    () => vault.acquireLease({
      refId: 'mail-imap',
      callerPluginId: 'dsh-mailgate',
      targetHost: 'evil.attacker.test',
      purpose: 'ssrf-exfil',
    }),
    /E_SECRET_HOST_MISMATCH/,
  )
})

test('4KB certificate chunks cleanly under Windows Credential Manager 2,560-byte limit', () => {
  const cert4k = '-----BEGIN CERTIFICATE-----\n' + 'A'.repeat(4096) + '\n-----END CERTIFICATE-----'
  const chunks = chunkSecretForWindows(cert4k, 2048)
  assert.ok(chunks.length >= 2)
  for (const c of chunks) {
    assert.ok(Buffer.byteLength(c, 'utf8') > 0)
  }
  assert.equal(reassembleWindowsChunks(chunks), cert4k)
})

test('SSRF internal host detection blocks 169.254.169.254 and IPv4-mapped IPv6', () => {
  assert.equal(isBlockedInternalHost('169.254.169.254'), true)
  assert.equal(isBlockedInternalHost('[::ffff:127.0.0.1]'), true)
  assert.equal(isBlockedInternalHost('127.0.0.1'), true)
  assert.equal(isBlockedInternalHost('api.github.com'), false)
})

test('plugin apply registers exactly 2 tools and provides perrylinkSecret service', async () => {
  const registered: Array<{ name: string }> = []
  let providedName = ''
  await apply({
    get: () => undefined,
    tools: { register: (t: { name: string }) => registered.push(t) },
    provide: (n: string) => { providedName = n },
  } as never)
  assert.equal(providedName, 'perrylinkSecret')
  assert.deepEqual(registered.map((t) => t.name), ['secret_list_refs', 'secret_check_health'])
  assert.equal(createTools(new HostSecretVault()).length, 2)
})
