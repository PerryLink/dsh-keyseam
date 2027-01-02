<div align="center">

# dsh-keyseam

**Camada host-side de injeção de credenciais sem texto simples para DSH: vínculo bidirecional, fragmentação no Windows e zero dependências**

> Desenvolvido para Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · Serviço `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · **Português** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Destaques

- **Handles `SecretLease` sem texto simples**: segredos permanecem no host como concessões limitadas; `toJSON()`, `toString()` e `util.inspect` sempre retornam `[REDACTED:secretRef]`, removendo texto simples de pilhas de erro.
- **Vínculo bidirecional de chamador e host**: `acquireLease` valida `callerPluginId`, `targetHost` e `purpose` para impedir reutilização entre plugins ou destinos.
- **Supera o limite de 2,560 bytes do Windows Credential Manager**: fragmentação sem perdas de `2048` bytes suporta certificados acima de 4 KB e tokens JSON extensos.
- **Zero dependências, zero tráfego de saída, zero `postinstall`**: compatível com `os-keyring`, 1Password CLI, Bitwarden CLI e `env-readonly`, fornecendo impressões dinâmicas de mascaramento ao `dsh-mask`.

## Início rápido

Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

Execute `secret_check_health` para verificar o provedor de segredos ou `secret_list_refs` para consultar metadados das referências cadastradas sem expor texto simples.

## Ferramentas somente leitura

| Ferramenta | Finalidade |
| --- | --- |
| `secret_list_refs` | Lista referências registradas, provedor e metadados de vínculo sem retornar texto simples. |
| `secret_check_health` | Verifica a disponibilidade do provedor padrão e da fragmentação no Windows. |

## Configuração

| Chave | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Ativa ou desativa o plugin `dsh-keyseam`. |
| `defaultProvider` | `string` | `os-keyring` | Provedor padrão de segredos (`os-keyring`, `env-readonly` ou adaptador CLI). |
| `windowsChunkBytes` | `number` | `2048` | Tamanho do bloco em bytes para dividir entradas no Windows Credential Manager (limite de 2,560 bytes). |
| `allowEnvFallback` | `boolean` | `true` | Permite fallback somente leitura para variáveis de ambiente quando o provedor principal não encontra a chave. |
| `strictHostBinding` | `boolean` | `true` | Impõe validação estrita de `callerPluginId`, `targetHost` e `purpose`. |

Consulte [docs/configuration.md](docs/configuration.md) para todas as opções de configuração.

## Ecossistema e fronteira de segurança

- **Serviço Cordis**: registra `ctx.provide('perrylinkSecret', service)` para conectores do workspace e alimenta o `dsh-mask` com impressões dinâmicas de redação.
- **Separação de credenciais**: conectores PerryLink (como `dsh-sqlbox`) utilizam `dsh-keyseam`, enquanto `dsh-mcp-panel` utiliza o padrão nativo `${credential:REF}` do DSH.

## Desenvolvimento e licença

```bash
pnpm run check
```

Executa checagem de tipos, build, testes unitários, portões `G1–G8` e validação de sincronização dos 11 arquivos README. Veja [docs/MARKET-en.md](docs/MARKET-en.md) e [LICENSE](LICENSE).
