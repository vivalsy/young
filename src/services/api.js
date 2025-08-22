// 로컬 스토리지 기반 데이터 관리
class LocalStorageService {
  constructor() {
    this.storageKey = 'maestro_ai_data';
    this.initializeStorage();
  }

  // 스토리지 초기화
  initializeStorage() {
    if (!localStorage.getItem(this.storageKey)) {
      const initialData = {
        meetings: [],
        agendas: [],
        recordings: [],
        nextId: 1
      };
      localStorage.setItem(this.storageKey, JSON.stringify(initialData));
    }
  }

  // 데이터 가져오기
  getData() {
    const data = localStorage.getItem(this.storageKey);
    return data ? JSON.parse(data) : { meetings: [], agendas: [], recordings: [], nextId: 1 };
  }

  // 데이터 저장하기
  saveData(data) {
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  }

  // 다음 ID 생성
  getNextId() {
    const data = this.getData();
    const nextId = data.nextId;
    data.nextId += 1;
    this.saveData(data);
    return nextId;
  }
}

const localStorageService = new LocalStorageService();

// Azure OpenAI Service 설정
const AZURE_OPENAI_CONFIG = {
  apiType: "azure",
  apiBase: "https://oa-ms-aicontest.openai.azure.com/",
  apiVersion: "2025-01-01-preview",
  apiKey: "5yOanaqCN3zuz4Lws2cfGae8UFxK5hyQmhMcgPGr5KY2AiqCy47IJQQJ99BGACYeBjFXJ3w3AAABACOG35lg",
  deploymentName: "gpt-4.1-mini"
};

// Azure OpenAI Service를 사용한 AI 분석
class AzureOpenAIService {
  constructor() {
    this.config = AZURE_OPENAI_CONFIG;
  }

