export interface Meeting {
  id: string;
  name: string;
  date: string;
  time: string;
  startDateTime?: Date; // 회의 시작 시간
  endDateTime?: Date;   // 회의 종료 시간
  location: string;
  organizer: {
    name: string;
    title: string;
  };
  attendees: string[];
  totalAttendees: number;
  webexUrl?: string;
  webexInfo?: {
    url: string;
    meetingKey: string;
    meetingPassword: string;
  };
  status: 'scheduled' | 'in-progress' | 'completed';
  minutesStatus: 'write' | 'view';
  hasLiveRecording?: boolean;
  agendaItems?: AgendaItem[]; // 안건 목록
  meetingScript?: string; // 실시간 회의 기록 스크립트
  minutesContent?: string; // 회의록 내용
  minutesFile?: string; // 회의록 파일명 (PDF)
  emailDistributed?: boolean; // 이메일 배포 완료 여부
  
  // 회의체 정보
  meetingHost?: string; // 회의체 주관
  meetingCategory?: string; // 회의체 분류
  
  // 수정사항 추적을 위한 필드들
  hasModifications?: boolean; // 수정사항 존재 여부
  lastModifiedAt?: Date; // 마지막 수정 시간
  originalData?: any; // 원본 데이터 (수정 전)
  modifiedFields?: string[]; // 수정된 필드 목록
}

export interface AgendaItem {
  id: string;
  type: string; // 유형 (보고, 데모, Talking Point 등)
  title: string;
  duration: string;
  presenter: string;
  presenterDepartment: string; // 발표자 조직
  content: string;
  files: File[];
  links?: string[]; // 자료 링크
  minutes?: string; // 회의록 작성 필드
  isMinutesEditing?: boolean; // 회의록 편집 모드 상태
  isMinutesCollapsed?: boolean; // 회의록 접기/펼치기 상태
}

export interface MeetingFormData {
  name: string;
  date: string;
  time: string;
  location: string;
  organizer: {
    name: string;
    title: string;
  };
  attendees: string[];
  webexUrl?: string;
  meetingHost?: string; // 회의체 주관
  meetingCategory?: string; // 회의체 분류
} 