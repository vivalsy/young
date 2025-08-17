const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const auth = require('../middleware/auth');

// 특정 회의의 모든 안건 조회
router.get('/meeting/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const query = `
      SELECT a.*, u.username as presenter_name, u.organization as presenter_organization
      FROM agendas a
      LEFT JOIN users u ON a.presenter_id = u.id
      WHERE a.meeting_id = $1
      ORDER BY a.created_at ASC
    `;
    const result = await pool.query(query, [meetingId]);
    res.json(result.rows);
  } catch (error) {
    console.error('안건 조회 오류:', error);
    res.status(500).json({ message: '안건 조회 중 오류가 발생했습니다.' });
  }
});

// 특정 안건 조회
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT a.*, u.username as presenter_name, u.organization as presenter_organization
      FROM agendas a
      LEFT JOIN users u ON a.presenter_id = u.id
      WHERE a.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '안건을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('안건 조회 오류:', error);
    res.status(500).json({ message: '안건 조회 중 오류가 발생했습니다.' });
  }
});

// 새 안건 생성
router.post('/', auth, async (req, res) => {
  try {
    const {
      meeting_id,
      title,
      type,
      presentation_time,
      presenter_id,
      presenter_organization,
      content,
      file_links,
      voice_script,
      ai_analysis
    } = req.body;
    
    const query = `
      INSERT INTO agendas (meeting_id, title, type, presentation_time, presenter_id, 
                          presenter_organization, content, file_links, voice_script, ai_analysis)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    
    const values = [meeting_id, title, type, presentation_time, presenter_id, 
                   presenter_organization, content, file_links, voice_script, ai_analysis];
    const result = await pool.query(query, values);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('안건 생성 오류:', error);
    res.status(500).json({ message: '안건 생성 중 오류가 발생했습니다.' });
  }
});

// 안건 수정
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      type,
      presentation_time,
      presenter_id,
      presenter_organization,
      content,
      file_links,
      voice_script,
      ai_analysis
    } = req.body;
    
    const query = `
      UPDATE agendas 
      SET title = $1, type = $2, presentation_time = $3, presenter_id = $4,
          presenter_organization = $5, content = $6, file_links = $7, 
          voice_script = $8, ai_analysis = $9
      WHERE id = $10
      RETURNING *
    `;
    
    const values = [title, type, presentation_time, presenter_id, presenter_organization,
                   content, file_links, voice_script, ai_analysis, id];
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '안건을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('안건 수정 오류:', error);
    res.status(500).json({ message: '안건 수정 중 오류가 발생했습니다.' });
  }
});

// 안건 삭제
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'DELETE FROM agendas WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '안건을 찾을 수 없습니다.' });
    }
    
    res.json({ message: '안건이 삭제되었습니다.' });
  } catch (error) {
    console.error('안건 삭제 오류:', error);
    res.status(500).json({ message: '안건 삭제 중 오류가 발생했습니다.' });
  }
});

// 음성 스크립트 업데이트
router.patch('/:id/voice-script', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { voice_script } = req.body;
    
    const query = 'UPDATE agendas SET voice_script = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [voice_script, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '안건을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('음성 스크립트 업데이트 오류:', error);
    res.status(500).json({ message: '음성 스크립트 업데이트 중 오류가 발생했습니다.' });
  }
});

// AI 분석 자료 업데이트
router.patch('/:id/ai-analysis', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { ai_analysis } = req.body;
    
    const query = 'UPDATE agendas SET ai_analysis = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [ai_analysis, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '안건을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('AI 분석 자료 업데이트 오류:', error);
    res.status(500).json({ message: 'AI 분석 자료 업데이트 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
