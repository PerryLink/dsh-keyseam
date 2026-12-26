import test from 'node:test'
import assert from 'node:assert/strict'
import { HostSecretVault } from '../lib/core.js'
import { createTools } from '../lib/index.js'

test('secret_list_refs returns structured setupHint when no secret refs are registered', async () => {
  const vault = new HostSecretVault()
  const tools = createTools(vault) as unknown as Array<{
    name: string
    execute: (args: Record<string, unknown>) => Promise<any>
  }>
  const listTool = tools.find((t) => t.name === 'secret_list_refs')
  assert.ok(listTool, 'secret_list_refs should be registered')

  const result = await listTool.execute({})
  assert.equal(result.count, 0)
  assert.deepEqual(result.refs, [])
  assert.equal(result.setupHint?.code, 'E_SECRET_NO_REFS')
  assert.match(result.setupHint?.nextAction ?? '', /os-keyring|env-readonly/)
})