  // Azure OpenAI API 호출
  async callAzureOpenAI(messages, temperature = 0.7) {
    try {
      const response = await fetch(`${this.config.apiBase}/openai/deployments/${this.config.deploymentName}/chat/completions?api-version=${this.config.apiVersion}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': this.config.apiKey
        },
        body: JSON.stringify({
          messages: messages,
          temperature: temperature,
          max_tokens: 2500, // 업데이트 작업을 위해 토큰 길이를 여유있게 설정
          top_p: 0.95,
          frequency_penalty: 0,
          presence_penalty: 0,
          stop: null
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Azure OpenAI API 오류: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Azure OpenAI API 응답 형식이 올바르지 않습니다.');
      }
      
      return data.choices[0].message.content;
    } catch (error) {
      console.error('Azure OpenAI API 호출 오류:', error);
      throw new Error(`AI 분석 중 오류가 발생했습니다: ${error.message}`);
    }
  }

  // 안건별 스크립트 요약 및 액션아이템 도출 (업그레이드된 버전)
  async analyzeScriptsByAgenda(scripts, agendaTitle, meetingContext, previousSummary = "", previousActionItems = "") {
    try {
      // 스크립트를 텍스트로 결합
      const scriptText = scripts.map(script => 
        `[${script.speaker}]: ${script.text}`
      ).join('\n');

      // 시스템 프롬프트 정의
      const systemPrompt = `당신은 회의 내용을 분석하여 전문적인 회의록을 작성하고 업데이트하는 AI 비서입니다.
당신의 임무는 주어진 정보를 바탕으로, 아래 "회의록 형식"에 맞춰 명확하고 구조화된 문서를 생성하는 것입니다.
최종 결과물은 항상 완전한 형태의 회의록이어야 합니다.`;

      let userPrompt = "";
      
      // (핵심 로직) 이전 회의록이 있는지 여부에 따라 프롬프트를 다르게 구성
      if (previousSummary && previousSummary.trim() && previousSummary !== "해당 사항 없음") {
        // === 업데이트 요청 프롬프트 ===
        console.log("✅ 기존 회의록 '업데이트' 모드로 AI 프롬프트를 생성합니다.");
        userPrompt = `아래에 제공된 [기존 회의록] 내용에 [새로운 대화 내용]을 지능적으로 통합하여 하나의 완벽한 회의록으로 재작성해주세요.

**[당신의 임무]**
1.  [새로운 대화 내용]을 분석하여 핵심 정보를 추출합니다.
2.  추출된 정보가 [기존 회의록]의 내용과 관련이 있다면, 해당 항목을 보완하거나 수정하세요.
3.  추출된 정보가 완전히 새로운 내용이라면, "회의록 형식"에 맞춰 적절한 곳에 새 항목으로 추가하세요.
4.  단순히 내용을 이어 붙이는 것이 아니라, 전체적인 맥락이 자연스럽게 이어지도록 문장을 다듬고 재구성해야 합니다.
5.  최종 결과물은 아래 "회의록 형식"을 반드시 준수해야 하며, 모든 내용이 통합된 완전한 버전이어야 합니다.

### 회의록 형식 ###
##### 1. 주요 결정 사항 (Key Decisions)
##### 2. 핵심 논의 내용 (Key Discussion Points)
##### 3. 기타 참고 사항 (Others)
##### 4. 실행 항목 (Action Items)

---
### [기존 회의록 요약]
${previousSummary}

### [기존 실행 항목]
${previousActionItems}

---
### [새로운 대화 내용 (이것을 통합하세요)]
${scriptText}
---

이제, 위 모든 정보를 바탕으로 업데이트된 최종 회의록을 작성해주세요.`;
      } else {
        // === 신규 생성 요청 프롬프트 ===
        console.log("✅ '신규' 회의록 생성 모드로 AI 프롬프트를 생성합니다.");
        userPrompt = `다음 [회의 대화록 원문]을 분석하여, 아래 "회의록 형식"에 맞춰 전문적인 요약 문서를 만들어 주세요.

### 회의록 형식 ###
##### 1. 주요 결정 사항 (Key Decisions)
##### 2. 핵심 논의 내용 (Key Discussion Points)
##### 3. 기타 참고 사항 (Others)
##### 4. 실행 항목 (Action Items)

---
### [회의 대화록 원문]
${scriptText}
---`;
      }

      const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ];

      // Azure OpenAI API 호출 (업데이트 작업을 위해 토큰 길이를 여유있게 설정)
      const aiResponse = await this.callAzureOpenAI(messages, 0.3);
      
      // 전체 응답에서 '요약'과 '실행 항목' 분리
      let summaryPart = aiResponse;
      let actionItemsPart = "해당 사항 없음";
      
      // 정규표현식을 사용하여 실행 항목 섹션 찾기
      const actionItemsMatch = aiResponse.match(/(#####\s*(4\.|)\s*(실행\s*항목|Action\s*Items).*)/i);
      if (actionItemsMatch) {
        const splitPoint = aiResponse.indexOf(actionItemsMatch[0]);
        summaryPart = aiResponse.substring(0, splitPoint).trim();
        actionItemsPart = aiResponse.substring(splitPoint).trim();
      }

      return {
        success: true,
        analysis: {
          summary: summaryPart,
          actionItems: actionItemsPart,
          keyDecisions: this.extractSectionContent(summaryPart, "주요 결정 사항"),
          keyDiscussionPoints: this.extractSectionContent(summaryPart, "핵심 논의 내용"),
          others: this.extractSectionContent(summaryPart, "기타 참고 사항"),
          rawResponse: aiResponse
        }
      };

    } catch (error) {
      console.error('스크립트 분석 오류:', error);
      return {
        success: false,
        error: error.message,
        analysis: null
      };
    }
  }

  // 섹션별 내용 추출 헬퍼 메서드
  extractSectionContent(text, sectionName) {
    try {
      const sectionRegex = new RegExp(`#####\\s*\\d*\\.?\\s*${sectionName}[\\s\\S]*?(?=#####|$)`, 'i');
      const match = text.match(sectionRegex);
      if (match) {
        // 섹션 제목 제거하고 내용만 반환
        const content = match[0].replace(/^#####\s*\d*\.?\s*[^:]*:?\s*/i, '').trim();
        return content || "해당 사항 없음";
      }
      return "해당 사항 없음";
    } catch (error) {
      console.error(`섹션 내용 추출 오류 (${sectionName}):`, error);
      return "해당 사항 없음";
    }
  }

  // 전체 회의 요약 생성 (업그레이드된 버전)
  async generateMeetingSummary(recordings, meetingTitle, meetingDate, previousSummary = "", previousActionItems = "") {
    try {
      // 모든 스크립트 수집
      const allScripts = recordings.flatMap(recording => recording.scripts);
      
      if (allScripts.length === 0) {
        return {
          success: false,
          error: "분석할 스크립트가 없습니다."
        };
      }

      const scriptText = allScripts.map(script => 
        `[${script.speaker}]: ${script.text}`
      ).join('\n');

      // 시스템 프롬프트 정의
      const systemPrompt = `당신은 회의 내용을 분석하여 전문적인 회의록을 작성하고 업데이트하는 AI 비서입니다.
당신의 임무는 주어진 정보를 바탕으로, 아래 "회의록 형식"에 맞춰 명확하고 구조화된 문서를 생성하는 것입니다.
최종 결과물은 항상 완전한 형태의 회의록이어야 합니다.`;

      let userPrompt = "";
      
      // (핵심 로직) 이전 회의록이 있는지 여부에 따라 프롬프트를 다르게 구성
      if (previousSummary && previousSummary.trim() && previousSummary !== "해당 사항 없음") {
        // === 업데이트 요청 프롬프트 ===
        console.log("✅ 기존 회의록 '업데이트' 모드로 AI 프롬프트를 생성합니다.");
        userPrompt = `아래에 제공된 [기존 회의록] 내용에 [새로운 대화 내용]을 지능적으로 통합하여 하나의 완벽한 회의록으로 재작성해주세요.

**[당신의 임무]**
1.  [새로운 대화 내용]을 분석하여 핵심 정보를 추출합니다.
2.  추출된 정보가 [기존 회의록]의 내용과 관련이 있다면, 해당 항목을 보완하거나 수정하세요.
3.  추출된 정보가 완전히 새로운 내용이라면, "회의록 형식"에 맞춰 적절한 곳에 새 항목으로 추가하세요.
4.  단순히 내용을 이어 붙이는 것이 아니라, 전체적인 맥락이 자연스럽게 이어지도록 문장을 다듬고 재구성해야 합니다.
5.  최종 결과물은 아래 "회의록 형식"을 반드시 준수해야 하며, 모든 내용이 통합된 완전한 버전이어야 합니다.

### 회의록 형식 ###
##### 1. 주요 결정 사항 (Key Decisions)
##### 2. 핵심 논의 내용 (Key Discussion Points)
##### 3. 기타 참고 사항 (Others)
##### 4. 실행 항목 (Action Items)

---
### [기존 회의록 요약]
${previousSummary}

### [기존 실행 항목]
${previousActionItems}

---
### [새로운 대화 내용 (이것을 통합하세요)]
${scriptText}
---

이제, 위 모든 정보를 바탕으로 업데이트된 최종 회의록을 작성해주세요.`;
      } else {
        // === 신규 생성 요청 프롬프트 ===
        console.log("✅ '신규' 회의록 생성 모드로 AI 프롬프트를 생성합니다.");
        userPrompt = `다음 [회의 대화록 원문]을 분석하여, 아래 "회의록 형식"에 맞춰 전문적인 요약 문서를 만들어 주세요.

### 회의록 형식 ###
##### 1. 주요 결정 사항 (Key Decisions)
##### 2. 핵심 논의 내용 (Key Discussion Points)
##### 3. 기타 참고 사항 (Others)
##### 4. 실행 항목 (Action Items)

---
### [회의 대화록 원문]
${scriptText}
---`;
      }

      const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ];

      // Azure OpenAI API 호출 (업데이트 작업을 위해 토큰 길이를 여유있게 설정)
      const aiResponse = await this.callAzureOpenAI(messages, 0.3);
      
      // 전체 응답에서 '요약'과 '실행 항목' 분리
      let summaryPart = aiResponse;
      let actionItemsPart = "해당 사항 없음";
      
      // 정규표현식을 사용하여 실행 항목 섹션 찾기
      const actionItemsMatch = aiResponse.match(/(#####\s*(4\.|)\s*(실행\s*항목|Action\s*Items).*)/i);
      if (actionItemsMatch) {
        const splitPoint = aiResponse.indexOf(actionItemsMatch[0]);
        summaryPart = aiResponse.substring(0, splitPoint).trim();
        actionItemsPart = aiResponse.substring(splitPoint).trim();
      }

      return {
        success: true,
        analysis: {
          summary: summaryPart,
          actionItems: actionItemsPart,
          keyDecisions: this.extractSectionContent(summaryPart, "주요 결정 사항"),
          keyDiscussionPoints: this.extractSectionContent(summaryPart, "핵심 논의 내용"),
          others: this.extractSectionContent(summaryPart, "기타 참고 사항"),
          rawResponse: aiResponse
        }
      };

    } catch (error) {
      console.error('회의 요약 생성 오류:', error);
      return {
        success: false,
        error: error.message,
        analysis: null
      };
    }
  }
}

const azureOpenAIService = new AzureOpenAIService();

// 회의 관련 API
export const meetingsApi = {
  // 모든 회의 조회
  getAll: async (params = {}) => {
    const data = localStorageService.getData();
    let meetings = [...data.meetings];
    
    // 상태 필터
    if (params.status) {
      meetings = meetings.filter(meeting => meeting.status === params.status);
    }
    
    // 검색 필터
    if (params.search) {
      const searchLower = params.search.toLowerCase();
      meetings = meetings.filter(meeting => 
        meeting.title.toLowerCase().includes(searchLower) ||
        meeting.organizer.toLowerCase().includes(searchLower) ||
        meeting.location.toLowerCase().includes(searchLower)
      );
    }
    
    // 정렬 (최신순)
    meetings.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // 페이지네이션
    const page = parseInt(params.page) || 1;
    const limit = parseInt(params.limit) || 10;
    const total = meetings.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedMeetings = meetings.slice(startIndex, endIndex);
    
    return {
      meetings: paginatedMeetings,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    };
  },
  
  // 회의 상세 조회
  getById: async (id) => {
    const data = localStorageService.getData();
    const meeting = data.meetings.find(m => m.id === parseInt(id));
    
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    // 관련 Agenda 조회
    const agendas = data.agendas
      .filter(a => a.meetingId === parseInt(id))
      .sort((a, b) => a.order - b.order);
    
    // 관련 녹음 조회
    const recordings = data.recordings
      .filter(r => r.meetingId === parseInt(id))
      .sort((a, b) => new Date(a.recordingInfo.startTime) - new Date(b.recordingInfo.startTime));
    
    return {
      meeting,
      agendas,
      recordings
    };
  },

  // 회의 AI 분석 수행
  analyzeMeeting: async (id) => {
    const data = localStorageService.getData();
    const meeting = data.meetings.find(m => m.id === parseInt(id));
    
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    // 해당 회의의 모든 녹음 조회
    const recordings = data.recordings.filter(r => r.meetingId === parseInt(id));
    
    if (recordings.length === 0) {
      throw new Error('분석할 녹음이 없습니다.');
    }
    
    try {
      // 기존 회의록 정보 가져오기 (업데이트 모드 지원)
      const previousSummary = meeting.meetingAnalysis?.summary || "";
      const previousActionItems = meeting.meetingAnalysis?.actionItems || "";
      
      // Azure OpenAI Service를 사용한 전체 회의 분석 (업데이트 모드 지원)
      const aiAnalysisResult = await azureOpenAIService.generateMeetingSummary(
        recordings,
        meeting.title,
        meeting.date,
        previousSummary,
        previousActionItems
      );
      
      if (aiAnalysisResult.success) {
        // 분석 결과를 회의 정보에 저장
        const meetingIndex = data.meetings.findIndex(m => m.id === parseInt(id));
        if (meetingIndex !== -1) {
          data.meetings[meetingIndex].meetingAnalysis = {
            ...aiAnalysisResult.analysis,
            analyzedAt: new Date().toISOString(),
            recordingCount: recordings.length,
            totalScripts: recordings.reduce((total, r) => total + (r.scripts?.length || 0), 0),
            isUpdate: previousSummary ? true : false // 업데이트 여부 표시
          };
          data.meetings[meetingIndex].updatedAt = new Date().toISOString();
        }
        
        localStorageService.saveData(data);
      }
      
      return {
        message: previousSummary ? '회의록이 성공적으로 업데이트되었습니다.' : '회의 AI 분석이 완료되었습니다.',
        meetingAnalysis: aiAnalysisResult.analysis,
        success: aiAnalysisResult.success,
        recordingCount: recordings.length,
        isUpdate: previousSummary ? true : false
      };
    } catch (error) {
      console.error('회의 AI 분석 오류:', error);
      throw new Error(`회의 AI 분석 중 오류가 발생했습니다: ${error.message}`);
    }
  },

  // 회의 AI 분석 결과 조회
  getMeetingAnalysis: async (id) => {
    const data = localStorageService.getData();
    const meeting = data.meetings.find(m => m.id === parseInt(id));
    
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    return {
      meetingId: meeting.id,
      meetingAnalysis: meeting.meetingAnalysis || null,
      recordingCount: data.recordings.filter(r => r.meetingId === parseInt(id)).length,
      lastUpdated: meeting.updatedAt
    };
  },
  
  // 새 회의 생성
  create: async (meetingData) => {
    const data = localStorageService.getData();
    
    const newMeeting = {
      id: localStorageService.getNextId(),
      ...meetingData,
      createdBy: meetingData.createdBy || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    data.meetings.push(newMeeting);
    localStorageService.saveData(data);
    
    return {
      message: '회의가 성공적으로 생성되었습니다.',
      meeting: newMeeting
    };
  },
  
  // 회의 수정
  update: async (id, meetingData) => {
    const data = localStorageService.getData();
    const meetingIndex = data.meetings.findIndex(m => m.id === parseInt(id));
    
    if (meetingIndex === -1) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    data.meetings[meetingIndex] = {
      ...data.meetings[meetingIndex],
      ...meetingData,
      updatedAt: new Date().toISOString()
    };
    
    localStorageService.saveData(data);
    
    return {
      message: '회의가 성공적으로 수정되었습니다.',
      meeting: data.meetings[meetingIndex]
    };
  },
  
  // 회의 삭제
  delete: async (id) => {
    const data = localStorageService.getData();
    const meetingIndex = data.meetings.findIndex(m => m.id === parseInt(id));
    
    if (meetingIndex === -1) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    // 회의 삭제
    data.meetings.splice(meetingIndex, 1);
    
    // 관련 데이터 삭제
    data.agendas = data.agendas.filter(a => a.meetingId !== parseInt(id));
    data.recordings = data.recordings.filter(r => r.meetingId !== parseInt(id));
    
    localStorageService.saveData(data);
    
    return { message: '회의가 성공적으로 삭제되었습니다.' };
  },
  
  // 회의 상태 변경
  updateStatus: async (id, status) => {
    const data = localStorageService.getData();
    const meetingIndex = data.meetings.findIndex(m => m.id === parseInt(id));
    
    if (meetingIndex === -1) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    data.meetings[meetingIndex] = {
      ...data.meetings[meetingIndex],
      status,
      updatedAt: new Date().toISOString()
    };
    
    localStorageService.saveData(data);
    
    return {
      message: '회의 상태가 성공적으로 변경되었습니다.',
      meeting: data.meetings[meetingIndex]
    };
  },
  
  // 회의록 생성 및 이메일 발송
  generateRecord: async (id, recipients = []) => {
    const data = localStorageService.getData();
    const meeting = data.meetings.find(m => m.id === parseInt(id));
    
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    // 관련 데이터 조회
    const agendas = data.agendas
      .filter(a => a.meetingId === parseInt(id))
      .sort((a, b) => a.order - b.order);
    
    const recordings = data.recordings
      .filter(r => r.meetingId === parseInt(id))
      .sort((a, b) => new Date(a.recordingInfo.startTime) - new Date(b.recordingInfo.startTime));
    
    // 간단한 AI 분석 시뮬레이션
    const aiAnalysis = {
      summary: '회의록이 생성되었습니다.',
      keyPoints: ['주요 논의 사항'],
      actionItems: ['후속 조치'],
      sentiment: 'neutral',
      topics: ['일반'],
      decisions: ['결정 사항']
    };
    
    // 회의록 업데이트
    const meetingIndex = data.meetings.findIndex(m => m.id === parseInt(id));
    data.meetings[meetingIndex] = {
      ...meeting,
      record: {
        summary: aiAnalysis.summary,
        keyPoints: aiAnalysis.keyPoints,
        actionItems: aiAnalysis.actionItems.map(item => ({
          description: item,
          status: 'pending'
        }))
      },
      aiAnalysis: {
        summary: aiAnalysis.summary,
        sentiment: aiAnalysis.sentiment,
        keyTopics: aiAnalysis.topics,
        decisions: aiAnalysis.decisions
      },
      updatedAt: new Date().toISOString()
    };
    
    localStorageService.saveData(data);
    
    return {
      message: '회의록이 성공적으로 생성되었습니다.',
      aiAnalysis
    };
  },
  
  // 회의 초대 이메일 발송
  sendInvitation: async (id, recipients) => {
    const data = localStorageService.getData();
    const meeting = data.meetings.find(m => m.id === parseInt(id));
    
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    if (!recipients || recipients.length === 0) {
      throw new Error('수신자 이메일이 필요합니다.');
    }
    
    // 이메일 발송 시뮬레이션
    console.log('이메일 발송:', recipients, meeting.title);
    
    return { message: '회의 초대 이메일이 성공적으로 발송되었습니다.' };
  },
  
  // 통계 정보 조회
  getStats: async (id) => {
    const data = localStorageService.getData();
    const meeting = data.meetings.find(m => m.id === parseInt(id));
    
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    const agendas = data.agendas.filter(a => a.meetingId === parseInt(id));
    const recordings = data.recordings.filter(r => r.meetingId === parseInt(id));
    
    const stats = {
      totalAgendas: agendas.length,
      completedAgendas: agendas.filter(a => a.status === 'completed').length,
      totalRecordings: recordings.length,
      totalScripts: recordings.reduce((sum, r) => sum + (r.scripts?.length || 0), 0),
      totalDuration: recordings.reduce((sum, r) => sum + (r.recordingInfo.duration || 0), 0),
      detectedSpeakers: recordings.reduce((speakers, r) => {
        r.detectedSpeakers?.forEach(speaker => {
          if (!speakers.find(s => s.name === speaker.name)) {
            speakers.push(speaker);
          }
        });
        return speakers;
      }, [])
    };
    
    return stats;
  },
};

// Agenda 관련 API
export const agendasApi = {
  // 회의의 모든 Agenda 조회
  getByMeetingId: async (meetingId) => {
    const data = localStorageService.getData();
    return data.agendas
      .filter(a => a.meetingId === parseInt(meetingId))
      .sort((a, b) => a.order - b.order);
  },
  
  // Agenda 상세 조회
  getById: async (id) => {
    const data = localStorageService.getData();
    const agenda = data.agendas.find(a => a.id === parseInt(id));
    
    if (!agenda) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    return agenda;
  },
  
  // 새 Agenda 생성
  create: async (agendaData, files = []) => {
    const data = localStorageService.getData();
    
    // 회의 존재 확인
    const meeting = data.meetings.find(m => m.id === parseInt(agendaData.meetingId));
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    // 다음 순서 번호 계산
    const meetingAgendas = data.agendas.filter(a => a.meetingId === parseInt(agendaData.meetingId));
    const lastAgenda = meetingAgendas.sort((a, b) => b.order - a.order)[0];
    const nextOrder = lastAgenda ? lastAgenda.order + 1 : 1;
    
    const newAgenda = {
      id: localStorageService.getNextId(),
      ...agendaData,
      meetingId: parseInt(agendaData.meetingId),
      order: nextOrder,
      attachments: files.map(file => ({
        id: Date.now() + Math.random(),
        filename: file.name,
        originalName: file.name,
        size: file.size,
        mimeType: file.type
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    data.agendas.push(newAgenda);
    localStorageService.saveData(data);
    
    return {
      message: 'Agenda가 성공적으로 생성되었습니다.',
      agenda: newAgenda
    };
  },
  
  // Agenda 수정
  update: async (id, agendaData, files = []) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    const agenda = data.agendas[agendaIndex];
    const newAttachments = files.map(file => ({
      id: Date.now() + Math.random(),
      filename: file.name,
      originalName: file.name,
      size: file.size,
      mimeType: file.type
    }));
    
    data.agendas[agendaIndex] = {
      ...agenda,
      ...agendaData,
      attachments: [...(agenda.attachments || []), ...newAttachments],
      updatedAt: new Date().toISOString()
    };
    
    localStorageService.saveData(data);
    
    return {
      message: 'Agenda가 성공적으로 수정되었습니다.',
      agenda: data.agendas[agendaIndex]
    };
  },
  
  // Agenda 삭제
  delete: async (id) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    const agenda = data.agendas[agendaIndex];
    
    // 순서 재정렬
    data.agendas.forEach(a => {
      if (a.meetingId === agenda.meetingId && a.order > agenda.order) {
        a.order -= 1;
      }
    });
    
    // Agenda 삭제
    data.agendas.splice(agendaIndex, 1);
    localStorageService.saveData(data);
    
    return { message: 'Agenda가 성공적으로 삭제되었습니다.' };
  },
  
  // Agenda 순서 변경
  reorder: async (id, newOrder) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    const agenda = data.agendas[agendaIndex];
    const oldOrder = agenda.order;
    
    if (newOrder > oldOrder) {
      // 뒤로 이동
      data.agendas.forEach(a => {
        if (a.meetingId === agenda.meetingId && a.order > oldOrder && a.order <= newOrder) {
          a.order -= 1;
        }
      });
    } else if (newOrder < oldOrder) {
      // 앞으로 이동
      data.agendas.forEach(a => {
        if (a.meetingId === agenda.meetingId && a.order >= newOrder && a.order < oldOrder) {
          a.order += 1;
        }
      });
    }
    
    agenda.order = newOrder;
    localStorageService.saveData(data);
    
    return {
      message: 'Agenda 순서가 성공적으로 변경되었습니다.',
      agenda
    };
  },
  
  // Agenda 상태 변경
  updateStatus: async (id, status) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    data.agendas[agendaIndex] = {
      ...data.agendas[agendaIndex],
      status,
      updatedAt: new Date().toISOString()
    };
    
    localStorageService.saveData(data);
    
    return {
      message: 'Agenda 상태가 성공적으로 변경되었습니다.',
      agenda: data.agendas[agendaIndex]
    };
  },
  
  // 첨부 파일 삭제
  deleteAttachment: async (id, attachmentId) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    const agenda = data.agendas[agendaIndex];
    const attachmentIndex = agenda.attachments.findIndex(
      att => att.id === parseInt(attachmentId)
    );
    
    if (attachmentIndex === -1) {
      throw new Error('첨부 파일을 찾을 수 없습니다.');
    }
    
    // 배열에서 제거
    agenda.attachments.splice(attachmentIndex, 1);
    localStorageService.saveData(data);
    
    return { message: '첨부 파일이 성공적으로 삭제되었습니다.' };
  },
  
  // 전문 용어 추가
  addTechnicalTerm: async (id, term, definition) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    const agenda = data.agendas[agendaIndex];
    if (!agenda.technicalTerms) {
      agenda.technicalTerms = [];
    }
    
    agenda.technicalTerms.push({ 
      id: Date.now() + Math.random(),
      term, 
      definition 
    });
    
    localStorageService.saveData(data);
    
    return {
      message: '전문 용어가 성공적으로 추가되었습니다.',
      agenda
    };
  },
  
  // 전문 용어 삭제
  deleteTechnicalTerm: async (id, termId) => {
    const data = localStorageService.getData();
    const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
    
    if (agendaIndex === -1) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    const agenda = data.agendas[agendaIndex];
    const termIndex = agenda.technicalTerms.findIndex(
      term => term.id === parseInt(termId)
    );
    
    if (termIndex === -1) {
      throw new Error('전문 용어를 찾을 수 없습니다.');
    }
    
    agenda.technicalTerms.splice(termIndex, 1);
    localStorageService.saveData(data);
    
    return { message: '전문 용어가 성공적으로 삭제되었습니다.' };
  },

  // 안건별 AI 분석 수행
  analyzeAgenda: async (id) => {
    const data = localStorageService.getData();
    const agenda = data.agendas.find(a => a.id === parseInt(id));
    
    if (!agenda) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    // 해당 안건의 모든 녹음 조회
    const recordings = data.recordings.filter(r => r.agendaId === parseInt(id));
    
    if (recordings.length === 0) {
      throw new Error('분석할 녹음이 없습니다.');
    }
    
    // 모든 스크립트 수집
    const allScripts = recordings.flatMap(recording => recording.scripts);
    
    if (allScripts.length === 0) {
      throw new Error('분석할 스크립트가 없습니다.');
    }
    
    try {
      const meeting = data.meetings.find(m => m.id === agenda.meetingId);
      const meetingContext = meeting ? `${meeting.title} - ${meeting.organizer}` : '회의';
      
      // 기존 안건 분석 정보 가져오기 (업데이트 모드 지원)
      const previousSummary = agenda.aiAnalysis?.summary || "";
      const previousActionItems = agenda.aiAnalysis?.actionItems || "";
      
      // Azure OpenAI Service를 사용한 안건별 분석 (업데이트 모드 지원)
      const aiAnalysisResult = await azureOpenAIService.analyzeScriptsByAgenda(
        allScripts,
        agenda.title,
        meetingContext,
        previousSummary,
        previousActionItems
      );
      
      if (aiAnalysisResult.success) {
        // 분석 결과를 안건에 저장
        const agendaIndex = data.agendas.findIndex(a => a.id === parseInt(id));
        if (agendaIndex !== -1) {
          data.agendas[agendaIndex].aiAnalysis = {
            ...aiAnalysisResult.analysis,
            analyzedAt: new Date().toISOString(),
            scriptCount: allScripts.length,
            recordingCount: recordings.length,
            isUpdate: previousSummary ? true : false // 업데이트 여부 표시
          };
          data.agendas[agendaIndex].updatedAt = new Date().toISOString();
        }
        
        localStorageService.saveData(data);
      }
      
      return {
        message: previousSummary ? '안건 분석이 성공적으로 업데이트되었습니다.' : '안건별 AI 분석이 완료되었습니다.',
        agendaAnalysis: aiAnalysisResult.analysis,
        success: aiAnalysisResult.success,
        recordingCount: recordings.length,
        scriptCount: allScripts.length,
        isUpdate: previousSummary ? true : false
      };
    } catch (error) {
      console.error('안건별 AI 분석 오류:', error);
      throw new Error(`안건별 AI 분석 중 오류가 발생했습니다: ${error.message}`);
    }
  },

  // 안건 AI 분석 결과 조회
  getAgendaAnalysis: async (id) => {
    const data = localStorageService.getData();
    const agenda = data.agendas.find(a => a.id === parseInt(id));
    
    if (!agenda) {
      throw new Error('Agenda를 찾을 수 없습니다.');
    }
    
    return {
      agendaId: agenda.id,
      agendaAnalysis: agenda.aiAnalysis || null,
      recordingCount: data.recordings.filter(r => r.agendaId === parseInt(id)).length,
      lastUpdated: agenda.updatedAt
    };
  },
};

// 녹음 관련 API
export const recordingsApi = {
  // 회의의 모든 녹음 조회
  getByMeetingId: async (meetingId) => {
    const data = localStorageService.getData();
    return data.recordings
      .filter(r => r.meetingId === parseInt(meetingId))
      .sort((a, b) => new Date(a.recordingInfo.startTime) - new Date(b.recordingInfo.startTime));
  },
  
  // 녹음 상세 조회
  getById: async (id) => {
    const data = localStorageService.getData();
    const recording = data.recordings.find(r => r.id === parseInt(id));
    
    if (!recording) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    return recording;
  },
  
  // 새 녹음 세션 시작
  start: async (meetingId, agendaId = null) => {
    const data = localStorageService.getData();
    
    // 회의 존재 확인
    const meeting = data.meetings.find(m => m.id === parseInt(meetingId));
    if (!meeting) {
      throw new Error('회의를 찾을 수 없습니다.');
    }
    
    // Agenda 존재 확인
    if (agendaId) {
      const agenda = data.agendas.find(a => a.id === parseInt(agendaId));
      if (!agenda) {
        throw new Error('Agenda를 찾을 수 없습니다.');
      }
    }
    
    const recording = {
      id: localStorageService.getNextId(),
      meetingId: parseInt(meetingId),
      agendaId: agendaId ? parseInt(agendaId) : null,
      recordingInfo: {
        startTime: new Date().toISOString(),
        status: 'recording'
      },
      scripts: [],
      detectedSpeakers: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    data.recordings.push(recording);
    localStorageService.saveData(data);
    
    return {
      message: '녹음 세션이 시작되었습니다.',
      recording
    };
  },
  
  // 녹음 중지
  stop: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    const recording = data.recordings[recordingIndex];
    recording.recordingInfo.endTime = new Date().toISOString();
    recording.recordingInfo.status = 'stopped';
    recording.recordingInfo.duration = 
      (new Date(recording.recordingInfo.endTime) - new Date(recording.recordingInfo.startTime)) / 1000;
    recording.updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '녹음이 중지되었습니다.',
      recording
    };
  },
  
  // 녹음 일시정지
  pause: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    data.recordings[recordingIndex].recordingInfo.status = 'paused';
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '녹음이 일시정지되었습니다.',
      recording: data.recordings[recordingIndex]
    };
  },
  
  // 녹음 재개
  resume: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    data.recordings[recordingIndex].recordingInfo.status = 'recording';
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '녹음이 재개되었습니다.',
      recording: data.recordings[recordingIndex]
    };
  },
  
  // 스크립트 추가
  addScript: async (id, scriptData) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    const script = {
      id: Date.now() + Math.random(),
      ...scriptData,
      timestamp: new Date().toISOString()
    };
    
    data.recordings[recordingIndex].scripts.push(script);
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '스크립트가 추가되었습니다.',
      recording: data.recordings[recordingIndex]
    };
  },
  
  // 스크립트 일괄 추가
  addScriptsBatch: async (id, scripts) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    const newScripts = scripts.map(script => ({
      id: Date.now() + Math.random(),
      ...script,
      timestamp: new Date(script.timestamp || Date.now()).toISOString()
    }));
    
    data.recordings[recordingIndex].scripts.push(...newScripts);
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '스크립트가 일괄 추가되었습니다.',
      recording: data.recordings[recordingIndex]
    };
  },
  
  // 오디오 파일 업로드
  uploadAudio: async (id, audioFile) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    data.recordings[recordingIndex].audioFile = {
      filename: audioFile.name,
      size: audioFile.size,
      mimeType: audioFile.type
    };
    
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '오디오 파일이 업로드되었습니다.',
      recording: data.recordings[recordingIndex]
    };
  },
  
  // AI 분석 수행 (Azure OpenAI Service 사용)
  analyze: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    const recording = data.recordings[recordingIndex];
    
    if (!recording.scripts || recording.scripts.length === 0) {
      throw new Error('분석할 스크립트가 없습니다.');
    }
    
    try {
      // 회의 정보 조회
      const meeting = data.meetings.find(m => m.id === recording.meetingId);
      const agenda = recording.agendaId ? data.agendas.find(a => a.id === recording.agendaId) : null;
      
      const meetingContext = meeting ? `${meeting.title} - ${meeting.organizer}` : '회의';
      const agendaTitle = agenda ? agenda.title : '일반 논의';
      
      // 기존 녹음 분석 정보 가져오기 (업데이트 모드 지원)
      const previousSummary = recording.aiAnalysis?.summary || "";
      const previousActionItems = recording.aiAnalysis?.actionItems || "";
      
      // Azure OpenAI Service를 사용한 AI 분석 (업데이트 모드 지원)
      const aiAnalysisResult = await azureOpenAIService.analyzeScriptsByAgenda(
        recording.scripts,
        agendaTitle,
        meetingContext,
        previousSummary,
        previousActionItems
      );
      
      if (aiAnalysisResult.success) {
        data.recordings[recordingIndex].aiAnalysis = {
          ...aiAnalysisResult.analysis,
          analyzedAt: new Date().toISOString(),
          agendaTitle: agendaTitle,
          scriptCount: recording.scripts.length,
          isUpdate: previousSummary ? true : false // 업데이트 여부 표시
        };
      } else {
        // AI 분석 실패 시 기본 정보 저장
        data.recordings[recordingIndex].aiAnalysis = {
          summary: 'AI 분석 중 오류가 발생했습니다.',
          error: aiAnalysisResult.error,
          analyzedAt: new Date().toISOString(),
          agendaTitle: agendaTitle,
          scriptCount: recording.scripts.length,
          isUpdate: false
        };
      }
      
      data.recordings[recordingIndex].updatedAt = new Date().toISOString();
      localStorageService.saveData(data);
      
      return {
        message: previousSummary ? '녹음 분석이 성공적으로 업데이트되었습니다.' : 'AI 분석이 완료되었습니다.',
        aiAnalysis: data.recordings[recordingIndex].aiAnalysis,
        success: aiAnalysisResult.success,
        isUpdate: previousSummary ? true : false
      };
    } catch (error) {
      console.error('AI 분석 오류:', error);
      
      // 오류 정보 저장
      data.recordings[recordingIndex].aiAnalysis = {
        summary: 'AI 분석 중 오류가 발생했습니다.',
        error: error.message,
        analyzedAt: new Date().toISOString(),
        scriptCount: recording.scripts.length,
        isUpdate: false
      };
      
      data.recordings[recordingIndex].updatedAt = new Date().toISOString();
      localStorageService.saveData(data);
      
      throw new Error(`AI 분석 중 오류가 발생했습니다: ${error.message}`);
    }
  },
  
  // 화자 감지 결과 업데이트
  updateSpeakers: async (id, speakers) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    data.recordings[recordingIndex].detectedSpeakers = speakers.map(speaker => ({
      name: speaker.name,
      confidence: speaker.confidence || 0,
      firstDetected: new Date(speaker.firstDetected || Date.now()).toISOString(),
      lastDetected: new Date(speaker.lastDetected || Date.now()).toISOString(),
      totalUtterances: speaker.totalUtterances || 0
    }));
    
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '화자 감지 결과가 업데이트되었습니다.',
      recording: data.recordings[recordingIndex]
    };
  },
  
  // 녹음 삭제
  delete: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    // 녹음 삭제
    data.recordings.splice(recordingIndex, 1);
    localStorageService.saveData(data);
    
    return { message: '녹음이 성공적으로 삭제되었습니다.' };
  },
  
  // 실시간 음성 인식
  transcribe: async (id, audioData) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    // 음성 인식 시뮬레이션
    const transcription = {
      text: '음성 인식 결과',
      confidence: 0.8,
      isInterim: false
    };
    
    // 임시 스크립트로 추가
    const script = {
      id: Date.now() + Math.random(),
      speaker: 'Unknown',
      text: transcription.text,
      timestamp: new Date().toISOString(),
      confidence: transcription.confidence,
      isInterim: transcription.isInterim
    };
    
    data.recordings[recordingIndex].scripts.push(script);
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: '음성 인식이 완료되었습니다.',
      transcription
    };
  },

  // 안건별 AI 분석 수행
  analyzeByAgenda: async (meetingId, agendaId) => {
    const data = localStorageService.getData();
    
    // 해당 안건의 모든 녹음 조회
    const recordings = data.recordings.filter(r => 
      r.meetingId === parseInt(meetingId) && r.agendaId === parseInt(agendaId)
    );
    
    if (recordings.length === 0) {
      throw new Error('해당 안건의 녹음이 없습니다.');
    }
    
    // 모든 스크립트 수집
    const allScripts = recordings.flatMap(recording => recording.scripts);
    
    if (allScripts.length === 0) {
      throw new Error('분석할 스크립트가 없습니다.');
    }
    
    try {
      const meeting = data.meetings.find(m => m.id === parseInt(meetingId));
      const agenda = data.agendas.find(a => a.id === parseInt(agendaId));
      
      const meetingContext = meeting ? `${meeting.title} - ${meeting.organizer}` : '회의';
      const agendaTitle = agenda ? agenda.title : '일반 논의';
      
      // 기존 안건 분석 정보 가져오기 (업데이트 모드 지원)
      const previousSummary = agenda?.aiAnalysis?.summary || "";
      const previousActionItems = agenda?.aiAnalysis?.actionItems || "";
      
      // Azure OpenAI Service를 사용한 안건별 분석 (업데이트 모드 지원)
      const aiAnalysisResult = await azureOpenAIService.analyzeScriptsByAgenda(
        allScripts,
        agendaTitle,
        meetingContext,
        previousSummary,
        previousActionItems
      );
      
      // 분석 결과를 각 녹음에 저장
      recordings.forEach(recording => {
        const recordingIndex = data.recordings.findIndex(r => r.id === recording.id);
        if (recordingIndex !== -1) {
          data.recordings[recordingIndex].agendaAnalysis = {
            ...aiAnalysisResult.analysis,
            analyzedAt: new Date().toISOString(),
            agendaTitle: agendaTitle,
            scriptCount: allScripts.length,
            recordingCount: recordings.length,
            isUpdate: previousSummary ? true : false // 업데이트 여부 표시
          };
          data.recordings[recordingIndex].updatedAt = new Date().toISOString();
        }
      });
      
      localStorageService.saveData(data);
      
      return {
        message: previousSummary ? '안건별 분석이 성공적으로 업데이트되었습니다.' : '안건별 AI 분석이 완료되었습니다.',
        agendaAnalysis: aiAnalysisResult.analysis,
        success: aiAnalysisResult.success,
        recordingCount: recordings.length,
        scriptCount: allScripts.length,
        isUpdate: previousSummary ? true : false
      };
    } catch (error) {
      console.error('안건별 AI 분석 오류:', error);
      throw new Error(`안건별 AI 분석 중 오류가 발생했습니다: ${error.message}`);
    }
  },

  // 전체 회의 통합 AI 분석
  analyzeMeeting: async (meetingId) => {
    const data = localStorageService.getData();
    
    // 해당 회의의 모든 녹음 조회
    const recordings = data.recordings.filter(r => r.meetingId === parseInt(meetingId));
    
    if (recordings.length === 0) {
      throw new Error('해당 회의의 녹음이 없습니다.');
    }
    
    try {
      const meeting = data.meetings.find(m => m.id === parseInt(meetingId));
      
      if (!meeting) {
        throw new Error('회의 정보를 찾을 수 없습니다.');
      }
      
      // 기존 회의 분석 정보 가져오기 (업데이트 모드 지원)
      const previousSummary = meeting.meetingAnalysis?.summary || "";
      const previousActionItems = meeting.meetingAnalysis?.actionItems || "";
      
      // Azure OpenAI Service를 사용한 전체 회의 분석 (업데이트 모드 지원)
      const aiAnalysisResult = await azureOpenAIService.generateMeetingSummary(
        recordings,
        meeting.title,
        meeting.date,
        previousSummary,
        previousActionItems
      );
      
      if (aiAnalysisResult.success) {
        // 분석 결과를 회의 정보에 저장
        const meetingIndex = data.meetings.findIndex(m => m.id === parseInt(meetingId));
        if (meetingIndex !== -1) {
          data.meetings[meetingIndex].meetingAnalysis = {
            ...aiAnalysisResult.analysis,
            analyzedAt: new Date().toISOString(),
            recordingCount: recordings.length,
            totalScripts: recordings.reduce((total, r) => total + (r.scripts?.length || 0), 0),
            isUpdate: previousSummary ? true : false // 업데이트 여부 표시
          };
          data.meetings[meetingIndex].updatedAt = new Date().toISOString();
        }
        
        localStorageService.saveData(data);
      }
      
      return {
        message: previousSummary ? '회의 분석이 성공적으로 업데이트되었습니다.' : '전체 회의 AI 분석이 완료되었습니다.',
        meetingAnalysis: aiAnalysisResult.analysis,
        success: aiAnalysisResult.success,
        recordingCount: recordings.length,
        isUpdate: previousSummary ? true : false
      };
    } catch (error) {
      console.error('전체 회의 AI 분석 오류:', error);
      throw new Error(`전체 회의 AI 분석 중 오류가 발생했습니다: ${error.message}`);
    }
  },

  // AI 분석 결과 조회
  getAnalysis: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    const recording = data.recordings[recordingIndex];
    
    return {
      recordingId: recording.id,
      aiAnalysis: recording.aiAnalysis || null,
      agendaAnalysis: recording.agendaAnalysis || null,
      scriptCount: recording.scripts?.length || 0,
      lastUpdated: recording.updatedAt
    };
  },
};

// 시스템 관련 API
export const systemApi = {
  // 헬스 체크
  health: async () => {
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: 0,
      environment: 'local'
    };
  },
  
  // 서비스 상태 확인
  status: async () => {
    return {
      database: 'local-storage',
      email: 'simulated',
      ai: 'simulated',
      timestamp: new Date().toISOString()
    };
  },
};

// API 서비스 인스턴스 (호환성을 위해 유지)
const apiService = {
  request: async () => {},
  get: async () => {},
  post: async () => {},
  put: async () => {},
  patch: async () => {},
  delete: async () => {},
  uploadFile: async () => {}
};

export default apiService; 