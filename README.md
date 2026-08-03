# 🎸 Rock Festival Custom Timetable & Archiving App 

AI(Google Gemini Vision) 기반 락 페스티벌 커스텀 19.5:9 잠금화면 타임테이블 제작 및 미디어 자동 아카이빙 서비스입니다.

---

## 🌟 주요 기능 (Key Features)

### 1. 📱 19.5:9 스마트폰 커스텀 잠금화면 타임테이블 생성
* **AI 자동 분석 (Gemini Vision)**: 페스티벌 공식 타임테이블 이미지(PNG/JPG)를 업로드하면 아티스트명, 무대 이름, 공연 시간(시작~종료), **무대별 시그니처 색상(Hex)**을 자동으로 추출합니다.
* **안심 영역 보장**:
  * **상단 1/4 (25%)**: 시계 및 알림 위젯 가림 방지를 위해 완전히 비어있음.
  * **하단 1/9**: 스마트폰 하단 스와이프 바 및 위젯 영역 비움.
* **최대 10개 선택 제한**: 화면 정중앙에 아티스트 라인업이 예쁘게 들어가도록 선택 개수 제한.
* **7가지 컬러 테마**:
  - 💖 핑크 (Pink Glow)
  - 🩶 회색 (Dark Slate Gray)
  - 💚 그린 (Emerald Green)
  - 💙 블루 (Cyan Blue)
  - 💛 옐로우 (Warm Yellow)
  - 🤍 화이트 (Pure White)
  - 🌈 알록달록 (Neon Rainbow)
* **스마트 글자색 대비**: 배경 테마(화이트/옐로우 vs 블랙/그린/블루 등)에 따라 글자색이 자동으로 검은색/흰색으로 전환되어 뛰어난 가독성 제공.
* **고해상도 이미지 다운로드**: `html2canvas` 기반 무테두리 19.5:9 비율 PNG 저장 지원.

---

### 2. 📸 공연 사진/동영상 자동 아카이빙 (Page 2)
* **촬영 시간 자동 분석**: 페스티벌 현장에서 폰으로 촬영한 사진/동영상을 업로드하면 `file.lastModified` 시각을 기반으로 분석합니다.
* **타임테이블 자동 매칭**: 추출된 아티스트 공연 시작~종료 시간과 촬영 시각을 비교하여 아티스트별 앨범 카드로 자동 분류합니다.
* **시간대 중복 처리 ("A 또는 B")**: 동시간대 타 무대 공연과 시간이 겹칠 경우 **`아티스트 A 또는 아티스트 B (시간대 중복)`**으로 명확하게 그룹핑됩니다.
* **무대 색상 연동**: 앨범 카드 제목과 강조 테두리에 무대 고유 색상을 반영합니다.

---

## 🛠️ 기술 스택 (Tech Stack)

* **Backend**: Python 3.14, Flask, `google-genai` (Official Google GenAI SDK), `Pillow`, `python-dotenv`
* **Frontend**: HTML5, Vanilla CSS3 (White Monotone Theme), JavaScript (ES6+), FontAwesome 6, `html2canvas`
* **AI Model**: Google Gemini Vision (`gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-3.5-flash-lite` 등 다중 모델 자동 우회)

---

## 🚀 실행 방법 (Quick Start)

### 1. 환경 변수 설정
프로젝트 루트 경로에 `.env` 파일을 생성하고 구글 Gemini API 키를 입력합니다:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 2. 서버 구동
```powershell
py app.py
```

### 3. 브라우저 접속
> `http://127.0.0.1:5000`

---

## 📂 프로젝트 구조 (Project Structure)

```text
rockfest-planner/
├── app.py                 # Flask 백엔드 서버 & Gemini Vision API 연동 (다중 모델 우회 포함)
├── requirements.txt       # 파이썬 의존성 패키지 목록
├── .env.example           # 환경변수 템플릿 파일
├── .gitignore             # Git 추적 제외 목록 (.env, venv 등)
├── README.md              # 프로젝트 종합 가이드 문서
├── static/
│   ├── css/
│   │   └── style.css      # 화이트 모노톤 디자인 및 7종 테마 스타일
│   └── js/
│       └── app.js         # DOM 조작, 10개 선택 제한, 아카이빙 A 또는 B 분류, PNG 다운로드
└── templates/
    └── index.html         # 메인 HTML (2페이지 탭 구조)
```

---

## 🔐 보안 및 깃허브 (Security & GitHub)
* 본 프로젝트는 `git push` 시 `.env` 파일과 `venv/` 폴더가 `.gitignore`에 등록되어 있어 계정 정보나 개인 API Key가 유출되지 않도록 설정되어 있습니다.
* GitHub Repository: [https://github.com/ainahwang/rockfest-planner](https://github.com/ainahwang/rockfest-planner)
