# Jasoso

개인용 로컬 자소서 작성 앱. 회사/직무/문항/참고자료를 붙여넣으면 AI가 문항을 나누고 자료를 정리한 뒤, 한 문항씩 근거가 보이는 초안을 작성합니다. 직접 수정한 내용은 diff로 분석해 개인 작성 스타일로 쌓입니다.

설계 문서: [DESIGN.md](./DESIGN.md), [ui_ux_spec.md](./ui_ux_spec.md)

## 실행

### 데스크톱 앱 (권장, macOS)

API 키를 macOS Keychain에 안전하게 보관하려면 데스크톱 앱으로 실행합니다.
[Rust 툴체인](https://rustup.rs)이 필요합니다.

```sh
npm install
npm run tauri:dev     # 개발 실행
npm run tauri:build   # 앱/DMG 빌드 (src-tauri/target/release/bundle)
```

### 브라우저 (개발용)

```sh
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 을 엽니다. 이 모드에서는 API 키를
Keychain 대신 세션 저장소에 임시 보관하며, 창을 닫으면 사라집니다.

## 시작하기

1. **설정**에서 사용할 Provider의 API 키를 추가합니다 (Gemini / OpenAI / Claude / OpenRouter).
   기본 모델은 Gemini 3.5 Flash이며, 모델 ID는 설정에서 수정할 수 있습니다.
2. **프로젝트 > 새 프로젝트**로 회사/직무, 자소서 문항, 참고자료를 붙여넣고 분석을 시작합니다.
3. 작성 계획을 한 문항씩 확인하고, 작성 화면에서 초안 2개(전략 비교) 중 하나를 선택해 편집합니다.
4. 문항을 완료하면 수정 diff에서 발견된 작성 스타일 후보를 지침으로 저장할 수 있습니다.

## 데이터 저장

- 프로젝트, 소재, 스타일 지침은 로컬 `localStorage`에 저장됩니다.
- API 키는 `localStorage`에 저장하지 않습니다. 데스크톱 앱에서는 macOS
  Keychain에, 브라우저 개발 모드에서는 세션 저장소에 보관합니다.
- API 키는 외부로 전송되지 않으며, 각 Provider API 호출에만 사용됩니다.

## 스택

- Vite + React + TypeScript
- Tauri v2 (Rust) — 데스크톱 셸, Keychain 연동(`keyring` 크레이트)
- zustand (persist) — 상태/자동 저장
- AI 호출: Anthropic 공식 SDK, Gemini/OpenAI/OpenRouter는 REST
