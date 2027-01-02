<div align="center">

# dsh-keyseam

**Хостовый слой инъекции учётных данных без открытого текста для DSH: двусторонняя привязка, фрагментация в Windows и ноль внешних зависимостей**

> Создан для Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · Сервис `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · **Русский**

</div>

## Ключевые особенности

- **Дескрипторы `SecretLease` без открытого текста**: секреты остаются на стороне хоста; `toJSON()`, `toString()` и `util.inspect` всегда возвращают `[REDACTED:secretRef]`, а стеки ошибок очищаются от открытого текста.
- **Двусторонняя привязка плагина и хоста**: `acquireLease` проверяет `callerPluginId`, `targetHost` и `purpose`, исключая несанкционированное переиспользование между плагинами или хостами.
- **Обход лимита 2 560 байт Windows Credential Manager**: разбиение без потерь по `2048` байт позволяет хранить сертификаты свыше 4 КБ и длинные JSON-токены.
- **Ноль зависимостей, ноль сетевого трафика, ноль `postinstall`**: поддержка `os-keyring`, 1Password CLI, Bitwarden CLI и `env-readonly`, а также передача динамических отпечатков маскирования в `dsh-mask`.

## Быстрый старт

Установите плагин в ваш профиль DSH:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

Вызовите `secret_check_health` для диагностики провайдера или `secret_list_refs` для просмотра метаданных зарегистрированных ссылок без раскрытия открытого текста.

## Встроенные инструменты (только чтение)

| Инструмент | Назначение |
| --- | --- |
| `secret_list_refs` | Выводит список зарегистрированных ссылок, тип провайдера и метаданные привязки без открытого текста. |
| `secret_check_health` | Проверяет готовность провайдера по умолчанию и механизма фрагментации Windows. |

## Конфигурация

| Ключ | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Включает или отключает плагин `dsh-keyseam`. |
| `defaultProvider` | `string` | `os-keyring` | Провайдер секретов по умолчанию (`os-keyring`, `env-readonly` или CLI-адаптер). |
| `windowsChunkBytes` | `number` | `2048` | Размер фрагмента в байтах для обхода лимита 2 560 байт Windows Credential Manager. |
| `allowEnvFallback` | `boolean` | `true` | Разрешает резервное чтение переменных окружения (только чтение), если основной провайдер не нашёл ключ. |
| `strictHostBinding` | `boolean` | `true` | Включает строгую проверку `callerPluginId`, `targetHost` и `purpose`. |

Подробное описание параметров см. в [docs/configuration.md](docs/configuration.md).

## Экосистема и границы безопасности

- **Сервис Cordis**: публикует `ctx.provide('perrylinkSecret', service)` для зависимых коннекторов и передаёт динамические отпечатки редактирования в `dsh-mask`.
- **Двухконтурное разделение**: коннекторы PerryLink (например, `dsh-sqlbox`) используют `dsh-keyseam`, тогда как `dsh-mcp-panel` работает через нативный `${credential:REF}` в DSH.

## Разработка и лицензия

```bash
pnpm run check
```

Запускает проверку типов, сборку, модульные тесты, проверки `G1–G8` и синхронизацию 11 файлов README. Карточка каталога — [docs/MARKET-en.md](docs/MARKET-en.md), лицензия — [LICENSE](LICENSE).
