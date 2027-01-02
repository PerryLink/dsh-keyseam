<div align="center">

# dsh-keyseam

**Capa de inyección de credenciales sin texto plano en el host para DSH: vinculación bidireccional, fragmentación en Windows y cero dependencias**

> Diseñado para Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · Servicio `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · **Español** · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Aspectos destacados

- **Manejadores `SecretLease` sin texto plano**: los secretos permanecen en el host como concesiones acotadas; `toJSON()`, `toString()` y `util.inspect` devuelven siempre `[REDACTED:secretRef]` y limpian el texto plano de las trazas de error.
- **Vinculación bidireccional de invocador y host**: `acquireLease` valida `callerPluginId`, `targetHost` y `purpose` para impedir la reutilización indebida entre plugins o destinos.
- **Supera el límite de 2,560 bytes de Windows Credential Manager**: la fragmentación sin pérdidas de `2048` bytes admite certificados de más de 4 KB y tokens JSON extensos.
- **Cero dependencias, cero salida de red, cero `postinstall`**: compatible con `os-keyring`, 1Password CLI, Bitwarden CLI y `env-readonly`, aportando huellas dinámicas de redacción a `dsh-mask`.

## Inicio rápido

Instala el plugin en tu perfil de DSH:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

Ejecuta `secret_check_health` para verificar el backend de secretos o `secret_list_refs` para listar metadatos de referencias registradas sin exponer texto plano.

## Herramientas integradas de solo lectura

| Herramienta | Función principal |
| --- | --- |
| `secret_list_refs` | Lista referencias de secretos, proveedor y metadatos de vinculación sin devolver texto plano. |
| `secret_check_health` | Comprueba la disponibilidad del proveedor predeterminado y la fragmentación en Windows. |

## Configuración

| Clave | Tipo | Valor predeterminado | Descripción |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Habilita o deshabilita el plugin `dsh-keyseam`. |
| `defaultProvider` | `string` | `os-keyring` | Backend de credenciales predeterminado (`os-keyring`, `env-readonly` o proveedor CLI). |
| `windowsChunkBytes` | `number` | `2048` | Tamaño de fragmento en bytes para Windows Credential Manager (bajo el límite de 2,560 bytes). |
| `allowEnvFallback` | `boolean` | `true` | Permite respaldo de solo lectura en variables de entorno si falla el proveedor principal. |
| `strictHostBinding` | `boolean` | `true` | Exige validación estricta de `callerPluginId`, `targetHost` y `purpose`. |

Consulta [docs/configuration.md](docs/configuration.md) para ver todas las opciones de proveedores.

## Ecosistema y frontera de seguridad

- **Servicio Cordis**: registra `ctx.provide('perrylinkSecret', service)` para conectores del espacio de trabajo y suministra huellas dinámicas a `dsh-mask`.
- **Separación de doble vía**: los conectores PerryLink (como `dsh-sqlbox`) usan `dsh-keyseam`, mientras que `dsh-mcp-panel` emplea el mecanismo nativo `${credential:REF}` de DSH.

## Desarrollo y licencia

```bash
pnpm run check
```

Ejecuta verificación de tipos, compilación, pruebas unitarias, puertas `G1–G8` y sincronización de los 11 archivos README. Consulta [docs/MARKET-en.md](docs/MARKET-en.md) y [LICENSE](LICENSE).
