# 凭证零明文注入底座（dsh-keyseam）

`dsh-keyseam` 是 Digital Staff Hub（DSH）生态的**宿主侧零明文凭证解析与句柄注入底座**（Cordis 服务名 `perrylinkSecret`）。它将底层密钥存储与上层插件解耦，确保密码、Token、证书等高敏凭证始终留在宿主侧边界内，绝不以明文形式进入大模型上下文、工具返回值或错误堆栈。

## 核心能力

- **零明文 `SecretLease` 句柄**：调用方仅获取受限租约句柄；`toJSON()`、`toString()` 与 `util.inspect` 均强制返回 `[REDACTED:secretRef]`，并在异常堆栈中自动剥离明文。
- **双向宿主/插件绑定校验**：`acquireLease` 强制校验 `callerPluginId`、`targetHost` 与 `purpose`，防止凭证被跨插件或跨目标主机越权复用。
- **Windows 凭据管理器分片突破**：内置 2,048 字节无损分片算法，绕过 Windows Credential Manager 2,560 字节单条上限，完整支持 4 KB 以上证书与长 JSON Token。
- **多后端与脱敏联动**：支持 `os-keyring`、1Password CLI、Bitwarden CLI 与 `env-readonly` 后端；零运行时外部依赖、零网络出站、零 `postinstall` 脚本，并向 `dsh-mask` 提供动态脱敏指纹。
- **双轨凭证分工清晰**：PerryLink 系列连接器（如 `dsh-sqlbox`）通过 `dsh-keyseam` 注入凭证；`dsh-mcp-panel` 则遵循 DSH 原生 `${credential:REF}` 机制。

## 适用场景

- 为数据库、API 调试、自动化连接器提供零明文凭证底座。
- 需要在 Windows 桌面端安全存储长证书、服务账号 JSON 或 OAuth 凭证的团队。
- 对插件供应链安全要求极高、禁止 `postinstall` 与隐式网络出站的本地 DSH 工作区。

## 快速安装

```bash
dsh plugin --profile <name> add dsh-keyseam
```

安装后即可使用 `secret_list_refs` 查看已登记凭证引用，或使用 `secret_check_health` 巡检当前密钥后端健康状态。
