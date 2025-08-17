# Maestro AI Backend Server

Maestro AI 회의 관리 시스템의 백엔드 서버입니다.

## 기술 스택

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **File Storage**: AWS S3
- **Authentication**: JWT (JSON Web Token)
- **Security**: bcryptjs, helmet, express-rate-limit

## 설치 및 실행

### 1. 의존성 설치

```bash
cd backend
npm install
```

### 2. 환경 변수 설정

`.env` 파일을 생성하고 다음 내용을 입력하세요:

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

# AWS S3 설정 (파일 저장용)
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=ap-northeast-2
AWS_S3_BUCKET=maestro-ai-files

# Webex API 설정
WEBEX_ACCESS_TOKEN=your_webex_token
WEBEX_BASE_URL=https://webexapis.com/v1
```

### 3. PostgreSQL 데이터베이스 설정

1. PostgreSQL을 설치하고 실행합니다.
2. 데이터베이스를 생성합니다:
   ```sql
   CREATE DATABASE maestro_ai_db;
   ```
3. `database/schema.sql` 파일을 실행하여 테이블을 생성합니다:
   ```bash
   psql -U your_username -d maestro_ai_db -f database/schema.sql
   ```

### 4. 서버 실행

```bash
# 개발 모드 (nodemon 사용)
npm run dev

# 프로덕션 모드
npm start
```

서버는 기본적으로 `http://localhost:5000`에서 실행됩니다.

## API 엔드포인트

### 인증 (Authentication)

- `POST /api/auth/register` - 사용자 등록
- `POST /api/auth/login` - 사용자 로그인
- `GET /api/auth/me` - 현재 사용자 정보 조회
- `POST /api/auth/change-password` - 비밀번호 변경

### 회의 (Meetings)

- `GET /api/meetings` - 모든 회의 조회
- `GET /api/meetings/:id` - 특정 회의 조회
- `POST /api/meetings` - 새 회의 생성
- `PUT /api/meetings/:id` - 회의 수정
- `DELETE /api/meetings/:id` - 회의 삭제
- `PATCH /api/meetings/:id/status` - 회의 상태 업데이트

### 안건 (Agendas)

- `GET /api/agendas/meeting/:meetingId` - 특정 회의의 모든 안건 조회
- `GET /api/agendas/:id` - 특정 안건 조회
- `POST /api/agendas` - 새 안건 생성
- `PUT /api/agendas/:id` - 안건 수정
- `DELETE /api/agendas/:id` - 안건 삭제
- `PATCH /api/agendas/:id/voice-script` - 음성 스크립트 업데이트
- `PATCH /api/agendas/:id/ai-analysis` - AI 분석 자료 업데이트

### 회의록 (Minutes)

- `GET /api/minutes/meeting/:meetingId` - 특정 회의의 모든 회의록 조회
- `GET /api/minutes/:id` - 특정 회의록 조회
- `POST /api/minutes` - 새 회의록 생성
- `PUT /api/minutes/:id` - 회의록 수정
- `DELETE /api/minutes/:id` - 회의록 삭제
- `PATCH /api/minutes/:id/sketch` - 회의록 스케치 업데이트
- `PATCH /api/minutes/:id/final` - 최종 회의록 업데이트

### Follow-up

- `GET /api/followups/meeting/:meetingId` - 특정 회의의 모든 Follow-up 조회
- `GET /api/followups/:id` - 특정 Follow-up 조회
- `POST /api/followups` - 새 Follow-up 생성
- `PUT /api/followups/:id` - Follow-up 수정
- `DELETE /api/followups/:id` - Follow-up 삭제
- `PATCH /api/followups/:id/status` - 상태 업데이트
- `PATCH /api/followups/:id/traffic-light` - 신호등 상태 업데이트
- `PATCH /api/followups/:id/completion-date` - 완료 예정일 업데이트

### 파일 관리 (Files)

- `POST /api/files/upload` - 파일 업로드
- `GET /api/files/meeting/:meetingId` - 특정 회의의 모든 파일 조회
- `GET /api/files/agenda/:agendaId` - 특정 안건의 모든 파일 조회
- `GET /api/files/:id/download` - 파일 다운로드 URL 생성
- `DELETE /api/files/:id` - 파일 삭제
- `PATCH /api/files/:id/voice-data` - 음성 데이터 업데이트

## 데이터베이스 스키마

### 주요 테이블

1. **users** - 사용자 정보
2. **meetings** - 회의 정보
3. **agendas** - 회의 안건
4. **minutes** - 회의록
5. **followups** - Follow-up 항목
6. **files** - 파일 정보

### 관계

- `meetings` ← `agendas` (1:N)
- `meetings` ← `minutes` (1:N)
- `meetings` ← `followups` (1:N)
- `meetings` ← `files` (1:N)
- `agendas` ← `minutes` (1:N)
- `agendas` ← `files` (1:N)

## 보안 기능

- **JWT 인증**: 모든 보호된 API에 JWT 토큰 필요
- **비밀번호 해시화**: bcryptjs를 사용한 안전한 비밀번호 저장
- **Rate Limiting**: API 요청 제한으로 DDoS 공격 방지
- **Helmet**: 보안 헤더 설정
- **CORS**: 프론트엔드와의 안전한 통신

## 파일 저장

- **AWS S3**: 모든 파일은 S3 버킷에 저장
- **파일 타입 제한**: 허용된 파일 형식만 업로드 가능
- **파일 크기 제한**: 50MB까지 업로드 가능
- **보안**: 서명된 URL을 통한 안전한 파일 다운로드

## 음성 인식 및 AI 분석

- **음성 스크립트**: 안건별 음성 파일의 텍스트 변환 결과 저장
- **AI 분석**: 음성 인식 AI의 분석 결과 저장
- **Blob 형태**: 음성 데이터를 효율적으로 저장하고 로드

## 개발 가이드

### 새로운 API 추가

1. `routes/` 폴더에 새로운 라우터 파일 생성
2. `server.js`에 라우터 등록
3. 필요한 경우 새로운 데이터베이스 테이블 생성

### 에러 처리

모든 API는 일관된 에러 응답 형식을 사용합니다:

```json
{
  "message": "에러 메시지",
  "error": "상세 에러 정보 (개발 모드에서만)"
}
```

### 로깅

중요한 작업과 에러는 콘솔에 로깅됩니다. 프로덕션 환경에서는 적절한 로깅 시스템을 사용하세요.

## 배포

### Docker 사용

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

### 환경 변수

프로덕션 환경에서는 반드시 다음 환경 변수를 설정하세요:
- `NODE_ENV=production`
- `JWT_SECRET` (강력한 비밀키)
- 데이터베이스 연결 정보
- AWS S3 인증 정보

## 문제 해결

### 일반적인 문제

1. **데이터베이스 연결 실패**: PostgreSQL 서비스가 실행 중인지 확인
2. **JWT 오류**: `JWT_SECRET` 환경 변수가 설정되었는지 확인
3. **파일 업로드 실패**: AWS S3 인증 정보와 버킷 권한 확인

### 로그 확인

서버 실행 시 콘솔에 출력되는 로그를 확인하여 문제를 진단할 수 있습니다.

## 라이선스

MIT License
