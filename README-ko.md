<div align="center">

# dsh-keyseam

**DSH 호스트 측 제로 평문 자격 증명 시임: 양방향 호스트/플러그인 바인딩, Windows 자격 증명 무손실 청킹, 런타임 의존성 제로**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` 지원 · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · 서비스 `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · **한국어** · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 주요 특징

- **제로 평문 `SecretLease` 핸들**: 자격 증명은 호스트 경계 내 제한된 리스 핸들로만 전달되며, `toJSON()`, `toString()`, `util.inspect`는 항상 `[REDACTED:secretRef]`를 반환하고 오류 스택에서 평문을 제거합니다.
- **양방향 호출자/호스트 바인딩 검증**: `acquireLease` 호출 시 `callerPluginId`, `targetHost`, `purpose`를 검증해 다른 플러그인이나 호스트로의 오용을 차단합니다.
- **Windows 자격 증명 관리자 2,560바이트 제한 돌파**: 기본 `2048`바이트 무손실 청킹으로 4 KB 이상 인증서와 긴 JSON 토큰을 안전하게 저장합니다.
- **의존성·외부 통신·`postinstall` 제로**: `os-keyring`, 1Password CLI, Bitwarden CLI, `env-readonly`를 지원하며 `dsh-mask`에 동적 마스킹 지문을 제공합니다.

## 빠른 시작

DSH 프로필에 플러그인을 설치합니다:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

설치 후 `secret_check_health`로 백엔드 상태를 점검하거나 `secret_list_refs`로 등록된 참조 메타데이터(평문 제외)를 확인할 수 있습니다.

## 내장 읽기 전용 도구

| 도구 | 설명 |
| --- | --- |
| `secret_list_refs` | 등록된 시크릿 참조, 백엔드 유형, 바인딩 메타데이터를 평문 없이 조회합니다. |
| `secret_check_health` | 기본 프로바이더와 Windows 청킹 준비 상태를 구조화된 보고서로 점검합니다. |

## 설정

| 키 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `dsh-keyseam` 플러그인 활성화 여부를 지정합니다. |
| `defaultProvider` | `string` | `os-keyring` | 기본 자격 증명 백엔드(`os-keyring`, `env-readonly` 또는 CLI 어댑터). |
| `windowsChunkBytes` | `number` | `2048` | Windows 자격 증명 관리자 2,560바이트 제한 회피용 청크 크기(바이트). |
| `allowEnvFallback` | `boolean` | `true` | 기본 백엔드에 값이 없을 때 읽기 전용 환경 변수 폴백 허용 여부입니다. |
| `strictHostBinding` | `boolean` | `true` | `callerPluginId` / `targetHost` / `purpose` 엄격 바인딩 검증 활성화 여부입니다. |

자세한 옵션은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 생태계 연동 및 보안 경계

- **Cordis 서비스 제공**: `ctx.provide('perrylinkSecret', service)`를 통해 하위 커넥터에 안전한 리스를 제공하고 `dsh-mask`와 동적 마스킹 지문을 공유합니다.
- **이중 자격 증명 경계**: PerryLink 커넥터(`dsh-sqlbox` 등)는 `dsh-keyseam`을 사용하고, `dsh-mcp-panel`은 DSH 네이티브 `${credential:REF}`를 사용합니다.

## 개발 및 라이선스

```bash
pnpm run check
```

타입 검사, 빌드, 단위 테스트, `G1–G8` 품질 게이트 및 11개 언어 README 동기화 검사를 실행합니다. 마켓 소개는 [docs/MARKET-en.md](docs/MARKET-en.md), 라이선스는 [LICENSE](LICENSE)를 확인하세요.
