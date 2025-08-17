# Maestro AI - 회의 관리 시스템

Maestro AI는 AI 기반 회의 관리 시스템으로, 회의 일정 관리, 안건 관리, 회의록 작성, Follow-up 관리 등의 기능을 제공합니다.

## 🚀 주요 기능

### 회의 관리
- 회의 일정 등록 및 관리
- Webex 연동 (링크, 미팅 키, 패스워드)
- 참석자 관리
- 회의 상태 추적 (예정, 진행중, 완료, 취소)

### 안건 관리
- 회의별 안건 등록 및 관리
- 발표자 및 발표 시간 설정
- 자료 링크 관리
- 음성 스크립트 및 AI 분석 자료 저장

### 회의록 관리
- 실시간 회의록 스케치 작성
- 최종 회의록 생성
- 논의 및 결정 사항 기록
- 담당 부서 지정

### Follow-up 관리
- 안건별 지시사항 등록
- 진행 상황 추적 (신호등 시스템)
- 담당자 지정 및 완료 예정일 관리
- 상태 관리 (대기, 진행중, 완료)

### 파일 관리
- 회의 자료 업로드 및 관리
- 음성 파일 저장 및 처리
- 회의록 PDF 생성 및 배포
- AWS S3 기반 안전한 파일 저장

## 🛠 기술 스택

### Frontend
- **React 18** + **TypeScript**
- **CSS3** (커스텀 스타일링)
- **React Router** (라우팅)
- **jsPDF** (PDF 생성)

### Backend
- **Node.js** + **Express.js**
- **PostgreSQL** (데이터베이스)
- **AWS S3** (파일 저장)
- **JWT** (인증)
- **bcryptjs** (비밀번호 암호화)

### 개발 도구
- **TypeScript** (타입 안전성)
- **ESLint** (코드 품질)
- **Git** (버전 관리)

## 📁 프로젝트 구조

```
Maestro_AI/
├── src/                          # Frontend 소스 코드
│   ├── components/               # React 컴포넌트
│   │   ├── Header.tsx           # 헤더 컴포넌트
│   │   ├── MeetingTable.tsx     # 회의 테이블
│   │   ├── MeetingRegistrationPage.tsx  # 회의 등록
│   │   ├── ActionButtons.tsx    # 액션 버튼들
│   │   ├── CalendarPicker.tsx   # 달력 선택기
│   │   ├── TimePicker.tsx       # 시간 선택기
│   │   ├── SearchBar.tsx        # 검색 바
│   │   ├── EmailDistributionModal.tsx  # 이메일 배포 모달
│   │   ├── MeetingRecordingModal.tsx   # 회의 녹화 모달
│   │   └── VoiceRecognitionModal.tsx   # 음성 인식 모달
│   ├── services/                 # API 서비스
│   │   └── api.ts               # 백엔드 API 연동
│   ├── types/                    # TypeScript 타입 정의
│   │   └── Meeting.ts           # 회의 관련 타입
│   ├── data/                     # 정적 데이터
│   │   └── meetings.ts          # 샘플 회의 데이터
│   └── fonts/                    # 폰트 파일
│       └── malgun.ttf           # 맑은 고딕 폰트
├── backend/                      # Backend 서버
│   ├── routes/                   # API 라우트
│   │   ├── meetings.js          # 회의 관련 API
│   │   ├── agendas.js           # 안건 관련 API
│   │   ├── minutes.js           # 회의록 관련 API
│   │   ├── followups.js         # Follow-up 관련 API
│   │   ├── files.js             # 파일 관리 API
│   │   └── auth.js              # 인증 관련 API
│   ├── config/                   # 설정 파일
│   │   └── database.js          # 데이터베이스 연결
│   ├── middleware/               # 미들웨어
│   │   └── auth.js              # JWT 인증 미들웨어
│   ├── database/                 # 데이터베이스
│   │   └── schema.sql           # PostgreSQL 스키마
│   ├── server.js                 # 메인 서버 파일
│   ├── package.json              # 백엔드 의존성
│   └── README.md                 # 백엔드 사용법
├── public/                       # 정적 파일
│   └── index.html               # HTML 템플릿
├── package.json                  # Frontend 의존성
├── tsconfig.json                 # TypeScript 설정
└── README.md                     # 프로젝트 설명서
```

## 🚀 시작하기

### 1. Frontend 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm start
```

Frontend는 `http://localhost:3000`에서 실행됩니다.

### 2. Backend 실행

```bash
# Backend 디렉토리로 이동
cd backend

# 의존성 설치
npm install

# 환경 변수 설정 (.env 파일 생성)
cp env.example .env
# .env 파일을 편집하여 필요한 설정 입력

# PostgreSQL 데이터베이스 설정
# 1. PostgreSQL 설치 및 실행
# 2. 데이터베이스 생성: CREATE DATABASE maestro_ai_db;
# 3. 스키마 실행: psql -U username -d maestro_ai_db -f database/schema.sql

# 개발 서버 실행
npm run dev
```

Backend는 `http://localhost:5000`에서 실행됩니다.

### 3. 환경 변수 설정

`.env` 파일에 다음 내용을 설정하세요:

