import React, { useState, useEffect } from 'react';
import CalendarPicker from './CalendarPicker';
import TimePicker from './TimePicker';
import MeetingRecordingModal from './MeetingRecordingModal';
import VoiceRecognitionModal from './VoiceRecognitionModal';
import EmailDistributionModal from './EmailDistributionModal';
import { Meeting } from '../types/Meeting';
import './MeetingRegistrationPage.css';



export interface MeetingInfo {
  meetingName: string;
  meetingDate: string;
  meetingTime: string;
  duration: string;
  location: string;
  organizer: string;
  attendees: string;
}

interface MeetingRegistrationPageProps {
  onClose: () => void;
  onSave: (meetingData: any) => any;
  editingMeeting?: Meeting | null; // 편집할 회의 데이터
  onExportMinutes?: (meetingInfo: MeetingInfo, minutesContent: string, fileName: string) => void; // 회의록 내보내기 콜백
  existingMeetings?: Meeting[]; // 기존 회의 목록 (가져오기용)
}

interface AgendaItem {
  id: string;
  type: string;
  title: string;
  duration: string;
  presenter: string;
  presenterDepartment: string;
  content: string;
  files: File[];
  links?: string[];
  minutes?: string; // 회의록 작성 필드 추가
  isMinutesEditing?: boolean; // 회의록 편집 모드 상태
  isMinutesCollapsed?: boolean; // 회의록 접기/펼치기 상태
}

interface MeetingRecordItem {
  id: string;
  agendaName: string;
  discussion: string;
  type: 'comment' | 'instruction';
  department: string;
  isEditable: boolean;
  aiSummary?: string;
}

interface AIAnalysisResult {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  // 프롬프트 지침에 맞는 추가 필드들
  keyDecisions?: string;
  keyDiscussionPoints?: string;
  others?: string;
  rawResponse?: string;
}

interface MinutesTableItem {
  id: string;
  agendaTitle: string;
  discussion: string;
  type: 'Comment' | '지시 사항';
  department: string;
  isEditing: boolean;
}

interface FollowUpItem {
  id: string;
  agendaName: string;
  instruction: string;
  followUpStatus: string;
  registration: string;
  schedule: string;
  assignee: string;
  trafficLight: 'red' | 'green' | 'yellow';
}

interface FollowUpDistributionData {
  recipients: string[];
  emailSubject: string;
  emailContent: string;
  followUpItems: FollowUpItem[];
}

