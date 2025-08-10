import React, { useState } from 'react';
import { Meeting } from '../types/Meeting';
import './MeetingRecordingModal.css';

interface BaseMeetingRecordingModalProps {
  onClose: () => void;
}

interface MeetingBasedProps extends BaseMeetingRecordingModalProps {
  meeting: Meeting;
  onComplete: (meetingId: string, minutesData: any) => void;
}

interface FormBasedProps extends BaseMeetingRecordingModalProps {
  meetingName: string;
  agendaItems: Array<{
    id: string;
    type: string;
    title: string;
    duration: string;
    presenter: string;
    presenterDepartment: string;
    content: string;
    files: any[];
    links?: string[];
    minutes?: string;
    isMinutesEditing?: boolean;
    isMinutesCollapsed?: boolean;
  }>;
}

type MeetingRecordingModalProps = MeetingBasedProps | FormBasedProps;

const MeetingRecordingModal: React.FC<MeetingRecordingModalProps> = (props) => {
  const [minutesContent, setMinutesContent] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const isMeetingBased = 'meeting' in props;

  const handleStartRecording = () => {
    setIsRecording(true);
    // 실제 녹음 로직은 여기에 구현
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    // 실제 녹음 중지 로직은 여기에 구현
  };

  const handleSaveMinutes = () => {
    if (isMeetingBased) {
      const minutesData = {
        meetingId: props.meeting.id,
        content: minutesContent,
        timestamp: new Date().toISOString()
      };
      props.onComplete(props.meeting.id, minutesData);
    } else {
      // 회의록 저장 로직 (FormBased)
      console.log('회의록 저장:', minutesContent);
    }
    props.onClose();
  };

  const getMeetingInfo = () => {
    if (isMeetingBased) {
      return {
        name: props.meeting.name,
        date: props.meeting.date,
        time: props.meeting.time,
        location: props.meeting.location
      };
    } else {
      return {
        name: props.meetingName,
        date: '',
        time: '',
        location: ''
      };
    }
  };

  const meetingInfo = getMeetingInfo();

  return (
    <div className="recording-modal-overlay">
      <div className="recording-modal">
        <div className="recording-modal-header">
          <h2>회의 녹음 - {meetingInfo.name}</h2>
          <button className="close-button" onClick={props.onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="recording-modal-content">
          <div className="meeting-info">
            <p><strong>회의명:</strong> {meetingInfo.name}</p>
            {isMeetingBased && (
              <>
                <p><strong>일시:</strong> {meetingInfo.date} {meetingInfo.time}</p>
                <p><strong>장소:</strong> {meetingInfo.location}</p>
              </>
            )}
            {!isMeetingBased && (
              <p><strong>안건 수:</strong> {props.agendaItems.length}개</p>
            )}
          </div>

          <div className="recording-controls">
            <button 
              className={`record-button ${isRecording ? 'recording' : ''}`}
              onClick={isRecording ? handleStopRecording : handleStartRecording}
            >
              {isRecording ? '녹음 중지' : '녹음 시작'}
            </button>
          </div>

          <div className="minutes-input">
            <label>회의록 내용</label>
            <textarea
              value={minutesContent}
              onChange={(e) => setMinutesContent(e.target.value)}
              placeholder="회의 내용을 입력하세요..."
              rows={10}
            />
          </div>

          <div className="modal-actions">
            <button className="save-button" onClick={handleSaveMinutes}>
              회의록 저장
            </button>
            <button className="cancel-button" onClick={props.onClose}>
              취소
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MeetingRecordingModal; 