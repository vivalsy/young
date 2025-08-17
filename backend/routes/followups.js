const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const auth = require('../middleware/auth');

// 특정 회의의 모든 Follow-up 조회
router.get('/meeting/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const query = `
      SELECT f.*, u.username as responsible_person_name, u.organization as responsible_person_organization
      FROM followups f
      LEFT JOIN users u ON f.responsible_person_id = u.id
      WHERE f.meeting_id = $1
      ORDER BY f.registration_date DESC
    `;
    const result = await pool.query(query, [meetingId]);
    res.json(result.rows);
  } catch (error) {
    console.error('Follow-up 조회 오류:', error);
    res.status(500).json({ message: 'Follow-up 조회 중 오류가 발생했습니다.' });
  }
});

// 특정 Follow-up 조회
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT f.*, u.username as responsible_person_name, u.organization as responsible_person_organization
      FROM followups f
      LEFT JOIN users u ON f.responsible_person_id = u.id
      WHERE f.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Follow-up을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Follow-up 조회 오류:', error);
    res.status(500).json({ message: 'Follow-up 조회 중 오류가 발생했습니다.' });
  }
});

// 새 Follow-up 생성
router.post('/', auth, async (req, res) => {
  try {
    const {
      meeting_id,
      agenda_id,
      agenda_title,
      instruction,
      status,
      completion_date,
      responsible_person_id,
      traffic_light
    } = req.body;
    
    const query = `
      INSERT INTO followups (meeting_id, agenda_id, agenda_title, instruction, status,
                            completion_date, responsible_person_id, traffic_light)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [meeting_id, agenda_id, agenda_title, instruction, status,
                   completion_date, responsible_person_id, traffic_light];
    const result = await pool.query(query, values);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Follow-up 생성 오류:', error);
    res.status(500).json({ message: 'Follow-up 생성 중 오류가 발생했습니다.' });
  }
});

// Follow-up 수정
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      agenda_title,
      instruction,
      status,
      completion_date,
      responsible_person_id,
      traffic_light
    } = req.body;
    
    const query = `
      UPDATE followups 
      SET agenda_title = $1, instruction = $2, status = $3, completion_date = $4,
          responsible_person_id = $5, traffic_light = $6
      WHERE id = $7
      RETURNING *
    `;
    
    const values = [agenda_title, instruction, status, completion_date,
                   responsible_person_id, traffic_light, id];
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Follow-up을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Follow-up 수정 오류:', error);
    res.status(500).json({ message: 'Follow-up 수정 중 오류가 발생했습니다.' });
  }
});

// Follow-up 삭제
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'DELETE FROM followups WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Follow-up을 찾을 수 없습니다.' });
    }
    
    res.json({ message: 'Follow-up이 삭제되었습니다.' });
  } catch (error) {
    console.error('Follow-up 삭제 오류:', error);
    res.status(500).json({ message: 'Follow-up 삭제 중 오류가 발생했습니다.' });
  }
});

// Follow-up 상태 업데이트
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const query = 'UPDATE followups SET status = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [status, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Follow-up을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Follow-up 상태 업데이트 오류:', error);
    res.status(500).json({ message: 'Follow-up 상태 업데이트 중 오류가 발생했습니다.' });
  }
});

// 신호등 상태 업데이트
router.patch('/:id/traffic-light', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { traffic_light } = req.body;
    
    const query = 'UPDATE followups SET traffic_light = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [traffic_light, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Follow-up을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('신호등 상태 업데이트 오류:', error);
    res.status(500).json({ message: '신호등 상태 업데이트 중 오류가 발생했습니다.' });
  }
});

// 완료 예정일 업데이트
router.patch('/:id/completion-date', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { completion_date } = req.body;
    
    const query = 'UPDATE followups SET completion_date = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [completion_date, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Follow-up을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('완료 예정일 업데이트 오류:', error);
    res.status(500).json({ message: '완료 예정일 업데이트 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
