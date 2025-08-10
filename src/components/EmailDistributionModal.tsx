import React, { useState, useEffect } from 'react';
import { Meeting } from '../types/Meeting';
import './EmailDistributionModal.css';

interface EmailDistributionModalProps {
  meeting: Meeting;
  onClose: () => void;
  onComplete: (meetingId: string) => void;
}

export interface EmailData {
  recipients: string[];
  subject: string;
  message: string;
  includeMinutes: boolean;
  includeAttachments: boolean;
  minutesFile?: File | null;
  minutesContent?: string;
  additionalFiles: File[];
}

// 주소록 인터페이스
interface Contact {
  id: string;
  name: string;
  email: string;
  department?: string;
}

// 샘플 주소록 데이터
const sampleContacts: Contact[] = [
  { id: '1', name: '김철수', email: 'kim@company.com', department: '개발팀' },
  { id: '2', name: '이영희', email: 'lee@company.com', department: '디자인팀' },
  { id: '3', name: '박민수', email: 'park@company.com', department: '기획팀' },
  { id: '4', name: '정수진', email: 'jung@company.com', department: '마케팅팀' },
  { id: '5', name: '최동현', email: 'choi@company.com', department: '영업팀' },
  { id: '6', name: '한미영', email: 'han@company.com', department: '인사팀' },
  { id: '7', name: '윤태호', email: 'yoon@company.com', department: '재무팀' },
  { id: '8', name: '송지은', email: 'song@company.com', department: '고객지원팀' },
];