const MeetingRegistrationPage: React.FC<MeetingRegistrationPageProps> = ({
  onClose,
  onSave,
  editingMeeting,
  onExportMinutes,
  existingMeetings = [] // 기본값으로 빈 배열 설정
}) => {
  const [activeTab, setActiveTab] = useState<'registration' | 'agenda' | 'minutes' | 'followUp'>('registration');
  const [formData, setFormData] = useState<{
    meetingName: string;
    meetingDate: string;
    meetingTime: string;
    duration: string;
    webexUrl: string;
    webexMeetingKey: string;
    webexPassword: string;
    location: string;
    organizer: string;
    attendees: string[];
    attendeeNames: string;
    description: string;
    meetingHost: string;
    meetingCategory: string;
  }>({
    meetingName: '',
    meetingDate: '',
    meetingTime: '',
    duration: '',
    webexUrl: '',
    webexMeetingKey: '',
    webexPassword: '',
    location: '',
    organizer: '',
    attendees: [],
    attendeeNames: '',
    description: '',
    meetingHost: '',
    meetingCategory: ''
  });

  // 참석자 입력을 위한 임시 상태
  const [tempAttendee, setTempAttendee] = useState('');
  
  // 직접입력 필드를 위한 임시 상태
  const [tempMeetingHost, setTempMeetingHost] = useState('');
  const [tempMeetingCategory, setTempMeetingCategory] = useState('');

  // 필수 입력 항목 유효성 상태 추적
  const [fieldErrors, setFieldErrors] = useState({
    meetingName: false,
    meetingDate: false,
    meetingTime: false,
    duration: false,
    location: false,
    organizer: false
  });

  const [agendas, setAgendas] = useState<AgendaItem[]>([]);
  const [meetingRecords, setMeetingRecords] = useState<MeetingRecordItem[]>([]);
  const [editingAgenda, setEditingAgenda] = useState<AgendaItem | null>(null);
  
  // 새로운 안건 입력 데이터
  const [newAgendaData, setNewAgendaData] = useState({
    type: '',
    title: '',
    duration: '',
    presenter: '',
    presenterDepartment: '',
    content: '',
    link: '',
    links: [] as string[],
    files: [] as File[]
  });
  
  // 새로운 안건 입력 오류 상태
  const [newAgendaErrors, setNewAgendaErrors] = useState({
    type: false,
    title: false,
    duration: false,
    presenter: false,
    presenterDepartment: false
  });
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState<'idle' | 'recording' | 'stopped'>('idle');
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [finalMinutes, setFinalMinutes] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // 저장 중 상태 추가
  const [showAIAnalysis, setShowAIAnalysis] = useState(false);
  const [aiAnalysisResults, setAiAnalysisResults] = useState<{[key: string]: AIAnalysisResult}>({});
  const [minutesTableData, setMinutesTableData] = useState<MinutesTableItem[]>([]);
  const [showMinutesTable, setShowMinutesTable] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [noticeData, setNoticeData] = useState({
    recipients: '',
    subject: '',
    content: ''
  });
  const [isAgendaSaved, setIsAgendaSaved] = useState(false);
  const [isSavingAgendas, setIsSavingAgendas] = useState(false);
  const [showDistributionModal, setShowDistributionModal] = useState(false);
  const [distributionData, setDistributionData] = useState({
    recipients: '',
    subject: '',
    content: ''
  });
  const [showVoiceRecognitionModal, setShowVoiceRecognitionModal] = useState(false);
  
  // 삭제 중인 안건 ID를 추적하는 상태
  const [deletingAgendaIds, setDeletingAgendaIds] = useState<Set<string>>(new Set());

  // 회의록 생성 시점의 데이터를 추적하기 위한 상태
  const [lastGeneratedMinutesData, setLastGeneratedMinutesData] = useState({
    agendaCount: 0,
    agendaTitles: [] as string[],
    hasMinutes: false,
    hasRecordings: false,
    hasAIAnalysis: false
  });

  const [followUpItems, setFollowUpItems] = useState<FollowUpItem[]>([]);
  
  // 날짜를 '월/일' 형식으로 포맷팅하는 함수
  const formatDateToMonthDay = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}/${day}`;
  };

  // '월/일' 형식을 날짜 문자열로 변환하는 함수
  const parseMonthDayToDate = (monthDayString: string): string => {
    if (!monthDayString || !monthDayString.includes('/')) return '';
    
    const [month, day] = monthDayString.split('/').map(num => parseInt(num));
    if (isNaN(month) || isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) return '';
    
    // 현재 연도 사용
    const currentYear = new Date().getFullYear();
    const date = new Date(currentYear, month - 1, day);
    return date.toISOString().split('T')[0];
  };

  const [showFollowUpDistributionModal, setShowFollowUpDistributionModal] = useState(false);
  const [followUpDistributionData, setFollowUpDistributionData] = useState<FollowUpDistributionData>({
    recipients: [],
    emailSubject: '',
    emailContent: '',
    followUpItems: []
  });
  
  // 임시 수신자 입력 상태
  const [tempRecipient, setTempRecipient] = useState('');
  
  // 주소록 모달 상태
  const [showDistributionAddressBook, setShowDistributionAddressBook] = useState(false);
  const [selectedDistributionContacts, setSelectedDistributionContacts] = useState<Set<string>>(new Set());
  
  // 샘플 주소록 데이터 (회의 자료 배포용)
  const sampleDistributionContacts = [
    { id: '1', name: '김철수', email: 'kim@company.com', department: '개발팀' },
    { id: '2', name: '이영희', email: 'lee@company.com', department: '디자인팀' },
    { id: '3', name: '박민수', email: 'park@company.com', department: '기획팀' },
    { id: '4', name: '정수진', email: 'jung@company.com', department: '마케팅팀' },
    { id: '5', name: '최동현', email: 'choi@company.com', department: '영업팀' },
    { id: '6', name: '한미영', email: 'han@company.com', department: '인사팀' },
    { id: '7', name: '윤태호', email: 'yoon@company.com', department: '재무팀' },
    { id: '8', name: '송지은', email: 'song@company.com', department: '고객지원팀' },
  ];

  // 필수 입력 항목 검증
  const validateForm = () => {
    const errors = {
      meetingName: !formData.meetingName.trim(),
      meetingDate: !formData.meetingDate,
      meetingTime: !formData.meetingTime,
      duration: !formData.duration.trim(),
      location: !formData.location.trim(),
      organizer: !(typeof formData.organizer === 'string' && formData.organizer.trim())
    };
    
    setFieldErrors(errors);
    return !Object.values(errors).some(error => error);
  };

  const isFormValid = () => {
    return formData.meetingName.trim() !== '' && 
           formData.meetingDate !== '' && 
           formData.meetingTime !== '' && 
           formData.duration.trim() !== '' &&
           formData.location.trim() !== '' &&
           (typeof formData.organizer === 'string' && formData.organizer.trim() !== '');
  };

  // 중복 회의 검증 함수 - 회의명과 회의 일정을 모두 비교
  const checkDuplicateMeeting = (meetingName: string, meetingDate: string, meetingTime: string, currentMeetingId?: string): { isDuplicate: boolean; duplicateMeeting?: Meeting } => {
    if (!existingMeetings || existingMeetings.length === 0) {
      return { isDuplicate: false };
    }

    // 현재 편집 중인 회의는 제외하고 중복 검사
    const otherMeetings = existingMeetings.filter(meeting => 
      meeting.id !== currentMeetingId
    );

    const duplicateMeeting = otherMeetings.find(meeting => {
      // 회의명이 정확히 일치하고
      if (meeting.name === meetingName) {
        // 회의 일정도 일치하는지 확인
        if (meeting.date === meetingDate) {
          // 시간 정보가 있는 경우 시간도 비교
          if (meeting.time) {
            const timeMatch = meeting.time.match(/(\d{2}:\d{2})/);
            const existingStartTime = timeMatch ? timeMatch[1] : '';
            if (existingStartTime === meetingTime) {
              return true; // 회의명, 날짜, 시작시간이 모두 일치
            }
          } else {
            // 시간 정보가 없는 경우 날짜만으로 판단
            return true; // 회의명과 날짜가 일치
          }
        }
      }
      
      return false;
    });

    return {
      isDuplicate: !!duplicateMeeting,
      duplicateMeeting
    };
  };

  // 저장 버튼 클릭 핸들러
  const handleSaveClick = async () => {
    // 이미 저장 중이거나 저장된 상태인 경우 중복 실행 방지
    if (isSaving) {
      console.log('이미 저장 중입니다. 중복 클릭을 방지합니다.');
      return;
    }

    if (!validateForm()) {
      alert('필수 입력 항목을 모두 입력해주세요.\n\n필수 항목:\n- 회의명\n- 회의 일정 (날짜, 시작시간, 소요시간)\n- 회의 장소\n- 작성자');
      return;
    }

    // 중복 회의 검증 - 회의명과 회의 일정을 모두 비교
    const duplicateCheck = checkDuplicateMeeting(
      formData.meetingName, 
      formData.meetingDate, 
      formData.meetingTime, 
      editingMeeting?.id
    );

    if (duplicateCheck.isDuplicate && duplicateCheck.duplicateMeeting) {
      const duplicateMeeting = duplicateCheck.duplicateMeeting;
      
      // 중복 회의의 상세 정보 구성
      const duplicateInfo = [
        `기존 회의: ${duplicateMeeting.name}`,
        `일시: ${duplicateMeeting.date} ${duplicateMeeting.time || ''}`,
        `장소: ${duplicateMeeting.location || '미정'}`,
        `작성자: ${duplicateMeeting.organizer?.name || '미정'}`,
        `참석자: ${duplicateMeeting.attendees?.length || 0}명`
      ].join('\n');
      
      const action = window.confirm(
        `동일한 회의가 이미 존재합니다:\n\n` +
        `${duplicateInfo}\n\n` +
        `이 회의를 수정하시겠습니까?\n\n` +
        `확인: 기존 회의 수정 모드로 이동\n` +
        `취소: 회의명 또는 일정 변경하여 중복 방지`
      );

      if (action) {
        // 기존 회의를 수정 모드로 열기
        alert(
          '기존 회의를 수정 모드로 열어드리겠습니다.\n\n' +
          '잠시 후 회의 목록으로 이동합니다.'
        );
        setTimeout(() => {
          onClose();
        }, 2000);
        return;
      } else {
        alert(
          '회의명 또는 일정을 변경하여 중복을 방지해주세요.\n\n' +
          '예시:\n' +
          '- 회의명: "회의명 (2차)", "회의명 - 추가"\n' +
          '- 일정: 다른 날짜나 시간으로 변경'
        );
        return;
      }
    }

    // 편집 모드에서 변경 사항이 없는 경우 중복 저장 방지
    if (editingMeeting && isSaved) {
      const hasChanges = checkForChanges();
      if (!hasChanges) {
        alert('변경된 내용이 없습니다. 이미 저장된 상태입니다.');
        return;
      }
    }

    // 저장 중 상태 설정
    setIsSaving(true);
    
    try {
      const endTime = calculateEndTime(formData.meetingTime, formData.duration || '60');
      
      const meetingData = {
        ...formData,
        endTime,
        organizer: {
          name: (typeof formData.organizer === 'string' ? formData.organizer : '') || formData.attendeeNames || '작성자'
        },
        attendees: formData.attendees || [],
        attendeeNames: formData.attendeeNames || '', // 참석자 이름 문자열 추가
        agendas: Array.isArray(agendas) ? agendas.map(agenda => ({
          id: agenda?.id || Date.now().toString(),
          type: agenda?.type || '보고',
          title: agenda?.title || '',
          duration: agenda?.duration?.toString() || '10',
          presenter: agenda?.presenter || '',
          presenterDepartment: agenda?.presenterDepartment || '',
          content: agenda?.content || '',
          files: agenda?.files || [],
          links: agenda?.links || [],
          minutes: agenda?.minutes || '',
          isMinutesEditing: agenda?.isMinutesEditing || false,
          isMinutesCollapsed: agenda?.isMinutesCollapsed || false
        })) : []
      };

      // onSave prop이 있으면 호출, 없으면 로컬 저장
      if (onSave) {
        // onSave가 Promise를 반환하는 경우를 대비하여 await 사용
        const result = await Promise.resolve(onSave(meetingData));
        setIsSaved(true);
        
        // 편집 모드인지 새 회의 등록인지에 따라 다른 메시지 표시
        const message = editingMeeting ? '회의가 성공적으로 수정되었습니다.' : '회의가 성공적으로 등록되었습니다.';
        alert(message);
        
        console.log('회의 저장 완료:', editingMeeting ? '수정' : '등록');
      } else {
        // 로컬 스토리지에 저장 (임시)
        localStorage.setItem('savedMeeting', JSON.stringify(meetingData));
        setIsSaved(true);
        alert('회의 정보가 성공적으로 저장되었습니다.');
        
        console.log('로컬 저장 완료');
      }
      
    } catch (error) {
      console.error('저장 실패:', error);
      alert('회의 저장에 실패했습니다.');
      // 저장 실패 시 저장 상태 초기화
      setIsSaved(false);
    } finally {
      // 저장 중 상태 해제
      setIsSaving(false);
    }
  };

  // 편집 모드일 때 기존 데이터 로드 - 한 번만 실행되도록 수정
  useEffect(() => {
    if (editingMeeting && editingMeeting !== null && editingMeeting !== undefined) {
      try {
        console.log('편집할 회의 데이터:', editingMeeting);
        console.log('안건 데이터 확인:', editingMeeting.agendaItems);
        
        // 시간 정보 파싱
        const timeMatch = editingMeeting.time?.match(/(\d{2}:\d{2})~(\d{2}:\d{2})/);
        const startTime = timeMatch ? timeMatch[1] : '';
        const endTime = timeMatch ? timeMatch[2] : '';
        
        // 소요 시간 계산 (분 단위)
        let duration = '';
        if (startTime && endTime) {
          const startMinutes = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
          const endMinutes = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
          const durationMinutes = endMinutes - startMinutes;
          duration = String(durationMinutes);
        }
        
        // 참석자 정보 처리
        let attendeeNames = '';
        if (editingMeeting.attendees && Array.isArray(editingMeeting.attendees)) {
          // attendees가 객체 배열인 경우 (백엔드에서 온 데이터)
          if (editingMeeting.attendees.length > 0 && typeof editingMeeting.attendees[0] === 'object') {
            attendeeNames = editingMeeting.attendees.map((attendee: any) => attendee.name || attendee.email || '').join(', ');
          } else {
            // attendees가 문자열 배열인 경우
            attendeeNames = editingMeeting.attendees.join(', ');
          }
        }
        
        setFormData({
          meetingName: editingMeeting.name || '',
          meetingDate: editingMeeting.date || '',
          meetingTime: startTime,
          duration: duration,
          webexUrl: editingMeeting.webexUrl || editingMeeting.webexInfo?.url || '',
          webexMeetingKey: editingMeeting.webexInfo?.meetingKey || '',
          webexPassword: editingMeeting.webexInfo?.meetingPassword || '',
          location: editingMeeting.location || '',
          organizer: editingMeeting.organizer?.name || '',
          attendees: editingMeeting.attendees || [],
          attendeeNames: attendeeNames,
          description: '', // description 필드는 Meeting 타입에 없으므로 빈 문자열로 설정
          meetingHost: editingMeeting.meetingHost || '',
          meetingCategory: editingMeeting.meetingCategory || ''
        });
        
        console.log('폼 데이터 설정 완료:', {
          meetingName: editingMeeting.name,
          meetingDate: editingMeeting.date,
          meetingTime: startTime,
          duration: duration,
          webexUrl: editingMeeting.webexUrl || editingMeeting.webexInfo?.url,
          webexMeetingKey: editingMeeting.webexInfo?.meetingKey,
          webexPassword: editingMeeting.webexInfo?.meetingPassword,
          location: editingMeeting.location,
          organizer: editingMeeting.organizer?.name,
          attendeeNames: attendeeNames
        });

        // 안건 데이터 로드 - 모든 상세 정보 포함 (회의명 변경 시에도 유지)
        if (editingMeeting.agendaItems && Array.isArray(editingMeeting.agendaItems)) {
          console.log('원본 안건 데이터:', editingMeeting.agendaItems);
          
          const convertedAgendas = editingMeeting.agendaItems.map((agenda: any) => {
            const converted = {
              id: agenda?.id || Date.now().toString(),
              type: agenda?.type || '보고',
              title: agenda?.title || '',
              duration: agenda?.duration || '10',
              presenter: agenda?.presenter || '',
              presenterDepartment: agenda?.presenterDepartment || '',
              content: agenda?.content || '',
              files: agenda?.files || [],
              links: agenda?.links || [],
              minutes: agenda?.minutes || '',
              isMinutesEditing: agenda?.isMinutesEditing || false,
              isMinutesCollapsed: agenda?.isMinutesCollapsed || false
            };
            console.log('변환된 안건:', converted);
            return converted;
          });
          
          console.log('변환된 안건 배열:', convertedAgendas);
          
          // 상태 업데이트
          setAgendas(convertedAgendas);
          
          console.log('안건 데이터 로드 완료:', {
            agendaCount: convertedAgendas.length,
            agendaTitles: convertedAgendas.map(a => a.title),
            hasMinutes: convertedAgendas.some(a => a.minutes && a.minutes.trim() !== ''),
            hasFiles: convertedAgendas.some(a => a.files && a.files.length > 0),
            hasLinks: convertedAgendas.some(a => a.links && a.links.length > 0)
          });
          
          // 상태 업데이트 후 확인을 위한 추가 로그
          console.log('setAgendas 호출 완료, 현재 agendas 상태:', convertedAgendas);
          
          // 안건이 있는 경우 자동으로 안건 탭으로 이동
          if (convertedAgendas.length > 0) {
            setActiveTab('agenda');
            console.log('안건이 있어서 자동으로 안건 탭으로 이동했습니다.');
            
            // 사용자에게 안건 탭으로 이동했음을 알림
            setTimeout(() => {
              const agendaTab = document.querySelector('[data-tab="agenda"]');
              if (agendaTab) {
                agendaTab.classList.add('highlight');
                setTimeout(() => {
                  agendaTab.classList.remove('highlight');
                }, 2000);
              }
              
              // 안건 탭으로 이동했음을 사용자에게 알림
              alert(`"${editingMeeting.name}" 회의의 저장된 안건 ${convertedAgendas.length}개를 확인할 수 있습니다.\n\n안건 탭에서 회의 안건을 확인하고 편집할 수 있습니다.`);
            }, 100);
          }
        } else {
          // 기존 안건 데이터가 없는 경우 빈 배열로 설정
          setAgendas([]);
          console.log('기존 안건 데이터가 없습니다.');
        }

        // 회의록 데이터 로드
        if (editingMeeting.minutesContent) {
          setFinalMinutes(editingMeeting.minutesContent);
          // 안건이 없고 회의록만 있는 경우 회의록 탭으로 이동
          if (!editingMeeting.agendaItems || editingMeeting.agendaItems.length === 0) {
            handleTabChange('minutes');
          }
        }
        
        // 수정사항 정보 로드 (있는 경우)
        if (editingMeeting.hasModifications && editingMeeting.modifiedFields) {
          console.log('수정사항 정보 로드:', {
            hasModifications: editingMeeting.hasModifications,
            modifiedFields: editingMeeting.modifiedFields,
            lastModifiedAt: editingMeeting.lastModifiedAt
          });
        }
        
      } catch (error) {
        console.error('편집 데이터 로드 중 오류:', error);
        // 오류 발생 시 기본값으로 초기화
        setFormData({
          meetingName: '',
          meetingDate: '',
          meetingTime: '',
          duration: '',
          webexUrl: '',
          webexMeetingKey: '',
          webexPassword: '',
          location: '',
          organizer: '',
          attendees: [],
          attendeeNames: '',
          description: '',
          meetingHost: '',
          meetingCategory: ''
        });
        setAgendas([]);
      }
    }
  }, [editingMeeting?.id]); // editingMeeting.agendaItems 의존성 제거하여 무한 루프 방지

  // 안건 정보 보호 - 편집 모드에서 안건 데이터가 실수로 초기화되는 것을 방지
  useEffect(() => {
    // 편집 모드이고 기존 안건 데이터가 있는데 현재 agendas가 비어있는 경우에만 복원
    if (editingMeeting?.id && 
        editingMeeting.agendaItems && 
        Array.isArray(editingMeeting.agendaItems) && 
        editingMeeting.agendaItems.length > 0 && 
        agendas.length === 0) {
      
      console.log('안건 정보 보호 - 기존 안건 데이터 복원:', editingMeeting.agendaItems);
      
      const protectedAgendas = editingMeeting.agendaItems.map((agenda: any) => ({
        id: agenda?.id || Date.now().toString(),
        type: agenda?.type || '보고',
        title: agenda?.title || '',
        duration: agenda?.duration?.toString() || '10',
        presenter: agenda?.presenter || '',
        presenterDepartment: agenda?.presenterDepartment || '',
        content: agenda?.content || '',
        files: agenda?.files || [],
        links: agenda?.links || [],
        minutes: agenda?.minutes || '',
        isMinutesEditing: agenda?.isMinutesEditing || false,
        isMinutesCollapsed: agenda?.isMinutesCollapsed || false
      }));
      
      setAgendas(protectedAgendas);
      console.log('안건 정보 보호 완료 - 복원된 안건:', {
        count: protectedAgendas.length,
        titles: protectedAgendas.map(a => a.title),
        hasMinutes: protectedAgendas.some(a => a.minutes && a.minutes.trim() !== ''),
        hasFiles: protectedAgendas.some(a => a.files && a.files.length > 0),
        hasLinks: protectedAgendas.some(a => a.links && a.links.length > 0)
      });
    }
  }, [editingMeeting?.id, editingMeeting?.agendaItems, agendas.length]); // agendas.length 의존성 추가하여 안건 데이터 보호 강화

  // 컴포넌트 마운트 시 로컬 서버에서 안건 로드
  useEffect(() => {
    const initializeAgendas = async () => {
      try {
        if (editingMeeting?.id) {
          console.log('기존 회의 편집 - 로컬 서버에서 안건 로드:', editingMeeting.id);
          await loadAgendasFromLocalServer();
        } else {
          console.log('새로운 회의 - 로컬 서버에서 기존 안건 확인');
          await loadAgendasFromLocalServer();
        }
      } catch (error) {
        console.error('초기 안건 로드 실패:', error);
      }
    };

    initializeAgendas();
  }, [editingMeeting?.id]); // editingMeeting.id가 변경될 때마다 실행

  // 회의 정보가 변경될 때마다 안건 데이터 로드
  useEffect(() => {
    if (editingMeeting?.id) {
      console.log('회의 정보 변경 감지 - 안건 데이터 새로 로드:', editingMeeting.id);
      // 기존 안건 데이터 초기화
      setAgendas([]);
      setIsAgendaSaved(false);
      // 새로운 회의의 안건 데이터 로드
      loadAgendasFromLocalServer();
    }
  }, [editingMeeting?.id]);

  // 회의명 변경 시 안건 데이터 보호 - 추가 보호 로직
  useEffect(() => {
    if (editingMeeting?.id && 
        editingMeeting.agendaItems && 
        Array.isArray(editingMeeting.agendaItems) && 
        editingMeeting.agendaItems.length > 0) {
      
      // 회의명이 변경되었지만 안건 데이터가 유지되어야 하는 경우
      const shouldProtectAgendas = agendas.length === 0 && 
                                  editingMeeting.agendaItems.length > 0 &&
                                  formData.meetingName !== editingMeeting.name;
      
      if (shouldProtectAgendas) {
        console.log('회의명 변경 감지 - 안건 데이터 보호 활성화:', {
          originalName: editingMeeting.name,
          newName: formData.meetingName,
          agendaCount: editingMeeting.agendaItems.length
        });
        
        const restoredAgendas = editingMeeting.agendaItems.map((agenda: any) => ({
          id: agenda?.id || Date.now().toString(),
          type: agenda?.type || '보고',
          title: agenda?.title || '',
          duration: agenda?.duration?.toString() || '10',
          presenter: agenda?.presenter || '',
          presenterDepartment: agenda?.presenterDepartment || '',
          content: agenda?.content || '',
          files: agenda?.files || [],
          links: agenda?.links || [],
          minutes: agenda?.minutes || '',
          isMinutesEditing: agenda?.isMinutesEditing || false,
          isMinutesCollapsed: agenda?.isMinutesCollapsed || false
        }));
        
        setAgendas(restoredAgendas);
        console.log('회의명 변경 시 안건 데이터 복원 완료:', {
          restoredCount: restoredAgendas.length,
          restoredTitles: restoredAgendas.map(a => a.title)
        });
      }
    }
  }, [editingMeeting?.id, editingMeeting?.agendaItems, formData.meetingName, agendas.length]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: field === 'duration' ? value : value
    }));
    
    // 필드 값이 변경되면 해당 필드의 오류 상태를 해제
    if (fieldErrors[field as keyof typeof fieldErrors]) {
      setFieldErrors(prev => ({
        ...prev,
        [field]: false
      }));
    }

    // 필드 값이 변경되면 저장 상태를 false로 설정 (편집 모드와 새 회의 등록 모두)
    if (isSaved) {
      setIsSaved(false);
      console.log('폼 데이터 변경으로 인해 저장 상태가 초기화되었습니다.');
    }
  };

  // 참석자 추가 함수
  const handleAddAttendee = () => {
    if (tempAttendee.trim()) {
      const newAttendeeNames = formData.attendeeNames 
        ? `${formData.attendeeNames}, ${tempAttendee.trim()}`
        : tempAttendee.trim();
      handleInputChange('attendeeNames', newAttendeeNames);
      setTempAttendee('');
      
      // 참석자가 변경되면 저장 상태를 false로 설정
      if (isSaved) {
        setIsSaved(false);
        console.log('참석자 추가로 인해 저장 상태가 초기화되었습니다.');
      }
    }
  };

  // 참석자 제거 함수
  const handleRemoveAttendee = (attendeeToRemove: string) => {
    if (formData.attendeeNames) {
      const attendeeList = formData.attendeeNames.split(',').map(name => name.trim());
      const filteredAttendees = attendeeList.filter(name => name !== attendeeToRemove);
      const newAttendeeNames = filteredAttendees.join(', ');
      handleInputChange('attendeeNames', newAttendeeNames);
      
      // 참석자가 변경되면 저장 상태를 false로 설정
      if (isSaved) {
        setIsSaved(false);
        console.log('참석자 제거로 인해 저장 상태가 초기화되었습니다.');
      }
    }
  };

  // 작성자 주소록 선택
  const handleOrganizerSelect = () => {
    // 주소록에서 작성자 선택 시뮬레이션
    const sampleOrganizers = ['김철수', '이영희', '박지성', '최민수', '정수진'];
    const selectedOrganizer = prompt('주소록에서 작성자를 선택하세요:\n\n' + sampleOrganizers.join('\n'));
    
    if (selectedOrganizer && sampleOrganizers.includes(selectedOrganizer)) {
      handleInputChange('organizer', selectedOrganizer);
      
      // 작성자가 변경되면 저장 상태를 false로 설정
      if (isSaved) {
        setIsSaved(false);
        console.log('작성자 변경으로 인해 저장 상태가 초기화되었습니다.');
      }
    }
  };

  const calculateEndTime = (startTime: string, duration: string) => {
    if (!startTime || !duration) return '';
    
    const durationNum = parseInt(duration) || 0;
    const [hours, minutes] = startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);
    
    const endDate = new Date(startDate.getTime() + durationNum * 60000);
    return `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`;
  };

  const handleAddAgenda = () => {
    // 인라인 폼을 사용하므로 모달 대신 폼 초기화
    handleClearNewAgenda();
  };

  const handleEditAgenda = (agenda: AgendaItem) => {
    // 기 입력된 내용을 폼에 표시
    setNewAgendaData({
      type: agenda.type,
      title: agenda.title,
      duration: agenda.duration,
      presenter: agenda.presenter,
      presenterDepartment: agenda.presenterDepartment,
      content: agenda.content,
      link: '',
      links: agenda.links || [],
      files: agenda.files || []
    });
    
    // 편집 모드 상태 설정
    setEditingAgenda(agenda);
    
    // 편집 모드 알림
    alert('안건 편집 모드입니다. 수정 후 안건 추가 버튼을 클릭하세요.');
  };

  // 로컬 서버에서 안건 목록을 불러오는 함수
  const loadAgendasFromLocalServer = async () => {
    try {
      const meetingId = editingMeeting?.id || 'temp-meeting-id';
      console.log('안건 로드 시도 - 회의 ID:', meetingId);
      
      const response = await fetch(`http://localhost:3001/api/agendas?meetingId=${meetingId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`서버 응답 오류: ${response.status}`);
      }

      const result = await response.json();
      console.log('로컬 서버에서 안건 로드 성공:', result);
      
      if (Array.isArray(result) && result.length > 0) {
        // 서버에서 받은 데이터를 AgendaItem 형식으로 변환
        const convertedAgendas = result.map((agenda: any) => ({
          id: agenda.id || Date.now().toString(),
          type: agenda.type || '보고',
          title: agenda.title || '',
          duration: agenda.duration?.toString() || '10',
          presenter: agenda.presenter || '',
          presenterDepartment: agenda.presenterDepartment || '',
          content: agenda.content || '',
          files: agenda.files || [],
          links: agenda.links || [],
          minutes: agenda.minutes || '',
          isMinutesEditing: agenda.isMinutesEditing || false,
          isMinutesCollapsed: agenda.isMinutesCollapsed || false
        }));
        
        setAgendas(convertedAgendas);
        setIsAgendaSaved(true); // 기존에 저장된 안건이 있으므로 저장 상태를 true로 설정
        console.log('로컬 서버에서 안건 로드 완료:', convertedAgendas);
      } else {
        console.log('저장된 안건이 없습니다.');
        setAgendas([]);
        setIsAgendaSaved(false);
      }
      
      return result;
    } catch (error) {
      console.error('로컬 서버에서 안건 로드 실패:', error);
      // 로컬 서버가 실행되지 않았거나 연결 오류인 경우
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.log('로컬 서버가 실행되지 않았습니다. 로컬 상태만 사용합니다.');
      }
      // 에러가 발생해도 기존 로컬 상태는 유지
      return [];
    }
  };

  // 로컬 서버에서 안건 삭제하는 함수
  const deleteAgendaFromLocalServer = async (agendaId: string): Promise<true | { success: boolean; message: string }> => {
    try {
      const response = await fetch(`http://localhost:3001/api/agendas/${agendaId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`서버 응답 오류: ${response.status}`);
      }

      console.log('안건 삭제 성공:', agendaId);
      return true;
    } catch (error) {
      console.error('안건 삭제 실패:', error);
      // 로컬 서버가 실행되지 않았거나 연결 오류인 경우
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.log('로컬 서버가 실행되지 않았습니다. 로컬 상태만 업데이트합니다.');
        // 로컬 서버가 없어도 로컬 상태는 업데이트되도록 성공으로 처리
        return { success: true, message: '로컬 서버 없음 - 로컬 상태만 업데이트' };
      }
      throw error;
    }
  };

  const handleDeleteAgenda = async (agendaId: string) => {
    if (window.confirm('이 안건을 삭제하시겠습니까?')) {
      try {
        // 삭제 중 상태 설정
        setDeletingAgendaIds(prev => new Set(prev).add(agendaId));
        
        // 로컬 서버에서 삭제 시도
        const result = await deleteAgendaFromLocalServer(agendaId);
        
        // 로컬 상태에서 제거
        setAgendas(prev => prev.filter(agenda => agenda.id !== agendaId));
        
        // 안건이 변경되었으므로 저장 상태 초기화
        setIsAgendaSaved(false);
        
        // 안건이 변경되면 회의 저장 상태도 false로 설정
        if (isSaved) {
          setIsSaved(false);
          console.log('안건 삭제로 인해 회의 저장 상태가 초기화되었습니다.');
        }
        
        // 로컬 서버가 없는 경우에도 성공 메시지 표시
        if (typeof result === 'object' && result.message && result.message.includes('로컬 서버 없음')) {
          console.log('로컬 서버 없음 - 로컬 상태만 업데이트됨');
        } else {
          console.log('안건이 성공적으로 삭제되었습니다.');
        }
      } catch (error) {
        console.error('안건 삭제 실패:', error);
        // 로컬 서버 오류가 아닌 경우에만 에러 메시지 표시
        if (!(error instanceof TypeError && error.message.includes('fetch'))) {
          alert('안건 삭제에 실패했습니다. 다시 시도해주세요.');
        } else {
                  // 로컬 서버 연결 실패 시에도 로컬 상태는 업데이트
        setAgendas(prev => prev.filter(agenda => agenda.id !== agendaId));
        setIsAgendaSaved(false);
        
        // 안건이 변경되면 회의 저장 상태도 false로 설정
        if (isSaved) {
          setIsSaved(false);
          console.log('로컬 서버 연결 실패로 인해 회의 저장 상태가 초기화되었습니다.');
        }
        
        console.log('로컬 서버 연결 실패 - 로컬 상태만 업데이트됨');
        }
      } finally {
        // 삭제 중 상태 해제
        setDeletingAgendaIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(agendaId);
          return newSet;
        });
      }
    }
  };

  const handleAgendaSave = async (agendaData: any) => {
    try {
      const newAgenda: AgendaItem = {
        id: Date.now().toString(),
        ...agendaData,
        files: agendaData.files || [],
        minutes: '', // 새로 추가된 안건은 회의록이 비어있음
        isMinutesEditing: false,
        isMinutesCollapsed: false
      };

      // 로컬 서버에 저장 시도
      const saveResult = await saveAgendaToLocalServer(newAgenda, false);

      // 로컬 상태 업데이트 (로컬 서버 저장 성공 여부와 관계없이)
      setAgendas(prev => [...prev, newAgenda]);
      
      // 안건이 변경되면 회의 저장 상태도 false로 설정
      if (isSaved) {
        setIsSaved(false);
      }
      
      if (saveResult.success) {
        if (saveResult.message && saveResult.message.includes('로컬 상태만')) {
          console.log('안건이 저장되었습니다. (로컬 상태만 저장됨)');
        } else {
          console.log('안건이 성공적으로 저장되었습니다.');
        }
      } else {
        console.log('안건이 저장되었습니다. (로컬 상태만 저장됨)');
      }
    } catch (error) {
      console.error('안건 저장 실패:', error);
      alert('안건 저장에 실패했습니다. 다시 시도해주세요.');
    }
  };

  // 로컬 서버에 안건 저장하는 함수
  const saveAgendaToLocalServer = async (agendaData: any, isEditing: boolean = false) => {
    try {
      const response = await fetch('http://localhost:3001/api/agendas', {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...agendaData,
          meetingId: editingMeeting?.id || 'temp-meeting-id',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      });

      if (!response.ok) {
        throw new Error(`서버 응답 오류: ${response.status}`);
      }

      const result = await response.json();
      console.log('안건 저장 성공:', result);
      return result;
    } catch (error) {
      console.error('안건 저장 실패:', error);
      // 로컬 서버가 실행되지 않았거나 연결 오류인 경우
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.log('로컬 서버가 실행되지 않았습니다. 로컬 상태만 사용합니다.');
        // 로컬 서버가 없어도 로컬 상태는 업데이트되도록 성공으로 처리
        return { success: true, message: '로컬 서버 없음 - 로컬 상태만 업데이트' };
      }
      // 네트워크 오류나 기타 오류의 경우에도 로컬 상태 업데이트를 위해 성공으로 처리
      console.log('네트워크 오류 발생 - 로컬 상태만 업데이트합니다.');
      return { success: true, message: '네트워크 오류 - 로컬 상태만 업데이트' };
    }
  };

  // 안건 테이블 전체 저장 함수
  const handleSaveAllAgendas = async () => {
    try {
      if (agendas.length === 0) {
        alert('저장할 안건이 없습니다.');
        return;
      }

      setIsSavingAgendas(true);

      // 모든 안건을 local 서버에 저장 시도
      const savePromises = agendas.map(agenda => 
        saveAgendaToLocalServer(agenda, false)
      );

      const saveResults = await Promise.all(savePromises);
      
      // 저장 결과 확인
      const hasLocalOnlySaves = saveResults.some(result => 
        result.success && result.message && result.message.includes('로컬 상태만')
      );
      
      setIsAgendaSaved(true);
      
      if (hasLocalOnlySaves) {
        alert('모든 안건이 저장되었습니다. (일부는 로컬 상태만 저장됨)');
      } else {
        alert('모든 안건이 성공적으로 저장되었습니다.');
      }
    } catch (error) {
      console.error('안건 저장 실패:', error);
      alert('안건 저장에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setIsSavingAgendas(false);
    }
  };

  // 새로운 안건 저장 함수
  const handleSaveNewAgenda = async () => {
    console.log('안건 저장 시작:', newAgendaData);
    
    // 필수 필드 검증
    const errors = {
      type: !newAgendaData.type.trim(),
      title: !newAgendaData.title.trim(),
      duration: !newAgendaData.duration.trim(),
      presenter: !newAgendaData.presenter.trim(),
      presenterDepartment: !newAgendaData.presenterDepartment.trim()
    };
    
    console.log('검증 오류:', errors);
    setNewAgendaErrors(errors);
    
    if (Object.values(errors).some(error => error)) {
      alert('필수 입력 항목을 모두 입력해주세요.');
      return;
    }

    try {
      if (editingAgenda) {
        // 기존 안건 수정
        const updatedAgenda = {
          ...editingAgenda,
          type: newAgendaData.type,
          title: newAgendaData.title,
          duration: newAgendaData.duration,
          presenter: newAgendaData.presenter,
          presenterDepartment: newAgendaData.presenterDepartment,
          content: newAgendaData.content,
          files: newAgendaData.files,
          links: newAgendaData.links,
          minutes: editingAgenda.minutes || '',
          isMinutesEditing: editingAgenda.isMinutesEditing || false,
          isMinutesCollapsed: editingAgenda.isMinutesCollapsed || false
        };

        // 로컬 서버에 저장 시도
        const saveResult = await saveAgendaToLocalServer(updatedAgenda, true);

        // 로컬 상태 업데이트 (로컬 서버 저장 성공 여부와 관계없이)
        setAgendas(prev => prev.map(agenda => 
          agenda.id === editingAgenda.id ? updatedAgenda : agenda
        ));
      
        // 편집 모드 종료
        setEditingAgenda(null);
        
        // 다음 안건을 위한 시작시간 계산
        const nextStartTime = calculateNextAgendaStartTime();
        
                // 입력 폼 초기화 (다음 안건 시작시간 설정)
        handleClearNewAgenda(nextStartTime);
        
        // 안건이 변경되었으므로 저장 상태 초기화
        setIsAgendaSaved(false);
        
        // 안건이 변경되면 회의 저장 상태도 false로 설정
        if (isSaved) {
          setIsSaved(false);
          console.log('안건 수정으로 인해 회의 저장 상태가 초기화되었습니다.');
        }
        
        // 저장 결과에 따른 메시지 표시
        if (saveResult.success) {
          if (saveResult.message && saveResult.message.includes('로컬 상태만')) {
            alert('안건이 수정되었습니다. (로컬 상태만 저장됨)');
          } else {
            alert('안건이 성공적으로 수정되었습니다.');
          }
        } else {
          alert('안건이 수정되었습니다. (로컬 상태만 저장됨)');
        }
      } else {
        // 새로운 안건 생성
        const newAgenda: AgendaItem = {
          id: Date.now().toString(),
          type: newAgendaData.type,
          title: newAgendaData.title,
          duration: newAgendaData.duration,
          presenter: newAgendaData.presenter,
          presenterDepartment: newAgendaData.presenterDepartment,
          content: newAgendaData.content,
          files: newAgendaData.files,
          links: newAgendaData.links,
          minutes: '',
          isMinutesEditing: false,
          isMinutesCollapsed: false
        };
        
        // 로컬 서버에 저장 시도
        const saveResult = await saveAgendaToLocalServer(newAgenda, false);
        
        // 안건 목록에 추가 (로컬 서버 저장 성공 여부와 관계없이)
        setAgendas(prev => [...prev, newAgenda]);
        
        // 다음 안건을 위한 시작시간 계산
        const nextStartTime = calculateNextAgendaStartTime();
        
        // 입력 폼 초기화 (다음 안건 시작시간 설정)
        handleClearNewAgenda(nextStartTime);
        
        // 안건이 변경되었으므로 저장 상태 초기화
        setIsAgendaSaved(false);
        
        // 안건이 변경되면 회의 저장 상태도 false로 설정
        if (isSaved) {
          setIsSaved(false);
          console.log('안건 추가로 인해 회의 저장 상태가 초기화되었습니다.');
        }
        
        // 저장 결과에 따른 메시지 표시
        if (saveResult.success) {
          if (saveResult.message && saveResult.message.includes('로컬 상태만')) {
            alert('안건이 추가되었습니다. (로컬 상태만 저장됨)');
          } else {
            alert('안건이 성공적으로 추가되었습니다.');
          }
        } else {
          alert('안건이 추가되었습니다. (로컬 상태만 저장됨)');
        }
      }
    } catch (error) {
      console.error('안건 저장 실패:', error);
      // 에러가 발생해도 로컬 상태는 업데이트
      alert('안건 추가 중 오류가 발생했지만, 로컬 상태는 업데이트되었습니다.');
      return;
    }
    
    // 버튼 상태를 다시 white로 변경하기 위해 강제 리렌더링
    setTimeout(() => {
      setNewAgendaData(prev => ({ ...prev }));
    }, 100);
  };

  // 다음 안건 시작시간 계산
  const calculateNextAgendaStartTime = () => {
    if (agendas.length === 0) {
      // 첫 번째 안건인 경우 회의 시작시간 사용
      return formData.meetingTime;
    }
    
    // 마지막 안건의 종료시간을 다음 안건의 시작시간으로 사용
    const lastAgenda = agendas[agendas.length - 1];
    const lastAgendaEndTime = calculateEndTime(formData.meetingTime, lastAgenda.duration);
    
    // 마지막 안건의 종료시간을 기준으로 계산
    let currentTime = formData.meetingTime;
    for (const agenda of agendas) {
      currentTime = calculateEndTime(currentTime, agenda.duration);
    }
    
    return currentTime;
  };

  // 새로운 안건 유효성 검증
  const isNewAgendaValid = () => {
    return newAgendaData.type.trim() !== '' && 
           newAgendaData.title.trim() !== '' && 
           newAgendaData.duration.trim() !== '' && 
           newAgendaData.presenter.trim() !== '' && 
           newAgendaData.presenterDepartment.trim() !== '';
  };

  // 새로운 안건 입력 폼 초기화
  const handleClearNewAgenda = (nextStartTime?: string) => {
    setNewAgendaData({
      type: '',
      title: '',
      duration: '',
      presenter: '',
      presenterDepartment: '',
      content: '',
      link: '',
      links: [],
      files: []
    });
    setNewAgendaErrors({
      type: false,
      title: false,
      duration: false,
      presenter: false,
      presenterDepartment: false
    });
    setEditingAgenda(null);
  };



  const startRecording = () => {
    setRecordingStatus('recording');
    setRecordingDuration(0);
    setIsRecordingModalOpen(true);
  };

  const stopRecording = () => {
    setRecordingStatus('stopped');
  };

  const handleRecordingSave = (recordingData: any) => {
    setMeetingRecords(recordingData.records || []);
    setIsRecordingModalOpen(false);
    setRecordingStatus('idle'); // 모달이 닫히면 상태를 idle로 초기화
  };

  const handleModalClose = () => {
    setIsRecordingModalOpen(false);
    setRecordingStatus('idle'); // 모달이 닫히면 상태를 idle로 초기화
  };

  const handleVoiceRecognitionModalOpen = () => {
    setShowVoiceRecognitionModal(true);
  };

  const handleVoiceRecognitionModalClose = () => {
    setShowVoiceRecognitionModal(false);
  };

  // 변경사항이 있는지 확인하는 함수
  const checkForChanges = (): boolean => {
    // 편집 모드가 아닌 경우 (새 회의 등록) 항상 true 반환
    if (!editingMeeting) {
      return true;
    }

    // 편집 모드에서 변경 사항 확인
    const originalData = editingMeeting;
    
    // 기본 정보 변경 확인
    if (originalData.name !== formData.meetingName ||
        originalData.date !== formData.meetingDate ||
        originalData.location !== formData.location ||
        originalData.organizer?.name !== (typeof formData.organizer === 'string' ? formData.organizer : '') ||
        originalData.meetingHost !== formData.meetingHost ||
        originalData.meetingCategory !== formData.meetingCategory) {
      return true;
    }

    // 시간 정보 변경 확인
    const timeMatch = originalData.time?.match(/(\d{2}:\d{2})~(\d{2}:\d{2})/);
    const originalStartTime = timeMatch ? timeMatch[1] : '';
    const originalDuration = timeMatch ? 
      String(parseInt(timeMatch[2].split(':')[0]) * 60 + parseInt(timeMatch[2].split(':')[1]) - 
             parseInt(timeMatch[1].split(':')[0]) * 60 - parseInt(timeMatch[1].split(':')[1])) : '';
    
    if (originalStartTime !== formData.meetingTime || originalDuration !== formData.duration) {
      return true;
    }

    // Webex 정보 변경 확인
    if (originalData.webexUrl !== formData.webexUrl ||
        originalData.webexInfo?.meetingKey !== formData.webexMeetingKey ||
        originalData.webexInfo?.meetingPassword !== formData.webexPassword) {
      return true;
    }

    // 참석자 정보 변경 확인
    const originalAttendees = originalData.attendees || [];
    const newAttendees = formData.attendeeNames ? 
      formData.attendeeNames.split(',').map(name => name.trim()).filter(name => name) : [];
    
    if (JSON.stringify(originalAttendees) !== JSON.stringify(newAttendees)) {
      return true;
    }

    // 안건 정보 변경 확인
    const originalAgendas = originalData.agendaItems || [];
    const newAgendas = agendas || [];
    
    if (JSON.stringify(originalAgendas) !== JSON.stringify(newAgendas)) {
      return true;
    }

    // 변경 사항이 없음
    return false;
  };

  const generateMinutesFromRecords = () => {
    if (meetingRecords.length === 0 && agendas.every(agenda => !agenda.minutes)) {
      alert('회의록을 생성할 데이터가 없습니다. 먼저 녹음을 진행하거나 안건별 회의록을 작성해주세요.');
      return;
    }

    // 참석자 정보 확인 및 안내
    if (!formData.attendeeNames || formData.attendeeNames.trim() === '') {
      const shouldContinue = window.confirm('참석자 정보가 등록되지 않았습니다.\n\n회의 등록 탭에서 참석자를 먼저 등록하시겠습니까?\n\n아니면 참석자 정보 없이 회의록을 생성하시겠습니까?\n\n확인: 참석자 등록 탭으로 이동\n취소: 참석자 정보 없이 생성');
      
      if (shouldContinue) {
        setActiveTab('registration');
        alert('회의 등록 탭에서 참석자 정보를 입력한 후 회의록 탭으로 돌아와서 다시 회의록을 생성해주세요.');
        return;
      }
    }

    // 테이블 형태로 회의록 데이터 생성 (안건별로 통합)
    const tableData: MinutesTableItem[] = [];
    
    agendas.forEach((agenda) => {
      // 안건별 스케치 내용과 AI 분석 결과를 통합
      let combinedDiscussion = '';
      
      // 1. 회의록 스케치 내용 추가
      if (agenda.minutes && agenda.minutes.trim()) {
        combinedDiscussion += `📝 회의록 스케치:\n${agenda.minutes}\n\n`;
      }
      
      // 2. AI 분석 결과의 주요 결정 사항과 실행 항목 추가
      const aiAnalysis = aiAnalysisResults[agenda.id];
      if (aiAnalysis) {
        // 주요 결정 사항 추가
        if (aiAnalysis.keyDecisions && aiAnalysis.keyDecisions !== '해당 사항 없음') {
          combinedDiscussion += `🎯 AI 분석 - 주요 결정 사항:\n${aiAnalysis.keyDecisions}\n\n`;
        }
        
        // 실행 항목 추가
        if (aiAnalysis.actionItems && aiAnalysis.actionItems.length > 0) {
          combinedDiscussion += `✅ AI 분석 - 실행 항목:\n`;
          aiAnalysis.actionItems.forEach((item, index) => {
            combinedDiscussion += `${index + 1}. ${item}\n`;
          });
          combinedDiscussion += '\n';
        }
      }
      
      // 3. 기존 레코드 내용 추가
      const agendaRecords = meetingRecords.filter(record => record.agendaName === agenda.title);
      if (agendaRecords.length > 0) {
        combinedDiscussion += `💬 추가 논의사항:\n`;
        agendaRecords.forEach((record, index) => {
          combinedDiscussion += `${index + 1}. ${record.discussion}\n`;
        });
        combinedDiscussion += '\n';
      }
      
      // 통합된 내용이 있는 경우에만 테이블에 추가
      if (combinedDiscussion.trim()) {
        tableData.push({
          id: `combined-${agenda.id}-${Date.now()}`,
          agendaTitle: agenda.title,
          discussion: combinedDiscussion.trim(),
          type: 'Comment',
          department: agenda.presenterDepartment || '미정',
          isEditing: false
        });
      }
    });

    // 안건에 속하지 않는 추가 레코드 처리
    meetingRecords.forEach(record => {
      const belongsToAgenda = agendas.some(agenda => agenda.title === record.agendaName);
      
      if (!belongsToAgenda) {
        tableData.push({
          id: `extra-${record.id}-${Date.now()}`,
          agendaTitle: record.agendaName,
          discussion: record.discussion,
          type: record.type === 'instruction' ? '지시 사항' : 'Comment',
          department: record.department || '미정',
          isEditing: false
        });
      }
    });

    if (tableData.length === 0) {
      alert('생성할 회의록 데이터가 없습니다.');
      return;
    }

    setMinutesTableData(tableData);
    setShowMinutesTable(true);

    // 회의록 생성 시점의 데이터를 저장
    setLastGeneratedMinutesData({
      agendaCount: agendas.length,
      agendaTitles: agendas.map(agenda => agenda.title).sort(),
      hasMinutes: agendas.some(agenda => agenda.minutes && agenda.minutes.trim() !== ''),
      hasRecordings: meetingRecords.length > 0,
      hasAIAnalysis: Object.keys(aiAnalysisResults).length > 0
    });

    // '지시 사항' 항목이 생성된 경우 follow-up-table에 자동 추가
    const instructionItems = tableData.filter(item => item.type === '지시 사항');
    if (instructionItems.length > 0) {
      const newFollowUpItems: FollowUpItem[] = [];
      
      instructionItems.forEach((instructionItem) => {
        // 이미 존재하는지 확인
        const existingItem = followUpItems.find(item => 
          item.agendaName === instructionItem.agendaTitle
        );
        
        if (!existingItem) {
          const newItem: FollowUpItem = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            agendaName: instructionItem.agendaTitle,
            instruction: instructionItem.discussion,
            followUpStatus: '',
            registration: formData.meetingDate ? formatDateToMonthDay(formData.meetingDate) : '',
            schedule: '',
            assignee: '',
            trafficLight: 'yellow'
          };
          newFollowUpItems.push(newItem);
        }
      });
      
      // 새로운 아이템이 있으면 follow-up 목록에 추가
      if (newFollowUpItems.length > 0) {
        setFollowUpItems(prev => [...prev, ...newFollowUpItems]);
        console.log('회의록 생성 시 지시사항 항목을 follow-up에 자동 추가:', newFollowUpItems);
      }
    }

    // 기존 텍스트 형태 회의록도 생성
    let minutesContent = `# ${formData.meetingName} 회의록\n\n`;
    minutesContent += `**일시:** ${formData.meetingDate} ${formData.meetingTime}\n`;
    minutesContent += `**장소:** ${formData.location}\n`;
    if (formData.meetingHost) {
      minutesContent += `**회의체 주관:** ${formData.meetingHost}\n`;
    }
    if (formData.meetingCategory) {
      minutesContent += `**회의체 분류:** ${formData.meetingCategory}\n`;
    }
    minutesContent += `**참석자:** ${formData.attendeeNames || '참석자 정보 없음 (회의 등록 탭에서 입력 필요)'}\n\n`;

    minutesContent += `## 안건별 논의사항\n\n`;
    
    agendas.forEach((agenda, index) => {
      minutesContent += `### ${index + 1}. ${agenda.title}\n`;
      minutesContent += `**발표자:** ${agenda.presenter}\n`;
      minutesContent += `**소요시간:** ${agenda.duration}분\n\n`;
      
      if (agenda.minutes) {
        minutesContent += `**논의내용:**\n${agenda.minutes}\n\n`;
      }
      
      const agendaRecords = meetingRecords.filter(record => record.agendaName === agenda.title);
      if (agendaRecords.length > 0) {
        minutesContent += `**논의 및 결정사항:**\n`;
        agendaRecords.forEach(record => {
          minutesContent += `- ${record.discussion}\n`;
        });
        minutesContent += `\n`;
      }
    });

    if (meetingRecords.length > 0) {
      minutesContent += `## 종합 논의사항\n\n`;
      meetingRecords.forEach(record => {
        minutesContent += `**${record.agendaName}**\n`;
        minutesContent += `- ${record.discussion}\n`;
        if (record.aiSummary) {
          minutesContent += `  *AI 요약: ${record.aiSummary}*\n`;
        }
        minutesContent += `\n`;
      });
    }

    setFinalMinutes(minutesContent);
  };

  const handleExport = () => {
    if (!finalMinutes.trim() && minutesTableData.length === 0) {
      alert('내보낼 회의록이 없습니다. 먼저 회의록을 생성해주세요.');
      return;
    }
    
    // 모달 열기
    setShowExportModal(true);
  };

  const handleExportConfirm = () => {
    let minutesContent = '';
    
    if (showMinutesTable && minutesTableData.length > 0) {
      // 테이블 형태 회의록 내용 생성
      minutesContent = generatePDFContent();
    } else if (finalMinutes.trim()) {
      // 기존 텍스트 형태 회의록 사용
      minutesContent = finalMinutes;
    }

    // PDF 파일명 생성
    const fileName = `[회의록]${formData.meetingName}.pdf`;
    
    // 미팅 테이블 등록을 위한 회의 정보 구성
    const meetingInfo: MeetingInfo = {
      meetingName: formData.meetingName,
      meetingDate: formData.meetingDate,
      meetingTime: formData.meetingTime,
      duration: formData.duration || '',
      location: formData.location,
      organizer: typeof formData.organizer === 'string' ? formData.organizer : '',
      attendees: formData.attendeeNames || ''
    };
    
    if (onExportMinutes) {
      // 회의 정보와 함께 PDF 파일을 미팅 테이블에 등록
      onExportMinutes(meetingInfo, minutesContent, fileName);
    }
    
    // 모달 닫기
    setShowExportModal(false);
    
    // 내보내기 완료 메시지 표시
    alert(`회의록이 "${fileName}" 파일로 미팅 테이블에 성공적으로 등록되었습니다.`);
  };

  const handleExportCancel = () => {
    setShowExportModal(false);
  };

  const generatePDFContent = () => {
    // 회의명을 중앙 정렬하고 밑줄 추가
    const meetingTitle = formData.meetingName;
    const titleLength = meetingTitle.length;
    const underline = '─'.repeat(titleLength);
    
    let content = `${meetingTitle}\n${underline}\n\n`;
    
    const durationText = formData.duration ? `(${formData.duration}분)` : '';
    content += `일시: ${formData.meetingDate} ${formData.meetingTime} ${durationText}\n`;
    content += `회의 장소: ${formData.location}\n`;
    if (formData.meetingHost) {
      content += `회의체 주관: ${formData.meetingHost}\n`;
    }
    if (formData.meetingCategory) {
      content += `회의체 분류: ${formData.meetingCategory}\n`;
    }
    content += `참석자: ${formData.attendeeNames || '참석자 정보 없음'}\n\n`;
    
    // 테이블 헤더
    content += `안건\t논의 및 결정사항\t구분\t담당 부서\n`;
    content += `────────────────────────────────────────────────────────────────\n`;
    
    // 테이블 데이터
    if (showMinutesTable && minutesTableData.length > 0) {
      minutesTableData.forEach((item, index) => {
        content += `안건${index + 1}\t${item.discussion}\t${item.type}\t${item.department}\n`;
      });
    } else if (agendas.length > 0) {
      // 기본 안건들로 테이블 구성
      agendas.forEach((agenda, index) => {
        const discussion = agenda.minutes || '논의 내용 없음';
        const department = agenda.presenterDepartment || 'ㅇㅇㅇ';
        content += `안건${index + 1}\t${discussion}\tComment\t${department}\n`;
      });
    }
    
    return content;
  };

  const handleAnalyzeAllAgendas = async () => {
    const existingAgendas = agendas.filter(agenda => 
      agenda.minutes && agenda.minutes.trim() !== ''
    );

    if (existingAgendas.length === 0) {
      alert('AI 분석할 안건이 없습니다. 기존 안건의 논의사항을 먼저 작성해주세요.');
      return;
    }

    for (const agenda of existingAgendas) {
      if (agenda.minutes && agenda.minutes.trim() !== '') {
        await handleAnalyzeAgenda(agenda.id);
      }
    }
  };

  const handleAnalyzeAgenda = async (agendaId: string) => {
    const agenda = agendas.find(a => a.id === agendaId);
    if (!agenda || !agenda.minutes || agenda.minutes.trim() === '') {
      return;
    }

    try {
      const analysisResult: AIAnalysisResult = {
        summary: `${agenda.title}에 대한 논의에서 주요 결정사항이 도출되었습니다.`,
        keyPoints: [
          '핵심 논의사항 1',
          '핵심 논의사항 2',
          '향후 계획'
        ],
        actionItems: [
          '후속 조치 1',
          '후속 조치 2'
        ],
        sentiment: 'positive'
      };

      const existingRecord = meetingRecords.find(record => record.agendaName === agenda.title);
      
      if (existingRecord) {
        setMeetingRecords(prev => prev.map(record => 
          record.agendaName === agenda.title
            ? { ...record, aiSummary: analysisResult.summary }
            : record
        ));
      } else {
        const newRecord: MeetingRecordItem = {
          id: Date.now().toString(),
          agendaName: agenda.title,
          discussion: agenda.minutes,
          type: 'comment',
          department: '일반',
          isEditable: false,
          aiSummary: analysisResult.summary
        };
        setMeetingRecords(prev => [...prev, newRecord]);
      }

    } catch (error) {
      console.error('AI 분석 실패:', error);
      alert('AI 분석에 실패했습니다.');
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleMinutesEdit = (agendaId: string, isEditing: boolean) => {
    setAgendas(prev => prev.map(agenda => 
      agenda.id === agendaId 
        ? { ...agenda, isMinutesEditing: isEditing }
        : agenda
    ));
  };

  const handleMinutesChange = (agendaId: string, minutes: string) => {
    setAgendas(prev => prev.map(agenda => 
      agenda.id === agendaId 
        ? { ...agenda, minutes }
        : agenda
    ));
  };

  // 회의록 편집 모드 토글
  const handleMinutesEditToggle = (agendaId: string) => {
    console.log('편집 모드 토글:', agendaId);
    setAgendas(prev => {
      const updatedAgendas = prev.map(agenda => 
        agenda.id === agendaId 
          ? { ...agenda, isMinutesEditing: !agenda.isMinutesEditing }
          : agenda
      );
      console.log('업데이트된 안건들:', updatedAgendas.map(a => ({ id: a.id, title: a.title, isMinutesEditing: a.isMinutesEditing })));
      return updatedAgendas;
    });
  };

  // 회의록 접기/펼치기 토글
  const handleMinutesCollapseToggle = (agendaId: string) => {
    console.log('접기/펼치기 토글:', agendaId);
    setAgendas(prev => {
      const updatedAgendas = prev.map(agenda => 
        agenda.id === agendaId 
          ? { ...agenda, isMinutesCollapsed: !agenda.isMinutesCollapsed }
          : agenda
      );
      console.log('업데이트된 안건들:', updatedAgendas.map(a => ({ id: a.id, title: a.title, isMinutesCollapsed: a.isMinutesCollapsed })));
      return updatedAgendas;
    });
  };

  // AI 분석 결과 토글
  const handleAIAnalysisToggle = () => {
    setShowAIAnalysis(!showAIAnalysis);
  };

  // 회의록 테이블 관리 함수들
  const handleTableItemEdit = (itemId: string) => {
    setMinutesTableData(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, isEditing: !item.isEditing }
        : item
    ));
  };

  const handleTableItemUpdate = (itemId: string, field: keyof Omit<MinutesTableItem, 'id' | 'isEditing'>, value: string) => {
    setMinutesTableData(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, [field]: value }
        : item
    ));
  };

  const handleTableItemDelete = (itemId: string) => {
    if (window.confirm('이 항목을 삭제하시겠습니까?')) {
      setMinutesTableData(prev => prev.filter(item => item.id !== itemId));
    }
  };

  const addNewTableItem = () => {
    const newItem: MinutesTableItem = {
      id: `new-${Date.now()}`,
      agendaTitle: '',
      discussion: '',
      type: 'Comment',
      department: '',
      isEditing: true
    };
    setMinutesTableData(prev => [...prev, newItem]);
  };

  // 회의록 테이블 항목이 '지시 사항'으로 변경될 때 자동으로 follow-up-table에 추가
  const handleTableItemTypeChange = (itemId: string, newType: 'Comment' | '지시 사항') => {
    setMinutesTableData(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, type: newType }
        : item
    ));

    // '지시 사항'으로 변경된 경우 follow-up-table에 자동 추가
    if (newType === '지시 사항') {
      const item = minutesTableData.find(item => item.id === itemId);
      if (item && item.agendaTitle && item.discussion) {
        // 이미 존재하는지 확인
        const existingItem = followUpItems.find(followUpItem => 
          followUpItem.agendaName === item.agendaTitle
        );
        
        if (!existingItem) {
          const newFollowUpItem: FollowUpItem = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            agendaName: item.agendaTitle,
            instruction: item.discussion,
            followUpStatus: '',
            registration: formData.meetingDate ? formatDateToMonthDay(formData.meetingDate) : '',
            schedule: '',
            assignee: '',
            trafficLight: 'yellow'
          };
          
          setFollowUpItems(prev => [...prev, newFollowUpItem]);
          console.log('회의록 테이블 항목이 지시사항으로 변경되어 follow-up에 자동 추가:', newFollowUpItem);
        }
      }
    }
  };

  // 회의명 길이에 맞게 밑줄 너비 설정
  useEffect(() => {
    if (showMinutesTable && formData.meetingName) {
      setTimeout(() => {
        const titleElement = document.querySelector('.meeting-title');
        const underlineElement = document.querySelector('.meeting-title-underline');
        
        if (titleElement && underlineElement) {
          const titleWidth = titleElement.getBoundingClientRect().width;
          (underlineElement as HTMLElement).style.width = `${titleWidth}px`;
        }
      }, 100);
    }
  }, [showMinutesTable, formData.meetingName]);

  // 내보내기 모달의 회의명 밑줄 너비 설정
  useEffect(() => {
    if (showExportModal && formData.meetingName) {
      setTimeout(() => {
        const titleElement = document.querySelector('.export-meeting-title');
        const underlineElement = document.querySelector('.export-meeting-title-underline');
        
        if (titleElement && underlineElement) {
          const titleWidth = titleElement.getBoundingClientRect().width;
          (underlineElement as HTMLElement).style.width = `${titleWidth}px`;
        }
      }, 100);
    }
  }, [showExportModal, formData.meetingName]);

  // 회의 자료 배포 모달의 회의명 밑줄 너비 설정
  useEffect(() => {
    if (showDistributionModal && formData.meetingName) {
      setTimeout(() => {
        const titleElement = document.querySelector('.distribution-meeting-title');
        const underlineElement = document.querySelector('.distribution-meeting-title-underline');
        
        if (titleElement && underlineElement) {
          const titleWidth = titleElement.getBoundingClientRect().width;
          (underlineElement as HTMLElement).style.width = `${titleWidth}px`;
        }
      }, 100);
    }
  }, [showDistributionModal, formData.meetingName]);

  // 음성인식 데이터 로드 함수
  const loadVoiceRecognitionData = (agendaId: string) => {
    try {
      // VoiceRecognitionModal에서 저장한 데이터 로드
      const voiceRecognitionKey = `voiceRecognition_${formData.meetingName}`;
      const voiceRecognitionData = localStorage.getItem(voiceRecognitionKey);
      
      if (voiceRecognitionData) {
        const parsed = JSON.parse(voiceRecognitionData);
        const agendaData = parsed[agendaId];
        
        if (agendaData && agendaData.transcript) {
          // 음성인식 결과를 스크립트 형태로 변환
          const transcript = agendaData.transcript;
          if (transcript.trim()) {
            return [{
              speaker: '음성인식',
              content: transcript,
              timestamp: agendaData.startTime || new Date().toISOString()
            }];
          }
        }
      }
      
      // 기존 방식으로도 확인 (하위 호환성)
      const storageKey = `meeting_scripts_${formData.meetingName}_${agendaId}`;
      const savedData = localStorage.getItem(storageKey);
      
      if (savedData) {
        const parsed = JSON.parse(savedData);
        return parsed.scripts || [];
      }
    } catch (error) {
      console.error('음성인식 데이터 로드 오류:', error);
    }
    return [];
  };

  // AI 분석 실행
  const runAIAnalysis = async () => {
    const results: {[key: string]: AIAnalysisResult} = {};
    
    for (const agenda of agendas) {
      // 음성인식 데이터만 확인 (수동 입력 회의록 제외)
      const voiceRecognitionData = loadVoiceRecognitionData(agenda.id);
      
      // 음성인식 데이터가 있는 경우만 분석
      const hasVoiceData = voiceRecognitionData.length > 0;
      
      if (hasVoiceData) {
        try {
        console.log(`🤖 ${agenda.title} - 음성인식 데이터 기반 AI 분석 시작 (${voiceRecognitionData.length}개 발언)`);
        
          // 음성인식 데이터를 스크립트 형식으로 변환
          const scripts = voiceRecognitionData.map((script: any) => ({
            speaker: script.speaker,
            text: script.content
          }));
          
          // Azure OpenAI Service를 사용한 실제 AI 분석
          const analysisResult = await analyzeVoiceScriptsWithAI(scripts, agenda.title, agenda.id);
          
          if (analysisResult.success && analysisResult.analysis) {
            results[agenda.id] = {
              summary: analysisResult.analysis.summary,
              keyPoints: analysisResult.analysis.keyDiscussionPoints ? 
                analysisResult.analysis.keyDiscussionPoints.split('\n').filter((point: string) => point.trim()) : 
                ['음성인식 데이터 분석 완료'],
              actionItems: analysisResult.analysis.actionItems ? 
                analysisResult.analysis.actionItems.split('\n').filter((item: string) => item.trim()) : 
                ['상세 분석 결과 확인 필요'],
              sentiment: 'positive',
              // 추가 필드들
              keyDecisions: analysisResult.analysis.keyDecisions,
              keyDiscussionPoints: analysisResult.analysis.keyDiscussionPoints,
              others: analysisResult.analysis.others,
              rawResponse: analysisResult.analysis.rawResponse
            };
          } else {
            // AI 분석 실패 시 기본 결과 생성
            results[agenda.id] = {
              summary: `${agenda.title}에 대한 음성인식 데이터 분석 중 오류가 발생했습니다.`,
              keyPoints: ['AI 분석 실패', '음성인식 데이터 확인 필요'],
              actionItems: ['AI 분석 재시도', '음성인식 데이터 검토'],
              sentiment: 'neutral'
            };
          }
        } catch (error) {
          console.error(`AI 분석 오류 (${agenda.title}):`, error);
          const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
          results[agenda.id] = {
            summary: `${agenda.title}에 대한 AI 분석 중 오류가 발생했습니다.`,
            keyPoints: ['분석 오류 발생', '시스템 확인 필요'],
            actionItems: ['오류 로그 확인', '관리자 문의'],
            sentiment: 'negative'
          };
        }
      }
    }
    
    // 분석할 데이터가 없는 경우 알림
    if (Object.keys(results).length === 0) {
      alert('AI 분석할 음성인식 데이터가 없습니다.\n\n음성인식 시작 모달에서 음성인식을 먼저 진행해주세요.');
      return;
    }
    
    setAiAnalysisResults(results);
    setShowAIAnalysis(true);
    
    console.log('🎯 AI 분석 완료:', {
      분석된_안건_수: Object.keys(results).length,
      분석_결과: results
    });
  };

  // Azure OpenAI Service를 사용한 음성 스크립트 AI 분석
  const analyzeVoiceScriptsWithAI = async (scripts: any[], agendaTitle: string, agendaId: string) => {
    try {
      // Azure OpenAI 설정
      const AZURE_OPENAI_CONFIG = {
        apiType: "azure",
        apiBase: "https://oa-ms-aicontest.openai.azure.com/",
        apiVersion: "2025-01-01-preview",
        apiKey: "5yOanaqCN3zuz4Lws2cfGae8UFxK5hyQmhMcgPGr5KY2AiqCy47IJQQJ99BGACYeBjFXJ3w3AAABACOG35lg",
        deploymentName: "gpt-4.1-mini"
      };

      // 스크립트를 텍스트로 결합
      const scriptText = scripts.map(script => 
        `[${script.speaker}]: ${script.text}`
      ).join('\n');

      // 시스템 프롬프트 정의
      const systemPrompt = `당신은 회의 내용을 분석하여 전문적인 회의록을 작성하고 업데이트하는 AI 비서입니다.
당신의 임무는 주어진 정보를 바탕으로, 아래 "회의록 형식"에 맞춰 명확하고 구조화된 문서를 생성하는 것입니다.
최종 결과물은 항상 완전한 형태의 회의록이어야 합니다.`;

      // 신규 생성 요청 프롬프트
      const userPrompt = `다음 [회의 대화록 원문]을 분석하여, 아래 "회의록 형식"에 맞춰 전문적인 요약 문서를 만들어 주세요.

### 회의록 형식 ###
##### 1. 주요 결정 사항 (Key Decisions)
##### 2. 핵심 논의 내용 (Key Discussion Points)
##### 3. 기타 참고 사항 (Others)
##### 4. 실행 항목 (Action Items)

---
### [회의 대화록 원문]
${scriptText}
---

위 음성인식 스크립트를 분석하여 구조화된 회의록을 작성해주세요. 각 섹션은 명확하게 구분하고, 핵심 내용을 요약하여 정리해주세요.`;

      const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ];

      // Azure OpenAI API 호출
      const response = await fetch(`${AZURE_OPENAI_CONFIG.apiBase}/openai/deployments/${AZURE_OPENAI_CONFIG.deploymentName}/chat/completions?api-version=${AZURE_OPENAI_CONFIG.apiVersion}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': AZURE_OPENAI_CONFIG.apiKey
        },
        body: JSON.stringify({
          messages: messages,
          temperature: 0.3,
          max_tokens: 2500,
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
      
      const aiResponse = data.choices[0].message.content;
      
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

      // 섹션별 내용 추출
      const extractSectionContent = (text: string, sectionName: string) => {
        try {
          const sectionRegex = new RegExp(`#####\\s*\\d*\\.?\\s*${sectionName}[\\s\\S]*?(?=#####|$)`, 'i');
          const match = text.match(sectionRegex);
          if (match) {
            const content = match[0].replace(/^#####\s*\d*\.?\\s*[^:]*:?\s*/i, '').trim();
            return content || "해당 사항 없음";
          }
          return "해당 사항 없음";
        } catch (error) {
          console.error(`섹션 내용 추출 오류 (${sectionName}):`, error);
          return "해당 사항 없음";
        }
      };

      return {
        success: true,
        analysis: {
          summary: summaryPart,
          actionItems: actionItemsPart,
          keyDecisions: extractSectionContent(summaryPart, "주요 결정 사항"),
          keyDiscussionPoints: extractSectionContent(summaryPart, "핵심 논의 내용"),
          others: extractSectionContent(summaryPart, "기타 참고 사항"),
          rawResponse: aiResponse
        }
      };

    } catch (error) {
      console.error('AI 분석 오류:', error);
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
      return {
        success: false,
        error: errorMessage,
        analysis: null
      };
    }
  };

  const getDayOfWeek = (dateString: string) => {
    const date = new Date(dateString);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return days[date.getDay()];
  };

  // 탭 변경 핸들러
  const handleTabChange = (tab: 'registration' | 'agenda' | 'minutes' | 'followUp') => {
    setActiveTab(tab);
  };

  // Follow-up 아이템 추가
  const addFollowUpItem = () => {
    const newItem: FollowUpItem = {
      id: Date.now().toString(),
      agendaName: '',
      instruction: '',
      followUpStatus: '',
      registration: '',
      schedule: '',
      assignee: '',
      trafficLight: 'green'
    };
    setFollowUpItems([...followUpItems, newItem]);
  };

  // Follow-up 아이템 수정
  const handleFollowUpItemChange = (id: string, field: keyof FollowUpItem, value: string) => {
    setFollowUpItems(prev => prev.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        // 일정이 지났는지 확인하여 신호등 색상 결정
        if (field === 'schedule' && value) {
          const scheduleDate = new Date(value);
          const today = new Date();
          // 일정이 지났으면 red, 오늘 이면 yellow, 미래면 green
          if (scheduleDate < today) {
            updatedItem.trafficLight = 'red';
          } else if (scheduleDate.toDateString() === today.toDateString()) {
            updatedItem.trafficLight = 'yellow';
          } else {
            updatedItem.trafficLight = 'green';
          }
        }
        return updatedItem;
      }
      return item;
    }));
  };

  // Follow-up 아이템 삭제
  const handleFollowUpItemDelete = (id: string) => {
    setFollowUpItems(prev => prev.filter(item => item.id !== id));
  };

  // 신호등 색상 변경
  const handleTrafficLightChange = (id: string, color: 'red' | 'green' | 'yellow') => {
    setFollowUpItems(prev => prev.map(item => 
      item.id === id ? { ...item, trafficLight: color } : item
    ));
  };

  // Follow-up 아이템 저장
  const handleFollowUpSave = () => {
    // 로컬 스토리지에 저장
    localStorage.setItem('followUpItems', JSON.stringify(followUpItems));
    alert('저장되었습니다.');
  };

  // Follow-up 진행사항 배포 모달 열기
  const handleFollowUpDistributionOpen = () => {
    // 모든 follow-up 아이템을 포함 (항목 추가로 추가된 항목 포함)
    let allFollowUpItems: any[] = [];
    
    // 1. 기존 follow-up 테이블의 모든 항목 추가
    allFollowUpItems.push(...followUpItems.map(item => ({
      id: item.id,
      agendaName: item.agendaName,
      instruction: item.instruction,
      followUpStatus: item.followUpStatus,
      registration: item.registration,
      schedule: item.schedule,
      assignee: item.assignee,
      trafficLight: item.trafficLight
    })));
    
    // 2. 회의록 테이블에서 지시사항 데이터 가져오기 (아직 follow-up에 없는 항목만)
    if (showMinutesTable && minutesTableData.length > 0) {
      const instructionItems = minutesTableData.filter(item => item.type === '지시 사항');
      
      instructionItems.forEach((item, index) => {
        // 이미 follow-up에 존재하는지 확인
        const existingFollowUp = allFollowUpItems.find(fu => fu.agendaName === item.agendaTitle);
        
        if (!existingFollowUp) {
          // 새로운 항목으로 추가
          allFollowUpItems.push({
            id: `minutes-${Date.now()}-${index}`,
            agendaName: item.agendaTitle,
            instruction: item.discussion,
            followUpStatus: '',
            registration: formData.meetingDate ? formatDateToMonthDay(formData.meetingDate) : '',
            schedule: '',
            assignee: '',
            trafficLight: 'yellow'
          });
        }
      });
    } else if (agendas.length > 0) {
      // 회의록 테이블이 없는 경우 안건에서 지시사항으로 분류
      agendas.forEach((agenda, index) => {
        // 이미 follow-up에 존재하는지 확인
        const existingFollowUp = allFollowUpItems.find(fu => fu.agendaName === agenda.title);
        
        if (!existingFollowUp) {
          // 새로운 항목으로 추가
          allFollowUpItems.push({
            id: `agenda-${Date.now()}-${index}`,
            agendaName: agenda.title,
            instruction: agenda.minutes || '논의 내용 없음',
            followUpStatus: '',
            registration: formData.meetingDate ? formatDateToMonthDay(formData.meetingDate) : '',
            schedule: '',
            assignee: '',
            trafficLight: 'yellow'
          });
        }
      });
    }

    console.log('배포 모달에 포함될 모든 follow-up 항목:', allFollowUpItems);

    setFollowUpDistributionData({
      recipients: [],
      emailSubject: `[해야할 일 진행사항] ${formData.meetingName || '회의'}`,
      emailContent: '안녕하세요, 첨부된 해야할 일 진행사항을 확인해주시기 바랍니다. 감사합니다.',
      followUpItems: allFollowUpItems
    });
    setShowFollowUpDistributionModal(true);
  };

  // Follow-up 진행사항 배포 모달 닫기
  const handleFollowUpDistributionClose = () => {
    setShowFollowUpDistributionModal(false);
  };

  // Follow-up 진행사항 배포 데이터 업데이트
  const handleFollowUpDistributionDataChange = (field: keyof FollowUpDistributionData, value: any) => {
    setFollowUpDistributionData(prev => ({ ...prev, [field]: value }));
  };

  // 수신자 추가
  const handleAddRecipient = () => {
    if (tempRecipient.trim()) {
      const newRecipient = tempRecipient.trim();
      // 중복 수신자 방지
      if (!followUpDistributionData.recipients.includes(newRecipient)) {
        setFollowUpDistributionData(prev => ({
          ...prev,
          recipients: [...prev.recipients, newRecipient]
        }));
        setTempRecipient('');
      } else {
        alert('이미 추가된 수신자입니다.');
      }
    }
  };

  // 수신자 제거
  const handleRemoveRecipient = (index: number) => {
    setFollowUpDistributionData(prev => ({
      ...prev,
      recipients: prev.recipients.filter((_, i) => i !== index)
    }));
  };
  
  // 회의 자료 배포용 주소록에서 수신자 추가
  const handleAddRecipientFromAddressBook = () => {
    const selectedEmails = sampleDistributionContacts
      .filter(contact => selectedDistributionContacts.has(contact.id))
      .map(contact => contact.email);
    
    const newRecipients = selectedEmails.filter(email => 
      !distributionData.recipients.includes(email)
    );
    
    if (newRecipients.length > 0) {
      const updatedRecipients = distributionData.recipients 
        ? `${distributionData.recipients}, ${newRecipients.join(', ')}`
        : newRecipients.join(', ');
      
      setDistributionData(prev => ({
        ...prev,
        recipients: updatedRecipients
      }));
      
      // 선택된 연락처 초기화
      setSelectedDistributionContacts(new Set());
      setShowDistributionAddressBook(false);
      
      alert(`${newRecipients.length}명의 수신자가 추가되었습니다.`);
    } else {
      alert('추가할 수신자가 없습니다.');
    }
  };
  
  // 회의 자료 배포용 수신자 제거
  const handleRemoveDistributionRecipient = (emailToRemove: string) => {
    const currentRecipients = distributionData.recipients.split(',').map(r => r.trim());
    const updatedRecipients = currentRecipients.filter(email => email !== emailToRemove);
    setDistributionData(prev => ({
      ...prev,
      recipients: updatedRecipients.join(', ')
    }));
  };

  // Follow-up 진행사항 배포 전송
  const handleFollowUpDistributionSend = () => {
    // 여기에 실제 이메일 전송 로직 구현
    alert('해야할 일 진행사항이 성공적으로 전송되었습니다.');
    setShowFollowUpDistributionModal(false);
  };

  // Follow-up 진행사항 PDF 생성
  const generateFollowUpPDF = () => {
    // PDF 생성 로직 구현
    const pdfContent = `
      <h1>${formData.meetingName || '회의'} - 해야할 일 진행사항</h1>
      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>구분</th>
            <th>지시 사항</th>
            <th>F/up현황</th>
            <th>등록</th>
            <th>일정</th>
            <th>담당자</th>
          </tr>
        </thead>
        <tbody>
          ${followUpDistributionData.followUpItems.map((item, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${item.agendaName}</td>
              <td>${item.instruction}</td>
              <td>${item.followUpStatus}</td>
              <td>${item.registration}</td>
              <td>${item.schedule}</td>
              <td>${item.assignee}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    // PDF 다운로드 로직
    const blob = new Blob([pdfContent], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `[해야할 일 진행사항] ${formData.meetingName || '회의'}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 컴포넌트 마운트 시 Follow-up 아이템 로드
  useEffect(() => {
    const savedFollowUpItems = localStorage.getItem('followUpItems');
    if (savedFollowUpItems) {
      setFollowUpItems(JSON.parse(savedFollowUpItems));
    }
  }, []);

  // 회의록 테이블에서 '지시 사항' 항목을 자동으로 follow-up-table에 추가
  useEffect(() => {
    if (minutesTableData.length > 0) {
      // '지시 사항' 타입의 항목만 필터링
      const instructionItems = minutesTableData.filter(item => item.type === '지시 사항');
      
      if (instructionItems.length > 0) {
        // 기존 follow-up 아이템과 비교하여 중복 방지
        const newFollowUpItems: FollowUpItem[] = [];
        
        instructionItems.forEach((instructionItem) => {
          // 이미 존재하는지 확인
          const existingItem = followUpItems.find(item => 
            item.agendaName === instructionItem.agendaTitle
          );
          
          if (!existingItem) {
            // 새로운 follow-up 아이템 생성 (자동 추가 표시)
            const newItem: FollowUpItem = {
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              agendaName: instructionItem.agendaTitle,
              instruction: instructionItem.discussion,
              followUpStatus: '',
              registration: formData.meetingDate ? formatDateToMonthDay(formData.meetingDate) : '',
              schedule: '',
              assignee: '',
              trafficLight: 'yellow'
            };
            newFollowUpItems.push(newItem);
          }
        });
        
        // 새로운 아이템이 있으면 follow-up 목록에 추가
        if (newFollowUpItems.length > 0) {
          setFollowUpItems(prev => [...prev, ...newFollowUpItems]);
          console.log('회의록 테이블에서 자동으로 follow-up 항목 추가:', newFollowUpItems);
        }
      }
    }
  }, [minutesTableData, followUpItems, formData.meetingDate]);

  // 가져오기 관련 상태 추가
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedMeetingForImport, setSelectedMeetingForImport] = useState<Meeting | null>(null);
  const [importOptions, setImportOptions] = useState({
    meetingName: true,
    location: true,
    organizer: true,
    attendees: true,
    description: false,
    meetingHost: false,
    meetingCategory: false
  });

  // 가져오기 모달 열기
  const handleImportOpen = () => {
    if (existingMeetings.length === 0) {
      alert('가져올 기존 회의가 없습니다.');
      return;
    }
    
    // 가져오기 모달을 열 때 폼 데이터 완전 초기화
    setFormData(prev => ({
      ...prev,
      meetingName: '',
      location: '',
      organizer: '',
      attendeeNames: '',
      meetingDate: '',
      meetingTime: '',
      duration: '',
      webexUrl: '',
      webexMeetingKey: '',
      webexPassword: '',
      description: '',
      meetingHost: '',
      meetingCategory: ''
    }));
    
    // 가져오기 옵션도 기본값으로 초기화
    setImportOptions({
      meetingName: true,
      location: true,
      organizer: true,
      attendees: true,
      description: false,
      meetingHost: false,
      meetingCategory: false
    });
    
    // 선택된 회의도 초기화
    setSelectedMeetingForImport(null);
    
    // 편집 모드가 아닌 경우에만 폼 데이터 초기화
    if (!editingMeeting) {
      // 안건 데이터도 초기화
      setAgendas([]);
      setMeetingRecords([]);
      setFinalMinutes('');
      setMinutesTableData([]);
      setFollowUpItems([]);
      setAiAnalysisResults({});
    }
    
    setShowImportModal(true);
  };

  // 가져오기 모달 닫기
  const handleImportClose = () => {
    setShowImportModal(false);
    setSelectedMeetingForImport(null);
    setImportOptions({
      meetingName: true,
      location: true,
      organizer: true,
      attendees: true,
      description: false,
      meetingHost: false,
      meetingCategory: false
    });
  };

  // 가져오기할 회의 선택
  const handleSelectMeetingForImport = (meeting: Meeting) => {
    setSelectedMeetingForImport(meeting);
    
    // 새로운 회의를 선택할 때마다 이전에 가져온 정보 완전 초기화
    setFormData(prev => ({
      ...prev,
      meetingName: '',
      location: '',
      organizer: '',
      attendeeNames: '',
      meetingDate: '',
      meetingTime: '',
      duration: '',
      webexUrl: '',
      webexMeetingKey: '',
      webexPassword: '',
      description: '',
      meetingHost: '',
      meetingCategory: ''
    }));
    
    // 가져오기 옵션도 기본값으로 초기화
    setImportOptions({
      meetingName: true,
      location: true,
      organizer: true,
      attendees: true,
      description: false,
      meetingHost: false,
      meetingCategory: false
    });
    
    // 편집 모드가 아닌 경우에만 관련 데이터 초기화
    if (!editingMeeting) {
      // 안건 데이터도 초기화
      setAgendas([]);
      setMeetingRecords([]);
      setFinalMinutes('');
      setMinutesTableData([]);
      setFollowUpItems([]);
      setAiAnalysisResults({});
    }
  };

  // 가져오기 옵션 변경
  const handleImportOptionChange = (option: string, value: boolean) => {
    setImportOptions(prev => ({
      ...prev,
      [option]: value
    }));
  };

  // 선택된 회의에서 데이터 가져오기
  const handleImportData = () => {
    if (!selectedMeetingForImport) {
      alert('가져올 회의를 선택해주세요.');
      return;
    }

    const importData = { ...formData };

    // 선택된 옵션에 따라 데이터 복사
    if (importOptions.meetingName) {
      importData.meetingName = selectedMeetingForImport.name || '';
    } else {
      importData.meetingName = ''; // 선택되지 않은 경우 명시적으로 초기화
    }
    
    if (importOptions.location) {
      importData.location = selectedMeetingForImport.location || '';
    } else {
      importData.location = ''; // 선택되지 않은 경우 명시적으로 초기화
    }
    
    if (importOptions.organizer) {
      importData.organizer = selectedMeetingForImport.organizer?.name || '';
    } else {
      importData.organizer = ''; // 선택되지 않은 경우 명시적으로 초기화
    }
    
    if (importOptions.attendees) {
      // 참석자 정보 처리
      if (selectedMeetingForImport.attendees && Array.isArray(selectedMeetingForImport.attendees)) {
        if (selectedMeetingForImport.attendees.length > 0 && typeof selectedMeetingForImport.attendees[0] === 'object') {
          importData.attendeeNames = selectedMeetingForImport.attendees.map((attendee: any) => attendee.name || attendee.email || '').join(', ');
        } else {
          importData.attendeeNames = selectedMeetingForImport.attendees.join(', ');
        }
      }
    } else {
      importData.attendeeNames = ''; // 선택되지 않은 경우 명시적으로 초기화
    }
    


    if (importOptions.description) {
      importData.description = ''; // Meeting 타입에 description 필드가 없으므로 빈 문자열로 설정
    } else {
      importData.description = ''; // 선택되지 않은 경우 명시적으로 초기화
    }

    if (importOptions.meetingHost) {
      importData.meetingHost = selectedMeetingForImport.meetingHost || '';
    } else {
      importData.meetingHost = ''; // 선택되지 않은 경우 명시적으로 초기화
    }

    if (importOptions.meetingCategory) {
      importData.meetingCategory = selectedMeetingForImport.meetingCategory || '';
    } else {
      importData.meetingCategory = ''; // 선택되지 않은 경우 명시적으로 초기화
    }

    // 가져오기 시에는 중복 회의 검증을 하지 않음
    // 사용자가 의도적으로 기존 회의 정보를 가져와서 사용할 수 있도록 함

    setFormData(importData);
    handleImportClose();
    
    // 가져오기 완료 메시지
    const importedFields = Object.entries(importOptions)
      .filter(([_, value]) => value)
      .map(([key, _]) => {
        const fieldNames: { [key: string]: string } = {
          meetingName: '회의명',
          location: '회의 장소',
          organizer: '작성자',
          attendees: '참석자',
          description: '설명',
          meetingHost: '회의체 주관',
          meetingCategory: '회의체 분류'
        };
        return fieldNames[key] || key;
      });
    

    
    let message = `다음 항목이 성공적으로 가져와졌습니다:\n\n${importedFields.join('\n')}`;
    
    alert(message);
  };

  return (
    <div className="meeting-page-container">
      {/* 헤더 영역 */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">
            {editingMeeting ? '회의 정보 수정' : '회의등록 / 운영'}
          </h1>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="tab-navigation">
        <button 
          className={`tab-button ${activeTab === 'registration' ? 'active' : ''}`}
          onClick={() => handleTabChange('registration')}
          data-tab="registration"
        >
          회의등록
        </button>
        <button 
          className={`tab-button ${activeTab === 'agenda' ? 'active' : ''}`}
          onClick={() => handleTabChange('agenda')}
          data-tab="agenda"
        >
          회의 안건 {editingMeeting && editingMeeting.agendaItems && Array.isArray(editingMeeting.agendaItems) && editingMeeting.agendaItems.length > 0 && (
            <span className="agenda-count">({editingMeeting.agendaItems.length})</span>
          )}
        </button>
        <button 
          className={`tab-button ${activeTab === 'minutes' ? 'active' : ''}`}
          onClick={() => handleTabChange('minutes')}
          data-tab="minutes"
        >
          회의록
        </button>
        <button 
          className={`tab-button ${activeTab === 'followUp' ? 'active' : ''}`}
          onClick={() => handleTabChange('followUp')}
          data-tab="followUp"
        >
          해야할 일 진행사항
        </button>
      </div>

      {/* Follow-up Content - 탭 바로 아래에 배치 */}
      {activeTab === 'followUp' && (
        <div className="follow-up-content">
          {/* 해야할 일 진행사항 섹션 */}
          <div className="form-section">
            <div className="section-title">
              <h2>{formData.meetingName || '회의'} F-up</h2>
            </div>

            <div className="follow-up-table-container">
              <div className="follow-up-table-header">
                <div className="traffic-light-legend">
                  <span className="legend-item">
                    <span className="legend-icon">🔴</span>
                    <span className="legend-text">Red - 긴급/지연</span>
                  </span>
                  <span className="legend-item">
                    <span className="legend-icon">🟡</span>
                    <span className="legend-text">Yellow - 주의/진행중</span>
                  </span>
                  <span className="legend-item">
                    <span className="legend-icon">🟢</span>
                    <span className="legend-text">Green - 정상/완료</span>
                  </span>
                </div>
              </div>
              <table className="follow-up-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>구분</th>
                    <th>지시 사항</th>
                    <th>F/up현황</th>
                    <th>등록일</th>
                    <th>완료 예정일</th>
                    <th>담당자</th>
                    <th>신호등</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {followUpItems.map((item, index) => (
                    <tr key={item.id}>
                      <td>{index + 1}</td>
                      <td>
                        <input
                          type="text"
                          value={item.agendaName}
                          onChange={(e) => handleFollowUpItemChange(item.id, 'agendaName', e.target.value)}
                          placeholder="안건명 입력"
                          className="follow-up-input"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.instruction}
                          onChange={(e) => handleFollowUpItemChange(item.id, 'instruction', e.target.value)}
                          placeholder="지시사항 입력"
                          className="follow-up-input"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.followUpStatus}
                          onChange={(e) => handleFollowUpItemChange(item.id, 'followUpStatus', e.target.value)}
                          placeholder="F/up현황 입력"
                          className="follow-up-input"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.registration}
                          onChange={(e) => handleFollowUpItemChange(item.id, 'registration', e.target.value)}
                          placeholder="월/일"
                          className="follow-up-input"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.schedule || ''}
                          onChange={(e) => handleFollowUpItemChange(item.id, 'schedule', e.target.value)}
                          className="follow-up-input"
                          placeholder="월/일"
                        />
                      </td>
                      <td>
                        <div className="assignee-input-container">
                          <input
                            type="text"
                            value={item.assignee}
                            onChange={(e) => handleFollowUpItemChange(item.id, 'assignee', e.target.value)}
                            placeholder="담당자 입력"
                            className="follow-up-input"
                          />
                          <button 
                            type="button" 
                            className="address-book-btn"
                            onClick={() => alert('주소록에서 담당자를 선택할 수 있습니다.')}
                          >
                            📋
                          </button>
                        </div>
                      </td>
                      <td>
                        <select
                          value={item.trafficLight}
                          onChange={(e) => handleTrafficLightChange(item.id, e.target.value as 'red' | 'green' | 'yellow')}
                          className="traffic-light-dropdown"
                        >
                          <option value="red">🔴</option>
                          <option value="yellow">🟡</option>
                          <option value="green">🟢</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="delete-follow-up-btn"
                          onClick={() => handleFollowUpItemDelete(item.id)}
                          title="삭제"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="follow-up-actions">
              <button
                type="button"
                className="add-follow-up-btn"
                onClick={addFollowUpItem}
              >
                + 항목 추가
              </button>
            </div>
          </div>

          {/* 버튼 섹션 */}
          <div className="form-section">
            <div className="form-actions">
              <button
                type="button"
                className="save-follow-up-btn"
                onClick={handleFollowUpSave}
              >
                저장
              </button>
              <button
                type="button"
                className="distribute-follow-up-btn"
                onClick={handleFollowUpDistributionOpen}
              >
                                  배포
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 메인 콘텐츠 */}
      <div className="page-content">
        {activeTab === 'registration' && (
          <div className="registration-content">
            {/* 가져오기 버튼 - 기본 정보 섹션 위에 배치 */}
            {!editingMeeting && existingMeetings.length > 0 && (
              <div className="import-section">
                <button 
                  type="button" 
                  className="import-btn"
                  onClick={handleImportOpen}
                >
                  📋 회의정보 가져오기
                </button>
              </div>
            )}

            {/* 기본 정보 */}
            <div className="form-section">
              
              {/* 회의명, 회의체 주관, 회의체 분류 */}
              <div className="form-row">
                <div className={`form-group required ${fieldErrors.meetingName ? 'error' : ''}`}>
                  <label>회의명</label>
                <input
                  type="text"
                  value={formData.meetingName}
                  onChange={(e) => handleInputChange('meetingName', e.target.value)}
                  placeholder="회의명을 입력하세요"
                  required
                  className={fieldErrors.meetingName ? 'error' : ''}
                />
                {fieldErrors.meetingName && (
                  <span className="error-message">회의명을 입력해주세요</span>
                )}
                </div>
                <div className="form-group">
                  <label>회의체 주관</label>
                  <div className="select-input-container">
                    <select
                      value={formData.meetingHost === '직접입력' ? '직접입력' : formData.meetingHost}
                      onChange={(e) => {
                        if (e.target.value === '직접입력') {
                          handleInputChange('meetingHost', '직접입력');
                          setTempMeetingHost(''); // 직접입력 선택 시 임시 상태 초기화
                        } else {
                          handleInputChange('meetingHost', e.target.value);
                          setTempMeetingHost(''); // 다른 옵션 선택 시 임시 상태 초기화
                        }
                      }}
                      className="form-select"
                    >
                      <option value="">선택하세요</option>
                      <option value="지주사">지주사</option>
                      <option value="본부장">본부장</option>
                      <option value="사업부장">사업부장</option>
                      <option value="사업담당">사업담당</option>
                      <option value="연구소장">연구소장</option>
                      <option value="그룹장">그룹장</option>
                      <option value="개발담당">개발담당</option>
                      <option value="직접입력">직접입력</option>
                    </select>
                    {(formData.meetingHost === '직접입력' || (formData.meetingHost && !['지주사', '본부장', '사업부장', '사업담당', '연구소장', '그룹장', '개발담당'].includes(formData.meetingHost))) && (
                      <input
                        type="text"
                        value={formData.meetingHost === '직접입력' ? tempMeetingHost : formData.meetingHost}
                        onChange={(e) => {
                          // 직접입력 모드에서는 임시 상태에 입력값 저장
                          if (formData.meetingHost === '직접입력') {
                            setTempMeetingHost(e.target.value);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const inputValue = e.currentTarget.value.trim();
                            if (inputValue) {
                              // Enter 키를 누르면 임시 상태의 값을 실제 formData에 저장
                              handleInputChange('meetingHost', inputValue);
                              setTempMeetingHost(''); // 임시 상태 초기화
                            }
                          }
                        }}
                        onBlur={(e) => {
                          // 포커스를 잃을 때도 임시 상태의 값을 저장
                          const inputValue = e.target.value.trim();
                          if (inputValue && formData.meetingHost === '직접입력') {
                            handleInputChange('meetingHost', inputValue);
                            setTempMeetingHost(''); // 임시 상태 초기화
                          }
                        }}
                        placeholder="회의체 주관을 입력하세요"
                        className="custom-input"
                      />
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label>회의체 분류</label>
                  <div className="select-input-container">
                    <select
                      value={formData.meetingCategory === '직접입력' ? '직접입력' : formData.meetingCategory}
                      onChange={(e) => {
                        if (e.target.value === '직접입력') {
                          handleInputChange('meetingCategory', '직접입력');
                          setTempMeetingCategory(''); // 직접입력 선택 시 임시 상태 초기화
                        } else {
                          handleInputChange('meetingCategory', e.target.value);
                          setTempMeetingCategory(''); // 다른 옵션 선택 시 임시 상태 초기화
                        }
                      }}
                      className="form-select"
                    >
                      <option value="">선택하세요</option>
                      <option value="경영/전략">경영/전략</option>
                      <option value="기술/개발">기술/개발</option>
                      <option value="제품/사업">제품/사업</option>
                      <option value="운영/효율성">운영/효율성</option>
                      <option value="교류/협력">교류/협력</option>
                      <option value="직접입력">직접입력</option>
                    </select>
                    {(formData.meetingCategory === '직접입력' || (formData.meetingCategory && !['경영/전략', '기술/개발', '제품/사업', '운영/효율성', '교류/협력'].includes(formData.meetingCategory))) && (
                      <input
                        type="text"
                        value={formData.meetingCategory === '직접입력' ? tempMeetingCategory : formData.meetingCategory}
                        onChange={(e) => {
                          // 직접입력 모드에서는 임시 상태에 입력값 저장
                          if (formData.meetingCategory === '직접입력') {
                            setTempMeetingCategory(e.target.value);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const inputValue = e.currentTarget.value.trim();
                            if (inputValue) {
                              // Enter 키를 누르면 임시 상태의 값을 실제 formData에 저장
                              handleInputChange('meetingCategory', inputValue);
                              setTempMeetingCategory(''); // 임시 상태 초기화
                            }
                          }
                        }}
                        onBlur={(e) => {
                          // 포커스를 잃을 때도 임시 상태의 값을 저장
                          const inputValue = e.target.value.trim();
                          if (inputValue && formData.meetingCategory === '직접입력') {
                            handleInputChange('meetingCategory', inputValue);
                            setTempMeetingCategory(''); // 임시 상태 초기화
                          }
                        }}
                        placeholder="회의체 분류를 입력하세요"
                        className="custom-input"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 회의 장소, 작성자 */}
              <div className="form-row">
                <div className={`form-group required ${fieldErrors.location ? 'error' : ''}`}>
                  <label>회의 장소</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    placeholder="회의실명 또는 장소"
                    required
                    className={fieldErrors.location ? 'error' : ''}
                  />
                  {fieldErrors.location && (
                    <span className="error-message">회의 장소를 입력해주세요</span>
                  )}
                </div>
                <div className={`form-group required ${fieldErrors.organizer ? 'error' : ''}`}>
                  <label>작성자</label>
                  <div className="organizer-inputs">
                    <input
                      type="text"
                      value={formData.organizer}
                      onChange={(e) => handleInputChange('organizer', e.target.value)}
                      placeholder="작성자명을 입력하세요"
                      required
                      className={fieldErrors.organizer ? 'error' : ''}
                    />
                    <button 
                      type="button" 
                      className="address-book-btn"
                      onClick={() => handleOrganizerSelect()}
                    >
                      📋 주소록
                    </button>
                  </div>
                  {fieldErrors.organizer && (
                    <span className="error-message">작성자를 입력해주세요</span>
                  )}
                </div>
              </div>

              {/* 회의 일정 */}
              <div className={`form-group required ${fieldErrors.meetingDate || fieldErrors.meetingTime ? 'error' : ''}`}>
                <label>회의 일정</label>
                
                {/* 회의 일정 정보 표시 */}
                {formData.meetingDate && formData.meetingTime && formData.duration && (
                  <div className="schedule-info-display">
                    <div className="schedule-info-item">
                      <span className="info-label">일시:</span>
                      <span className="info-value">
                        {formData.meetingDate} ({getDayOfWeek(formData.meetingDate)}) / {formData.meetingTime} ~ {calculateEndTime(formData.meetingTime, formData.duration)} ({formData.duration}분)
                      </span>
                    </div>
                  </div>
                )}
                
                <div className="schedule-inputs">
                  <div className="schedule-item">
                    <div className="schedule-label-input">
                      <label className="schedule-label">날짜</label>
                  <CalendarPicker
                    value={formData.meetingDate}
                    onChange={(date) => handleInputChange('meetingDate', date)}
                    error={fieldErrors.meetingDate}
                  />
                    </div>
                    {fieldErrors.meetingDate && (
                      <span className="error-message">회의 날짜를 선택해주세요</span>
                    )}
                  </div>
                  <div className="schedule-item">
                    <div className="schedule-label-input">
                      <label className="schedule-label">시작시간</label>
                  <TimePicker
                    value={formData.meetingTime}
                    onChange={(time) => handleInputChange('meetingTime', time)}
                        minTime="07:00"
                        maxTime="19:00"
                        use24Hour={true}
                        error={fieldErrors.meetingTime}
                  />
                    </div>
                    {fieldErrors.meetingTime && (
                      <span className="error-message">시작 시간을 선택해주세요</span>
                    )}
                  </div>
                                    <div className="schedule-item">
                    <div className="schedule-label-input">
                      <label className="schedule-label">소요시간</label>
                    <select
                      value={formData.duration}
                      onChange={(e) => handleInputChange('duration', e.target.value)}
                      className={`duration-input ${fieldErrors.duration ? 'error' : ''}`}
                    >
                      <option value="">소요 시간</option>
                      <option value="30">30분</option>
                      <option value="35">35분</option>
                      <option value="40">40분</option>
                      <option value="45">45분</option>
                      <option value="50">50분</option>
                      <option value="55">55분</option>
                      <option value="60">60분</option>
                      <option value="65">65분</option>
                      <option value="70">70분</option>
                      <option value="75">75분</option>
                      <option value="80">80분</option>
                      <option value="85">85분</option>
                      <option value="90">90분</option>
                      <option value="95">95분</option>
                      <option value="100">100분</option>
                      <option value="105">105분</option>
                      <option value="110">110분</option>
                      <option value="115">115분</option>
                      <option value="120">120분</option>
                    </select>
                    </div>
                    {fieldErrors.duration && (
                      <span className="error-message">소요 시간을 선택해주세요</span>
                    )}
                  </div>
                  <div className="schedule-item">
                    <div className="schedule-label-input">
                      <label className="schedule-label">종료시간</label>
                      <div className="end-time-display">
                        {formData.meetingTime && formData.duration ? 
                          calculateEndTime(formData.meetingTime, formData.duration) : 
                          '--:--'
                        }
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Webex 정보 */}
              <div className="form-group">
                <label>Webex 정보</label>
                
                {/* Webex 정보 표시 */}
                {formData.webexUrl && formData.webexMeetingKey && formData.webexPassword && (
                  <div className="webex-info-display">
                    <div className="webex-info-item">
                      <span className="webex-info-label">Webex Link:</span>
                      <span className="webex-info-value">{formData.webexUrl}</span>
                    </div>
                    <div className="webex-info-item">
                      <span className="webex-info-value"><strong>미팅 키</strong> : {formData.webexMeetingKey} / <strong>미팅 패스워드</strong> : {formData.webexPassword}</span>
                    </div>
                  </div>
                )}
                
                <div className="webex-inputs">
                  <div className="webex-item">
                    <div className="webex-label-input">
                      <label className="webex-label">Webex Link</label>
                      <input
                        type="url"
                        value={formData.webexUrl}
                        onChange={(e) => handleInputChange('webexUrl', e.target.value)}
                        placeholder="https://meet14.webex.com/meet/johnsmith
https://companyname.webex.com/meet/marketing-team"
                      />
                    </div>
                  </div>
                  <div className="webex-item">
                    <div className="webex-label-input">
                      <label className="webex-label">미팅 키</label>
                      <input
                        type="text"
                        value={formData.webexMeetingKey}
                        onChange={(e) => handleInputChange('webexMeetingKey', e.target.value)}
                        placeholder="미팅 키 입력"
                      />
                    </div>
                  </div>
                  <div className="webex-item">
                    <div className="webex-label-input">
                      <label className="webex-label">미팅 패스워드</label>
                      <input
                        type="text"
                        value={formData.webexPassword}
                        onChange={(e) => handleInputChange('webexPassword', e.target.value)}
                        placeholder="미팅 패스워드입력"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 참석자 */}
              <div className="form-group">
                <label>참석자</label>
                
                {/* 참석자 정보 표시 */}
                {formData.attendeeNames && (
                  <div className="attendee-info-display">
                    {formData.attendeeNames.split(',').map((attendee, index) => (
                      <div key={index} className="attendee-item">
                        <span className="attendee-name">{attendee.trim()}</span>
                        <button
                          type="button"
                          className="remove-attendee-btn"
                          onClick={() => handleRemoveAttendee(attendee.trim())}
                          title="참석자 제거"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="attendee-inputs">
                  <input
                    type="text"
                    value={tempAttendee}
                    onChange={(e) => setTempAttendee(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && tempAttendee.trim()) {
                        e.preventDefault();
                        // 엔터 키를 누르면 참석자 목록에 추가하고 입력 필드를 비움
                        const newAttendeeNames = formData.attendeeNames 
                          ? `${formData.attendeeNames}, ${tempAttendee.trim()}`
                          : tempAttendee.trim();
                        handleInputChange('attendeeNames', newAttendeeNames);
                        setTempAttendee('');
                      }
                    }}
                    placeholder="참석자 이름을 입력하세요"
                  />
                  <button 
                    type="button" 
                    className="add-attendee-btn"
                    onClick={handleAddAttendee}
                    disabled={!tempAttendee.trim()}
                  >
                    +
                  </button>
                  <button 
                    type="button" 
                    className="address-book-btn"
                    onClick={() => alert('주소록 시스템과 연동하여 참석자를 선택할 수 있습니다.')}
                  >
                    📋 주소록
                  </button>
                </div>

              </div>
            </div>

            {/* 저장 버튼 */}
            <div className="form-actions">
              <button 
                className={`save-btn ${isFormValid() ? 'valid' : ''} ${isSaving ? 'saving' : ''} ${isSaved ? 'saved' : ''}`} 
                onClick={handleSaveClick}
                disabled={isSaving}
                title={isSaving ? '저장 중...' : isSaved ? '저장 완료 - 수정하려면 필드를 변경하세요' : '회의 정보를 저장합니다'}
              >
                {isSaving ? '저장 중...' : isSaved ? '저장 완료' : '저장'}
              </button>
              <button 
                className={`notice-btn ${isSaved ? 'available' : ''}`} 
                onClick={() => {
                  if (!isSaved) {
                    alert('회의를 먼저 저장해주세요.');
                    return;
                  }
                  // 기본 메일 제목과 내용 설정
                  const meetingContent = `안녕하세요,

회의 일정을 안내드립니다.

• 회의명: ${formData.meetingName}
• 일시: ${formData.meetingDate} ${formData.meetingTime}${formData.duration ? ` (${formData.duration}분)` : ''}
• 회의 장소: ${formData.location}
• 참석자: ${formData.attendeeNames || '미정'}${(formData.webexUrl || formData.webexMeetingKey) ? `
• Webex 정보: ${formData.webexUrl || ''}${formData.webexMeetingKey ? ` (미팅 키: ${formData.webexMeetingKey})` : ''}${formData.webexPassword ? ` (패스워드: ${formData.webexPassword})` : ''}` : ''}

감사합니다.`;

                  setNoticeData(prev => ({
                    ...prev,
                    subject: `[회의 공지] ${formData.meetingName}`,
                    content: meetingContent
                  }));
                  setShowNoticeModal(true);
                }}
              >
                회의 공지
              </button>
            </div>
          </div>
        )}

        {activeTab === 'agenda' && (
          <div className="agenda-content">
            
            {/* 안건 입력 폼 */}
            <div className="agenda-input-section">
              
              <div className="agenda-form-container">
                <div className="form-row">
                  <div className="form-group required agenda-title-row">
                    <label>안건</label>
                    <input
                      type="text"
                      value={newAgendaData.title}
                      onChange={(e) => setNewAgendaData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="안건을 입력하세요"
                      className={newAgendaErrors.title ? 'error' : ''}
                    />
                    {newAgendaErrors.title && (
                      <span className="error-message">안건을 입력해주세요</span>
                    )}
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group required">
                    <label>유형</label>
                    <input
                      type="text"
                      value={newAgendaData.type}
                      onChange={(e) => setNewAgendaData(prev => ({ ...prev, type: e.target.value }))}
                      placeholder="데모, 보고, Talking Point 등"
                      className={newAgendaErrors.type ? 'error' : ''}
                    />
                    {newAgendaErrors.type && (
                      <span className="error-message">유형을 입력해주세요</span>
                    )}
                  </div>
                  
                  <div className="form-group required">
                    <label>소요시간</label>
                    <select
                      value={newAgendaData.duration}
                      onChange={(e) => setNewAgendaData(prev => ({ ...prev, duration: e.target.value }))}
                      className={newAgendaErrors.duration ? 'error' : ''}
                    >
                      <option value="">소요 시간</option>
                      <option value="5">5분</option>
                      <option value="10">10분</option>
                      <option value="15">15분</option>
                      <option value="20">20분</option>
                      <option value="25">25분</option>
                      <option value="30">30분</option>
                      <option value="35">35분</option>
                      <option value="40">40분</option>
                      <option value="45">45분</option>
                      <option value="50">50분</option>
                      <option value="55">55분</option>
                      <option value="60">60분</option>
                    </select>
                    {newAgendaErrors.duration && (
                      <span className="error-message">소요시간을 선택해주세요</span>
                    )}
                  </div>
                  
                  <div className="form-group">
                    <label>발표 시간</label>
                    <div className="time-display">
                      {(() => {
                        const startTime = agendas.length > 0 ? calculateNextAgendaStartTime() : formData.meetingTime;
                        return startTime && newAgendaData.duration ? 
                          `${startTime} ~ ${calculateEndTime(startTime, newAgendaData.duration)}` : 
                          '[--:--] ~ [--:--]';
                      })()}
                    </div>
                  </div>
                  
                  <div className="form-group required">
                    <label>발표자</label>
                    <input
                      type="text"
                      value={newAgendaData.presenter}
                      onChange={(e) => setNewAgendaData(prev => ({ ...prev, presenter: e.target.value }))}
                      placeholder="발표자명을 입력하세요"
                      className={newAgendaErrors.presenter ? 'error' : ''}
                    />
                    {newAgendaErrors.presenter && (
                      <span className="error-message">발표자를 입력해주세요</span>
                    )}
                  </div>
                  
                  <div className="form-group required">
                    <label>발표자 조직</label>
                    <input
                      type="text"
                      value={newAgendaData.presenterDepartment}
                      onChange={(e) => setNewAgendaData(prev => ({ ...prev, presenterDepartment: e.target.value }))}
                      placeholder="발표자 조직을 입력하세요"
                      className={newAgendaErrors.presenterDepartment ? 'error' : ''}
                    />
                    {newAgendaErrors.presenterDepartment && (
                      <span className="error-message">발표자 조직을 입력해주세요</span>
                    )}
                  </div>
                </div>
                
                <div className="form-group">
                  <label>보고 내용</label>
                  <textarea
                    value={newAgendaData.content}
                    onChange={(e) => setNewAgendaData(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="보고에 대한 간략한 내용을 입력하세요"
                    rows={4}
                  />
                </div>
                
                {/* 안건 관련 자료 */}
                <div className="agenda-materials-section">
                  
                  <div className="materials-inputs">
                    <div className="form-group">
                      <div className="link-input-row">
                        <label>자료 링크</label>
                        <input
                          type="url"
                          value={newAgendaData.link}
                          onChange={(e) => setNewAgendaData(prev => ({ ...prev, link: e.target.value }))}
                          placeholder="collab 사이트"
                        />
                        <button 
                          type="button" 
                          className="add-link-btn"
                          onClick={() => {
                            if (newAgendaData.link.trim()) {
                              setNewAgendaData(prev => ({
                                ...prev,
                                links: [...prev.links, prev.link],
                                link: ''
                              }));
                            }
                          }}
                        >
                          추가
                        </button>
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <button 
                        type="button" 
                        className="add-file-btn"
                        onClick={() => {
                          const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
                          if (fileInput) {
                            fileInput.click();
                          }
                        }}
                      >
                        파일 선택
                      </button>
                        <input
                          type="file"
                          onChange={(e) => {
                          const files = e.target.files;
                          if (files && files.length > 0) {
                            // 선택된 모든 파일을 배열로 변환하여 추가
                            const newFiles = Array.from(files);
                              setNewAgendaData(prev => ({
                                ...prev,
                              files: [...prev.files, ...newFiles]
                            }));
                            
                            // 파일 선택 후 input 초기화
                            if (e.target) {
                              (e.target as HTMLInputElement).value = '';
                            }
                            
                            // 파일 추가 완료 알림
                            if (newFiles.length === 1) {
                              alert(`${newFiles[0].name} 파일이 추가되었습니다.`);
                            } else {
                              alert(`${newFiles.length}개의 파일이 추가되었습니다.`);
                            }
                            }
                          }}
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                        style={{ display: 'none' }}
                        multiple
                      />
                    </div>
                  </div>
                  
                  {/* 추가된 링크 목록 */}
                  {newAgendaData.links.length > 0 && (
                    <div className="added-links">
                      <h6>추가된 링크:</h6>
                      <ul>
                        {newAgendaData.links.map((link, index) => (
                          <li key={index}>
                            <a href={link} target="_blank" rel="noopener noreferrer">{link}</a>
                            <button 
                              type="button" 
                              className="remove-link-btn"
                              onClick={() => setNewAgendaData(prev => ({
                                ...prev,
                                links: prev.links.filter((_, i) => i !== index)
                              }))}
                            >
                              삭제
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {/* 추가된 파일 목록 */}
                  {newAgendaData.files.length > 0 && (
                    <div className="added-files">
                      <h6>추가된 파일:</h6>
                      <ul>
                        {newAgendaData.files.map((file, index) => (
                          <li key={index}>
                            <span>{file.name}</span>
                            <button 
                              type="button" 
                              className="remove-file-btn"
                              onClick={() => setNewAgendaData(prev => ({
                                ...prev,
                                files: prev.files.filter((_, i) => i !== index)
                              }))}
                            >
                              삭제
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                
                <div className="agenda-form-actions">
                  <button 
                    type="button" 
                    className={`save-agenda-btn ${isNewAgendaValid() ? 'valid' : ''}`}
                    onClick={handleSaveNewAgenda}
                  >
                    {editingAgenda ? '안건 수정' : '안건 추가'}
                  </button>
                </div>
              </div>
            </div>
            
            {/* 기존 안건 목록 */}
            {(() => {
              console.log('안건 탭에서 agendas 상태:', agendas);
              return null;
            })()}
            {agendas.length === 0 ? (
              <div className="empty-agenda">
                <div className="empty-agenda-icon">📋</div>
                <h3>저장된 안건이 없습니다</h3>
                <p>위에서 새로운 안건을 추가해주세요.</p>
              </div>
            ) : (
              <div className="agenda-table-container">
                <h4 className="agenda-list-title">
                  📋 {formData.meetingName || '회의명'}
                  {editingMeeting && editingMeeting.agendaItems && Array.isArray(editingMeeting.agendaItems) && editingMeeting.agendaItems.length > 0 && (
                    <span className="agenda-count-badge">
                      (총 {editingMeeting.agendaItems.length}개)
                    </span>
                  )}
                </h4>
                <table className="agenda-table">
                  <thead>
                    <tr>
                      <th>유형</th>
                      <th>안건</th>
                      <th>보고 내용</th>
                      <th>발표시간</th>
                      <th>발표자</th>
                      <th>조직</th>
                      <th>보고 자료</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                {agendas.map((agenda, index) => (
                      <tr key={agenda.id}>
                        <td>{agenda.type}</td>
                        <td>{agenda.title}</td>
                        <td>
                          <div className="content-cell">
                            {agenda.content ? (
                              <div className="content-preview">
                                {agenda.content.length > 50 ? 
                                  `${agenda.content.substring(0, 50)}...` : 
                                  agenda.content
                                }
                      </div>
                            ) : (
                              <span className="no-content">내용 없음</span>
                            )}
                          </div>
                        </td>
                        <td>
                          {(() => {
                            // 현재 안건까지의 누적 시간 계산
                            let currentTime = formData.meetingTime;
                            for (let i = 0; i < index; i++) {
                              currentTime = calculateEndTime(currentTime, agendas[i].duration);
                            }
                            // 현재 안건의 시간 계산
                            const startTime = currentTime;
                            const endTime = calculateEndTime(startTime, agenda.duration);
                            
                            return formData.meetingTime && agenda.duration ? 
                              `${startTime} ~ ${endTime}` : 
                              '--:-- ~ --:--';
                          })()}
                        </td>
                        <td>{agenda.presenter}</td>
                        <td>{agenda.presenterDepartment}</td>
                        <td>
                          <div className="materials-info">
                        {agenda.links && agenda.links.length > 0 && (
                              <div className="materials-links">
                                {agenda.links.map((link, linkIndex) => (
                                  <button
                                    key={linkIndex}
                                    className="material-link-btn"
                                    onClick={() => window.open(link, '_blank')}
                                    title={link}
                                  >
                                    🔗
                                  </button>
                                ))}
                          </div>
                        )}
                        {agenda.files && agenda.files.length > 0 && (
                              <div className="materials-files">
                                {agenda.files.map((file, fileIndex) => (
                                  <button
                                    key={fileIndex}
                                    className="material-file-btn"
                                    onClick={() => {
                                      // 파일 다운로드 또는 미리보기 기능
                                      const url = URL.createObjectURL(file);
                                      const a = document.createElement('a');
                                      a.href = url;
                                      a.download = file.name;
                                      document.body.appendChild(a);
                                      a.click();
                                      document.body.removeChild(a);
                                      URL.revokeObjectURL(url);
                                    }}
                                    title={file.name}
                                  >
                                    📄
                                  </button>
                                ))}
                          </div>
                        )}
                            {(!agenda.links || agenda.links.length === 0) && 
                             (!agenda.files || agenda.files.length === 0) && (
                              <div className="no-materials">
                                없음
                      </div>
                            )}
                  </div>
                        </td>
                        <td>
                          <div className="agenda-actions">
                            <button 
                              className="edit-agenda-btn"
                              onClick={() => handleEditAgenda(agenda)}
                              title="안건 수정"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button 
                              className={`delete-agenda-btn ${deletingAgendaIds.has(agenda.id) ? 'loading' : ''}`}
                              onClick={() => handleDeleteAgenda(agenda.id)}
                              disabled={deletingAgendaIds.has(agenda.id)}
                              title="안건 삭제"
                            >
                              {deletingAgendaIds.has(agenda.id) ? (
                                <i className="fas fa-spinner fa-spin"></i>
                              ) : (
                                <i className="fas fa-trash-alt"></i>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* 안건 테이블 하단 버튼 */}
                {agendas.length > 0 && (
                  <div className="agenda-table-actions">
                    <button 
                      className="save-agenda-table-btn"
                      onClick={handleSaveAllAgendas}
                      disabled={isSavingAgendas}
                    >
                      {isSavingAgendas ? '저장 중...' : '저장'}
                    </button>
                    <button 
                      className={`distribute-materials-btn ${isAgendaSaved ? 'available' : ''}`}
                      onClick={() => {
                        if (!isAgendaSaved) {
                          alert('안건을 먼저 저장해주세요.');
                          return;
                        }
                        // 기본 메일 제목과 내용 설정
                        const distributionContent = `안녕하세요,

회의 자료를 배포해드립니다.

첨부된 자료를 확인해주시기 바랍니다.

감사합니다.`;

                        setDistributionData({
                          recipients: '',
                          subject: `[회의 자료 배포] ${formData.meetingName}`,
                          content: distributionContent
                        });
                        setShowDistributionModal(true);
                      }}
                    >
                      회의 자료 배포
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'minutes' && (
          <div className="record-content">


            {/* 음성인식 시작 섹션 */}
            <div className="voice-recognition-section">
              <div className="voice-recognition-content">
                <div className="voice-recognition-info">
                  <p>회의 내용을 실시간으로 음성인식하여 스크립트를 생성할 수 있습니다.</p>
                  <button
                    type="button"
                    className="voice-recognition-start-btn"
                    onClick={handleVoiceRecognitionModalOpen}
                  >
                    🎤 음성인식 시작
                  </button>
                </div>
              </div>
            </div>

            {/* AI 분석 결과 토글 버튼 */}
            <div className="ai-analysis-section">
              <div className="ai-analysis-toggle">
                <button
                  type="button"
                  className={`ai-analysis-btn ${showAIAnalysis ? 'active' : ''}`}
                  onClick={showAIAnalysis ? handleAIAnalysisToggle : runAIAnalysis}
                  disabled={!agendas.some(agenda => loadVoiceRecognitionData(agenda.id).length > 0)}
                  title={!agendas.some(agenda => loadVoiceRecognitionData(agenda.id).length > 0) 
                    ? '음성인식 데이터가 없습니다. 음성인식 시작 모달에서 먼저 음성인식을 진행해주세요.' 
                    : '음성인식 결과를 AI로 분석합니다.'}
                >
                  <span className="ai-icon">👁️</span>
                  <span className="ai-text">
                    {showAIAnalysis ? 'AI분석결과 숨기기' : '음성인식 AI분석'}
                  </span>
                </button>
              </div>
            </div>

            {/* AI 분석 결과 표시 */}
            {showAIAnalysis && (
              <div className="ai-analysis-results">
                <div className="ai-analysis-header">
                  <div className="ai-analysis-title">
                    <span className="ai-title-icon">🧠</span>
                    <span className="ai-title-text">AI 분석</span>
                  </div>
                </div>
                
                <div className="ai-analysis-content">
                  {agendas
                    .filter(agenda => {
                      const hasVoiceData = loadVoiceRecognitionData(agenda.id).length > 0;
                      return hasVoiceData;
                    })
                    .map((agenda, index) => {
                      const analysis = aiAnalysisResults[agenda.id];
                      if (!analysis) return null;
                      
                      const voiceData = loadVoiceRecognitionData(agenda.id);
                      const transcript = voiceData[0]?.content || '';
                      
                      return (
                        <div key={agenda.id} className="ai-agenda-analysis">
                          <div className="ai-agenda-title-section">
                            <h3 className="ai-agenda-title">{agenda.title}</h3>
                            <div className="data-source-indicator">
                              <span className="voice-data-badge">
                                🎤 음성인식 데이터
                              </span>
                              <span className="transcript-preview">
                                {transcript.length > 50 ? `${transcript.substring(0, 50)}...` : transcript}
                              </span>
                            </div>
                          </div>
                          
                          <div className="ai-analysis-sections">
                            <div className="ai-section">
                              <h4 className="section-title">1️⃣ 주요 결정 사항 (Key Decisions)</h4>
                              <div className="section-content">
                                {analysis.keyDecisions && analysis.keyDecisions !== '해당 사항 없음' ? (
                                  <div className="section-text">
                                    {analysis.keyDecisions.replace(/^#####\s*1\.\s*주요\s*결정\s*사항\s*\(Key\s*Decisions\)\s*/i, '').trim()}
                                  </div>
                                ) : (
                                  '해당 사항 없음'
                                )}
                              </div>
                            </div>
                            
                            <div className="ai-section">
                              <h4 className="section-title">2️⃣ 핵심 논의 내용 (Key Discussion Points)</h4>
                              <div className="section-content">
                                {analysis.keyDiscussionPoints && analysis.keyDiscussionPoints !== '해당 사항 없음' ? (
                                  <div className="section-text">
                                    {analysis.keyDiscussionPoints.replace(/^#####\s*2\.\s*핵심\s*논의\s*내용\s*\(Key\s*Discussion\s*Points\)\s*/i, '').trim()}
                                  </div>
                                ) : (
                                  '해당 사항 없음'
                                )}
                              </div>
                            </div>
                            
                            <div className="ai-section">
                              <h4 className="section-title">3️⃣ 기타 참고 사항 (Others)</h4>
                              <div className="section-content">
                                {analysis.others && analysis.others !== '해당 사항 없음' ? (
                                  <div className="section-text">
                                    {analysis.others.replace(/^#####\s*3\.\s*기타\s*참고\s*사항\s*\(Others\)\s*/i, '').trim()}
                                  </div>
                                ) : (
                                  '해당 사항 없음'
                                )}
                              </div>
                            </div>
                            
                            <div className="ai-section">
                              <h4 className="section-title">4️⃣ 실행 항목 (Action Items)</h4>
                              <div className="section-content">
                                {analysis.actionItems && analysis.actionItems.length > 0 ? (
                              <ul className="section-list">
                                {analysis.actionItems.map((item, idx) => (
                                      <li key={idx}>
                                        {item.replace(/^#####\s*4\.\s*실행\s*항목\s*\(Action\s*Items\)\s*/i, '').trim()}
                                      </li>
                                ))}
                              </ul>
                                ) : (
                                  '해당 사항 없음'
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* 안건별 회의록 */}
            <div className="minutes-section">
              <div className="minutes-section-header">
                <h3 className="minutes-section-title">회의록 스케치</h3>
              </div>
              {agendas.length === 0 ? (
                <div className="empty-minutes">
                  <p>등록된 안건이 없습니다. 먼저 회의 안건 탭에서 안건을 추가해주세요.</p>
                </div>
              ) : (
                <div className="minutes-list">
                  {agendas
                    .filter((agenda, index, self) => 
                      // 중복 제거: 같은 제목의 안건 중 첫 번째만 유지
                      self.findIndex(a => a.title === agenda.title) === index
                    )
                    .map((agenda, index) => (
                    <div key={agenda.id} className="minutes-item">
                      <div className="minutes-header">
                        <h4>{index + 1}. {agenda.title}</h4>
                        <div className="minutes-header-actions">
                          <button
                            type="button"
                            className={`edit-toggle-btn ${agenda.isMinutesEditing ? 'active' : ''}`}
                            onClick={() => handleMinutesEditToggle(agenda.id)}
                            title={agenda.isMinutesEditing ? '읽기 모드로 전환' : '수정 모드로 전환'}
                          >
                            <span className="edit-icon">✏️</span>
                            <span className="edit-text">
                              {agenda.isMinutesEditing ? '읽기모드' : '편집모드'}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={`collapse-toggle-btn ${agenda.isMinutesCollapsed ? 'collapsed' : ''}`}
                            onClick={() => handleMinutesCollapseToggle(agenda.id)}
                            title={agenda.isMinutesCollapsed ? '펼치기' : '접기'}
                          >
                            <span className="collapse-icon">
                              {agenda.isMinutesCollapsed ? '🔽' : '🔼'}
                            </span>
                            <span className="collapse-text">
                              {agenda.isMinutesCollapsed ? '펼치기' : '접기'}
                            </span>
                          </button>
                        </div>
                      </div>
                      {!agenda.isMinutesCollapsed && (
                        <div className="minutes-content">
                          <textarea
                            value={agenda.minutes || ''}
                            onChange={(e) => handleMinutesChange(agenda.id, e.target.value)}
                            placeholder="회의 중 논의된 내용과 결정사항을 입력하세요..."
                            rows={6}
                            readOnly={!agenda.isMinutesEditing}
                            className={!agenda.isMinutesEditing ? 'readonly' : ''}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 최종 회의록 */}
            <div className="final-minutes-section">
              <div className="final-minutes-section-header">
                <h3 className="final-minutes-section-title">회의록 작성</h3>
              </div>
              <div className="minutes-actions">
                <button 
                  className={`generate-btn ${(!checkForChanges() && showMinutesTable && minutesTableData.length > 0 && finalMinutes.trim()) ? 'disabled' : ''}`}
                  onClick={generateMinutesFromRecords}
                  disabled={(!checkForChanges() && showMinutesTable && minutesTableData.length > 0 && finalMinutes.trim() !== '')}
                  title={!checkForChanges() && showMinutesTable && minutesTableData.length > 0 && finalMinutes.trim() !== '' 
                    ? '이미 회의록이 생성되어 있습니다. 새로운 내용이 추가되면 다시 생성할 수 있습니다.' 
                    : '회의록을 생성합니다.'
                  }
                >
                  {!checkForChanges() && showMinutesTable && minutesTableData.length > 0 && finalMinutes.trim() !== '' 
                    ? '📝 회의록 생성됨' 
                    : '📝 회의록 생성'
                  }
                </button>
                <button className="export-btn" onClick={handleExport}>
                  📤 내보내기
                </button>
              </div>
              {/* 회의록 테이블 */}
              {showMinutesTable && (
                <div className="minutes-table-container">
                  {/* 회의 정보 헤더 */}
                  <div className="meeting-info-header">
                    <div className="meeting-title-section">
                      <h2 className="meeting-title">{formData.meetingName}</h2>
                      <div className="meeting-title-underline"></div>
                    </div>
                    
                    <div className="meeting-details">
                      <div className="meeting-detail-item">
                        <span className="bullet-point" style={{color: '#000000'}}>•</span>
                        <span className="detail-text">
                          일시: {formData.meetingDate} {formData.meetingTime}
                          {formData.duration && ` (${formData.duration}분)`}
                        </span>
                      </div>
                      <div className="meeting-detail-item">
                        <span className="bullet-point" style={{color: '#000000'}}>•</span>
                        <span className="detail-text">회의 장소: {formData.location}</span>
                      </div>
                      <div className="meeting-detail-item">
                        <span className="bullet-point" style={{color: '#000000'}}>•</span>
                        <span className="detail-text">
                          참석자: {formData.attendeeNames || (
                            <span style={{color: '#ff6b6b', fontStyle: 'italic'}}>
                              참석자 정보 없음 (회의 등록 탭에서 입력)
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="table-header">
                    <button className="add-item-btn" onClick={addNewTableItem}>
                      ➕ 항목 추가
                    </button>
                  </div>
                  
                  <div className="minutes-table-wrapper">
                    <table className="minutes-table">
                      <thead>
                        <tr>
                          <th>안건</th>
                          <th>논의 및 결정사항</th>
                          <th>구분</th>
                          <th>담당 부서</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {minutesTableData.map((item) => (
                          <tr key={item.id}>
                            <td>
                              {item.isEditing ? (
                                <input
                                  type="text"
                                  value={item.agendaTitle}
                                  onChange={(e) => handleTableItemUpdate(item.id, 'agendaTitle', e.target.value)}
                                  placeholder="안건명 입력"
                                  className="table-input"
                                />
                              ) : (
                                <span className="table-cell-content">{item.agendaTitle}</span>
                              )}
                            </td>
                            <td>
                              {item.isEditing ? (
                                <textarea
                                  value={item.discussion}
                                  onChange={(e) => handleTableItemUpdate(item.id, 'discussion', e.target.value)}
                                  placeholder="논의 및 결정사항 입력"
                                  className="table-textarea"
                                  rows={3}
                                />
                              ) : (
                                <span className="table-cell-content">{item.discussion}</span>
                              )}
                            </td>
                            <td>
                              {item.isEditing ? (
                                <select
                                  value={item.type}
                                  onChange={(e) => handleTableItemTypeChange(item.id, e.target.value as 'Comment' | '지시 사항')}
                                  className="table-select"
                                >
                                  <option value="Comment">Comment</option>
                                  <option value="지시 사항">지시 사항</option>
                                </select>
                              ) : (
                                <span className={`table-cell-content type-badge ${item.type === '지시 사항' ? 'instruction' : 'comment'}`}>
                                  {item.type}
                                </span>
                              )}
                            </td>
                            <td>
                              {item.isEditing ? (
                                <input
                                  type="text"
                                  value={item.department}
                                  onChange={(e) => handleTableItemUpdate(item.id, 'department', e.target.value)}
                                  placeholder="담당부서 입력"
                                  className="table-input"
                                />
                              ) : (
                                <span className="table-cell-content">{item.department}</span>
                              )}
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  className={`edit-btn ${item.isEditing ? 'active' : ''}`}
                                  onClick={() => handleTableItemEdit(item.id)}
                                  title={item.isEditing ? '읽기 모드' : '수정 모드'}
                                >
                                  {item.isEditing ? '✓' : '✏️'}
                                </button>
                                <button
                                  className="delete-btn"
                                  onClick={() => handleTableItemDelete(item.id)}
                                  title="삭제"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {!showMinutesTable && (
                <div className="final-minutes-content">
                  <textarea
                    value={finalMinutes}
                    onChange={(e) => setFinalMinutes(e.target.value)}
                    placeholder="회의록 생성 버튼을 클릭하여 최종 회의록을 생성하세요."
                    rows={20}
                  />
                </div>
              )}

              {/* 회의록 저장 버튼 */}
              <div className="minutes-save-section">
                <button 
                  type="button" 
                  className="save-minutes-btn"
                  onClick={() => {
                    if (finalMinutes.trim() || (showMinutesTable && minutesTableData.length > 0)) {
                      alert('회의록이 저장되었습니다.');
                    } else {
                      alert('저장할 회의록 내용이 없습니다.');
                    }
                  }}
                >
                  저장
                </button>
              </div>
            </div>
          </div>
        )}
      </div>



      {/* 녹음 모달 */}
      {isRecordingModalOpen && (
        <MeetingRecordingModal
          onClose={handleModalClose}
          meetingName={formData.meetingName}
          agendaItems={agendas.map(agenda => ({
            ...agenda,
            files: []
          }))}
        />
      )}

      {/* 내보내기 확인 모달 */}
      {showExportModal && (
        <div className="export-modal-overlay" onClick={handleExportCancel}>
          <div className="export-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="export-modal-header">
              <h3>회의록 내보내기</h3>
              <button className="export-modal-close" onClick={handleExportCancel}>✕</button>
            </div>
            <div className="export-modal-body">
              <div className="export-preview">
                <h4>회의록 미리보기</h4>
                <div className="export-preview-content">
                  <div className="export-meeting-title-section">
                    <h2 className="export-meeting-title">{formData.meetingName}</h2>
                    <div className="export-meeting-title-underline"></div>
                  </div>
                  
                  <div className="export-meeting-info">
                    <p><strong>일시:</strong> {formData.meetingDate} {formData.meetingTime} {formData.duration ? `(${formData.duration}분)` : ''}</p>
                    <p><strong>회의 장소:</strong> {formData.location}</p>
                    <p><strong>참석자:</strong> {formData.attendeeNames || (
                      <span style={{color: '#ff6b6b', fontStyle: 'italic'}}>
                        참석자 정보 없음 (회의 등록 탭에서 입력 필요)
                      </span>
                    )}</p>
                  </div>
                  
                  {(showMinutesTable && minutesTableData.length > 0) || finalMinutes ? (
                    <div className="export-table-preview">
                      <div className="export-table-container">
                        <table className="export-minutes-table">
                          <thead>
                            <tr>
                              <th>안건</th>
                              <th>논의 및 결정사항</th>
                              <th>구분</th>
                              <th>담당 부서</th>
                            </tr>
                          </thead>
                          <tbody>
                            {showMinutesTable && minutesTableData.length > 0 ? (
                              minutesTableData.map((item, index) => (
                                <tr key={item.id}>
                                  <td>안건{index + 1}</td>
                                  <td>{item.discussion}</td>
                                  <td>{item.type}</td>
                                  <td>{item.department}</td>
                                </tr>
                              ))
                            ) : (
                              // finalMinutes가 있고 테이블 데이터가 없는 경우 기본 안건들로 테이블 구성
                              agendas.map((agenda, index) => (
                                <tr key={agenda.id}>
                                  <td>안건{index + 1}</td>
                                  <td>{agenda.minutes || '논의 내용 없음'}</td>
                                  <td>Comment</td>
                                  <td>{agenda.presenterDepartment || 'ㅇㅇㅇ'}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="export-text-preview">
                      <h5>회의록 내용이 없습니다</h5>
                      <div className="export-text-content">
                        먼저 회의록을 생성해주세요.
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="export-file-info">
                <p><strong>파일명:</strong> [회의록]{formData.meetingName}.pdf</p>
                <p className="export-description">
                  확인을 클릭하면 회의록이 PDF 파일로 생성되어 미팅 테이블의 해당 회의 ({formData.meetingName}, {formData.meetingDate} {formData.meetingTime})에 회의록으로 등록됩니다.
                </p>
              </div>
            </div>
            <div className="export-modal-footer" style={{display: 'flex', justifyContent: 'flex-end', padding: '20px'}}>
              <button 
                className="export-confirm-btn" 
                onClick={handleExportConfirm}
                style={{padding: '10px 20px', backgroundColor: 'white', color: '#333', border: '1px solid #d3d3d3', borderRadius: '6px', cursor: 'pointer', fontSize: '14px'}}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 회의 공지 모달 */}
      {showNoticeModal && (
        <div className="notice-modal-overlay" style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000}} onClick={() => setShowNoticeModal(false)}>
          <div className="notice-modal-content" style={{backgroundColor: 'white', borderRadius: '12px', width: '90%', maxWidth: '700px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'}} onClick={(e) => e.stopPropagation()}>
            <div className="notice-modal-header" style={{padding: '20px 30px', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h3 style={{margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#333'}}>회의 공지</h3>
              <button className="notice-modal-close" style={{background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#666'}} onClick={() => setShowNoticeModal(false)}>✕</button>
            </div>
            
            <div className="notice-modal-body" style={{padding: '30px'}}>
              {/* 메일 작성 섹션 */}
              <div className="notice-email-section" style={{padding: '20px', border: '1px solid #e0e0e0', borderRadius: '8px', backgroundColor: '#f9f9f9'}}>
                <div className="notice-form-group" style={{marginBottom: '20px'}}>
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333'}}>수신자</label>
                  <div className="notice-recipient-inputs" style={{display: 'flex', gap: '10px'}}>
                    <input
                      type="email"
                      value={noticeData.recipients}
                      onChange={(e) => setNoticeData(prev => ({ ...prev, recipients: e.target.value }))}
                      placeholder="이메일 주소를 입력하세요 (예: user1@example.com, user2@example.com)"
                      className="notice-input"
                      style={{flex: 1, padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px'}}
                    />
                    <button 
                      type="button" 
                      className="notice-address-book-btn"
                      onClick={() => alert('주소록에서 수신자를 선택할 수 있습니다.')}
                      style={{padding: '8px 12px', backgroundColor: '#f5f5f5', color: '#333', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', fontSize: '14px'}}
                    >
                      📋 주소록
                    </button>
                  </div>
                </div>

                <div className="notice-form-group" style={{marginBottom: '20px'}}>
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333'}}>메일 제목</label>
                  <input
                    type="text"
                    value={noticeData.subject}
                    onChange={(e) => setNoticeData(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="메일 제목을 입력하세요"
                    className="notice-input"
                    style={{width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px'}}
                  />
                </div>

                <div className="notice-form-group">
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333'}}>메일 내용</label>
                  <textarea
                    value={noticeData.content}
                    onChange={(e) => setNoticeData(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="메일 내용을 입력하세요"
                    rows={6}
                    className="notice-textarea"
                    style={{width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', resize: 'vertical'}}
                  />
                </div>
              </div>
            </div>

            <div className="notice-modal-footer" style={{padding: '20px 30px', borderTop: '1px solid #e0e0e0', display: 'flex', justifyContent: 'flex-end'}}>
              <button 
                className="notice-confirm-btn" 
                onClick={() => {
                  if (!noticeData.recipients.trim()) {
                    alert('수신자 이메일을 입력해주세요.');
                    return;
                  }
                  if (!noticeData.subject.trim()) {
                    alert('메일 제목을 입력해주세요.');
                    return;
                  }
                  alert('회의 공지가 전송되었습니다.');
                  setShowNoticeModal(false);
                }}
                style={{padding: '10px 20px', backgroundColor: 'white', color: '#333', border: '1px solid #d3d3d3', borderRadius: '6px', cursor: 'pointer', fontSize: '14px'}}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 회의 자료 배포 모달 */}
      {showDistributionModal && (
        <div className="distribution-modal-overlay" style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000}} onClick={() => setShowDistributionModal(false)}>
          <div className="distribution-modal-content" style={{backgroundColor: 'white', borderRadius: '12px', width: '90%', maxWidth: '900px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'}} onClick={(e) => e.stopPropagation()}>
            <div className="distribution-modal-header" style={{padding: '20px 30px', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h3 style={{margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#333'}}>회의 자료 배포</h3>
              <button className="distribution-modal-close" style={{background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#666'}} onClick={() => setShowDistributionModal(false)}>✕</button>
            </div>
            
            <div className="distribution-modal-body" style={{padding: '30px'}}>
              {/* 회의 자료 배포 미리보기 */}
              <div className="distribution-preview-section">
                <div className="distribution-meeting-title-section" style={{textAlign: 'center', marginBottom: '20px'}}>
                  <h2 className="distribution-meeting-title" style={{margin: '0 0 8px 0', fontSize: '24px', fontWeight: 'bold'}}>{formData.meetingName}</h2>
                  <div 
                    className="distribution-meeting-title-underline" 
                    style={{
                      width: '100%',
                      height: '1px',
                      backgroundColor: '#d3d3d3',
                      margin: '0 auto'
                    }}
                  ></div>
                </div>
                
                <div className="distribution-meeting-details" style={{textAlign: 'left', marginLeft: '20px', marginBottom: '30px'}}>
                  <div className="distribution-detail-item" style={{display: 'flex', alignItems: 'flex-start', marginBottom: '8px'}}>
                    <span className="distribution-bullet-point" style={{color: '#000000', marginRight: '8px', marginTop: '2px'}}>•</span>
                    <span className="distribution-detail-text">
                      일시: {formData.meetingDate} {formData.meetingTime}
                      {formData.duration && ` (${formData.duration}분)`}
                    </span>
                  </div>
                  <div className="distribution-detail-item" style={{display: 'flex', alignItems: 'flex-start', marginBottom: '8px'}}>
                    <span className="distribution-bullet-point" style={{color: '#000000', marginRight: '8px', marginTop: '2px'}}>•</span>
                    <span className="distribution-detail-text">회의 장소: {formData.location}</span>
                  </div>
                  <div className="distribution-detail-item" style={{display: 'flex', alignItems: 'flex-start', marginBottom: '8px'}}>
                    <span className="distribution-bullet-point" style={{color: '#000000', marginRight: '8px', marginTop: '2px'}}>•</span>
                    <span className="distribution-detail-text">
                      참석자: {formData.attendeeNames || '미정'}
                    </span>
                  </div>
                  {(formData.webexUrl || formData.webexMeetingKey) && (
                    <div className="distribution-detail-item" style={{display: 'flex', alignItems: 'flex-start', marginBottom: '8px'}}>
                      <span className="distribution-bullet-point" style={{color: '#000000', marginRight: '8px', marginTop: '2px'}}>•</span>
                      <span className="distribution-detail-text">
                        Webex 정보: {formData.webexUrl && `${formData.webexUrl}`}
                        {formData.webexMeetingKey && ` (미팅 키: ${formData.webexMeetingKey})`}
                        {formData.webexPassword && ` (패스워드: ${formData.webexPassword})`}
                      </span>
                    </div>
                  )}
                </div>

                {/* 안건 테이블 */}
                <div className="distribution-agenda-table-section" style={{marginBottom: '30px'}}>
                  <table className="distribution-agenda-table" style={{width: '100%', borderCollapse: 'collapse', border: '1px solid #e0e0e0'}}>
                    <thead>
                      <tr style={{backgroundColor: '#f5f5f5'}}>
                        <th style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center', fontWeight: 'bold'}}>유형</th>
                        <th style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center', fontWeight: 'bold'}}>안건</th>
                        <th style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center', fontWeight: 'bold'}}>시간</th>
                        <th style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center', fontWeight: 'bold'}}>조직</th>
                        <th style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center', fontWeight: 'bold'}}>배포 자료</th>
                      </tr>
                    </thead>
                    <tbody>
                      {agendas.map((agenda, index) => {
                        // 현재 안건까지의 누적 시간 계산
                        let currentTime = formData.meetingTime;
                        for (let i = 0; i < index; i++) {
                          currentTime = calculateEndTime(currentTime, agendas[i].duration);
                        }
                        const startTime = currentTime;
                        const endTime = calculateEndTime(startTime, agenda.duration);
                        
                        return (
                          <tr key={agenda.id}>
                            <td style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center'}}>{agenda.type}</td>
                            <td style={{padding: '12px', border: '1px solid #e0e0e0'}}>{agenda.title}</td>
                            <td style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center'}}>
                              {formData.meetingTime && agenda.duration ? 
                                `${startTime} ~ ${endTime}` : 
                                '--:-- ~ --:--'
                              }
                            </td>
                            <td style={{padding: '12px', border: '1px solid #e0e0e0', textAlign: 'center'}}>{agenda.presenterDepartment}</td>
                            <td style={{padding: '12px', border: '1px solid #e0e0e0'}}>
                              <div style={{display: 'flex', flexDirection: 'column', gap: '4px'}}>
                                {/* 자료 링크 표시 */}
                                {agenda.links && agenda.links.length > 0 && (
                                  <div>
                                    {agenda.links.map((link, linkIndex) => (
                                      <div key={linkIndex} style={{fontSize: '12px', color: '#0066cc', textDecoration: 'underline', cursor: 'pointer', marginBottom: '2px'}} onClick={() => window.open(link, '_blank')}>
                                        🔗 {link.length > 30 ? `${link.substring(0, 30)}...` : link}
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {/* 첨부 파일 표시 */}
                                {agenda.files && agenda.files.length > 0 && (
                                  <div>
                                    {agenda.files.map((file, fileIndex) => (
                                      <div key={fileIndex} style={{fontSize: '12px', color: '#666', marginBottom: '2px'}}>
                                        📎 {file.name}
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {/* 자료가 없는 경우 */}
                                {(!agenda.links || agenda.links.length === 0) && (!agenda.files || agenda.files.length === 0) && (
                                  <span style={{fontSize: '12px', color: '#999'}}>없음</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 메일 작성 섹션 */}
              <div className="distribution-email-section" style={{padding: '20px', border: '1px solid #e0e0e0', borderRadius: '8px', backgroundColor: '#f9f9f9'}}>
                <div className="distribution-form-group" style={{marginBottom: '20px'}}>
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333'}}>수신자</label>
                  
                  {/* 수신자 정보 표시 */}
                  {distributionData.recipients && (
                    <div className="recipient-info-display" style={{marginBottom: '12px'}}>
                      {distributionData.recipients.split(',').map((recipient, index) => (
                        <div key={index} className="recipient-item" style={{display: 'inline-flex', alignItems: 'center', backgroundColor: '#f8f9fa', border: '1px solid #e9ecef', borderRadius: '16px', padding: '4px 8px', margin: '2px 4px', fontSize: '12px'}}>
                          <span className="recipient-email" style={{color: '#495057', marginRight: '6px'}}>{recipient.trim()}</span>
                          <button
                            type="button"
                            className="remove-recipient-btn"
                            onClick={() => handleRemoveDistributionRecipient(recipient.trim())}
                            title="수신자 제거"
                            style={{background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontSize: '12px', padding: '0', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="distribution-recipient-inputs" style={{display: 'flex', gap: '12px', alignItems: 'flex-start', flexWrap: 'wrap'}}>
                    <input
                      type="email"
                      value={tempRecipient}
                      onChange={(e) => setTempRecipient(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && tempRecipient.trim()) {
                          e.preventDefault();
                          // 엔터 키를 누르면 수신자 목록에 추가하고 입력 필드를 비움
                          const newRecipients = distributionData.recipients 
                            ? `${distributionData.recipients}, ${tempRecipient.trim()}`
                            : tempRecipient.trim();
                          setDistributionData(prev => ({ ...prev, recipients: newRecipients }));
                          setTempRecipient('');
                        }
                      }}
                      placeholder="이메일 주소를 입력하고 Enter를 누르세요"
                      style={{flex: 1, minWidth: '200px', padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px'}}
                    />
                    <button 
                      type="button" 
                      className="add-recipient-btn"
                      onClick={() => {
                        if (tempRecipient.trim()) {
                          const newRecipients = distributionData.recipients 
                            ? `${distributionData.recipients}, ${tempRecipient.trim()}`
                            : tempRecipient.trim();
                          setDistributionData(prev => ({ ...prev, recipients: newRecipients }));
                          setTempRecipient('');
                        }
                      }}
                      disabled={!tempRecipient.trim()}
                      style={{padding: '8px 12px', backgroundColor: 'white', color: '#007bff', border: '1px solid #007bff', borderRadius: '4px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', minWidth: '40px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}
                    >
                      +
                    </button>
                    <button 
                      type="button" 
                      className="distribution-address-book-btn"
                      onClick={() => setShowDistributionAddressBook(true)}
                      style={{padding: '8px 12px', backgroundColor: '#D3D3D3', color: '#333', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: '0'}}
                    >
                      📋 주소록
                    </button>
                  </div>
                </div>

                <div className="distribution-form-group" style={{marginBottom: '20px'}}>
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333'}}>메일 제목</label>
                  <input
                    type="text"
                    value={distributionData.subject}
                    onChange={(e) => setDistributionData(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="메일 제목을 입력하세요"
                    className="distribution-input"
                    style={{width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px'}}
                  />
                </div>

                <div className="distribution-form-group">
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333'}}>메일 내용</label>
                  <textarea
                    value={distributionData.content}
                    onChange={(e) => setDistributionData(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="메일 내용을 입력하세요"
                    rows={6}
                    className="distribution-textarea"
                    style={{width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', resize: 'vertical'}}
                  />
                </div>
              </div>
            </div>

            <div className="distribution-modal-footer" style={{padding: '20px 30px', borderTop: '1px solid #e0e0e0', display: 'flex', justifyContent: 'flex-end'}}>
              <button 
                className="distribution-confirm-btn" 
                onClick={() => {
                  if (!distributionData.recipients.trim()) {
                    alert('수신자 이메일을 입력해주세요.');
                    return;
                  }
                  if (!distributionData.subject.trim()) {
                    alert('메일 제목을 입력해주세요.');
                    return;
                  }
                  alert('회의 자료가 배포되었습니다.');
                  setShowDistributionModal(false);
                }}
                style={{padding: '10px 20px', backgroundColor: 'white', color: '#333', border: '1px solid #d3d3d3', borderRadius: '6px', cursor: 'pointer', fontSize: '14px'}}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 해야할 일 진행사항 배포 모달 */}
      {showFollowUpDistributionModal && (
        <div className="follow-up-distribution-modal-overlay" onClick={handleFollowUpDistributionClose}>
          <div className="follow-up-distribution-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="follow-up-distribution-modal-header">
              <h3>해야할 일 진행사항 배포</h3>
              <button className="follow-up-distribution-modal-close" onClick={handleFollowUpDistributionClose}>✕</button>
            </div>
            
            <div className="follow-up-distribution-modal-body">
              {/* 테이블 제목 */}
              <div className="follow-up-table-title-section">
                <h2 className="follow-up-table-title">{formData.meetingName || '회의'} F-up</h2>
              </div>

              {/* 메일 작성 섹션 */}
              <div className="follow-up-email-section">
                <div className="follow-up-form-group">
                  <label>수신자</label>
                  <div className="follow-up-recipient-inputs">
                    <input
                      type="email"
                      value={tempRecipient}
                      onChange={(e) => setTempRecipient(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && tempRecipient.trim()) {
                          e.preventDefault();
                          handleAddRecipient();
                        }
                      }}
                      placeholder="이메일 주소를 입력하고 Enter를 누르거나 + 버튼을 클릭하세요"
                      className="follow-up-input"
                    />
                    <button 
                      type="button" 
                      className="add-recipient-btn"
                      onClick={handleAddRecipient}
                      disabled={!tempRecipient.trim()}
                    >
                      +
                    </button>
                    <button 
                      type="button" 
                      className="follow-up-address-book-btn"
                      onClick={() => alert('주소록에서 수신자를 선택할 수 있습니다.')}
                    >
                      📋 주소록
                    </button>
                  </div>
                  
                  {/* 추가된 수신자 목록 */}
                  {followUpDistributionData.recipients.length > 0 && (
                    <div className="recipients-list">
                      <h5>수신자 목록:</h5>
                      <div className="recipients-tags">
                        {followUpDistributionData.recipients.map((recipient, index) => (
                          <div key={index} className="recipient-tag">
                            <span className="recipient-email">{recipient}</span>
                            <button 
                              type="button" 
                              className="remove-recipient-btn"
                              onClick={() => handleRemoveRecipient(index)}
                              title="수신자 제거"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="follow-up-form-group">
                  <label>메일 제목</label>
                  <input
                    type="text"
                    value={followUpDistributionData.emailSubject}
                    onChange={(e) => handleFollowUpDistributionDataChange('emailSubject', e.target.value)}
                    placeholder="메일 제목을 입력하세요"
                    className="follow-up-input"
                  />
                </div>

                <div className="follow-up-form-group">
                  <label>메일 내용</label>
                  <textarea
                    value={followUpDistributionData.emailContent}
                    onChange={(e) => handleFollowUpDistributionDataChange('emailContent', e.target.value)}
                    placeholder="메일 내용을 입력하세요"
                    rows={6}
                    className="follow-up-textarea"
                  />
                </div>
              </div>

              {/* 해야할 일 진행사항 테이블 미리보기 */}
              <div className="follow-up-preview-section">
                <h4>해야할 일 진행사항 (총 {followUpDistributionData.followUpItems.length}개)</h4>
                <div className="follow-up-preview-table-container">
                  <table className="follow-up-preview-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>구분</th>
                        <th>지시 사항</th>
                        <th>F/up현황</th>
                        <th>등록일</th>
                        <th>완료 예정일</th>
                        <th>담당자</th>
                        <th>신호등</th>
                      </tr>
                    </thead>
                    <tbody>
                      {followUpDistributionData.followUpItems.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td>{item.agendaName}</td>
                          <td>{item.instruction}</td>
                          <td>{item.followUpStatus}</td>
                          <td>{item.registration}</td>
                          <td>{item.schedule}</td>
                          <td>{item.assignee}</td>
                          <td>
                            <div className={`traffic-light ${item.trafficLight}`}>
                              <span className="traffic-light-icon">
                                {item.trafficLight === 'red' ? '🔴' : item.trafficLight === 'yellow' ? '🟡' : '🟢'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 첨부 파일 정보 섹션 제거됨 */}
            </div>

            <div className="follow-up-distribution-modal-footer">
              <button 
                className="follow-up-distribution-send-btn" 
                onClick={handleFollowUpDistributionSend}
              >
                보내기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 음성인식 모달 */}
      {showVoiceRecognitionModal && (
        <VoiceRecognitionModal
          isOpen={showVoiceRecognitionModal}
          onClose={handleVoiceRecognitionModalClose}
          meetingName={formData.meetingName}
          agendas={agendas.map(agenda => ({
            id: agenda.id,
            title: agenda.title,
            duration: agenda.duration,
            presenter: agenda.presenter
          }))}
        />
      )}

      {/* 가져오기 모달 */}
      {showImportModal && (
        <div className="modal-overlay">
                      <div className="import-modal">
              <div className="modal-header">
                <h3>회의정보 가져오기</h3>
                <button className="close-button" onClick={handleImportClose}>✕</button>
              </div>
            
            <div className="modal-content">
              <div className="meeting-selection-section">
                <h4>1. 가져올 회의 선택</h4>
                <div className="meeting-list">
                  {existingMeetings.map((meeting) => (
                    <div 
                      key={meeting.id}
                      className={`meeting-item ${selectedMeetingForImport?.id === meeting.id ? 'selected' : ''}`}
                      onClick={() => handleSelectMeetingForImport(meeting)}
                    >
                      <div className="meeting-info">
                        <div className="meeting-name">{meeting.name}</div>
                        <div className="meeting-details">
                          <span className="meeting-date">{meeting.date}</span>
                          <span className="meeting-time">{meeting.time}</span>
                          <span className="meeting-location">{meeting.location}</span>
                        </div>
                      </div>
                      <div className="meeting-organizer">
                        작성자: {meeting.organizer?.name || '미정'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedMeetingForImport && (
                <div className="import-options-section">
                  <h4>2. 가져올 항목 선택</h4>
                  <div className="import-options">
                    <div className="option-group">
                      <h5>기본 정보</h5>
                      <label className="option-item">
                        <input
                          type="checkbox"
                          checked={importOptions.meetingName}
                          onChange={(e) => handleImportOptionChange('meetingName', e.target.checked)}
                        />
                        <span>회의명</span>
                      </label>
                      <label className="option-item">
                        <input
                          type="checkbox"
                          checked={importOptions.location}
                          onChange={(e) => handleImportOptionChange('location', e.target.checked)}
                        />
                        <span>회의 장소</span>
                      </label>
                      <label className="option-item">
                        <input
                          type="checkbox"
                          checked={importOptions.organizer}
                          onChange={(e) => handleImportOptionChange('organizer', e.target.checked)}
                        />
                        <span>작성자</span>
                      </label>
                      <label className="option-item">
                        <input
                          type="checkbox"
                          checked={importOptions.attendees}
                          onChange={(e) => handleImportOptionChange('attendees', e.target.checked)}
                        />
                        <span>참석자</span>
                      </label>

                    </div>

                    <div className="option-group">
                      <h5>회의체 정보</h5>
                      <label className="option-item">
                        <input
                          type="checkbox"
                          checked={importOptions.meetingHost}
                          onChange={(e) => handleImportOptionChange('meetingHost', e.target.checked)}
                        />
                        <span>회의체 주관</span>
                      </label>
                      <label className="option-item">
                        <input
                          type="checkbox"
                          checked={importOptions.meetingCategory}
                          onChange={(e) => handleImportOptionChange('meetingCategory', e.target.checked)}
                        />
                        <span>회의체 분류</span>
                      </label>
                    </div>




                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button 
                className="cancel-btn" 
                onClick={handleImportClose}
              >
                취소
              </button>
              <button 
                className="import-confirm-btn" 
                onClick={handleImportData}
                disabled={!selectedMeetingForImport}
              >
                가져오기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 회의 자료 배포용 주소록 모달 */}
      {showDistributionAddressBook && (
        <div className="distribution-address-book-overlay" style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1001}} onClick={() => setShowDistributionAddressBook(false)}>
          <div className="distribution-address-book-modal" style={{backgroundColor: 'white', borderRadius: '12px', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'}} onClick={(e) => e.stopPropagation()}>
            <div className="distribution-address-book-header" style={{padding: '20px 30px', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h3 style={{margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#333'}}>주소록에서 수신자 선택</h3>
              <button className="distribution-address-book-close" style={{background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#666'}} onClick={() => setShowDistributionAddressBook(false)}>✕</button>
            </div>
            
            <div className="distribution-address-book-body" style={{padding: '30px'}}>
              <div className="distribution-contact-list">
                {sampleDistributionContacts.map((contact) => (
                  <div 
                    key={contact.id}
                    className={`distribution-contact-item ${selectedDistributionContacts.has(contact.id) ? 'selected' : ''}`}
                    onClick={() => {
                      const newSelected = new Set(selectedDistributionContacts);
                      if (newSelected.has(contact.id)) {
                        newSelected.delete(contact.id);
                      } else {
                        newSelected.add(contact.id);
                      }
                      setSelectedDistributionContacts(newSelected);
                    }}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      marginBottom: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      backgroundColor: selectedDistributionContacts.has(contact.id) ? '#f8f9fa' : 'white',
                      borderColor: selectedDistributionContacts.has(contact.id) ? '#007bff' : '#e0e0e0'
                    }}
                  >
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div>
                        <div style={{fontWeight: 'bold', color: '#333', marginBottom: '4px'}}>{contact.name}</div>
                        <div style={{fontSize: '14px', color: '#666'}}>{contact.email}</div>
                        <div style={{fontSize: '12px', color: '#999'}}>{contact.department}</div>
                      </div>
                      <div style={{color: selectedDistributionContacts.has(contact.id) ? '#007bff' : '#ccc', fontSize: '20px'}}>
                        {selectedDistributionContacts.has(contact.id) ? '✓' : '○'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="distribution-address-book-actions" style={{padding: '20px 30px', borderTop: '1px solid #e0e0e0', display: 'flex', justifyContent: 'flex-end', gap: '12px'}}>
              <button 
                className="cancel-btn" 
                onClick={() => setShowDistributionAddressBook(false)}
                style={{padding: '8px 16px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '14px'}}
              >
                취소
              </button>
              <button 
                className="add-selected-btn" 
                onClick={handleAddRecipientFromAddressBook}
                disabled={selectedDistributionContacts.size === 0}
                style={{padding: '8px 16px', backgroundColor: selectedDistributionContacts.size === 0 ? '#ccc' : '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: selectedDistributionContacts.size === 0 ? 'not-allowed' : 'pointer', fontSize: '14px'}}
              >
                선택한 수신자 추가 ({selectedDistributionContacts.size}명)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MeetingRegistrationPage;

export {};
