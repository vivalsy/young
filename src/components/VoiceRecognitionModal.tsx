import React, { useState, useEffect, useRef } from 'react';
import './VoiceRecognitionModal.css';

interface VoiceRecognitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  meetingName: string;
  agendas: Array<{
    id: string;
    title: string;
    duration: string;
    presenter: string;
  }>;
}

interface VoiceRecognitionState {
  isRecording: boolean;
  isPaused: boolean;
  transcript: string;
  logs: string[];
  startTime: Date | null;
  currentAgendaId: string | null;
}

const VoiceRecognitionModal: React.FC<VoiceRecognitionModalProps> = ({
  isOpen,
  onClose,
  meetingName,
  agendas
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [recognitionStates, setRecognitionStates] = useState<Record<string, VoiceRecognitionState>>({});
  const [collapsedAgendas, setCollapsedAgendas] = useState<Record<string, boolean>>({});
  
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (isOpen) {
      initializeRecognitionStates();
      loadSavedTranscripts();
    }
  }, [isOpen, agendas]);

  // 저장된 음성 인식 결과 불러오기
  const loadSavedTranscripts = () => {
    try {
      const savedData = localStorage.getItem(`voiceRecognition_${meetingName}`);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        setRecognitionStates(prev => ({
          ...prev,
          ...parsedData
        }));
      }
    } catch (error) {
      console.error('저장된 데이터를 불러오는 중 오류가 발생했습니다:', error);
    }
  };

  // 음성 인식 결과 자동 저장
  const saveTranscripts = (newStates: Record<string, VoiceRecognitionState>) => {
    try {
      localStorage.setItem(`voiceRecognition_${meetingName}`, JSON.stringify(newStates));
    } catch (error) {
      console.error('데이터를 저장하는 중 오류가 발생했습니다:', error);
    }
  };

  const initializeRecognitionStates = () => {
    const states: Record<string, VoiceRecognitionState> = {};
    agendas.forEach(agenda => {
      states[agenda.id] = {
        isRecording: false,
        isPaused: false,
        transcript: '',
        logs: [],
        startTime: null,
        currentAgendaId: null
      };
    });
    setRecognitionStates(states);
  };

  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const handleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const toggleAgendaCollapse = (agendaId: string) => {
    setCollapsedAgendas(prev => ({
      ...prev,
      [agendaId]: !prev[agendaId]
    }));
  };

  const startRecording = async (agendaId: string) => {
    // 다른 안건이 녹음 중인지 확인
    const isOtherRecording = Object.values(recognitionStates).some(
      state => state.isRecording && state.currentAgendaId !== agendaId
    );
    
    if (isOtherRecording) {
      alert('다른 안건이 녹음 중입니다. 먼저 중지해주세요.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        // 여기서 오디오 데이터를 처리할 수 있습니다
      };

      mediaRecorderRef.current.start();
      
      setRecognitionStates(prev => {
        const newStates = {
          ...prev,
          [agendaId]: {
            ...prev[agendaId],
            isRecording: true,
            isPaused: false,
            startTime: new Date(),
            currentAgendaId: agendaId
          }
        };
        // 자동 저장
        saveTranscripts(newStates);
        return newStates;
      });

      // 음성 인식 시작 (Web Speech API 사용)
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'ko-KR';

        recognitionRef.current.onresult = (event: any) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          if (finalTranscript) {
            setRecognitionStates(prev => {
              const newStates = {
                ...prev,
                [agendaId]: {
                  ...prev[agendaId],
                  transcript: prev[agendaId].transcript + finalTranscript,
                  logs: [...prev[agendaId].logs, `[${new Date().toLocaleTimeString()}] ${finalTranscript}`]
                }
              };
              // 자동 저장
              saveTranscripts(newStates);
              return newStates;
            });
          }
        };

        recognitionRef.current.start();
      }

    } catch (error) {
      console.error('마이크 접근 권한이 필요합니다:', error);
      alert('마이크 접근 권한이 필요합니다.');
    }
  };

  const pauseRecording = (agendaId: string) => {
    if (mediaRecorderRef.current && recognitionRef.current) {
      mediaRecorderRef.current.pause();
      recognitionRef.current.stop();
      
      setRecognitionStates(prev => {
        const newStates = {
          ...prev,
          [agendaId]: {
            ...prev[agendaId],
            isPaused: true
          }
        };
        // 자동 저장
        saveTranscripts(newStates);
        return newStates;
      });
    }
  };

  const stopRecording = (agendaId: string) => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    // 스트림 정리
    if (mediaRecorderRef.current && mediaRecorderRef.current.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }

    setRecognitionStates(prev => {
      const newStates = {
        ...prev,
        [agendaId]: {
          ...prev[agendaId],
          isRecording: false,
          isPaused: false,
          currentAgendaId: null
        }
      };
      // 자동 저장
      saveTranscripts(newStates);
      return newStates;
    });
  };

  const resumeRecording = (agendaId: string) => {
    if (mediaRecorderRef.current && recognitionRef.current) {
      mediaRecorderRef.current.resume();
      recognitionRef.current.start();
      
      setRecognitionStates(prev => {
        const newStates = {
          ...prev,
          [agendaId]: {
            ...prev[agendaId],
            isPaused: false
          }
        };
        // 자동 저장
        saveTranscripts(newStates);
        return newStates;
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`voice-recognition-modal-overlay ${isMinimized ? 'minimized' : ''} ${isFullscreen ? 'fullscreen' : ''}`}>
      <div className="voice-recognition-modal-content">
        {/* 모달 헤더 */}
        <div className="voice-recognition-modal-header">
          <h3 className="voice-recognition-modal-title">
            실시간 회의 기록 - {meetingName}
          </h3>
          <div className="voice-recognition-modal-controls">
            <button 
              className="control-btn minimize-btn"
              onClick={handleMinimize}
              title="숨기기"
            >
              <div className="minimize-icon"></div>
            </button>
            <button 
              className="control-btn fullscreen-btn"
              onClick={handleFullscreen}
              title={isFullscreen ? "이전 크기로 복원" : "전체화면"}
            >
              <div className={`fullscreen-icon ${isFullscreen ? 'restore' : ''}`}></div>
            </button>
            <button 
              className="control-btn close-btn"
              onClick={onClose}
              title="닫기"
            >
              <div className="close-icon"></div>
            </button>
          </div>
        </div>

        {/* 모달 본문 */}
        <div className="voice-recognition-modal-body">
          <div className="script-title">
            회의 내용 스크립트
          </div>
          
          {/* 안건별 음성인식 섹션 */}
          <div className="agenda-voice-sections">
            {agendas.map((agenda) => {
              const state = recognitionStates[agenda.id] || {
                isRecording: false,
                isPaused: false,
                transcript: '',
                logs: [],
                startTime: null,
                currentAgendaId: null
              };
              
              const isCollapsed = collapsedAgendas[agenda.id];
              
              return (
                <div key={agenda.id} className="agenda-voice-section">
                  <div className="agenda-voice-header">
                    <div className="agenda-info">
                      <span className="agenda-title">{agenda.title}</span>
                    </div>
                    
                    <div className="agenda-controls">
                      {!state.isRecording ? (
                        <button
                          className="control-btn start-btn"
                          onClick={() => startRecording(agenda.id)}
                          disabled={Object.values(recognitionStates).some(s => s.isRecording)}
                        >
                          시작
                        </button>
                      ) : state.isPaused ? (
                        <>
                          <button
                            className="control-btn resume-btn"
                            onClick={() => resumeRecording(agenda.id)}
                          >
                            재개
                          </button>
                          <button
                            className="control-btn stop-btn"
                            onClick={() => stopRecording(agenda.id)}
                          >
                            정지
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="control-btn pause-btn"
                            onClick={() => pauseRecording(agenda.id)}
                          >
                            일시정지
                          </button>
                          <button
                            className="control-btn stop-btn"
                            onClick={() => stopRecording(agenda.id)}
                          >
                            정지
                          </button>
                        </>
                      )}
                      
                      <button
                        className="control-btn collapse-btn"
                        onClick={() => toggleAgendaCollapse(agenda.id)}
                        title={isCollapsed ? "펼치기" : "접기"}
                      >
                        <span>{isCollapsed ? '▼' : '▲'}</span>
                      </button>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className="agenda-voice-content">
                      {/* 실시간 음성 인식 카드 */}
                      <div className="voice-recognition-card">
                        <div className="recording-status">
                          {state.isRecording && (
                            <div className="recording-indicator">
                              <span className="recording-dot"></span>
                              녹음 중...
                            </div>
                          )}
                          {state.isPaused && (
                            <div className="paused-indicator">
                              일시정지됨
                            </div>
                          )}
                        </div>
                        <div className="transcript-display">
                          {state.transcript || '음성 인식 결과가 여기에 표시됩니다.'}
                        </div>
                      </div>


                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceRecognitionModal;
