<div align="center">

# dsh-keyseam

**Hostseitige klarschriftfreie Zugangsdaten-Schicht für DSH: bidirektionale Bindung, verlustfreies Windows-Chunking, null Laufzeitabhängigkeiten**

> Entwickelt für Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · Dienst `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · **Deutsch** · [Русский](README-ru.md)

</div>

## Highlights

- **Klarschriftfreie `SecretLease`-Handles**: Geheimnisse bleiben als begrenzte Lease-Handles im Host; `toJSON()`, `toString()` und `util.inspect` liefern stets `[REDACTED:secretRef]` und bereinigen Fehler-Stacks.
- **Bidirektionale Aufrufer- und Host-Bindung**: `acquireLease` prüft `callerPluginId`, `targetHost` und `purpose`, um unbefugte Wiederverwendung über Plugins oder Zielhosts hinweg zu verhindern.
- **Umgeht das 2.560-Byte-Limit des Windows Credential Manager**: Verlustfreies `2048`-Byte-Chunking unterstützt Zertifikate über 4 KB und große JSON-Tokens.
- **Null Abhängigkeiten, null Netzwerk-Egress, null `postinstall`**: Unterstützt `os-keyring`, 1Password CLI, Bitwarden CLI sowie `env-readonly` und liefert dynamische Schwärzungs-Fingerprints an `dsh-mask`.

## Schnellstart

Installiere das Plugin in deinem DSH-Profil:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

Führe anschließend `secret_check_health` zur Backend-Prüfung oder `secret_list_refs` zur klarschriftfreien Übersicht registrierter Referenzen aus.

## Enthaltene Nur-Lese-Werkzeuge

| Werkzeug | Zweck |
| --- | --- |
| `secret_list_refs` | Listet registrierte Secret-Referenzen, Provider und Bindungsmetadaten ohne Klartext auf. |
| `secret_check_health` | Prüft den Standard-Provider und die Windows-Chunking-Bereitschaft. |

## Konfiguration

| Schlüssel | Typ | Standard | Beschreibung |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Aktiviert oder deaktiviert das Plugin `dsh-keyseam`. |
| `defaultProvider` | `string` | `os-keyring` | Standard-Backend für Zugangsdaten (`os-keyring`, `env-readonly` oder CLI-Provider). |
| `windowsChunkBytes` | `number` | `2048` | Chunk-Größe in Bytes für den Windows Credential Manager (unter dem 2.560-Byte-Limit). |
| `allowEnvFallback` | `boolean` | `true` | Erlaubt schreibgeschützten Fallback auf Umgebungsvariablen bei fehlendem Treffer im Primär-Backend. |
| `strictHostBinding` | `boolean` | `true` | Erzwingt strikte Prüfung von `callerPluginId`, `targetHost` und `purpose`. |

Siehe [docs/configuration.md](docs/configuration.md) für alle Konfigurationsdetails.

## Ökosystem & Sicherheitsgrenze

- **Cordis-Dienstbereitstellung**: Stellt `ctx.provide('perrylinkSecret', service)` für nachgelagerte Konnektoren bereit und übergibt dynamische Fingerprints an `dsh-mask`.
- **Zweigleisige Trennung**: PerryLink-Konnektoren (z. B. `dsh-sqlbox`) nutzen `dsh-keyseam`, während `dsh-mcp-panel` das DSH-native `${credential:REF}` verwendet.

## Entwicklung & Lizenz

```bash
pnpm run check
```

Führt Typprüfung, Build, Tests, `G1–G8`-Gates und die Synchronisationsprüfung aller 11 README-Dateien aus. Siehe [docs/MARKET-en.md](docs/MARKET-en.md) und [LICENSE](LICENSE).
