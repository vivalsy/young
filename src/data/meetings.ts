import { Meeting } from '../types/Meeting';

export const meetings: Meeting[] = [
  {
    id: '1',
    name: '연간 목표 설정 워크숍',
    date: '2025-03-10',
    time: '13:00~16:00',
    startDateTime: new Date('2025-03-10T13:00:00'),
    endDateTime: new Date('2025-03-10T16:00:00'),
    location: '본사 대회의실',
    organizer: {
      name: '박지은',
      title: '부장'
    },
    attendees: ['송혜진', '김영수', '노승현'],
    totalAttendees: 7,
    status: 'scheduled',
    minutesStatus: 'write',
    hasLiveRecording: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '2024년 실적 리뷰',
        duration: '30분',
        presenter: '박지은',
        presenterDepartment: '경영기획팀',
        content: '2024년도 각 부서별 실적 현황 및 성과 분석',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '2025년 목표 설정',
        duration: '45분',
        presenter: '송혜진',
        presenterDepartment: '전략팀',
        content: '2025년도 회사 전체 목표 및 부서별 세부 목표 설정',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '3',
        type: '토론',
        title: '전략 수립',
        duration: '60분',
        presenter: '김영수',
        presenterDepartment: '전략팀',
        content: '목표 달성을 위한 전략적 방향성 및 실행 계획 수립',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '회의 시작: 박지은 부장이 2024년 실적 리뷰를 시작합니다...',
    minutesContent: '2024년 실적 리뷰 결과, 매출 목표 95% 달성...'
  },
  {
    id: '2',
    name: '보안 정책 업데이트 회의',
    date: '2025-03-05',
    time: '14:00~15:30',
    startDateTime: new Date('2025-03-05T14:00:00'),
    endDateTime: new Date('2025-03-05T15:30:00'),
    location: '온라인',
    organizer: {
      name: '서지훈',
      title: '책임'
    },
    attendees: ['이미영', '정태호', '한소영'],
    totalAttendees: 5,
    webexUrl: 'https://webex.com/meeting/123',
    status: 'in-progress',
    minutesStatus: 'write',
    hasLiveRecording: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '현재 보안 정책 현황',
        duration: '20분',
        presenter: '서지훈',
        presenterDepartment: '보안팀',
        content: '현재 적용 중인 보안 정책 및 취약점 분석',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '신규 보안 정책 검토',
        duration: '40분',
        presenter: '이미영',
        presenterDepartment: '보안팀',
        content: '업데이트된 보안 정책 검토 및 적용 방안',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '보안 정책 업데이트 회의 시작: 서지훈 책임이 현재 보안 정책 현황을 설명합니다...',
    minutesContent: '현재 보안 정책 현황 분석 결과, 3개 영역에서 개선 필요...'
  },
  {
    id: '3',
    name: 'AI 프로젝트 킥오프',
    date: '2025-03-01',
    time: '09:30~11:00',
    startDateTime: new Date('2025-03-01T09:30:00'),
    endDateTime: new Date('2025-03-01T11:00:00'),
    location: 'AI 연구소',
    organizer: {
      name: '조현우',
      title: '팀장'
    },
    attendees: ['김민수', '박서연', '이준호'],
    totalAttendees: 6,
    status: 'completed',
    minutesStatus: 'view',
    hasLiveRecording: false,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: 'AI 프로젝트 개요',
        duration: '30분',
        presenter: '조현우',
        presenterDepartment: 'AI팀',
        content: 'AI 프로젝트의 목표, 범위, 예상 성과에 대한 소개',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '팀 구성 및 역할',
        duration: '30분',
        presenter: '김민수',
        presenterDepartment: 'AI팀',
        content: '프로젝트 팀 구성원 및 각자의 역할과 책임',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: 'AI 프로젝트 킥오프 시작: 조현우 팀장이 프로젝트 개요를 설명합니다...',
    minutesContent: 'AI 프로젝트 킥오프 완료. 팀 구성 및 역할 분담 완료...'
  },
  {
    id: '4',
    name: '분기별 실적 리뷰',
    date: '2025-02-28',
    time: '10:00~12:00',
    startDateTime: new Date('2025-02-28T10:00:00'),
    endDateTime: new Date('2025-02-28T12:00:00'),
    location: '본사 중회의실',
    organizer: {
      name: '김영희',
      title: '이사'
    },
    attendees: ['최동욱', '윤서진', '박민수'],
    totalAttendees: 8,
    status: 'completed',
    minutesStatus: 'view',
    hasLiveRecording: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '1분기 실적 분석',
        duration: '45분',
        presenter: '김영희',
        presenterDepartment: '경영팀',
        content: '2025년 1분기 매출, 비용, 수익성 분석',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '2분기 계획 수립',
        duration: '45분',
        presenter: '최동욱',
        presenterDepartment: '경영팀',
        content: '2분기 목표 설정 및 실행 계획 수립',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '분기별 실적 리뷰 시작: 김영희 이사가 1분기 실적을 분석합니다...',
    minutesContent: '1분기 실적 분석 완료. 매출 목표 102% 달성, 수익성 개선...'
  },
  {
    id: '5',
    name: '신입사원 오리엔테이션',
    date: '2025-02-25',
    time: '14:00~16:00',
    startDateTime: new Date('2025-02-25T14:00:00'),
    endDateTime: new Date('2025-02-25T16:00:00'),
    location: '본사 교육실',
    organizer: {
      name: '이수진',
      title: '팀장'
    },
    attendees: ['김철수', '박영희', '이민수', '최지은'],
    totalAttendees: 4,
    status: 'completed',
    minutesStatus: 'view',
    minutesFile: '신입사원_오리엔테이션_20250225.pdf',
    hasLiveRecording: false,
    emailDistributed: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '회사 소개 및 조직도',
        duration: '30분',
        presenter: '이수진',
        presenterDepartment: '인사팀',
        content: '회사 역사, 비전, 조직 구조 및 부서별 역할',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '교육',
        title: '업무 프로세스 및 시스템',
        duration: '60분',
        presenter: '김철수',
        presenterDepartment: 'IT팀',
        content: '업무에 필요한 시스템 사용법 및 프로세스 교육',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '신입사원 오리엔테이션 시작: 이수진 팀장이 회사 소개를 시작합니다...',
    minutesContent: '신입사원 오리엔테이션 완료. 회사 소개 및 시스템 교육 완료...'
  },
  {
    id: '6',
    name: '제품 개발 브레인스토밍',
    date: '2025-02-20',
    time: '15:00~17:00',
    startDateTime: new Date('2025-02-20T15:00:00'),
    endDateTime: new Date('2025-02-20T17:00:00'),
    location: '온라인',
    organizer: {
      name: '정민호',
      title: '부장'
    },
    attendees: ['김서연', '박준호', '이지현', '최성민', '한유진'],
    totalAttendees: 5,
    webexUrl: 'https://webex.com/meeting/456',
    status: 'completed',
    minutesStatus: 'view',
    minutesFile: '제품개발_브레인스토밍_20250220.pdf',
    hasLiveRecording: true,
    emailDistributed: false,
    agendaItems: [
      {
        id: '1',
        type: '토론',
        title: '신제품 아이디어 발굴',
        duration: '60분',
        presenter: '정민호',
        presenterDepartment: '제품개발팀',
        content: '시장 트렌드 분석을 통한 신제품 아이디어 발굴',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '개발 우선순위 설정',
        duration: '60분',
        presenter: '김서연',
        presenterDepartment: '제품개발팀',
        content: '발굴된 아이디어의 개발 우선순위 및 일정 설정',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '제품 개발 브레인스토밍 시작: 정민호 부장이 신제품 아이디어 발굴을 시작합니다...',
    minutesContent: '제품 개발 브레인스토밍 완료. 5개 신제품 아이디어 발굴 및 우선순위 설정...'
  },
  {
    id: '7',
    name: '고객 만족도 조사 결과 분석',
    date: '2025-02-18',
    time: '11:00~12:30',
    startDateTime: new Date('2025-02-18T11:00:00'),
    endDateTime: new Date('2025-02-18T12:30:00'),
    location: '본사 소회의실',
    organizer: {
      name: '윤미영',
      title: '팀장'
    },
    attendees: ['박성철', '김나영', '이준석'],
    totalAttendees: 3,
    status: 'completed',
    minutesStatus: 'view',
    minutesFile: '고객만족도_분석_20250218.pdf',
    hasLiveRecording: false,
    emailDistributed: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '고객 만족도 조사 결과',
        duration: '45분',
        presenter: '윤미영',
        presenterDepartment: '고객서비스팀',
        content: '2024년 4분기 고객 만족도 조사 결과 분석',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '개선 방안 도출',
        duration: '45분',
        presenter: '박성철',
        presenterDepartment: '고객서비스팀',
        content: '만족도 향상을 위한 구체적 개선 방안 도출',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '고객 만족도 조사 결과 분석 시작: 윤미영 팀장이 조사 결과를 발표합니다...',
    minutesContent: '고객 만족도 조사 결과 분석 완료. 전반적 만족도 4.2/5.0, 3개 영역 개선 필요...'
  },
  {
    id: '8',
    name: '월간 부서장 회의',
    date: '2025-02-15',
    time: '09:00~10:30',
    startDateTime: new Date('2025-02-15T09:00:00'),
    endDateTime: new Date('2025-02-15T10:30:00'),
    location: '본사 대회의실',
    organizer: {
      name: '김대표',
      title: '대표이사'
    },
    attendees: ['박지은', '서지훈', '조현우', '김영희', '이수진', '정민호', '윤미영'],
    totalAttendees: 7,
    status: 'completed',
    minutesStatus: 'view',
    minutesFile: '월간_부서장회의_20250215.pdf',
    hasLiveRecording: true,
    emailDistributed: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '각 부서별 현황 보고',
        duration: '60분',
        presenter: '각 부서장',
        presenterDepartment: '전 부서',
        content: '각 부서별 2월 업무 현황 및 주요 이슈 보고',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '3월 주요 업무 계획',
        duration: '30분',
        presenter: '김대표',
        presenterDepartment: '경영진',
        content: '3월 주요 업무 계획 및 부서별 협력 사항',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '월간 부서장 회의 시작: 김대표가 회의 목적을 설명합니다...',
    minutesContent: '월간 부서장 회의 완료. 각 부서별 현황 점검 및 3월 계획 수립...'
  },
  {
    id: '9',
    name: '신규 서비스 런칭 준비',
    date: '2025-02-12',
    time: '16:00~18:00',
    startDateTime: new Date('2025-02-12T16:00:00'),
    endDateTime: new Date('2025-02-12T18:00:00'),
    location: '온라인',
    organizer: {
      name: '최지훈',
      title: '팀장'
    },
    attendees: ['김민지', '박현우', '이소영', '정태영'],
    totalAttendees: 4,
    webexUrl: 'https://webex.com/meeting/789',
    status: 'completed',
    minutesStatus: 'write',
    hasLiveRecording: true,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '서비스 개발 현황',
        duration: '45분',
        presenter: '최지훈',
        presenterDepartment: '서비스개발팀',
        content: '신규 서비스 개발 진행 상황 및 완성도',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '런칭 전략 및 일정',
        duration: '75분',
        presenter: '김민지',
        presenterDepartment: '마케팅팀',
        content: '서비스 런칭 전략 및 세부 실행 일정',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '신규 서비스 런칭 준비 회의 시작: 최지훈 팀장이 개발 현황을 보고합니다...',
    minutesContent: '신규 서비스 런칭 준비 회의 진행 중. 개발 완성도 85%, 런칭 일정 조정 필요...'
  },
  {
    id: '10',
    name: '재택근무 정책 검토',
    date: '2025-02-10',
    time: '13:00~14:30',
    startDateTime: new Date('2025-02-10T13:00:00'),
    endDateTime: new Date('2025-02-10T14:30:00'),
    location: '본사 중회의실',
    organizer: {
      name: '한지원',
      title: '팀장'
    },
    attendees: ['송미라', '김동현', '박소연', '이준호'],
    totalAttendees: 4,
    status: 'completed',
    minutesStatus: 'view',
    minutesFile: '재택근무_정책검토_20250210.pdf',
    hasLiveRecording: false,
    emailDistributed: false,
    agendaItems: [
      {
        id: '1',
        type: '보고',
        title: '현재 재택근무 현황',
        duration: '30분',
        presenter: '한지원',
        presenterDepartment: '인사팀',
        content: '현재 재택근무 정책 및 직원 만족도 현황',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      },
      {
        id: '2',
        type: '토론',
        title: '정책 개선 방안',
        duration: '60분',
        presenter: '송미라',
        presenterDepartment: '인사팀',
        content: '재택근무 정책 개선을 위한 구체적 방안 도출',
        files: [],
        links: [],
        minutes: '',
        isMinutesEditing: false,
        isMinutesCollapsed: false
      }
    ],
    meetingScript: '재택근무 정책 검토 시작: 한지원 팀장이 현재 재택근무 현황을 보고합니다...',
    minutesContent: '재택근무 정책 검토 완료. 주 2일 재택근무 허용, 업무 성과 측정 방안 수립...'
  }
]; 