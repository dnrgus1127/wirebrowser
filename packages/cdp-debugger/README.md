# CDP Debugger - Object Inspector

Chrome DevTools Protocol 기반의 JavaScript 객체 디버깅 도구입니다. 실행 중인 Chrome 브라우저에 연결하여 페이지 내의 JavaScript 객체를 검색하고 탐색할 수 있습니다.

## 주요 기능

- 실행 중인 Chrome 브라우저 자동 탐지 및 연결
- 여러 탭/페이지 관리
- JavaScript 객체 검색 (속성명, 값, 클래스명 기준)
- 정규식 검색 지원
- 실시간 객체 인스펙션

## 설치 및 실행

### 1. 의존성 설치

```bash
cd packages/cdp-debugger
npm install
```

### 2. Chrome 디버깅 모드로 실행

CDP Debugger를 사용하려면 먼저 Chrome을 디버깅 포트와 함께 실행해야 합니다:

**macOS:**
```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222
```

**Linux:**
```bash
google-chrome --remote-debugging-port=9222
```

**Windows:**
```cmd
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222
```

### 3. CDP Debugger 실행

```bash
npm start
```

## 사용 방법

### 1. Chrome에 연결

1. CDP Debugger를 실행합니다
2. "Connect to Chrome" 버튼을 클릭합니다
3. 자동으로 포트 9222에서 실행 중인 Chrome을 탐지하고 연결합니다

### 2. 탭 선택

1. 연결 후 "Browser Tabs" 섹션에 현재 열려있는 탭 목록이 표시됩니다
2. 디버깅할 탭을 클릭하여 선택합니다

### 3. 객체 검색

검색 기준을 설정하고 "Search" 버튼을 클릭합니다:

#### 검색 옵션

- **Property Name**: 찾고자 하는 속성명 (예: `name`, `id`, `username`)
- **Property Value**: 찾고자 하는 속성값 (예: `John`, `123`)
- **Class Name**: 찾고자 하는 클래스명 (예: `User`, `Object`, `Array`)
- **Use Regular Expression**: 정규식 패턴 사용
- **Case Sensitive**: 대소문자 구분

최소 하나의 검색 기준은 필수입니다.

#### 검색 예시

**예시 1: 특정 속성을 가진 객체 찾기**
```
Property Name: email
```
→ `email` 속성을 가진 모든 객체를 찾습니다

**예시 2: 특정 값을 가진 객체 찾기**
```
Property Value: admin
```
→ 속성값이 `admin`인 객체를 찾습니다

**예시 3: 특정 클래스의 인스턴스 찾기**
```
Class Name: User
```
→ `User` 클래스의 모든 인스턴스를 찾습니다

**예시 4: 정규식으로 검색**
```
Property Name: ^user
Use Regular Expression: ✓
```
→ `user`로 시작하는 속성명을 가진 객체를 찾습니다

**예시 5: 복합 조건 검색**
```
Property Name: name
Property Value: John
Class Name: User
```
→ `name` 속성이 있고, 값이 `John`이며, `User` 클래스인 객체를 찾습니다

### 4. 결과 확인

- 검색 결과는 "Search Results" 섹션에 표시됩니다
- 각 결과는 클래스명과 객체 내용을 보여줍니다
- 최대 100개의 결과가 표시됩니다

## 기술 스택

- **Electron**: 데스크톱 애플리케이션 프레임워크
- **Puppeteer-core**: CDP 연결 및 제어
- **Chrome DevTools Protocol**: 브라우저 디버깅 프로토콜

## 프로젝트 구조

```
packages/cdp-debugger/
├── src/
│   ├── main.js              # Electron 메인 프로세스
│   ├── preload.js           # Preload 스크립트 (IPC 브릿지)
│   ├── ui/
│   │   ├── index.html       # UI 마크업
│   │   ├── style.css        # UI 스타일
│   │   └── renderer.js      # UI 로직 (렌더러 프로세스)
│   └── utils/
│       ├── chrome-connector.js    # Chrome 연결 관리
│       ├── pages-manager.js       # 페이지/탭 관리
│       ├── object-search.js       # 객체 검색 엔진
│       ├── object-similarity.js   # 객체 유사도 비교
│       └── iterate.js            # 유틸리티 함수들
├── package.json
└── README.md
```

## 주요 클래스 및 모듈

### ChromeConnector
Chrome 브라우저 탐지 및 CDP 연결을 관리합니다.

### ObjectSearch
CDP Runtime 도메인을 사용하여 JavaScript 객체를 검색합니다.

### PagesManager
브라우저의 모든 페이지/탭을 추적하고 관리합니다.

## 트러블슈팅

### Chrome 연결 실패

**문제**: "No running Chrome instance detected" 오류

**해결방법**:
1. Chrome이 `--remote-debugging-port=9222` 플래그와 함께 실행되고 있는지 확인
2. 포트 9222가 다른 애플리케이션에 의해 사용되고 있지 않은지 확인
3. 방화벽이 로컬 포트 접근을 차단하고 있지 않은지 확인

### 검색 결과가 없음

**문제**: 검색 조건에 맞는 객체가 없다고 나옴

**해결방법**:
1. 검색 조건을 더 넓게 설정 (예: 정규식 사용, 대소문자 구분 해제)
2. 올바른 탭을 선택했는지 확인
3. 페이지가 완전히 로드된 후 검색

### 성능 이슈

**문제**: 검색이 너무 오래 걸림

**참고사항**:
- 페이지에 많은 객체가 있을 경우 검색이 오래 걸릴 수 있습니다
- 더 구체적인 검색 조건을 사용하여 검색 범위를 좁히세요
- 최대 100개까지만 결과를 표시합니다

## 제한사항

- 최대 100개의 검색 결과만 표시
- `queryObjects` API를 사용하므로 브라우저 호환성에 의존
- 네이티브 getter를 가진 객체는 검색에서 제외될 수 있음

## 라이선스

MIT

## 참고 자료

- [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/)
- [Puppeteer Documentation](https://pptr.dev/)
- [Electron Documentation](https://www.electronjs.org/docs)
