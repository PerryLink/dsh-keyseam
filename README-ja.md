<div align="center">

# dsh-keyseam

**DSH 向けホスト側ゼロ平文認証シーム：双方向ホスト/プラグインバインド、Windows 資格情報チャンク分割、外部依存ゼロ**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` 対応 · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · サービス名 `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · **日本語** · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 主な特徴

- **ゼロ平文 `SecretLease` ハンドル**：認証情報はホスト境界内の限定リースとしてのみ扱い、`toJSON()`・`toString()`・`util.inspect` は常に `[REDACTED:secretRef]` を返し、エラースタックから平文を除去します。
- **双方向ホスト/プラグインバインド検証**：`acquireLease` で `callerPluginId`・`targetHost`・`purpose` を厳格に照合し、別プラグインや別ホストへの不正流用を防止します。
- **Windows 資格情報マネージャー 2,560 バイト上限を突破**：既定 `2048` バイトの可逆チャンク分割により、4 KB 超の証明書や長大な JSON トークンをそのまま保存できます。
- **依存ゼロ・外部通信ゼロ・`postinstall` ゼロ**：`os-keyring`、1Password CLI、Bitwarden CLI、`env-readonly` に対応し、`dsh-mask` へ動的マスキング指紋を連携します。

## クイックスタート

DSH プロファイルにプラグインを追加します：

```bash
dsh plugin --profile <name> add dsh-keyseam
```

導入後は `secret_check_health` でバックエンド状態を確認し、`secret_list_refs` で登録済み参照メタデータ（平文なし）を一覧できます。

## 組み込み読み取り専用ツール

| ツール | 役割 |
| --- | --- |
| `secret_list_refs` | 登録済みシークレット参照、バックエンド種別、バインド情報を平文なしで一覧表示します。 |
| `secret_check_health` | 既定プロバイダーと Windows チャンク分割の稼働状態を診断します。 |

## 設定

| キー | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `dsh-keyseam` プラグインの有効／無効を切り替えます。 |
| `defaultProvider` | `string` | `os-keyring` | 既定の認証バックエンド（`os-keyring`、`env-readonly`、CLI プロバイダーなど）。 |
| `windowsChunkBytes` | `number` | `2048` | Windows 資格情報マネージャーの 2,560 バイト制限を回避するチャンクサイズ（バイト）。 |
| `allowEnvFallback` | `boolean` | `true` | 主バックエンドで見つからない場合に読み取り専用環境変数へフォールバックするか指定します。 |
| `strictHostBinding` | `boolean` | `true` | `callerPluginId` / `targetHost` / `purpose` の厳格バインド検証を有効にします。 |

詳細な設定例は [docs/configuration.md](docs/configuration.md) を参照してください。

## エコシステムとセキュリティ境界

- **Cordis サービス提供**：`ctx.provide('perrylinkSecret', service)` を公開して後続プラグインへ安全なリースを提供し、`dsh-mask` へ動的マスキング指紋を連携します。
- **二系統の認証分離**：PerryLink コネクター（`dsh-sqlbox` 等）は `dsh-keyseam` を利用し、`dsh-mcp-panel` は DSH ネイティブの `${credential:REF}` を使用します。

## 開発とライセンス

```bash
pnpm run check
```

型チェック、ビルド、テスト、`G1–G8` ゲート、および 11 言語 README 同期チェックを実行します。マーケット概要は [docs/MARKET-en.md](docs/MARKET-en.md)、ライセンスは [LICENSE](LICENSE) を参照してください。
