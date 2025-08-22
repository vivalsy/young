@echo off
echo Maestro AI Backend Server 시작 중...
echo.

cd backend

echo 의존성 설치 중...
npm install

echo.
echo 환경 변수 파일을 확인하세요:
echo 1. backend 폴더에 .env 파일이 있는지 확인
echo 2. 데이터베이스 연결 정보가 올바른지 확인
echo 3. AWS S3 설정이 완료되었는지 확인
echo.

echo 서버를 시작합니다...
npm run dev

pause
