# dsh-keyseam 截图分镜与采集计划（Screenshot Storyboard）

> 状态：待真实采集（未生成 1440×900 实拍图前，严禁在 11 语 README 中嵌入占位 `<img>`）。
> 采集落盘目录：`C:\dshcap\dsh-keyseam\`（审核脱敏后再拷贝至 `docs/assets/` 并统一回填 11 语 README）。

## 统一视觉规范

- 画布尺寸：`1440×900` PNG（2x 清晰度，浅色/深色主题二选一，与 DSH 0.4.x 官方控制台保持一致）
- 脱敏要求：严禁出现任何真实密钥、Token、本机用户名或真实内网域名；仅使用 `db-analytics-ro`、`api.example.internal` 等示例引用名。

## 分镜清单

| 编号 | 目标文件名 | 场景与画面焦点 | 预期传达卖点 |
| --- | --- | --- | --- |
| Shot 1 | `keyseam-health-overview.png` | DSH 控制台插件配置页 + `secret_check_health` 执行卡片，展示 `os-keyring` 就绪、Windows 2,048B 分片已启用、零网络出站标记 | 一眼看懂零明文底座状态与 Windows 分片能力 |
| Shot 2 | `keyseam-refs-binding.png` | `secret_list_refs` 只读列表视图，展示 `secretRef`、`callerPluginId`、`targetHost`、`purpose` 绑定关系，无任何明文列 | 强调双向宿主/插件绑定与 `[REDACTED:secretRef]` 边界 |

## 采集前置检查

1. 在隔离测试 profile 中加载 `dsh-keyseam`，写入 2 条脱敏示例引用（不含任何真实凭据）。
2. 无头浏览器按 `1440×900` 截取并保存至 `C:\dshcap\dsh-keyseam\`。
3. 人工复核画面无敏感路径/令牌泄露后，再移入 `docs/assets/` 并通过 `pnpm run check` 校验 11 语同步。
