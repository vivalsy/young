-- Maestro AI 데이터베이스 스키마

-- 사용자 테이블
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    organization VARCHAR(100),
    role VARCHAR(50) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 회의 테이블
CREATE TABLE IF NOT EXISTS meetings (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    meeting_date TIMESTAMP NOT NULL,
    location VARCHAR(255),
    author_id INTEGER REFERENCES users(id),
    attendees TEXT[], -- 참석자 배열
    webex_link VARCHAR(500),
    webex_meeting_key VARCHAR(100),
    webex_password VARCHAR(100),
    status VARCHAR(50) DEFAULT 'scheduled', -- scheduled, in_progress, completed, cancelled
    minutes_content TEXT,
    distribution_content TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 회의 안건 테이블
CREATE TABLE IF NOT EXISTS agendas (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    type VARCHAR(100), -- 발표, 논의, 결정 등
    presentation_time INTEGER, -- 분 단위
    presenter_id INTEGER REFERENCES users(id),
    presenter_organization VARCHAR(100),
    content TEXT,
    file_links TEXT[], -- 자료 링크 배열
    voice_script TEXT, -- 음성 스크립트
    ai_analysis TEXT, -- AI 분석 자료
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 회의록 테이블
CREATE TABLE IF NOT EXISTS minutes (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    agenda_id INTEGER REFERENCES agendas(id),
    sketch_content TEXT, -- 회의록 스케치 내용
    final_content TEXT, -- 최종 회의록 내용
    discussion_points TEXT, -- 논의 및 결정 사항
    category VARCHAR(50), -- Comment, 지시사항
    responsible_department VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Follow-up 테이블 (해야할 일 진행 사항)
CREATE TABLE IF NOT EXISTS followups (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    agenda_id INTEGER REFERENCES agendas(id),
    agenda_title VARCHAR(255),
    instruction TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, in_progress, completed
    registration_date DATE DEFAULT CURRENT_DATE,
    completion_date DATE,
    responsible_person_id INTEGER REFERENCES users(id),
    traffic_light VARCHAR(20) DEFAULT 'green', -- green, yellow, red
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 파일 저장 테이블
CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    agenda_id INTEGER REFERENCES agendas(id),
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    bucket_key VARCHAR(500), -- S3 버킷 키
    category VARCHAR(50), -- agenda, minutes, distribution
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(meeting_date);
CREATE INDEX IF NOT EXISTS idx_meetings_author ON meetings(author_id);
CREATE INDEX IF NOT EXISTS idx_agendas_meeting ON agendas(meeting_id);
CREATE INDEX IF NOT EXISTS idx_minutes_meeting ON minutes(meeting_id);
CREATE INDEX IF NOT EXISTS idx_followups_meeting ON followups(meeting_id);
CREATE INDEX IF NOT EXISTS idx_files_meeting ON files(meeting_id);

-- 트리거 함수 (updated_at 자동 업데이트)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 트리거 생성
CREATE TRIGGER update_meetings_updated_at BEFORE UPDATE ON meetings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agendas_updated_at BEFORE UPDATE ON agendas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_minutes_updated_at BEFORE UPDATE ON minutes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_followups_updated_at BEFORE UPDATE ON followups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
