# HTML 템플릿 가이드 (FOUC 방지 포함)

앞으로 생성되는 모든 HTML 파일은 이 템플릿을 따라야 합니다.

## 필수 적용 패턴

### 1. 기본 HTML 구조
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>페이지 제목</title>
    
    <!-- FOUC 방지 인라인 스타일 -->
    <style>
    html { visibility: hidden; opacity: 0; }
    html.theme-ready { visibility: visible; opacity: 1; transition: opacity 0.3s ease; }
    </style>

    <!-- FOUC 방지 스크립트 -->
    <script src="[RELATIVE_PATH]/js/fouc-prevention.js"></script>

    <!-- Theme Loader - 동적 CSS 로딩 -->
    <script src="[RELATIVE_PATH]/js/theme-loader.js"></script>
    
    <!-- 추가 CSS나 기타 스타일 -->
</head>
<body>
    <!-- 페이지 내용 -->
</body>
</html>
```

### 2. 상대 경로 규칙

파일 위치에 따른 올바른 상대 경로:

#### Admin 페이지 (`/shared/admin/`)
```html
<script src="../js/fouc-prevention.js"></script>
<script src="../js/theme-loader.js"></script>
```

#### User 페이지 (`/shared/user/`)
```html
<script src="../js/fouc-prevention.js"></script>
<script src="../js/theme-loader.js"></script>
```

#### Shared 루트 (`/shared/`)
```html
<script src="./js/fouc-prevention.js"></script>
<script src="./js/theme-loader.js"></script>
```

### 3. FOUC 방지 코드 설명

#### 인라인 스타일
```html
<style>
html { visibility: hidden; opacity: 0; }
html.theme-ready { visibility: visible; opacity: 1; transition: opacity 0.3s ease; }
</style>
```
- 페이지 로딩 시 즉시 콘텐츠를 숨김
- 테마 로딩 완료 후 부드러운 전환 효과

#### FOUC 방지 스크립트
- `fouc-prevention.js`: 로딩 인디케이터 및 테마 로드 완료 감지
- `theme-loader.js`: 동적 테마 CSS 로딩

## 체크리스트

새로운 HTML 파일 생성 시 반드시 확인:

- [ ] DOCTYPE 선언
- [ ] lang="ko" 속성
- [ ] viewport 메타태그
- [ ] 적절한 title 태그
- [ ] FOUC 방지 인라인 스타일
- [ ] 올바른 상대 경로로 fouc-prevention.js 포함
- [ ] 올바른 상대 경로로 theme-loader.js 포함
- [ ] 스크립트 순서 준수 (FOUC 방지 → Theme Loader)

## 예시 파일들

### Admin 페이지 예시
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>관리자 페이지</title>
    
    <!-- FOUC 방지 인라인 스타일 -->
    <style>
    html { visibility: hidden; opacity: 0; }
    html.theme-ready { visibility: visible; opacity: 1; transition: opacity 0.3s ease; }
    </style>

    <!-- FOUC 방지 스크립트 -->
    <script src="../js/fouc-prevention.js"></script>

    <!-- Theme Loader - 동적 CSS 로딩 -->
    <script src="../js/theme-loader.js"></script>
</head>
<body>
    <div class="admin-container">
        <!-- 관리자 페이지 내용 -->
    </div>
</body>
</html>
```

### User 페이지 예시
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>사용자 페이지</title>
    
    <!-- FOUC 방지 인라인 스타일 -->
    <style>
    html { visibility: hidden; opacity: 0; }
    html.theme-ready { visibility: visible; opacity: 1; transition: opacity 0.3s ease; }
    </style>

    <!-- FOUC 방지 스크립트 -->
    <script src="../js/fouc-prevention.js"></script>

    <!-- Theme Loader - 동적 CSS 로딩 -->
    <script src="../js/theme-loader.js"></script>
</head>
<body>
    <div class="user-container">
        <!-- 사용자 페이지 내용 -->
    </div>
</body>
</html>
```

### Popup 페이지 예시
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>팝업 페이지</title>
    
    <!-- FOUC 방지 인라인 스타일 -->
    <style>
    html { visibility: hidden; opacity: 0; }
    html.theme-ready { visibility: visible; opacity: 1; transition: opacity 0.3s ease; }
    </style>

    <!-- FOUC 방지 스크립트 -->
    <script src="../js/fouc-prevention.js"></script>

    <!-- Theme Loader - 동적 CSS 로딩 -->
    <script src="../js/theme-loader.js"></script>
</head>
<body>
    <div class="popup-container">
        <!-- 팝업 내용 -->
    </div>
</body>
</html>
```

## 주의사항

1. **스크립트 순서 유지**: FOUC 방지 스크립트가 Theme Loader보다 먼저 로드되어야 함
2. **상대 경로 정확성**: 파일 위치에 맞는 정확한 상대 경로 사용
3. **인라인 스타일 위치**: FOUC 방지 인라인 스타일은 반드시 head의 최상단에 위치
4. **테마 준비 완료 감지**: `html.theme-ready` 클래스가 추가되면 콘텐츠가 표시됨

이 가이드를 따르면 모든 HTML 페이지에서 일관된 사용자 경험과 FOUC 방지 효과를 얻을 수 있습니다.