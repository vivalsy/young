import React, { useState, useEffect } from 'react';
import CalendarPicker from './CalendarPicker';
import TimePicker from './TimePicker';
import MeetingRecordingModal from './MeetingRecordingModal';
import VoiceRecognitionModal from './VoiceRecognitionModal';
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
}

interface MinutesTableItem {
  id: string;
  agendaTitle: string;
  discussion: string;
  type: 'Comment' | '지시 사항';
  department: string;
  isEditing: boolean;
}

const MeetingRegistrationPage: React.FC<MeetingRegistrationPageProps> = ({
  onClose,
  onSave,
  editingMeeting,
  onExportMinutes
}) => {
  const [activeTab, setActiveTab] = useState('registration');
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
    description: ''
  });

  // 참석자 입력을 위한 임시 상태
  const [tempAttendee, setTempAttendee] = useState('');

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

  // 저장 버튼 클릭 핸들러
  const handleSaveClick = () => {
    if (!validateForm()) {
      alert('필수 입력 항목을 모두 입력해주세요.\n\n필수 항목:\n- 회의명\n- 회의 일정 (날짜, 시작시간, 소요시간)\n- 회의 장소\n- 작성자');
      return;
    }
    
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
          duration: agenda?.duration || '10',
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
        onSave(meetingData);
        setIsSaved(true);
        
        // 편집 모드인지 새 회의 등록인지에 따라 다른 메시지 표시
        const message = editingMeeting ? '회의가 성공적으로 수정되었습니다.' : '회의가 성공적으로 등록되었습니다.';
        alert(message);
      } else {
        // 로컬 스토리지에 저장 (임시)
        localStorage.setItem('savedMeeting', JSON.stringify(meetingData));
        setIsSaved(true);
        alert('회의 정보가 성공적으로 저장되었습니다.');
      }
      
    } catch (error) {
      console.error('저장 실패:', error);
      alert('회의 저장에 실패했습니다.');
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
          description: '' // description 필드는 Meeting 타입에 없으므로 빈 문자열로 설정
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
              duration: agenda?.duration?.toString() || '10',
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
            setActiveTab('record');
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
          description: ''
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
  };

  // 참석자 추가 함수
  const handleAddAttendee = () => {
    if (tempAttendee.trim()) {
      const newAttendeeNames = formData.attendeeNames 
        ? `${formData.attendeeNames}, ${tempAttendee.trim()}`
        : tempAttendee.trim();
      handleInputChange('attendeeNames', newAttendeeNames);
      setTempAttendee('');
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleRemoveAttendee = (email: string) => {
    setFormData(prev => ({
      ...prev,
      attendees: prev.attendees.filter(attendee => attendee !== email)
    }));
  };

  // 작성자 주소록 선택
  const handleOrganizerSelect = () => {
    // 주소록에서 작성자 선택 시뮬레이션
    const sampleOrganizers = ['김철수', '이영희', '박지성', '최민수', '정수진'];
    const selectedOrganizer = prompt('주소록에서 작성자를 선택하세요:\n\n' + sampleOrganizers.join('\n'));
    
    if (selectedOrganizer && sampleOrganizers.includes(selectedOrganizer)) {
      handleInputChange('organizer', selectedOrganizer);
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

      // 로컬 서버에 저장
      await saveAgendaToLocalServer(newAgenda, false);

      // 로컬 상태 업데이트
      setAgendas(prev => [...prev, newAgenda]);
      
      console.log('안건이 성공적으로 저장되었습니다.');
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
      throw error;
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

      // 모든 안건을 local 서버에 저장
      const savePromises = agendas.map(agenda => 
        saveAgendaToLocalServer(agenda, false)
      );

      await Promise.all(savePromises);
      
      setIsAgendaSaved(true);
      alert('모든 안건이 성공적으로 저장되었습니다.');
    } catch (error) {
      console.error('안건 저장 실패:', error);
      alert('안건 저장에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setIsSavingAgendas(false);
    }
  };

  // 새로운 안건 저장 함수
  const handleSaveNewAgenda = async () => {
    // 필수 필드 검증
    const errors = {
      type: !newAgendaData.type.trim(),
      title: !newAgendaData.title.trim(),
      duration: !newAgendaData.duration.trim(),
      presenter: !newAgendaData.presenter.trim(),
      presenterDepartment: !newAgendaData.presenterDepartment.trim()
    };
    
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

        // 로컬 서버에 저장
        await saveAgendaToLocalServer(updatedAgenda, true);

        // 로컬 상태 업데이트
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
        
        alert('안건이 성공적으로 수정되었습니다.');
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
        
        // 로컬 서버에 저장
        await saveAgendaToLocalServer(newAgenda, false);
        
        // 안건 목록에 추가
        setAgendas(prev => [...prev, newAgenda]);
        
        // 다음 안건을 위한 시작시간 계산
        const nextStartTime = calculateNextAgendaStartTime();
        
        // 입력 폼 초기화 (다음 안건 시작시간 설정)
        handleClearNewAgenda(nextStartTime);
        
        // 안건이 변경되었으므로 저장 상태 초기화
        setIsAgendaSaved(false);
        
        alert('안건이 성공적으로 추가되었습니다.');
      }
    } catch (error) {
      console.error('안건 저장 실패:', error);
      alert('안건 저장에 실패했습니다. 다시 시도해주세요.');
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
    // 회의록 생성 버튼을 항상 활성화하기 위해 항상 true 반환
    return true;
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
      
      // 2. AI 분석 결과의 액션 아이템 추가
      const aiAnalysis = aiAnalysisResults[agenda.id];
      if (aiAnalysis && aiAnalysis.actionItems && aiAnalysis.actionItems.length > 0) {
        combinedDiscussion += `🎯 AI 분석 - 액션 아이템:\n`;
        aiAnalysis.actionItems.forEach((item, index) => {
          combinedDiscussion += `${index + 1}. ${item}\n`;
        });
        combinedDiscussion += '\n';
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

    // 기존 텍스트 형태 회의록도 생성
    let minutesContent = `# ${formData.meetingName} 회의록\n\n`;
    minutesContent += `**일시:** ${formData.meetingDate} ${formData.meetingTime}\n`;
    minutesContent += `**장소:** ${formData.location}\n`;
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
        // 음성인식 데이터를 분석용 텍스트로 변환
        const analysisSource = voiceRecognitionData
          .map((script: any) => `${script.speaker}: ${script.content}`)
          .join('\n');
        const dataType = '음성인식 기록';
        console.log(`🤖 ${agenda.title} - 음성인식 데이터 기반 AI 분석 시작 (${voiceRecognitionData.length}개 발언)`);
        
        // AI 분석 시뮬레이션 (음성인식 데이터 전용)
        const analysisResult: AIAnalysisResult = {
          summary: `${agenda.title}에 대한 ${dataType} 기반 AI 분석 결과입니다. 총 ${voiceRecognitionData.length}개의 발언을 분석하여 핵심 내용을 요약했습니다. 주요 참석자들의 의견과 논의 사항을 종합하여 결정된 사항들과 후속 조치사항을 정리했습니다. 실시간 음성인식을 통해 수집된 정확한 발언 내용을 바탕으로 분석했습니다.`,
          keyPoints: [
            `총 ${voiceRecognitionData.length}개 발언 분석 완료`,
            `참석자 ${voiceRecognitionData.reduce((speakers: string[], script: any) => {
              if (!speakers.includes(script.speaker)) {
                speakers.push(script.speaker);
              }
              return speakers;
            }, []).length}명의 의견 수렴`,
            '실시간 음성인식 기반 정확한 내용 파악',
            '핵심 논의사항 및 결정사항 도출'
          ],
          actionItems: [
            '음성인식 기록 기반 상세 회의록 작성',
            '참석자별 발언 내용 검토',
            '결정사항 이행 계획 수립',
            '후속 회의 일정 조율'
          ],
          sentiment: 'positive'
        };
        
        results[agenda.id] = analysisResult;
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

  const getDayOfWeek = (dateString: string) => {
    const date = new Date(dateString);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return days[date.getDay()];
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
          onClick={() => setActiveTab('registration')}
          data-tab="registration"
        >
          회의등록
        </button>
        <button 
          className={`tab-button ${activeTab === 'agenda' ? 'active' : ''}`}
          onClick={() => setActiveTab('agenda')}
          data-tab="agenda"
        >
          회의 안건 {editingMeeting && editingMeeting.agendaItems && Array.isArray(editingMeeting.agendaItems) && editingMeeting.agendaItems.length > 0 && (
            <span className="agenda-count">({editingMeeting.agendaItems.length})</span>
          )}
        </button>
        <button 
          className={`tab-button ${activeTab === 'record' ? 'active' : ''}`}
          onClick={() => setActiveTab('record')}
          data-tab="record"
        >
          회의록
        </button>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="page-content">
        {activeTab === 'registration' && (
          <div className="registration-content">
            {/* 기본 정보 */}
            <div className="form-section">
              
              {/* 회의명, 회의 장소, 작성자 */}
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
                    <span className="attendee-info-value">{formData.attendeeNames}</span>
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
                className={`save-btn ${isFormValid() ? 'valid' : ''}`} 
                onClick={handleSaveClick}
              >
                저장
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
                            <button onClick={() => handleEditAgenda(agenda)}>수정</button>
                            <button 
                              className={`delete-btn ${deletingAgendaIds.has(agenda.id) ? 'loading' : ''}`}
                              onClick={() => handleDeleteAgenda(agenda.id)}
                              disabled={deletingAgendaIds.has(agenda.id)}
                            >
                              {deletingAgendaIds.has(agenda.id) ? '삭제 중...' : '삭제'}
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

        {activeTab === 'record' && (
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
                              <h4 className="section-title">음성인식 원문</h4>
                              <div className="transcript-content">
                                {transcript || '음성인식 데이터가 없습니다.'}
                              </div>
                            </div>
                            
                            <div className="ai-section">
                              <h4 className="section-title">핵심 요약</h4>
                              <p className="section-content">{analysis.summary}</p>
                            </div>
                            
                            <div className="ai-section">
                              <h4 className="section-title">주요 포인트</h4>
                              <ul className="section-list">
                                {analysis.keyPoints.map((point, idx) => (
                                  <li key={idx}>{point}</li>
                                ))}
                              </ul>
                            </div>
                            
                            <div className="ai-section">
                              <h4 className="section-title">액션 아이템</h4>
                              <ul className="section-list">
                                {analysis.actionItems.map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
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
                                  onChange={(e) => handleTableItemUpdate(item.id, 'type', e.target.value as 'Comment' | '지시 사항')}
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
                  <div className="distribution-recipient-inputs" style={{display: 'flex', gap: '10px'}}>
                    <input
                      type="email"
                      value={distributionData.recipients}
                      onChange={(e) => setDistributionData(prev => ({ ...prev, recipients: e.target.value }))}
                      placeholder="이메일 주소를 입력하세요 (예: user1@example.com, user2@example.com)"
                      className="distribution-input"
                      style={{flex: 1, padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px'}}
                    />
                    <button 
                      type="button" 
                      className="distribution-address-book-btn"
                      onClick={() => alert('주소록에서 수신자를 선택할 수 있습니다.')}
                      style={{padding: '8px 12px', backgroundColor: '#f5f5f5', color: '#333', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', fontSize: '14px'}}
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
    </div>
  );
};

export default MeetingRegistrationPage;
