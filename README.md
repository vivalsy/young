# Maestro AI DB - 회의 관리 및 AI 분석 시스템

## 🚀 주요 기능

### 📝 회의 관리
- 회의 생성, 수정, 삭제
- 안건별 회의 진행 관리
- 실시간 음성 녹음 및 스크립트 관리

### 🎯 **업그레이드된 AI 분석 시스템**
- **지능적 회의록 통합**: 기존 회의록과 새로운 내용을 AI가 자동으로 통합
- **상황별 프롬프트 최적화**: 신규 생성/업데이트 모드에 따른 동적 프롬프트 생성
- **구조화된 회의록 형식**: 
  - 주요 결정 사항 (Key Decisions)
  - 핵심 논의 내용 (Key Discussion Points)  
  - 기타 참고 사항 (Others)
  - 실행 항목 (Action Items)
- **Azure OpenAI Service 연동**: GPT-4 기반 고품질 회의록 생성

### 📊 데이터 관리
- 로컬 스토리지 기반 데이터 저장
- 회의별 통계 및 분석 결과 조회
- 화자 감지 및 스크립트 관리

## 🛠️ 기술 스택

- **Frontend**: React + TypeScript
- **AI Service**: Azure OpenAI Service (GPT-4)
- **Storage**: Local Storage (개발용)
- **Styling**: CSS3

## 🚀 시작하기

### 1. 의존성 설치
```bash
npm install
```

### 2. 프론트엔드 실행
```bash
npm start
```

### 3. AI 분석 기능 테스트
```bash
# test-ai-analysis.html 파일을 브라우저에서 열어서 테스트
```

## 🔧 AI 분석 기능 사용법

### 신규 회의록 생성
```javascript
// 새로운 음성인식 스크립트로 회의록 생성
const result = await azureOpenAIService.analyzeScriptsByAgenda(
  scripts, 
  '안건 제목', 
  '회의 컨텍스트'
);
```

### 기존 회의록 업데이트
```javascript
// 기존 회의록에 새로운 내용 추가하여 업데이트
const result = await azureOpenAIService.analyzeScriptsByAgenda(
  newScripts, 
  '안건 제목', 
  '회의 컨텍스트',
  existingSummary,    // 기존 회의록 요약
  existingActionItems // 기존 실행 항목
);
```

### 전체 회의 분석
```javascript
// 회의의 모든 녹음을 통합하여 전체 분석
const result = await azureOpenAIService.generateMeetingSummary(
  recordings,
  '회의 제목',
  '회의 날짜',
  previousSummary,    // 기존 회의록 (선택사항)
  previousActionItems // 기존 실행 항목 (선택사항)
);
```

## 📋 AI 분석 결과 구조

```javascript
{
  summary: "전체 회의록 내용",
  actionItems: "실행 항목 섹션",
  keyDecisions: "주요 결정 사항",
  keyDiscussionPoints: "핵심 논의 내용", 
  others: "기타 참고 사항",
  rawResponse: "AI 원본 응답"
}
```

## 🔐 환경 설정

Azure OpenAI Service 사용을 위해 다음 설정이 필요합니다:

```javascript
const AZURE_OPENAI_CONFIG = {
  apiType: "azure",
  apiBase: "YOUR_AZURE_OPENAI_ENDPOINT",
  apiVersion: "2025-01-01-preview", 
  apiKey: "YOUR_API_KEY",
  deploymentName: "YOUR_DEPLOYMENT_NAME"
};
```

## 📱 주요 컴포넌트

- **MeetingRegistrationPage**: 회의 등록 및 관리
- **MeetingTable**: 회의 목록 및 상태 관리
- **VoiceRecognitionModal**: 음성 인식 및 녹음
- **MeetingRecordingModal**: 녹음 세션 관리
- **EmailDistributionModal**: 회의록 이메일 발송

## 🧪 테스트

AI 분석 기능을 테스트하려면 `test-ai-analysis.html` 파일을 사용하세요:

1. **신규 분석 테스트**: 새로운 스크립트로 회의록 생성
2. **업데이트 테스트**: 기존 회의록에 새 내용 추가
3. **상세 결과 보기**: AI 분석 결과의 각 섹션별 내용 확인

## 📈 향후 계획

- [ ] 실시간 음성 인식 연동
- [ ] 다국어 지원
- [ ] 클라우드 데이터베이스 연동
- [ ] 모바일 앱 개발
- [ ] 고급 AI 분석 기능 추가

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 📞 문의

프로젝트에 대한 문의사항이 있으시면 이슈를 생성해 주세요.