```env
# 서버 설정
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# 데이터베이스 설정
DB_HOST=localhost
DB_PORT=5432
DB_NAME=maestro_ai_db
DB_USER=your_username
DB_PASSWORD=your_password

# JWT 설정
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# AWS S3 설정
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=ap-northeast-2
AWS_S3_BUCKET=maestro-ai-files
```

## 📊 데이터베이스 스키마

### 주요 테이블

1. **users** - 사용자 정보 (ID, 사용자명, 이메일, 비밀번호, 조직, 역할)
2. **meetings** - 회의 정보 (제목, 일시, 장소, 작성자, 참석자, Webex 정보, 상태)
3. **agendas** - 회의 안건 (제목, 유형, 발표 시간, 발표자, 내용, 음성 스크립트, AI 분석)
4. **minutes** - 회의록 (스케치, 최종 내용, 논의 사항, 담당 부서)
5. **followups** - Follow-up 항목 (지시사항, 상태, 담당자, 신호등, 완료 예정일)
6. **files** - 파일 정보 (파일명, 경로, 타입, 크기, S3 키, 카테고리)

## 🔐 인증 시스템

- **JWT 기반 인증**: 안전한 토큰 기반 인증
- **비밀번호 암호화**: bcryptjs를 사용한 안전한 비밀번호 저장
- **권한 관리**: 사용자 역할 기반 접근 제어

## 📁 파일 관리

- **AWS S3 연동**: 안전하고 확장 가능한 파일 저장
- **파일 타입 제한**: 보안을 위한 허용 파일 형식 제한
- **음성 파일 처리**: 음성 인식 및 AI 분석을 위한 특별 처리

## 🌐 API 엔드포인트

### 인증
- `POST /api/auth/register` - 사용자 등록
- `POST /api/auth/login` - 로그인
- `GET /api/auth/me` - 현재 사용자 정보

### 회의 관리
- `GET /api/meetings` - 회의 목록
- `POST /api/meetings` - 회의 생성
- `PUT /api/meetings/:id` - 회의 수정
- `DELETE /api/meetings/:id` - 회의 삭제

### 안건 관리
- `GET /api/agendas/meeting/:id` - 회의별 안건
- `POST /api/agendas` - 안건 생성
- `PATCH /api/agendas/:id/voice-script` - 음성 스크립트 업데이트

### 회의록 관리
- `GET /api/minutes/meeting/:id` - 회의별 회의록
- `POST /api/minutes` - 회의록 생성
- `PATCH /api/minutes/:id/sketch` - 스케치 업데이트

### Follow-up 관리
- `GET /api/followups/meeting/:id` - 회의별 Follow-up
- `POST /api/followups` - Follow-up 생성
- `PATCH /api/followups/:id/status` - 상태 업데이트

### 파일 관리
- `POST /api/files/upload` - 파일 업로드
- `GET /api/files/:id/download` - 파일 다운로드
- `DELETE /api/files/:id` - 파일 삭제

## 🎯 주요 기능 설명

### 1. 회의 등록 및 관리
- 직관적인 폼을 통한 회의 정보 입력
- 달력과 시간 선택기를 통한 편리한 일정 설정
- Webex 정보 연동으로 온라인 회의 지원

### 2. 안건별 음성 인식
- 음성 파일 업로드 및 저장
- AI 기반 음성-텍스트 변환
- 안건별 음성 스크립트 관리

### 3. 실시간 회의록 작성
- 회의 진행 중 실시간 스케치 작성
- 최종 회의록 생성 및 편집
- 논의 사항 및 결정 사항 체계적 정리

### 4. Follow-up 추적 시스템
- 신호등 시스템을 통한 시각적 진행 상황 표시
- 담당자별 작업 할당 및 완료 예정일 관리
- 상태별 필터링 및 검색 기능

### 5. 파일 관리 및 배포
- 다양한 파일 형식 지원 (PDF, Word, Excel, 음성 파일)
- AWS S3를 통한 안전한 파일 저장
- 회의록 PDF 생성 및 이메일 배포

## 🔧 개발 가이드

### 새로운 컴포넌트 추가
1. `src/components/` 폴더에 컴포넌트 파일 생성
2. TypeScript 인터페이스 정의
3. 필요한 경우 CSS 파일 생성
4. 메인 App.tsx에 라우팅 추가

### 새로운 API 추가
1. `backend/routes/` 폴더에 라우터 파일 생성
2. `server.js`에 라우터 등록
3. `src/services/api.ts`에 프론트엔드 API 함수 추가

### 데이터베이스 스키마 변경
1. `backend/database/schema.sql` 파일 수정
2. 마이그레이션 스크립트 작성 (필요시)
3. 관련 API 및 타입 정의 업데이트

## 🚀 배포

### Frontend 배포
```bash
npm run build
# build 폴더를 웹 서버에 배포
```

### Backend 배포
```bash
cd backend
npm run build
# 프로덕션 환경 변수 설정
npm start
```

### Docker 배포
```bash
# Frontend
docker build -t maestro-ai-frontend .
docker run -p 3000:3000 maestro-ai-frontend

# Backend
cd backend
docker build -t maestro-ai-backend .
docker run -p 5000:5000 maestro-ai-backend
```

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 📞 문의

프로젝트에 대한 문의사항이 있으시면 이슈를 생성해 주세요.

---

**Maestro AI** - AI 기반 회의 관리 시스템으로 더 효율적인 회의를 만들어보세요! 🚀 