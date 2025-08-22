import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import Header from './components/Header';
import ActionButtons from './components/ActionButtons';
import MeetingTable from './components/MeetingTable';
import MeetingRegistrationPage, { MeetingInfo } from './components/MeetingRegistrationPage';
import MeetingRecordingModal from './components/MeetingRecordingModal';
import EmailDistributionModal, { EmailData } from './components/EmailDistributionModal';
import { Meeting } from './types/Meeting';
import { meetings as initialMeetings } from './data/meetings';
// 백엔드 API 연동 제거 - 로컬 스토리지만 사용
import './App.css';

const App: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]); // 빈 배열로 시작
  const [filteredMeetings, setFilteredMeetings] = useState<Meeting[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailMeeting, setEmailMeeting] = useState<Meeting | null>(null);
  const [webexConnecting, setWebexConnecting] = useState<string | null>(null); // WebEx 연결 중인 회의 ID
  const [currentPage, setCurrentPage] = useState<'main' | 'meeting-form'>('main');
  const [isFirstTime, setIsFirstTime] = useState<boolean>(false);
  
  // 회의록 생성 관련 상태
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const [recordingMeeting, setRecordingMeeting] = useState<Meeting | null>(null);
  const [originalMeetingData, setOriginalMeetingData] = useState<any>(null);
  
  // 수정사항 추적을 위한 상태
  const [meetingModifications, setMeetingModifications] = useState<{[meetingId: string]: {
    hasModifications: boolean;
    modifiedFields: string[];
    originalData: any;
    lastModifiedAt: Date;
  }}>({});

  // 로컬 스토리지에서 회의 데이터 로드
  const loadMeetingsFromLocalStorage = () => {
    try {
      const savedMeetings = localStorage.getItem('maestro_ai_meetings');
      if (savedMeetings) {
        const parsedMeetings = JSON.parse(savedMeetings);
        setMeetings(parsedMeetings);
        console.log('로컬 스토리지에서 로드된 회의:', parsedMeetings);
      } else {
        // 저장된 데이터가 없으면 빈 배열로 시작
        setMeetings([]);
        
        // 처음 사용하는 경우 초기 데이터 제안
        const hasUsedBefore = localStorage.getItem('maestro_ai_has_used');
        if (!hasUsedBefore) {
          setIsFirstTime(true);
        }
      }
    } catch (error) {
      console.error('로컬 스토리지에서 회의 데이터 로드 실패:', error);
      setMeetings([]);
      
      // 처음 사용하는 경우 초기 데이터 제안
      const hasUsedBefore = localStorage.getItem('maestro_ai_has_used');
      if (!hasUsedBefore) {
        setIsFirstTime(true);
      }
    }
  };

  // 초기 데이터 로드
  useEffect(() => {
    loadMeetingsFromLocalStorage();
  }, []);

  // 회의 데이터 확인
  useEffect(() => {
    if (meetings.length > 0) {
      console.log('현재 회의 목록:', meetings.map((m, index) => ({
        index,
        id: m.id,
        name: m.name,
        idType: typeof m.id
      })));
    }
  }, [meetings]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredMeetings(meetings);
    } else {
      const filtered = meetings.filter(meeting => 
        meeting.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        meeting.organizer.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredMeetings(filtered);
    }
  }, [searchQuery, meetings]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleNewMeeting = () => {
    setEditingMeeting(null); // 새 회의 등록 모드
    setCurrentPage('meeting-form');
  };

  const handlePageClose = () => {
    setCurrentPage('main');
    setEditingMeeting(null); // 편집 상태 초기화
  };

  // 초기 데이터 로드
  const loadInitialData = () => {
    try {
      // initialMeetings를 로컬 스토리지에 저장
      localStorage.setItem('maestro_ai_meetings', JSON.stringify(initialMeetings));
      
      // 저장된 데이터를 다시 로드
      loadMeetingsFromLocalStorage();
      
      localStorage.setItem('maestro_ai_has_used', 'true');
      setIsFirstTime(false);
      
      console.log('초기 데이터 로드 완료');
    } catch (error) {
      console.error('초기 데이터 로드 실패:', error);
      // 실패 시에도 기본 데이터 설정
      setMeetings(initialMeetings);
      localStorage.setItem('maestro_ai_has_used', 'true');
      setIsFirstTime(false);
    }
  };

  // 초기 데이터 건너뛰기
  const skipInitialData = () => {
    localStorage.setItem('maestro_ai_has_used', 'true');
    setIsFirstTime(false);
  };

  const handleMeetingEdit = (meeting: Meeting) => {
    // 편집 전 원본 데이터 저장 - 모든 정보를 포함
    const originalData = {
      title: meeting.name,
      date: meeting.date,
      time: meeting.time,
      location: meeting.location,
      organizer: meeting.organizer,
      attendees: meeting.attendees,
      agendaItems: meeting.agendaItems || [],
      participants: meeting.attendees,
      webexUrl: meeting.webexUrl,
      webexInfo: meeting.webexInfo,
      minutesContent: meeting.minutesContent,
      minutesFile: meeting.minutesFile,
      minutesStatus: meeting.minutesStatus,
      meetingHost: meeting.meetingHost || '',
      meetingCategory: meeting.meetingCategory || '',
      hasModifications: meeting.hasModifications,
      modifiedFields: meeting.modifiedFields || [],
      lastModifiedAt: meeting.lastModifiedAt,
      originalData: meeting.originalData
    };
    
    // 수정사항 추적 상태에 원본 데이터 저장
    setMeetingModifications(prev => ({
      ...prev,
      [meeting.id]: {
        hasModifications: meeting.hasModifications || false,
        modifiedFields: meeting.modifiedFields || [],
        originalData,
        lastModifiedAt: meeting.lastModifiedAt || new Date()
      }
    }));
    
    setEditingMeeting(meeting); // 편집할 회의 설정
    setCurrentPage('meeting-form');
    
    console.log('회의 편집 시작:', {
      meetingId: meeting.id,
      meetingName: meeting.name,
      originalData,
      hasModifications: meeting.hasModifications,
      modifiedFields: meeting.modifiedFields
    });
  };



  const handlePageSave = (meetingData: any) => {
    try {
      // 백엔드로 전송할 데이터 형식
      const backendMeetingData = {
        title: meetingData.meetingName,
        date: meetingData.meetingDate,
        startTime: meetingData.meetingTime,
        endTime: meetingData.endTime,
        location: meetingData.location || '장소 미정',
        organizer: meetingData.organizer?.name || meetingData.attendeeNames || '작성자 미정',
        attendees: meetingData.attendeeNames && meetingData.attendeeNames.trim() ? 
          meetingData.attendeeNames.split(',').map((name: string) => ({
            name: name.trim(),
            email: `${name.trim()}@company.com`,
            department: '일반'
          }))
          : [],
        webexInfo: meetingData.webexUrl && meetingData.webexUrl.trim() !== '' ? {
          url: meetingData.webexUrl,
          meetingKey: meetingData.webexMeetingKey || '',
          meetingPassword: meetingData.webexPassword || ''
        } : undefined,
        status: 'scheduled',
        agendas: meetingData.agendas || [],
        meetingHost: meetingData.meetingHost || '',
        meetingCategory: meetingData.meetingCategory || ''
      };

      let savedMeeting;
      
      if (editingMeeting) {
        // 편집 모드: 로컬 상태에서 회의 업데이트
        savedMeeting = { id: editingMeeting.id, ...backendMeetingData };
        console.log('회의 수정 완료:', savedMeeting);
        
        // 수정사항 감지 및 추적
        const originalData = meetingModifications[editingMeeting.id]?.originalData;
        let modifiedFields: string[] = [];
        let hasModifications = false;
        
        if (originalData) {
          // 제목 비교
          if (originalData.title !== meetingData.meetingName) {
            modifiedFields.push('제목');
          }
          
          // 일시 비교
          if (originalData.date !== meetingData.meetingDate || 
              originalData.time !== `${meetingData.meetingTime}~${meetingData.endTime}`) {
            modifiedFields.push('일시');
          }
          
          // 장소 비교
          if (originalData.location !== meetingData.location) {
            modifiedFields.push('장소');
          }
          
          // 작성자 비교
          if (originalData.organizer?.name !== (meetingData.organizer?.name || meetingData.attendeeNames)) {
            modifiedFields.push('작성자');
          }
          
          // 참석자 비교
          const newAttendees = meetingData.attendeeNames && meetingData.attendeeNames.trim() ? 
            meetingData.attendeeNames.split(',').map((name: string) => name.trim()).filter((name: string) => name && name.trim()) : [];
          if (JSON.stringify(originalData.attendees) !== JSON.stringify(newAttendees)) {
            modifiedFields.push('참석자');
          }
          
          // 안건 비교
          if (JSON.stringify(originalData.agendaItems) !== JSON.stringify(meetingData.agendas || [])) {
            modifiedFields.push('안건');
          }
          
          // 회의체 주관 비교
          if (originalData.meetingHost !== meetingData.meetingHost) {
            modifiedFields.push('회의체 주관');
          }
          
          // 회의체 분류 비교
          if (originalData.meetingCategory !== meetingData.meetingCategory) {
            modifiedFields.push('회의체 분류');
          }
          
          hasModifications = modifiedFields.length > 0;
        }
        
        // 수정사항 추적 상태 업데이트
        setMeetingModifications(prev => ({
          ...prev,
          [editingMeeting.id]: {
            hasModifications,
            modifiedFields,
            originalData: originalData || {},
            lastModifiedAt: new Date()
          }
        }));
        
        // 편집된 회의 데이터를 즉시 로컬 상태에 반영
        // 기존 정보를 모두 유지하면서 새로운 정보로 업데이트
        // 특히 안건 데이터는 기존 데이터를 우선적으로 유지
        const updatedMeeting = {
          ...editingMeeting, // 기존 정보 모두 유지
          // 새로운 정보로 업데이트
          name: meetingData.meetingName,
          date: meetingData.meetingDate,
          time: `${meetingData.meetingTime}~${meetingData.endTime}`,
          startDateTime: new Date(`${meetingData.meetingDate}T${meetingData.meetingTime}:00`),
          endDateTime: new Date(`${meetingData.meetingDate}T${meetingData.endTime}:00`),
          location: meetingData.location,
          organizer: {
            name: meetingData.organizer?.name || meetingData.attendeeNames || '작성자 미정',
            title: '작성자'
          },
          attendees: meetingData.attendeeNames && meetingData.attendeeNames.trim() ? 
            meetingData.attendeeNames.split(',').map((name: string) => name.trim()).filter((name: string) => name && name.trim()) : [],
          totalAttendees: meetingData.attendeeNames && meetingData.attendeeNames.trim() ? 
            meetingData.attendeeNames.split(',').map((name: string) => name.trim()).filter((name: string) => name && name.trim()).length + 1 : 1,
          webexUrl: meetingData.webexUrl,
          webexInfo: meetingData.webexUrl && meetingData.webexUrl.trim() !== '' ? {
            url: meetingData.webexUrl,
            meetingKey: meetingData.webexMeetingKey || '',
            meetingPassword: meetingData.webexPassword || ''
          } : undefined,
          // 안건 데이터는 기존 데이터를 우선적으로 유지하고, 새로운 데이터가 있으면 병합
          agendaItems: (() => {
            const existingAgendas = editingMeeting.agendaItems || [];
            const newAgendas = meetingData.agendas || [];
            
            // 기존 안건이 있고 새로운 안건이 없는 경우 기존 안건 유지
            if (existingAgendas.length > 0 && newAgendas.length === 0) {
              console.log('기존 안건 데이터 유지:', existingAgendas);
              return existingAgendas;
            }
            
            // 새로운 안건이 있는 경우 새로운 안건 사용
            if (newAgendas.length > 0) {
              console.log('새로운 안건 데이터 사용:', newAgendas);
              return newAgendas.map((agenda: any) => ({
                id: agenda.id,
                type: agenda.type,
                title: agenda.title,
                duration: agenda.duration,
                presenter: agenda.presenter,
                presenterDepartment: agenda.presenterDepartment,
                content: agenda.content,
                files: agenda.files || [],
                links: agenda.links || [],
                minutes: agenda.minutes || '',
                isMinutesEditing: agenda.isMinutesEditing || false,
                isMinutesCollapsed: agenda.isMinutesCollapsed || false
              }));
            }
            
            // 둘 다 없는 경우 빈 배열
            return [];
          })(),
          // 회의체 정보 추가
          meetingHost: meetingData.meetingHost || '',
          meetingCategory: meetingData.meetingCategory || '',
          // 수정사항 추적 정보 업데이트
          hasModifications,
          modifiedFields,
          lastModifiedAt: new Date(),
          originalData: originalData || editingMeeting.originalData || {}
        };
        
        setMeetings(prev => prev.map(m => 
          m.id === editingMeeting.id ? updatedMeeting : m
        ));
        
        // 로컬 스토리지에 업데이트된 데이터 저장
        const updatedMeetings = meetings.map(m => 
          m.id === editingMeeting.id ? updatedMeeting : m
        );
        localStorage.setItem('maestro_ai_meetings', JSON.stringify(updatedMeetings));
        
        console.log('회의 수정사항 감지:', {
          hasModifications,
          modifiedFields,
          meetingId: editingMeeting.id
        });
        
        // 수정사항이 있으면 사용자에게 알림
        if (hasModifications) {
          window.alert(`회의 정보가 수정되었습니다.\n\n수정된 항목: ${modifiedFields.join(', ')}\n\n회의록 생성 탭에서 수정된 내용이 반영된 회의록을 생성할 수 있습니다.`);
        }
      } else {
        // 새 회의 등록 모드: 로컬 상태에서 회의 생성
        const newId = String(Date.now()); // 간단한 ID 생성
        savedMeeting = { id: newId, ...backendMeetingData };
        console.log('회의 생성 완료:', savedMeeting);
        
        // 새로 생성된 회의를 로컬 상태에 추가
        const newMeeting: Meeting = {
          id: newId,
          name: meetingData.meetingName,
          date: meetingData.meetingDate,
          time: `${meetingData.meetingTime}~${meetingData.endTime}`,
          startDateTime: new Date(`${meetingData.meetingDate}T${meetingData.meetingTime}:00`),
          endDateTime: new Date(`${meetingData.meetingDate}T${meetingData.endTime}:00`),
          location: meetingData.location,
          organizer: {
            name: meetingData.organizer?.name || meetingData.attendeeNames || '작성자 미정',
            title: '작성자'
          },
          attendees: meetingData.attendeeNames && meetingData.attendeeNames.trim() ? 
            meetingData.attendeeNames.split(',').map((name: string) => name.trim()).filter((name: string) => name && name.trim()) : [],
          totalAttendees: meetingData.attendeeNames && meetingData.attendeeNames.trim() ? 
            meetingData.attendeeNames.split(',').map((name: string) => name.trim()).filter((name: string) => name && name.trim()).length + 1 : 1,
          webexUrl: meetingData.webexUrl,
          webexInfo: meetingData.webexUrl && meetingData.webexUrl.trim() !== '' ? {
            url: meetingData.webexUrl,
            meetingKey: meetingData.webexMeetingKey || '',
            meetingPassword: meetingData.webexPassword || ''
          } : undefined,
          status: 'scheduled',
          minutesStatus: 'write',
          meetingHost: meetingData.meetingHost || '',
          meetingCategory: meetingData.meetingCategory || '',
          agendaItems: meetingData.agendas ? meetingData.agendas.map((agenda: any) => ({
            id: agenda.id,
            type: agenda.type,
            title: agenda.title,
            duration: agenda.duration,
            presenter: agenda.presenter,
            presenterDepartment: agenda.presenterDepartment,
            content: agenda.content,
            files: agenda.files || [],
            links: agenda.links || [],
            minutes: agenda.minutes || '',
            isMinutesEditing: agenda.isMinutesEditing || false,
            isMinutesCollapsed: agenda.isMinutesCollapsed || false
          })) : []
        };
        
        setMeetings(prev => [...prev, newMeeting]);
        
        // 로컬 스토리지에 업데이트된 데이터 저장
        const updatedMeetings = [...meetings, newMeeting];
        localStorage.setItem('maestro_ai_meetings', JSON.stringify(updatedMeetings));
      }

      // 로컬 스토리지에 최신 데이터 저장
      const currentMeetings = meetings;
      localStorage.setItem('maestro_ai_meetings', JSON.stringify(currentMeetings));
      
      // 저장 후 페이지를 자동으로 닫지 않음 - 사용자가 명시적으로 닫기 버튼을 클릭할 때만 닫힘
      // handlePageClose(); // 이 줄을 주석 처리하여 자동 닫기 방지
      
      return savedMeeting;
      
    } catch (error) {
      console.error('회의 저장 실패:', error);
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
      window.alert(`회의 저장 중 오류가 발생했습니다: ${errorMessage}`);
      throw error; // 에러를 다시 던져서 호출자에게 전달
    }
  };

  const handleWebexJoin = (meeting: Meeting) => {
    if (meeting.webexUrl) {
      try {
        // 연결 상태 설정
        setWebexConnecting(meeting.id);
        
        // WebEx URL 유효성 검사 및 정규화
        let webexUrl = meeting.webexUrl.trim();
        
        // URL이 http:// 또는 https://로 시작하지 않으면 https:// 추가
        if (!webexUrl.startsWith('http://') && !webexUrl.startsWith('https://')) {
          webexUrl = 'https://' + webexUrl;
        }
        
        // WebEx URL 패턴 검증
        const webexPatterns = [
          /webex\.com/i,
          /meet\.webex\.com/i,
          /teams\.webex\.com/i,
          /webex\.teams\.com/i
        ];
        
        const isValidWebexUrl = webexPatterns.some(pattern => pattern.test(webexUrl));
        
        if (!isValidWebexUrl) {
          console.warn('WebEx URL 형식이 아닙니다:', webexUrl);
          // 경고하지만 연결 시도
        }
        
        // 새 창에서 WebEx 연결
        const newWindow = window.open(webexUrl, '_blank', 'noopener,noreferrer');
        
        if (newWindow) {
          // 연결 성공 로그
          console.log('WebEx 연결 시도:', {
            meeting: meeting.name,
            url: webexUrl,
            timestamp: new Date().toISOString()
          });
          
          // 연결 상태 확인 (선택적)
          setTimeout(() => {
            if (newWindow.closed) {
              console.log('WebEx 창이 닫혔습니다.');
            }
            // 연결 상태 초기화
            setWebexConnecting(null);
          }, 5000);
          
        } else {
          // 팝업 차단된 경우
          window.alert('팝업이 차단되었습니다. 브라우저 설정에서 팝업을 허용해주세요.');
          
          // 대안: 현재 창에서 열기
          const useCurrentWindow = window.confirm('팝업이 차단되었습니다. 현재 창에서 WebEx를 열시겠습니까?');
          if (useCurrentWindow) {
            window.location.href = webexUrl;
          }
          
          // 연결 상태 초기화
          setWebexConnecting(null);
        }
        
      } catch (error) {
        console.error('WebEx 연결 오류:', error);
        const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
        window.alert(`WebEx 연결 중 오류가 발생했습니다: ${errorMessage}`);
        
        // 연결 상태 초기화
        setWebexConnecting(null);
      }
    } else {
      // WebEx URL이 없는 경우
      const addWebexUrl = window.confirm(
        `${meeting.name} 회의에 WebEx 링크가 없습니다.\n\n회의 정보를 편집하여 WebEx 링크를 추가하시겠습니까?`
      );
      
      if (addWebexUrl) {
        // 회의 편집 모달 열기
        handleMeetingEdit(meeting);
      }
    }
  };

  // 사용하지 않는 상태 변수 제거
  // 사용하지 않는 상태 변수 제거

  const handleMinutesAction = (meeting: Meeting) => {
    if (meeting.minutesStatus === 'write') {
      // 회의록 생성 모달 열기
      handleOpenRecordingModal(meeting);
    } else {
      window.alert(`${meeting.name} 회의록 보기 기능이 구현됩니다.`);
    }
  };

  const handleMinutesFileClick = (meeting: Meeting) => {
    if (meeting.minutesFile) {
      // 회의록 내용을 다시 PDF로 생성하여 다운로드
      const doc = new jsPDF();
      
      // 한글 폰트 설정
      doc.setFont('helvetica');
      doc.setFontSize(16);
      
      // 제목
      doc.text('Meeting Minutes', 105, 20, { align: 'center' });
      
      // 회의 기본 정보
      doc.setFontSize(12);
      const meetingTitle = `Meeting Title: ${meeting.name}`;
      const meetingDate = `Date: ${meeting.date} ${meeting.time}`;
      const meetingLocation = `Location: ${meeting.location}`;
      const meetingAttendees = `Attendees: ${meeting.attendees.join(', ')}`;
      
      doc.text(meetingTitle, 20, 40);
      doc.text(meetingDate, 20, 50);
      doc.text(meetingLocation, 20, 60);
      doc.text(meetingAttendees, 20, 70);
      
      // 회의록 내용이 있으면 추가
      if (meeting.minutesContent) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('회의록 상세 내용', 20, 90);
        
        // 회의록 내용을 파싱하여 테이블 형식으로 표시
        const minutesLines = meeting.minutesContent.split('\n');
        let yPosition = 110;
        
        minutesLines.forEach((line, index) => {
          if (line.trim()) {
            const lines = doc.splitTextToSize(line, 170);
            
            if (yPosition + lines.length * 5 > 280) {
              doc.addPage();
              yPosition = 20;
            }
            
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.text(lines, 20, yPosition);
            yPosition += lines.length * 5 + 5;
          }
        });
      }
      
      // PDF 다운로드
      doc.save(meeting.minutesFile);
      
      console.log('회의록 파일 다운로드:', meeting.minutesFile);
    }
  };

  // 이메일 배포 핸들러
  const handleEmailDistribute = (meeting: Meeting) => {
    setEmailMeeting(meeting);
    setIsEmailModalOpen(true);
  };

  const handleEmailModalClose = () => {
    setIsEmailModalOpen(false);
    setEmailMeeting(null);
  };

  // 회의록 생성 모달 열기
  const handleOpenRecordingModal = (meeting: Meeting) => {
    setRecordingMeeting(meeting);
    
    // 원본 데이터를 더 정확하게 설정
    const originalData = {
      title: meeting.name,
      date: meeting.date,
      time: meeting.time,
      location: meeting.location,
      organizer: meeting.organizer,
      attendees: meeting.attendees,
      agendaItems: meeting.agendaItems || [],
      participants: meeting.attendees, // 참석자 정보도 포함
      meetingHost: meeting.meetingHost || '',
      meetingCategory: meeting.meetingCategory || ''
    };
    
    setOriginalMeetingData(originalData);
    setIsRecordingModalOpen(true);
    
    console.log('회의록 생성 모달 열기:', {
      meeting: meeting.name,
      originalData,
      hasModifications: false
    });
  };

  // 회의록 생성 모달 닫기
  const handleCloseRecordingModal = () => {
    setIsRecordingModalOpen(false);
    setRecordingMeeting(null);
    setOriginalMeetingData(null);
  };

  // 수정사항 변경 감지 처리
  const handleModificationsChange = (hasModifications: boolean, modifiedFields: string[]) => {
    console.log('수정사항 변경 감지:', { hasModifications, modifiedFields });
    
    // 현재 회의의 수정사항 상태 업데이트
    if (recordingMeeting) {
      setMeetings(prev => prev.map(m => 
        m.id === recordingMeeting.id 
          ? { 
              ...m, 
              hasModifications, 
              modifiedFields,
              lastModifiedAt: hasModifications ? new Date() : undefined
            }
          : m
      ));
    }
  };

  // 회의록 생성 완료 처리
  const handleGenerateMinutes = (minutesData: any) => {
    console.log('생성된 회의록:', minutesData);
    
    // 회의록 데이터를 회의 정보에 저장
    if (recordingMeeting) {
      const updatedMeeting = {
        ...recordingMeeting,
        minutesContent: JSON.stringify(minutesData),
        minutesStatus: 'view' as const,
        minutesFile: `${recordingMeeting.name}_회의록_${new Date().toISOString().split('T')[0]}.pdf`, // 회의록 파일명 생성
        // 수정사항 추적 정보 업데이트
        hasModifications: false, // 회의록 생성 후 수정사항 초기화
        lastModifiedAt: new Date(),
        modifiedFields: [],
        originalData: originalMeetingData
      };
      
      // 로컬 상태 업데이트
      setMeetings(prev => prev.map(m => 
        m.id === recordingMeeting.id ? updatedMeeting : m
      ));
      
      // 로컬 스토리지에 저장
      const updatedMeetings = meetings.map(m => 
        m.id === recordingMeeting.id ? updatedMeeting : m
      );
      localStorage.setItem('maestro_ai_meetings', JSON.stringify(updatedMeetings));
      
      // 회의록 생성 모달 닫기
      handleCloseRecordingModal();
      
      // 성공 메시지 표시
      window.alert(`${recordingMeeting.name} 회의록이 성공적으로 생성되었습니다.\n\n수정된 항목: ${minutesData.modifiedFields?.join(', ') || '없음'}`);
    }
  };

  const handleSendEmail = (meeting: Meeting, emailData: EmailData) => {
    // 실제 이메일 발송 로직은 서버 API를 통해 구현해야 합니다
    console.log('이메일 발송:', {
      meeting: meeting.name,
      recipients: emailData.recipients,
      subject: emailData.subject,
      message: emailData.message,
      includeMinutes: emailData.includeMinutes,
      includeAttachments: emailData.includeAttachments,
      minutesFile: emailData.minutesFile,
      minutesContent: emailData.minutesContent,
      additionalFiles: emailData.additionalFiles
    });

    // 회의록 파일 첨부 처리
    let attachmentInfo = '';
    if (emailData.includeMinutes && emailData.minutesFile) {
      attachmentInfo = `\n첨부파일: ${emailData.minutesFile.name}`;
    } else if (emailData.includeMinutes && emailData.minutesContent) {
      attachmentInfo = '\n첨부파일: 회의록 내용이 포함되었습니다.';
    }

    // 추가 파일 첨부 처리
    if (emailData.additionalFiles && emailData.additionalFiles.length > 0) {
      const fileNames = emailData.additionalFiles.map(file => file.name).join(', ');
      attachmentInfo += `\n추가 첨부파일: ${fileNames}`;
    }

    // 이메일 배포 완료 상태로 업데이트
    setMeetings(prev => prev.map(m => 
      m.id === meeting.id 
        ? { ...m, emailDistributed: true }
        : m
    ));

    // 성공 메시지 표시
    window.alert(`${meeting.name} 회의록이 성공적으로 이메일로 발송되었습니다.\n\n수신자: ${emailData.recipients.join(', ')}\n제목: ${emailData.subject}${attachmentInfo}`);
  };

  // 회의록 내보내기 처리
  const handleExportMinutes = (meetingInfo: MeetingInfo, minutesContent: string, fileName: string) => {
    // 회의명과 일정으로 해당 회의를 찾아서 회의록 파일명을 추가하고 상태를 'view'로 변경
    setMeetings(prev => prev.map(meeting => {
      // 회의명과 날짜가 일치하는 회의 찾기
      const meetingDateMatches = meeting.date === meetingInfo.meetingDate;
      const meetingNameMatches = meeting.name === meetingInfo.meetingName;
      
      if (meetingNameMatches && meetingDateMatches) {
        return { 
          ...meeting, 
          minutesStatus: 'view' as const, 
          minutesContent, 
          minutesFile: fileName 
        };
      }
      return meeting;
    }));
    
    console.log('회의록 파일 등록:', {
      회의명: meetingInfo.meetingName,
      일정: `${meetingInfo.meetingDate} ${meetingInfo.meetingTime}`,
      파일명: fileName
    });
  };

  // 개별 회의 삭제 기능
  const handleIndividualDelete = (meeting: Meeting) => {
    const confirmDelete = window.confirm(
      `"${meeting.name}" 회의를 삭제하시겠습니까?\n\n이 작업은 되돌릴 수 없습니다.`
    );
    
    if (confirmDelete) {
      try {
        // 로컬 상태에서 회의 제거
        const updatedMeetings = meetings.filter(m => m.id !== meeting.id);
        setMeetings(updatedMeetings);
        
        // 로컬 스토리지에 업데이트된 데이터 저장
        localStorage.setItem('maestro_ai_meetings', JSON.stringify(updatedMeetings));
        
        // 성공 메시지는 콘솔에만 기록 (사용자에게는 표시하지 않음)
        console.log('회의 삭제 완료:', {
          meetingId: meeting.id,
          meetingName: meeting.name,
          timestamp: new Date().toISOString()
        });
        
      } catch (error) {
        console.error('회의 삭제 실패:', error);
        const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
        window.alert(`회의 삭제 중 오류가 발생했습니다: ${errorMessage}`);
      }
    }
  };

  // 현재 페이지에 따라 다른 컴포넌트 렌더링
  if (currentPage === 'meeting-form') {
    return (
      <MeetingRegistrationPage
        onClose={handlePageClose}
        onSave={handlePageSave}
        editingMeeting={editingMeeting}
        onExportMinutes={handleExportMinutes}
        existingMeetings={meetings}
      />
    );
  }

  return (
    <div className="app">
      <Header 
        currentView={currentPage === 'main' ? 'table' : 'registration'}
        onBackToTable={() => setCurrentPage('main')}
      />
      <ActionButtons 
        totalMeetings={meetings.length}
        onNewMeeting={handleNewMeeting}
        onSearch={handleSearch}
      />
      <MeetingTable 
        meetings={filteredMeetings}
        onWebexJoin={handleWebexJoin}
        onMinutesAction={handleMinutesAction}
        onMeetingEdit={handleMeetingEdit}
        onMinutesFileClick={handleMinutesFileClick}
        onEmailDistribute={handleEmailDistribute}
        onOpenRecordingModal={handleOpenRecordingModal}
        onDelete={handleIndividualDelete}
        webexConnecting={webexConnecting}
      />

      {isRecordingModalOpen && recordingMeeting && (
        <MeetingRecordingModal
          meeting={recordingMeeting}
          onClose={handleCloseRecordingModal}
          onComplete={(meetingId, minutesData) => {
            console.log('회의록 완료:', meetingId, minutesData);
            handleCloseRecordingModal();
          }}
        />
      )}
      {isEmailModalOpen && emailMeeting && (
        <EmailDistributionModal
          meeting={emailMeeting}
          onClose={handleEmailModalClose}
          onComplete={(meetingId) => {
            console.log('이메일 배포 완료:', meetingId);
            
            // 배포 완료 상태로 회의 정보 업데이트
            setMeetings(prev => prev.map(m => 
              m.id === meetingId 
                ? { ...m, emailDistributed: true }
                : m
            ));
            
            // 로컬 스토리지에 업데이트된 데이터 저장
            const updatedMeetings = meetings.map(m => 
              m.id === meetingId 
                ? { ...m, emailDistributed: true }
                : m
            );
            localStorage.setItem('maestro_ai_meetings', JSON.stringify(updatedMeetings));
            
            handleEmailModalClose();
          }}
        />
      )}

      {/* 초기 데이터 제안 모달 */}
      {isFirstTime && (
        <div className="modal-overlay">
          <div className="modal-container initial-data-modal">
            <div className="modal-header">
              <h3 className="modal-title">샘플 데이터 로드</h3>
            </div>
            <div className="modal-body">
              <p>처음 사용하시는군요! 샘플 회의 데이터를 로드하여 시스템을 체험해보시겠습니까?</p>
              <div className="sample-data-preview">
                <h4>샘플 회의 목록:</h4>
                <ul>
                  <li>연간 목표 설정 워크숍</li>
                  <li>보안 정책 업데이트 회의</li>
                  <li>AI 프로젝트 킥오프</li>
                  <li>분기별 실적 리뷰</li>
                </ul>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={skipInitialData}>
                건너뛰기
              </button>
              <button 
                className="btn btn-primary" 
                onClick={async (event) => {
                  try {
                    const button = event.target as HTMLButtonElement;
                    if (button) {
                      button.disabled = true;
                      button.textContent = '로딩 중...';
                    }
                    await loadInitialData();
                  } catch (error) {
                    console.error('초기 데이터 로드 실패:', error);
                    if (event.target) {
                      const button = event.target as HTMLButtonElement;
                      button.disabled = false;
                      button.textContent = '샘플 데이터 로드';
                    }
                  }
                }}
              >
                샘플 데이터 로드
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App; 