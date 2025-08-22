// API 기본 설정
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// API 응답 타입 정의
interface ApiResponse<T> {
  data?: T;
  message?: string;
  error?: string;
}

// 인증 관련 타입
interface LoginRequest {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
  user: {
    id: number;
    username: string;
    email: string;
    organization?: string;
    role: string;
  };
}

interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  organization?: string;
}

// 회의 관련 타입
interface Meeting {
  id: number;
  title: string;
  meeting_date: string;
  location?: string;
  author_id: number;
  author_name?: string;
  author_organization?: string;
  attendees: string[];
  webex_link?: string;
  webex_meeting_key?: string;
  webex_password?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  minutes_content?: string;
  distribution_content?: string;
  created_at: string;
  updated_at: string;
}

interface CreateMeetingRequest {
  title: string;
  meeting_date: string;
  location?: string;
  attendees: string[];
  webex_link?: string;
  webex_meeting_key?: string;
  webex_password?: string;
}

// 안건 관련 타입
interface Agenda {
  id: number;
  meeting_id: number;
  title: string;
  type?: string;
  presentation_time?: number;
  presenter_id?: number;
  presenter_name?: string;
  presenter_organization?: string;
  content?: string;
  file_links?: string[];
  voice_script?: string;
  ai_analysis?: string;
  created_at: string;
  updated_at: string;
}

interface CreateAgendaRequest {
  meeting_id: number;
  title: string;
  type?: string;
  presentation_time?: number;
  presenter_id?: number;
  presenter_organization?: string;
  content?: string;
  file_links?: string[];
  voice_script?: string;
  ai_analysis?: string;
}

// 회의록 관련 타입
interface Minutes {
  id: number;
  meeting_id: number;
  agenda_id?: number;
  agenda_title?: string;
  sketch_content?: string;
  final_content?: string;
  discussion_points?: string;
  category?: string;
  responsible_department?: string;
  created_at: string;
  updated_at: string;
}

interface CreateMinutesRequest {
  meeting_id: number;
  agenda_id?: number;
  sketch_content?: string;
  final_content?: string;
  discussion_points?: string;
  category?: string;
  responsible_department?: string;
}

// Follow-up 관련 타입
interface FollowUp {
  id: number;
  meeting_id: number;
  agenda_id?: number;
  agenda_title?: string;
  instruction: string;
  status: 'pending' | 'in_progress' | 'completed';
  registration_date: string;
  completion_date?: string;
  responsible_person_id?: number;
  responsible_person_name?: string;
  responsible_person_organization?: string;
  traffic_light: 'green' | 'yellow' | 'red';
  created_at: string;
  updated_at: string;
}

interface CreateFollowUpRequest {
  meeting_id: number;
  agenda_id?: number;
  agenda_title?: string;
  instruction: string;
  status?: 'pending' | 'in_progress' | 'completed';
  completion_date?: string;
  responsible_person_id?: number;
  traffic_light?: 'green' | 'yellow' | 'red';
}

// 파일 관련 타입
interface FileInfo {
  id: number;
  meeting_id: number;
  agenda_id?: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  bucket_key: string;
  category: string;
  created_at: string;
}

interface FileUploadRequest {
  meeting_id: number;
  agenda_id?: number;
  category: string;
  file: File;
}

// API 헬퍼 함수
const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('authToken');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const handleApiResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }
  return await response.json();
};

// 인증 API
export const authAPI = {
  // 로그인
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const result = await handleApiResponse<LoginResponse>(response);
    return result.data!;
  },

  // 회원가입
  register: async (userData: RegisterRequest): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    const result = await handleApiResponse(response);
    return result.data;
  },

  // 현재 사용자 정보 조회
  getCurrentUser: async (): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse(response);
    return result.data;
  },

  // 비밀번호 변경
  changePassword: async (currentPassword: string, newPassword: string): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const result = await handleApiResponse(response);
    return result.data;
  },
};

