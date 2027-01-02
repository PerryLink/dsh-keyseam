<div align="center">

# dsh-keyseam

**DSH 宿主側零明文憑證注入底座：雙向宿主/外掛綁定、Windows 憑證庫無損分片、零外部依賴**

> 適用於 Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · 服務名 `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · **繁體中文** · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 核心亮點

- **零明文 `SecretLease` 句柄**：所有憑證僅以受限租約句柄形式於宿主側傳遞；`toJSON()`、`toString()` 與 `util.inspect` 恆定回傳 `[REDACTED:secretRef]`，並自動清除錯誤堆疊中的明文。
- **雙向宿主/外掛綁定校驗**：呼叫 `acquireLease` 時強制核驗 `callerPluginId`、`targetHost` 與 `purpose`，杜絕跨外掛或跨目標主機越權複用。
- **突破 Windows 憑證管理員 2,560 位元組上限**：預設以 `2048` 位元組無損分片儲存與重組，完整支援 4 KB 以上憑證與長 JSON Token。
- **零依賴、零出站、零 `postinstall`**：支援 `os-keyring`、1Password CLI、Bitwarden CLI 與 `env-readonly` 後端，並向 `dsh-mask` 提供動態脫敏指紋。

## 快速開始

於目標 DSH Profile 安裝外掛：

```bash
dsh plugin --profile <name> add dsh-keyseam
```

安裝完成後，可執行 `secret_check_health` 巡檢金鑰後端健康度，或呼叫 `secret_list_refs` 檢視已登記憑證引用中繼資料（絕不輸出明文）。

## 內建唯讀工具

| 工具名 | 說明 |
| --- | --- |
| `secret_list_refs` | 列出已登記的憑證引用名稱、後端類型與綁定中繼資料，絕不回傳明文。 |
| `secret_check_health` | 檢查預設金鑰後端與 Windows 分片能力狀態，回傳結構化診斷結果。 |

## 配置說明

| 鍵 | 型別 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | 是否啟用 `dsh-keyseam` 外掛。 |
| `defaultProvider` | `string` | `os-keyring` | 預設憑證後端（如 `os-keyring`、`env-readonly` 或 CLI 轉接器）。 |
| `windowsChunkBytes` | `number` | `2048` | Windows 憑證管理員單一分片位元組上限，用以繞過 2,560 位元組限制。 |
| `allowEnvFallback` | `boolean` | `true` | 當主後端未命中時，是否允許回退讀取唯讀環境變數。 |
| `strictHostBinding` | `boolean` | `true` | 是否強制啟用 `callerPluginId` / `targetHost` / `purpose` 綁定校驗。 |

完整配置與後端說明請參閱 [docs/configuration.md](docs/configuration.md)。

## 生態協同與安全邊界

- **Cordis 服務匯出**：透過 `ctx.provide('perrylinkSecret', service)` 向同工作區外掛提供受控租約能力，並向 `dsh-mask` 輸出動態脫敏指紋。
- **雙軌憑證分工**：PerryLink 連接器（如 `dsh-sqlbox`）統一由 `dsh-keyseam` 注入憑證；`dsh-mcp-panel` 則沿用 DSH 原生 `${credential:REF}` 機制。

## 開發校驗與授權條款

```bash
pnpm run check
```

依序執行型別檢查、建置、單元測試、`G1–G8` 品質門禁與 11 語 README 同步校驗。市場簡介見 [docs/MARKET-zh.md](docs/MARKET-zh.md)，授權條款見 [LICENSE](LICENSE)。
