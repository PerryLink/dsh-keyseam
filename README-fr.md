<div align="center">

# dsh-keyseam

**Couche hôte d'injection d'identifiants sans texte clair pour DSH : liaison bidirectionnelle, découpage Windows sans perte et zéro dépendance**

> Conçu pour Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · Service `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · **Français** · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Points forts

- **Poignées `SecretLease` sans texte clair** : les secrets restent confinés côté hôte ; `toJSON()`, `toString()` et `util.inspect` retournent toujours `[REDACTED:secretRef]` et purgent les traces d'erreur.
- **Liaison bidirectionnelle appelant/hôte** : `acquireLease` vérifie `callerPluginId`, `targetHost` et `purpose` afin d'empêcher toute réutilisation inter-plugins ou inter-hôtes.
- **Dépasse la limite de 2 560 octets de Windows Credential Manager** : le découpage sans perte de `2048` octets prend en charge les certificats de plus de 4 Ko et les jetons JSON volumineux.
- **Zéro dépendance, zéro sortie réseau, zéro `postinstall`** : compatible avec `os-keyring`, 1Password CLI, Bitwarden CLI et `env-readonly`, avec empreintes dynamiques de masquage pour `dsh-mask`.

## Démarrage rapide

Installez le plugin dans votre profil DSH :

```bash
dsh plugin --profile <name> add dsh-keyseam
```

Appelez `secret_check_health` pour vérifier le fournisseur actif ou `secret_list_refs` pour lister les métadonnées des références enregistrées sans jamais exposer de texte clair.

## Outils en lecture seule

| Outil | Rôle principal |
| --- | --- |
| `secret_list_refs` | Liste les références enregistrées, le fournisseur et les métadonnées de liaison sans texte clair. |
| `secret_check_health` | Vérifie la disponibilité du fournisseur par défaut et le découpage Windows. |

## Configuration

| Clé | Type | Valeur par défaut | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Active ou désactive le plugin `dsh-keyseam`. |
| `defaultProvider` | `string` | `os-keyring` | Fournisseur de secrets par défaut (`os-keyring`, `env-readonly` ou adaptateur CLI). |
| `windowsChunkBytes` | `number` | `2048` | Taille de segment en octets pour Windows Credential Manager (sous la limite de 2 560 octets). |
| `allowEnvFallback` | `boolean` | `true` | Autorise le repli en lecture seule sur les variables d'environnement si le fournisseur principal ne trouve rien. |
| `strictHostBinding` | `boolean` | `true` | Active la validation stricte de `callerPluginId`, `targetHost` et `purpose`. |

Voir [docs/configuration.md](docs/configuration.md) pour le détail des options.

## Écosystème et frontière de sécurité

- **Service Cordis** : expose `ctx.provide('perrylinkSecret', service)` aux connecteurs du workspace et fournit des empreintes de masquage dynamiques à `dsh-mask`.
- **Séparation à deux voies** : les connecteurs PerryLink (tels que `dsh-sqlbox`) passent par `dsh-keyseam`, tandis que `dsh-mcp-panel` utilise `${credential:REF}` natif de DSH.

## Développement et licence

```bash
pnpm run check
```

Exécute la vérification des types, le build, les tests, les portes `G1–G8` et la synchronisation des 11 README. Consultez [docs/MARKET-en.md](docs/MARKET-en.md) et [LICENSE](LICENSE).