// 회의 API
export const meetingsAPI = {
  // 모든 회의 조회
  getAll: async (): Promise<Meeting[]> => {
    const response = await fetch(`${API_BASE_URL}/meetings`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<Meeting[]>(response);
    return result.data || [];
  },

  // 특정 회의 조회
  getById: async (id: number): Promise<Meeting> => {
    const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<Meeting>(response);
    return result.data!;
  },

  // 새 회의 생성
  create: async (meetingData: CreateMeetingRequest): Promise<Meeting> => {
    const response = await fetch(`${API_BASE_URL}/meetings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(meetingData),
    });
    const result = await handleApiResponse<Meeting>(response);
    return result.data!;
  },

  // 회의 수정
  update: async (id: number, meetingData: Partial<CreateMeetingRequest>): Promise<Meeting> => {
    const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(meetingData),
    });
    const result = await handleApiResponse<Meeting>(response);
    return result.data!;
  },

  // 회의 삭제
  delete: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleApiResponse(response);
  },

  // 회의 상태 업데이트
  updateStatus: async (id: number, status: Meeting['status']): Promise<Meeting> => {
    const response = await fetch(`${API_BASE_URL}/meetings/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    const result = await handleApiResponse<Meeting>(response);
    return result.data!;
  },
};

// 안건 API
export const agendasAPI = {
  // 특정 회의의 모든 안건 조회
  getByMeetingId: async (meetingId: number): Promise<Agenda[]> => {
    const response = await fetch(`${API_BASE_URL}/agendas/meeting/${meetingId}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<Agenda[]>(response);
    return result.data || [];
  },

  // 특정 안건 조회
  getById: async (id: number): Promise<Agenda> => {
    const response = await fetch(`${API_BASE_URL}/agendas/${id}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<Agenda>(response);
    return result.data!;
  },

  // 새 안건 생성
  create: async (agendaData: CreateAgendaRequest): Promise<Agenda> => {
    const response = await fetch(`${API_BASE_URL}/agendas`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(agendaData),
    });
    const result = await handleApiResponse<Agenda>(response);
    return result.data!;
  },

  // 안건 수정
  update: async (id: number, agendaData: Partial<CreateAgendaRequest>): Promise<Agenda> => {
    const response = await fetch(`${API_BASE_URL}/agendas/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(agendaData),
    });
    const result = await handleApiResponse<Agenda>(response);
    return result.data!;
  },

  // 안건 삭제
  delete: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/agendas/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleApiResponse(response);
  },

  // 음성 스크립트 업데이트
  updateVoiceScript: async (id: number, voiceScript: string): Promise<Agenda> => {
    const response = await fetch(`${API_BASE_URL}/agendas/${id}/voice-script`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ voice_script: voiceScript }),
    });
    const result = await handleApiResponse<Agenda>(response);
    return result.data!;
  },

  // AI 분석 자료 업데이트
  updateAIAnalysis: async (id: number, aiAnalysis: string): Promise<Agenda> => {
    const response = await fetch(`${API_BASE_URL}/agendas/${id}/ai-analysis`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ ai_analysis: aiAnalysis }),
    });
    const result = await handleApiResponse<Agenda>(response);
    return result.data!;
  },
};

// 회의록 API
export const minutesAPI = {
  // 특정 회의의 모든 회의록 조회
  getByMeetingId: async (meetingId: number): Promise<Minutes[]> => {
    const response = await fetch(`${API_BASE_URL}/minutes/meeting/${meetingId}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<Minutes[]>(response);
    return result.data || [];
  },

  // 특정 회의록 조회
  getById: async (id: number): Promise<Minutes> => {
    const response = await fetch(`${API_BASE_URL}/minutes/${id}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<Minutes>(response);
    return result.data!;
  },

  // 새 회의록 생성
  create: async (minutesData: CreateMinutesRequest): Promise<Minutes> => {
    const response = await fetch(`${API_BASE_URL}/minutes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(minutesData),
    });
    const result = await handleApiResponse<Minutes>(response);
    return result.data!;
  },

  // 회의록 수정
  update: async (id: number, minutesData: Partial<CreateMinutesRequest>): Promise<Minutes> => {
    const response = await fetch(`${API_BASE_URL}/minutes/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(minutesData),
    });
    const result = await handleApiResponse<Minutes>(response);
    return result.data!;
  },

  // 회의록 삭제
  delete: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/minutes/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleApiResponse(response);
  },

  // 회의록 스케치 업데이트
  updateSketch: async (id: number, sketchContent: string): Promise<Minutes> => {
    const response = await fetch(`${API_BASE_URL}/minutes/${id}/sketch`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ sketch_content: sketchContent }),
    });
    const result = await handleApiResponse<Minutes>(response);
    return result.data!;
  },

  // 최종 회의록 업데이트
  updateFinal: async (id: number, finalContent: string): Promise<Minutes> => {
    const response = await fetch(`${API_BASE_URL}/minutes/${id}/final`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ final_content: finalContent }),
    });
    const result = await handleApiResponse<Minutes>(response);
    return result.data!;
  },
};

// Follow-up API
export const followUpsAPI = {
  // 특정 회의의 모든 Follow-up 조회
  getByMeetingId: async (meetingId: number): Promise<FollowUp[]> => {
    const response = await fetch(`${API_BASE_URL}/followups/meeting/${meetingId}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<FollowUp[]>(response);
    return result.data || [];
  },

  // 특정 Follow-up 조회
  getById: async (id: number): Promise<FollowUp> => {
    const response = await fetch(`${API_BASE_URL}/followups/${id}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<FollowUp>(response);
    return result.data!;
  },

  // 새 Follow-up 생성
  create: async (followUpData: CreateFollowUpRequest): Promise<FollowUp> => {
    const response = await fetch(`${API_BASE_URL}/followups`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(followUpData),
    });
    const result = await handleApiResponse<FollowUp>(response);
    return result.data!;
  },

  // Follow-up 수정
  update: async (id: number, followUpData: Partial<CreateFollowUpRequest>): Promise<FollowUp> => {
    const response = await fetch(`${API_BASE_URL}/followups/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(followUpData),
    });
    const result = await handleApiResponse<FollowUp>(response);
    return result.data!;
  },

  // Follow-up 삭제
  delete: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/followups/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleApiResponse(response);
  },

  // 상태 업데이트
  updateStatus: async (id: number, status: FollowUp['status']): Promise<FollowUp> => {
    const response = await fetch(`${API_BASE_URL}/followups/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    const result = await handleApiResponse<FollowUp>(response);
    return result.data!;
  },

  // 신호등 상태 업데이트
  updateTrafficLight: async (id: number, trafficLight: FollowUp['traffic_light']): Promise<FollowUp> => {
    const response = await fetch(`${API_BASE_URL}/followups/${id}/traffic-light`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ traffic_light: trafficLight }),
    });
    const result = await handleApiResponse<FollowUp>(response);
    return result.data!;
  },

  // 완료 예정일 업데이트
  updateCompletionDate: async (id: number, completionDate: string): Promise<FollowUp> => {
    const response = await fetch(`${API_BASE_URL}/followups/${id}/completion-date`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ completion_date: completionDate }),
    });
    const result = await handleApiResponse<FollowUp>(response);
    return result.data!;
  },
};

// 파일 API
export const filesAPI = {
  // 파일 업로드
  upload: async (fileData: FileUploadRequest): Promise<FileInfo> => {
    const formData = new FormData();
    formData.append('file', fileData.file);
    formData.append('meeting_id', fileData.meeting_id.toString());
    if (fileData.agenda_id) {
      formData.append('agenda_id', fileData.agenda_id.toString());
    }
    formData.append('category', fileData.category);

    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/files/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const result = await handleApiResponse<{ file: FileInfo }>(response);
    return result.data!.file;
  },

  // 특정 회의의 모든 파일 조회
  getByMeetingId: async (meetingId: number): Promise<FileInfo[]> => {
    const response = await fetch(`${API_BASE_URL}/files/meeting/${meetingId}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<FileInfo[]>(response);
    return result.data || [];
  },

  // 특정 안건의 모든 파일 조회
  getByAgendaId: async (agendaId: number): Promise<FileInfo[]> => {
    const response = await fetch(`${API_BASE_URL}/files/agenda/${agendaId}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<FileInfo[]>(response);
    return result.data || [];
  },

  // 파일 다운로드 URL 생성
  getDownloadUrl: async (fileId: number): Promise<{ downloadUrl: string; fileName: string; fileType: string }> => {
    const response = await fetch(`${API_BASE_URL}/files/${fileId}/download`, {
      headers: getAuthHeaders(),
    });
    const result = await handleApiResponse<{ downloadUrl: string; fileName: string; fileType: string }>(response);
    return result.data!;
  },

  // 파일 삭제
  delete: async (fileId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/files/${fileId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleApiResponse(response);
  },

  // 음성 데이터 업데이트
  updateVoiceData: async (fileId: number, voiceScript: string, aiAnalysis: string): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/files/${fileId}/voice-data`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ voice_script: voiceScript, ai_analysis: aiAnalysis }),
    });
    const result = await handleApiResponse(response);
    return result.data;
  },
};

// 로그아웃 함수
export const logout = (): void => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
};

// 토큰 저장 함수
export const saveAuthToken = (token: string, user: any): void => {
  localStorage.setItem('authToken', token);
  localStorage.setItem('user', JSON.stringify(user));
};

// 토큰 가져오기 함수
export const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

// 사용자 정보 가져오기 함수
export const getCurrentUser = (): any => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};
