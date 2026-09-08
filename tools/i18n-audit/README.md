# SmileToon 다국어 표기 오류 점검 도구

각 언어 페이지에서 **해당 언어가 아닌 다른 언어가 노출되는 부분**을 찾아 언어별로 정리해 주는 스크립트입니다.

## 왜 필요한가
글로벌 서비스에서 가장 자주 나오는 표기 사고는 세 가지입니다.

| 유형 | 예시 | 원인 |
| --- | --- | --- |
| 다른 문자 체계 노출 | 스페인어 페이지에 `로그인`, 프랑스어 페이지에 `無料` | 한국어 원문 키가 fallback 없이 그대로 출력 |
| 번역 누락(영어와 동일) | 태국어 페이지의 `Coming soon` | 번역 키 미등록 → 영어 fallback |
| 영어 잔존 | 포르투갈어 문장 안의 `View all` | 부분 번역, 하드코딩 문자열 |

## 실행 방법
```bash
npm i -D playwright
npx playwright install chromium

# 전체 언어 / 전체 페이지
node tools/i18n-audit/check-language-mismatch.mjs

# 특정 언어·페이지만
node tools/i18n-audit/check-language-mismatch.mjs --locales=es,pt,th --paths=/,/ranking
```

결과물:
- `tools/i18n-audit/reports/i18n-report.md` — 언어별 요약표 + 상세 표(페이지/영역/유형/노출 텍스트/위치)
- `tools/i18n-audit/reports/i18n-report.json` — 이슈 티켓 자동 생성용 원본 데이터

## 실행 전 반드시 확인할 것
`tools/i18n-audit/audit.config.mjs` 의 아래 값은 **실제 사이트 구조에 맞게 수정**해야 합니다.

1. `LOCALES[].prefix` — 실제 URL 규칙(`/es`, `/es-ES`, `?lang=es`, 쿠키 방식 등). 쿠키/헤더 방식이면 `scrape()` 에서 `context.addCookies()` 또는 `extraHTTPHeaders`로 언어를 지정하세요.
2. `PATHS` — 점검할 주요 화면. 로그인 후 화면(마이페이지, 결제, 코인 충전)이 오류가 가장 많으므로 테스트 계정 로그인 단계 추가를 권장합니다.
3. `DENY_SELECTORS` — 작품 제목·작가명처럼 **원어 표기가 정상인 영역**. 여기를 제대로 지정하지 않으면 작품 원제(일본어/한국어)가 전부 오탐으로 잡힙니다.
4. `ALLOWLIST` — 브랜드명·고유명사.

## 리포트 해석 가이드 (기획 관점)
- **다른 문자 체계 노출**: 거의 100% 실제 버그. 최우선 수정.
- **번역 누락 의심**: 영어 fallback. 해당 언어 번역 키 등록 필요. 단, 언어권에서 영어를 그대로 쓰는 UI 용어(`VIP`, `NEW`)는 `ALLOWLIST`에 추가.
- **영어 잔존 의심**: 문장 일부만 번역된 케이스. 오탐이 있을 수 있으니 육안 확인 후 확정.
- `zone` 컬럼(header/nav/footer/modal/body)으로 **공통 컴포넌트 문제인지 개별 페이지 문제인지** 즉시 구분할 수 있습니다. header/footer에서 반복 검출되면 공통 컴포넌트 하드코딩을 의심하세요.

## 수동 점검 체크리스트 (스크립트로 못 잡는 항목)
- 이미지·배너 안에 박힌 텍스트(자동 검출 불가) — 언어별 배너 소재 교체 여부
- 날짜/통화/숫자 포맷 (`2026.09.08` vs `08/09/2026`, `₩` vs `$`)
- 에러 토스트·유효성 검사 메시지 (정상 흐름에서는 노출되지 않음)
- 결제/환불 등 외부 PG 연동 화면의 언어
- 이메일·푸시 알림 본문
- 아랍어 등 RTL 언어의 레이아웃 방향
