# CDP Debugger - 빠른 시작 가이드

## 1분 안에 시작하기

### 1단계: 의존성 설치

```bash
cd packages/cdp-debugger
npm install
```

> 주의: Electron 다운로드 중 네트워크 오류가 발생하면 재시도하거나, 안정적인 네트워크 환경에서 설치하세요.

### 2단계: Chrome 디버깅 모드로 실행

새 터미널 창에서:

```bash
# macOS
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222

# Linux
google-chrome --remote-debugging-port=9222

# Windows (PowerShell)
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222
```

### 3단계: CDP Debugger 실행

원래 터미널로 돌아와서:

```bash
npm start
```

### 4단계: 테스트해보기

1. CDP Debugger 창에서 "Connect to Chrome" 버튼 클릭
2. Chrome에서 아무 웹사이트나 열기 (예: https://example.com)
3. CDP Debugger에서 해당 탭 선택
4. 검색 조건 입력:
   - Property Name: `textContent` (또는 빈 칸)
   - Property Value: `Example` (또는 빈 칸)
   - 최소 하나는 입력해야 함
5. "Search" 버튼 클릭
6. 결과 확인!

## 실제 사용 예시

### 예시 1: 페이지의 모든 버튼 찾기

```
Class Name: HTMLButtonElement
```

### 예시 2: 특정 ID를 가진 요소 찾기

```
Property Name: id
Property Value: submit-button
```

### 예시 3: 사용자 객체 찾기

```
Property Name: email
Class Name: User
```

### 예시 4: 정규식으로 검색

```
Property Name: ^data-
Use Regular Expression: ✓
```

→ `data-`로 시작하는 모든 속성을 가진 객체 찾기

## 문제 해결

### 연결 실패

```
Error: No running Chrome instance detected
```

**해결**: Chrome이 `--remote-debugging-port=9222`와 함께 실행 중인지 확인

브라우저에서 http://127.0.0.1:9222/json/version 접속 시 JSON이 보이면 정상

### 검색 결과 없음

**팁**:
- 더 넓은 검색 조건 사용 (예: 속성명만 입력)
- "Use Regular Expression" 체크 해제
- "Case Sensitive" 체크 해제
- 페이지가 완전히 로드된 후 검색

### Electron 설치 오류

네트워크 문제로 Electron 다운로드 실패 시:

```bash
# 캐시 클리어 후 재시도
npm cache clean --force
npm install
```

또는:

```bash
# Electron 미러 사용 (중국 등)
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install
```

## 다음 단계

- README.md 전체 문서 읽기
- 다양한 검색 조건 실험해보기
- 실제 프로젝트에서 디버깅에 활용하기

## 지원

문제가 발생하면 GitHub Issues에 제보해주세요.