const EmailDistributionModal: React.FC<EmailDistributionModalProps> = ({
  meeting,
  onClose,
  onComplete
}) => {
  const [emailData, setEmailData] = useState<EmailData>({
    recipients: [],
    subject: `[회의록] ${meeting?.name || ''}`,
    message: '',
    includeMinutes: true,
    includeAttachments: false,
    minutesFile: null,
    minutesContent: '',
    additionalFiles: []
  });

  const [recipientInput, setRecipientInput] = useState('');
  const [showAddressBook, setShowAddressBook] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // 모달이 열릴 때마다 이메일 제목을 자동으로 설정하고 회의록 파일 정보를 가져옴
  useEffect(() => {
    if (meeting) {
      setEmailData(prev => ({
        ...prev,
        subject: `[회의록] ${meeting.name}`,
        minutesContent: meeting.minutesContent || '',
        minutesFile: meeting.minutesFile ? new File([meeting.minutesContent || ''], meeting.minutesFile, { type: 'text/plain' }) : null
      }));
    }
  }, [meeting]);

  const handleAddRecipient = () => {
    if (recipientInput.trim() && !emailData.recipients.includes(recipientInput.trim())) {
      setEmailData(prev => ({
        ...prev,
        recipients: [...prev.recipients, recipientInput.trim()]
      }));
      setRecipientInput('');
    }
  };

  const handleRemoveRecipient = (email: string) => {
    setEmailData(prev => ({
      ...prev,
      recipients: prev.recipients.filter(r => r !== email)
    }));
  };

  // 주소록에서 수신자 추가
  const handleAddFromAddressBook = () => {
    const selectedEmails = sampleContacts
      .filter(contact => selectedContacts.has(contact.id))
      .map(contact => contact.email);
    
    const newRecipients = selectedEmails.filter(email => !emailData.recipients.includes(email));
    
    if (newRecipients.length > 0) {
      setEmailData(prev => ({
        ...prev,
        recipients: [...prev.recipients, ...newRecipients]
      }));
    }
    
    setShowAddressBook(false);
    setSelectedContacts(new Set());
    setSearchTerm('');
  };

  // 주소록에서 연락처 선택/해제
  const handleToggleContact = (contactId: string) => {
    const newSelected = new Set(selectedContacts);
    if (newSelected.has(contactId)) {
      newSelected.delete(contactId);
    } else {
      newSelected.add(contactId);
    }
    setSelectedContacts(newSelected);
  };

  // 검색된 연락처 필터링
  const filteredContacts = sampleContacts.filter(contact =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (contact.department && contact.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAddFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files);
      setEmailData(prev => ({
        ...prev,
        additionalFiles: [...prev.additionalFiles, ...newFiles]
      }));
    }
    // 같은 파일을 다시 선택할 수 있도록 input 값 초기화
    event.target.value = '';
  };

  const handleRemoveFile = (fileIndex: number) => {
    setEmailData(prev => ({
      ...prev,
      additionalFiles: prev.additionalFiles.filter((_, index) => index !== fileIndex)
    }));
  };

  const handleSendEmail = () => {
    setShowPreviewModal(true);
  };

  const handleConfirmSend = () => {
    // 실제 이메일 전송 로직을 여기에 구현
    console.log('이메일 전송:', {
      recipients: emailData.recipients,
      subject: emailData.subject,
      message: emailData.message,
      files: emailData.additionalFiles
    });
    
    // onComplete 콜백 호출하여 미팅테이블의 배포 상태 변경
    if (meeting) {
      onComplete(meeting.id);
    }
    
    // 미리보기 모달만 닫기
    setShowPreviewModal(false);
    
    // 성공 메시지 표시
    alert('회의록이 성공적으로 배포되었습니다.');
    
    // 메인 모달은 열린 상태로 유지 (onClose() 호출 제거)
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // 폼 제출 방지
      handleAddRecipient();
    }
  };

  return (
    <div className="email-modal-overlay">
      <div className="email-modal">
        <div className="email-modal-header">
          <h2>회의록 배포</h2>
          <button className="close-button" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="email-modal-content">
          <div className="email-form">
            <div className="form-group">
              <label>수신자</label>
              <div className="recipient-input">
                <input
                  type="email"
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="이메일 주소를 입력하고 Enter를 누르세요"
                />
                <button onClick={handleAddRecipient} className="add-recipient-btn">
                  <i className="fas fa-plus"></i>
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowAddressBook(true)} 
                  className="address-book-btn"
                >
                  <i className="fas fa-address-book"></i>
                  주소록
                </button>
              </div>
              {emailData.recipients.length > 0 && (
                <div className="recipients-list">
                  {emailData.recipients.map((email, index) => (
                    <span key={index} className="recipient-tag">
                      {email}
                      <button onClick={() => handleRemoveRecipient(email)}>
                        <i className="fas fa-times"></i>
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>메일 제목</label>
              <input
                type="text"
                value={emailData.subject}
                onChange={(e) => setEmailData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="메일 제목을 입력하세요"
              />
            </div>

            <div className="form-group">
              <label>메일 내용</label>
              <textarea
                value={emailData.message}
                onChange={(e) => setEmailData(prev => ({ ...prev, message: e.target.value }))}
                placeholder="안녕하세요,

첨부된 회의록을 확인해주시기 바랍니다.

감사합니다."
                rows={6}
              />
              <div className="meeting-info-inline">
                <p><strong>회의명:</strong> {meeting.name}</p>
                <p><strong>일시:</strong> {meeting.date} {meeting.time}</p>
                <p><strong>장소:</strong> {meeting.location}</p>
                <p><strong>참석자:</strong> {meeting.attendees?.join(', ') || '참석자 정보 없음'}</p>
              </div>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={emailData.includeMinutes}
                  onChange={(e) => setEmailData(prev => ({ ...prev, includeMinutes: e.target.checked }))}
                />
                회의록 파일 첨부
                {emailData.includeMinutes && (
                  <span className="attachment-status">
                    {emailData.minutesFile ? ` (${emailData.minutesFile.name})` : emailData.minutesContent ? ' (회의록 내용 포함)' : ' (파일 없음)'}
                  </span>
                )}
              </label>
            </div>

            <div className="form-group">
              <label>파일 추가</label>
              <div className="file-input-container">
                <input
                  type="file"
                  multiple
                  onChange={handleAddFile}
                  accept="*/*"
                  className="file-input"
                />
                <button 
                  type="button" 
                  className="file-input-button"
                  onClick={() => (document.querySelector('.file-input') as HTMLInputElement)?.click()}
                >
                  <i className="fas fa-plus"></i>
                  파일 선택
                </button>
              </div>
              {emailData.additionalFiles.length > 0 && (
                <div className="files-list">
                  {emailData.additionalFiles.map((file, index) => (
                    <div key={index} className="file-tag">
                      <span className="file-name">
                        <i className="fas fa-file"></i>
                        {file.name}
                      </span>
                      <button 
                        onClick={() => handleRemoveFile(index)}
                        className="remove-file-btn"
                        title="파일 제거"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="email-modal-footer">
          <button className="cancel-button" onClick={onClose}>
            취소
          </button>
          <button className="send-button" onClick={handleSendEmail}>
            <i className="fas fa-paper-plane"></i>
            회의록 배포
          </button>
        </div>
      </div>

      {/* 주소록 모달 */}
      {showAddressBook && (
        <div className="address-book-overlay">
          <div className="address-book-modal">
            <div className="address-book-header">
              <h3>주소록</h3>
              <button className="close-button" onClick={() => setShowAddressBook(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="address-book-content">
              <div className="search-container">
                <input
                  type="text"
                  placeholder="이름, 이메일, 부서로 검색..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>
              
              <div className="contacts-list">
                {filteredContacts.map((contact) => (
                  <div 
                    key={contact.id} 
                    className={`contact-item ${selectedContacts.has(contact.id) ? 'selected' : ''}`}
                    onClick={() => handleToggleContact(contact.id)}
                  >
                    <div className="contact-info">
                      <div className="contact-name">{contact.name}</div>
                      <div className="contact-email">{contact.email}</div>
                      {contact.department && (
                        <div className="contact-department">{contact.department}</div>
                      )}
                    </div>
                    <div className="contact-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedContacts.has(contact.id)}
                        onChange={() => handleToggleContact(contact.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="address-book-footer">
              <button className="cancel-button" onClick={() => setShowAddressBook(false)}>
                취소
              </button>
              <button 
                className="add-button" 
                onClick={handleAddFromAddressBook}
                disabled={selectedContacts.size === 0}
              >
                <i className="fas fa-plus"></i>
                선택한 연락처 추가
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 회의록 배포 미리보기 모달 */}
      {showPreviewModal && (
        <div className="preview-modal-overlay">
          <div className="preview-modal">
            <div className="preview-modal-header">
              <h3>회의록 배포 미리보기</h3>
              <button className="close-button" onClick={() => setShowPreviewModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="preview-modal-content">
              <h4>수신자: {emailData.recipients.join(', ')}</h4>
              <h4>제목: {emailData.subject}</h4>
              <p>메일 내용:</p>
              <div className="preview-message">{emailData.message}</div>
              <div className="preview-meeting-info">
                <p><strong>회의명:</strong> {meeting.name}</p>
                <p><strong>일시:</strong> {meeting.date} {meeting.time}</p>
                <p><strong>장소:</strong> {meeting.location}</p>
                <p><strong>참석자:</strong> {meeting.attendees?.join(', ') || '참석자 정보 없음'}</p>
              </div>
              {emailData.includeMinutes && emailData.minutesFile && (
                <p>회의록 파일: {emailData.minutesFile.name}</p>
              )}
              {emailData.includeMinutes && !emailData.minutesFile && (
                <p>회의록 내용: {emailData.minutesContent}</p>
              )}
              {emailData.additionalFiles.length > 0 && (
                <>
                  <p>첨부 파일:</p>
                  <ul>
                    {emailData.additionalFiles.map((file, index) => (
                      <li key={index}>{file.name}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="preview-modal-footer">
              <button className="send-button" onClick={handleConfirmSend}>
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailDistributionModal; 