# dsh-keyseam

[简体中文](README.md) · [English](README-en.md)

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)


**面向 DeepSeek Harness 的零明文宿主侧凭证注入底座：在宿主内存中解析 `SecretLease` 句柄，支持插件与目标主机双向绑定以及 Windows 凭据管理器 2,560 字节自动分片。**

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（兼容 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 零运行时依赖
<!-- /automd:compat -->

## 简介

`dsh-keyseam`（配置 ID：`perrylink-secret-seam`，服务名：`perrylinkSecret`）为 PerryLink 全家桶连接器（SQL、邮件、日历、GitLab/Gitee、PKM、API、SSH、K8s）提供统一的宿主侧凭证解析与 `SecretLease` 句柄注入服务（`ctx.provide('perrylinkSecret', service)`）。明文凭证严格停留在宿主内存中：`SecretLease` 的 `toJSON()`/`toString()`/`util.inspect` 恒返回 `[REDACTED:secretRef]`，回调异常堆栈自动剥离明文，强制校验 `callerPluginId`/`targetHost`/`purpose` 双向绑定，并针对 Windows 凭据管理器 2,560 字节上限提供 2,048 字节无损分片重组。

## 快速上手

> **双凭证体系先说清楚**：PerryLink 全家桶连接器（`dsh-sqlbox`、`dsh-cal`、`dsh-forge-git`、`dsh-mailgate`、`dsh-api-lab`、`dsh-issues`、`dsh-ops-pilot`）统一走 **`dsh-keyseam`（`perrylinkSecret`）**；而 `dsh-mcp-panel` 走 DSH 原生 `credentials` 服务（`${credential:REF}`），两者互不冲突但不要配错位置。

### 1. 安装插件

```bash
dsh plugin --profile <name> add dsh-keyseam
# 将 <name> 替换为 desktop（桌面端）或 web（命令行/网页端）；桌面端与 CLI 插件列表相互独立
```

### 2. 30 秒录入第一条密钥（二选一）

- **方式 A：10 秒环境变量速通（推荐首次验活）**：
  ```sh
  # macOS / Linux
  export MY_API_TOKEN="你的密钥值"
  # Windows (PowerShell)
  $env:MY_API_TOKEN = "你的密钥值"
  ```
- **方式 B：持久化写入系统钥匙串（`os-keyring`）**：
  - **macOS Keychain**：`security add-generic-password -a "$USER" -s "dsh-keyseam:<refId>" -w`
  - **Windows 凭据管理器**：按目标名 `dsh-keyseam:<refId>` 写入（注意：Windows 图形界面单条上限 2,560 字节，超过 4 KB 的证书或 JSON Token 请走分片 API 或方式 A，切勿在图形界面手工截断粘贴）。

### 3. 配置并 5 秒验活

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

重启对应 profile 后，在对话中让 DSH 运行 `secret_check_health` 检查本地后端（OS Keyring / 1Password CLI / Bitwarden CLI / `env-readonly`）健康状态，再运行 `secret_list_refs` 查看已注册凭证句柄元数据（全程零明文）。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **零明文入模隔离**：仅向模型暴露 2 个只读元数据工具（`secret_list_refs`、`secret_check_health`）；`SecretLease` 在任何序列化或日志打印中恒输出 `[REDACTED:secretRef]`，异常堆栈自动脱敏。
- **插件与主机双向绑定**：`acquireLease` 强制校验 `callerPluginId`、`targetHost` 与 `purpose`，防止 SSRF 借道跨插件窃取凭证。
- **Windows 一等公民分片**：针对 Windows Credential Manager `2,560` 字节上限自动按 `2,048` 字节分片存储与无损重组，完整支持 4 KB+ 证书与 JSON Token。
- **动态脱敏联动**：支持向 `dsh-mask` 注册动态敏感值指纹，联动拦截上下文泄漏。

## 工作原理

下游连接器通过 `ctx.perrylinkSecret.acquireLease({ refId, callerPluginId, targetHost, purpose })` 申请凭证租约。`dsh-keyseam` 校验调用插件与目标主机绑定关系后，从指定后端解析凭证（Windows 大凭证自动分片重组），仅在宿主侧回调内注入真实值，并对序列化输出与错误堆栈执行强制脱敏。

## 命令、工具与界面

| 工具 | 权限属性 | 用途 |
|---|---|---|
| `secret_list_refs` | 只读 | 列出已注册凭证的 `refId`、Provider、允许主机与过期状态（零明文） |
| `secret_check_health` | 只读 | 检查 OS Keyring / 1Password CLI / Bitwarden CLI / `env-readonly` 可用状态 |

## 配置

支持 `enabled`（`true`）、`defaultProvider`（`os-keyring`）、`windowsChunkBytes`（`2048`）、`allowEnvFallback`（`true`）与 `strictHostBinding`（`true`）。完整配置说明见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **零网络、零原生编译**：纯本地运行，零运行时依赖，不执行任何 `postinstall` 原生构建。
- **宿主侧严格隔离**：任何工具与日志均不返回明文密码，模型仅可见句柄元数据（`refId`、Provider、允许主机与过期状态）。
- **主机与插件强绑定**：启用 `strictHostBinding: true` 时，绑定至特定插件或主机的凭证不可被其他插件或域名借用。
- **定位边界**：作为 DSH 插件的宿主侧凭证注入底座，不提供独立图形化密码管理器界面。

## 兼容性

- **DeepSeek Harness**：`>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`（兼容 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **对等依赖**：`@deepseek-ai/cordis ^4.3.0`、`@deepseek-ai/dsh-tools >=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`
- **运行时依赖**：无（零依赖）

## 扩展与进阶

- **联动 `dsh-mask`**：向脱敏插件注册动态敏感值指纹，在工具输出进入上下文前实时拦截意外回显。
- **全家桶统一认证底座**：一次安装即可为 `dsh-cal`、`dsh-mailgate`、`dsh-forge-git`、`dsh-pkm`、`dsh-sqlbox` 等连接器提供统一零明文认证。

## FAQ

**大模型能通过工具读到明文密码或 API Key 吗？**
不能。`secret_list_refs` 与 `secret_check_health` 仅返回元数据，`SecretLease` 任何序列化操作恒返回 `[REDACTED:secretRef]`。

**为什么在 Windows 上默认按 2,048 字节分片？**
Windows 凭据管理器单条凭据上限为 2,560 字节；按 2,048 字节分片可在零原生二进制依赖下无损存取 4 KB+ 证书与 JSON Token。

**安装 `dsh-keyseam` 需要本地 C++ 编译环境吗？**
不需要。插件零运行时依赖、无 `postinstall` 脚本。

## 生态与互操作

`dsh-keyseam`（`perrylink-secret-seam`）是 PerryLink Wave 1 核心凭证底座，支撑 `dsh-cal`、`dsh-mailgate`、`dsh-forge-git`、`dsh-pkm` 与 `dsh-mask`。完整插件家族见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
<!-- /automd:footer -->
