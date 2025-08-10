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
  
  // AI 분석 수행
  analyze: async (id) => {
    const data = localStorageService.getData();
    const recordingIndex = data.recordings.findIndex(r => r.id === parseInt(id));
    
    if (recordingIndex === -1) {
      throw new Error('녹음을 찾을 수 없습니다.');
    }
    
    const recording = data.recordings[recordingIndex];
    
    // AI 분석 시뮬레이션
    const aiAnalysis = {
      summary: '녹음 분석이 완료되었습니다.',
      sentiment: 'neutral',
      keyTopics: ['주요 토픽'],
      decisions: ['결정 사항']
    };
    
    data.recordings[recordingIndex].aiAnalysis = aiAnalysis;
    data.recordings[recordingIndex].updatedAt = new Date().toISOString();
    
    localStorageService.saveData(data);
    
    return {
      message: 'AI 분석이 완료되었습니다.',
      aiAnalysis
    };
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