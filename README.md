<div align="center">

# dsh-keyseam

**DSH 宿主侧零明文凭证注入底座：双向宿主/插件绑定、Windows 凭据库无损分片、零外部依赖**

> 适用于 Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · 服务名 `perrylinkSecret`

**简体中文** · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 核心亮点

- **零明文 `SecretLease` 句柄**：所有凭证仅以受限租约句柄形式在宿主侧传递；`toJSON()`、`toString()` 与 `util.inspect` 恒定返回 `[REDACTED:secretRef]`，并自动清洗错误堆栈中的明文片段。
- **双向宿主/插件绑定校验**：调用 `acquireLease` 时强制校验 `callerPluginId`、`targetHost` 与 `purpose`，杜绝凭证被跨插件或跨目标主机越权复用。
- **突破 Windows 凭据管理器 2,560 字节上限**：默认按 `2048` 字节无损分片存储与重组，完整承载 4 KB 以上证书与长 JSON 凭证。
- **零依赖、零出站、零 `postinstall`**：支持 `os-keyring`、1Password CLI、Bitwarden CLI 与 `env-readonly` 多后端，并向 `dsh-mask` 提供动态脱敏指纹。

## 快速开始

在目标 DSH Profile 中安装插件：

```bash
dsh plugin --profile <name> add dsh-keyseam
```

安装完成后，可通过 `secret_check_health` 巡检当前密钥后端状态，或调用 `secret_list_refs` 查看已登记的凭证引用元数据（仅返回引用信息，绝不输出明文）。

## 内置只读工具

| 工具名 | 说明 |
| --- | --- |
| `secret_list_refs` | 列出已登记的凭证引用名称、后端类型及绑定元数据，绝不返回明文。 |
| `secret_check_health` | 检查默认密钥后端与 Windows 分片能力是否就绪，返回结构化健康报告。 |

## 配置说明

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | 是否启用 `dsh-keyseam` 插件。 |
| `defaultProvider` | `string` | `os-keyring` | 默认凭证后端（如 `os-keyring`、`env-readonly` 或 CLI 适配器）。 |
| `windowsChunkBytes` | `number` | `2048` | Windows 凭据管理器单分片字节上限，用于绕过 2,560 字节限制。 |
| `allowEnvFallback` | `boolean` | `true` | 当主后端未命中时，是否允许回退读取只读环境变量。 |
| `strictHostBinding` | `boolean` | `true` | 是否强制开启 `callerPluginId` / `targetHost` / `purpose` 绑定校验。 |

完整配置与后端适配说明请参阅 [docs/configuration.md](docs/configuration.md)。

## 生态协同与安全边界

- **Cordis 服务导出**：通过 `ctx.provide('perrylinkSecret', service)` 向同工作区插件提供受控租约能力，同时向 `dsh-mask` 暴露动态脱敏指纹。
- **双轨凭证分工**：PerryLink 连接器（如 `dsh-sqlbox`）统一通过 `dsh-keyseam` 注入凭证；`dsh-mcp-panel` 则遵循 DSH 原生 `${credential:REF}` 机制，两者职责互不冲突。

## 开发校验与许可证

```bash
pnpm run check
```

该命令串联执行类型检查、构建、单元测试、`G1–G8` 质量门禁与 11 语 README 同步检查。市场页见 [docs/MARKET-zh.md](docs/MARKET-zh.md)，许可协议见 [LICENSE](LICENSE)。
