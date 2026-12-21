# dsh-keyseam（零明文凭证注入底座）

> **npm 包名**：`dsh-keyseam` · **Cordis Row ID**：`perrylink-secret-seam` · **Wave 1 (P0 底座)**

## 能力边界
- **做什么**：为 PerryLink 全家桶连接器（SQL、邮件、日历、GitLab、API、SSH、K8s）提供统一的宿主侧凭证解析与 `SecretLease` 句柄注入服务（`ctx.provide('perrylinkSecret', service)`）。
- **不做什么**：绝不向 LLM 暴露明文密码，不做图形化密码管理器，不执行任何 `postinstall` 原生编译。

## 安全模型（G1–G8）
- **零明文入模（G6）**：模型仅可调用 `secret_list_refs` 与 `secret_check_health` 获取元数据；`SecretLease` 的 `toJSON()` / `toString()` / `util.inspect` 恒返回 `[REDACTED:secretRef]`，回调异常堆栈自动剥离明文。
- **宿主与插件双向绑定**：`acquireLease` 强制校验 `callerPluginId`、`targetHost` 与 `purpose`，防止 SSRF 借道窃取凭证。
- **Windows 一等公民（G7）**：针对 Windows Credential Manager `2,560` 字节上限，自动按 `2,048` 字节分片存储与无损重组，支持 4KB+ 证书与 JSON Token。
- **脱敏联动（G8）**：支持向 `dsh-mask` 注册动态敏感值指纹。

## 工具清单（2 个，极低上下文成本）
| 工具名 | 作用 | 只读/写入 |
| :--- | :--- | :--- |
| `secret_list_refs` | 列出已注册凭证的 `refId`、Provider、允许主机与过期状态（零明文） | 只读 |
| `secret_check_health` | 检查 OS Keyring / 1Password CLI / Bitwarden CLI / env-readonly 可用状态 | 只读 |

## 配置与快速开始
在 DSH Profile 中引入 `cordis.patch.yml`：
```yaml
- insert:
    - id: perrylink-secret-seam
      name: 'dsh-keyseam'
      config:
        enabled: true
        defaultProvider: os-keyring
        windowsChunkBytes: 2048
        strictHostBinding: true
```
运行校验：
```bash
pnpm run check
```
