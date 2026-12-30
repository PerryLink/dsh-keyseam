import test from 'node:test'
import assert from 'node:assert/strict'
import { HostSecretVault, SecretSeamError, toNativeCredentialAlias } from '../lib/index.js'

test('Wave 2.4: HostSecretVault.hydrateRef enforces user confirmation and strict host binding with zero plaintext return', async () => {
  const vault = new HostSecretVault({ strictHostBinding: true })
  const secretValue = 'sk-supersecretkeyvalue1234567890'

  await assert.rejects(
    () =>
      vault.hydrateRef({
        refId: 'keyseam://migrated/mig_1/openai_1',
        provider: 'os-keyring',
        allowedHosts: ['api.deepseek.com'],
        allowedPlugins: ['dsh-desk-migrate'],
        value: secretValue,
        confirmedByUser: false,
      }),
    (err: unknown) => err instanceof SecretSeamError && err.code === 'E_SECRET_CONFIRMATION_REQUIRED',
  )

  await assert.rejects(
    () =>
      vault.hydrateRef({
        refId: 'keyseam://migrated/mig_1/openai_1',
        provider: 'os-keyring',
        allowedHosts: [],
        allowedPlugins: ['dsh-desk-migrate'],
        value: secretValue,
        confirmedByUser: true,
      }),
    (err: unknown) => err instanceof SecretSeamError && err.code === 'E_SECRET_HOST_BINDING_REQUIRED',
  )

  const res = await vault.hydrateRef({
    refId: 'keyseam://migrated/mig_1/openai_1',
    provider: 'os-keyring',
    allowedHosts: ['api.deepseek.com'],
    allowedPlugins: ['dsh-desk-migrate'],
    value: secretValue,
    confirmedByUser: true,
  })

  assert.equal(res.zeroPlaintext, true)
  assert.equal(res.nativeCredentialAlias, 'MIGRATED_MIG_1_OPENAI_1')
  assert.equal(res.nativeCredentialPlaceholder, '${credential:MIGRATED_MIG_1_OPENAI_1}')
  assert.equal(JSON.stringify(res).includes(secretValue), false)

  // Lease resolves cleanly in host memory
  const lease = await vault.acquireLease({
    refId: 'keyseam://migrated/mig_1/openai_1',
    callerPluginId: 'dsh-desk-migrate',
    targetHost: 'api.deepseek.com',
    purpose: 'verify hydrated ref',
  })
  const observedLen = await lease.use((plain) => plain.length)
  assert.equal(observedLen, secretValue.length)
})

test('Wave 2.5: exportNativeCredentialBridgePlan maps keyseam refs to DSH native credential placeholders', () => {
  const vault = new HostSecretVault()
  const plan = vault.exportNativeCredentialBridgePlan([
    'keyseam://migrated/mig_a1b2/github_pat_1',
  ])
  assert.equal(plan.length, 1)
  assert.equal(plan[0].keyseamPlaceholder, '${KEYSEAM_REF:keyseam://migrated/mig_a1b2/github_pat_1}')
  assert.equal(plan[0].nativeCredentialAlias, toNativeCredentialAlias('keyseam://migrated/mig_a1b2/github_pat_1'))
  assert.equal(plan[0].nativeCredentialPlaceholder, '${credential:MIGRATED_MIG_A1B2_GITHUB_PAT_1}')
})
