import { defineTool as baseDefineTool, type InferArgs, type ParameterSchemaSpec, type ToolDefinition, type ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import {
  DEFAULT_SECRET_SEAM_CONFIG,
  type PerrylinkSecretService,
  type SecretSeamConfig,
} from './contracts.js'
import { HostSecretVault } from './core.js'
import { enforceSummaryBudget } from './guards.js'
import { formatSetupHintText, toStructuredSetupHint, type SetupHintPayload } from './internal/setup-hint.js'

export * from './contracts.js'
export * from './core.js'
export * from './guards.js'

export const name = 'dsh-keyseam'
export const inject = ['tools'] as const

type TextBlock = { type: 'text'; text: string }

function defineTool<S extends ParameterSchemaSpec, R>(options: {
  name: string
  description: string
  parameters: S
  output: { schema: ValueSchemaSpec; render: (args: InferArgs<S>, value: any) => TextBlock[] }
  isConcurrencySafe?: (args: InferArgs<S>) => boolean
  execute: (args: InferArgs<S>, exec?: any) => Promise<R>
}): ToolDefinition {
  return baseDefineTool(options as never)
}

export interface SecretSeamContext extends Context {
  dshMask?: { registerFingerprint?: (fp: string) => void }
}

const text = (value: string) => [{ type: 'text' as const, text: enforceSummaryBudget(value) }]

const SECRET_REF_META_SCHEMA: ValueSchemaSpec = {
  type: 'object',
  additionalProperties: false,
  properties: {
    refId: { type: 'string' },
    provider: { type: 'string' },
    allowedHosts: { type: 'array', items: { type: 'string' } },
    allowedPlugins: { type: 'array', items: { type: 'string' } },
    updatedAt: { type: 'string' },
    expiresAt: { type: 'string' },
    chunked: { type: 'boolean' },
    chunkCount: { type: 'number' },
    status: { type: 'string' },
  },
}

const PROVIDER_HEALTH_SCHEMA: ValueSchemaSpec = {
  type: 'object',
  additionalProperties: false,
  properties: {
    provider: { type: 'string' },
    available: { type: 'boolean' },
    reason: { type: 'string' },
    platform: { type: 'string' },
  },
}

const SETUP_HINT_SCHEMA: ValueSchemaSpec = {
  type: 'object',
  additionalProperties: false,
  properties: {
    code: { type: 'string', required: true },
    summary: { type: 'string', required: true },
    nextAction: { type: 'string', required: true },
    yamlSnippet: { type: 'string' },
    docUrl: { type: 'string' },
  },
}

export function createTools(vault: PerrylinkSecretService) {
  const listRefs = defineTool({
    name: 'secret_list_refs',
    description:
      'List available secret reference metadata (refId, provider, allowedHosts, allowedPlugins, status). Never returns plaintext secrets.',
    parameters: {
      callerPluginId: { type: 'string' },
    },
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          count: { type: 'number', required: true },
          refs: { type: 'array', required: true, items: SECRET_REF_META_SCHEMA },
          setupHint: SETUP_HINT_SCHEMA,
        },
      },
      render: (_args, value: { count: number; setupHint?: SetupHintPayload }) =>
        value.setupHint
          ? text(formatSetupHintText(value.setupHint))
          : text(`Found ${value.count} secret reference(s) (metadata only; zero plaintext).`),
    },
    async execute(args) {
      const refs = await vault.listRefs(args.callerPluginId || '*')
      if (refs.length === 0) {
        return {
          count: 0,
          refs,
          setupHint: toStructuredSetupHint({
            code: 'E_SECRET_NO_REFS',
            summary: '尚未注册任何密钥引用（secret refs 为空）',
            nextAction: '先通过宿主环境注册只读环境变量引用（env-readonly）或系统钥匙串（os-keyring），并绑定 allowedHosts 与 allowedPlugins',
            yamlSnippet: 'dsh-keyseam:\n  enabled: true\n  allowEnvFallback: true\n  strictHostBinding: true',
          }),
        }
      }
      return { count: refs.length, refs }
    },
  })

  const checkHealth = defineTool({
    name: 'secret_check_health',
    description:
      'Check availability of host credential providers (OS keyring, 1Password CLI, Bitwarden CLI, env-readonly) without reading any secret values.',
    parameters: {},
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          providers: { type: 'array', required: true, items: PROVIDER_HEALTH_SCHEMA },
        },
      },
      render: (_args, value: { providers: Array<{ provider: string; available: boolean }> }) =>
        text(value.providers.map((p) => `${p.provider}: ${p.available ? 'ok' : 'unavailable'}`).join('; ')),
    },
    async execute() {
      const providers = await vault.checkHealth()
      return { providers }
    },
  })

  return [listRefs, checkHealth]
}

export async function apply(
  ctx: SecretSeamContext,
  rawConfig: Partial<SecretSeamConfig> = {},
): Promise<void> {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted) return
  const config: SecretSeamConfig = { ...DEFAULT_SECRET_SEAM_CONFIG, ...rawConfig }
  const vault = new HostSecretVault(config, {
    onRegisterMask: (fp) => ctx.get('dshMask')?.registerFingerprint?.(fp),
  })

  if (!config.enabled) return

  ctx.provide?.('perrylinkSecret', vault)

  const registerAll = (): Array<() => void> => {
    const disposers: Array<() => void> = []
    for (const tool of createTools(vault)) {
      const dispose = ctx.tools.register(tool)
      if (typeof dispose === 'function') disposers.push(dispose)
    }
    return disposers
  }

  if (typeof ctx.effect === 'function') {
    ctx.effect(() => {
      const disposers = registerAll()
      return () => {
        for (let i = disposers.length - 1; i >= 0; i--) disposers[i]?.()
      }
    }, 'dsh-keyseam.tools')
  } else {
    registerAll()
  }

}
