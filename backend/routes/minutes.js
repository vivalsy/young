const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const auth = require('../middleware/auth');

// 특정 회의의 모든 회의록 조회
router.get('/meeting/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const query = `
      SELECT m.*, a.title as agenda_title
      FROM minutes m
      LEFT JOIN agendas a ON m.agenda_id = a.id
      WHERE m.meeting_id = $1
      ORDER BY m.created_at ASC
    `;
    const result = await pool.query(query, [meetingId]);
    res.json(result.rows);
  } catch (error) {
    console.error('회의록 조회 오류:', error);
    res.status(500).json({ message: '회의록 조회 중 오류가 발생했습니다.' });
  }
});

// 특정 회의록 조회
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT m.*, a.title as agenda_title
      FROM minutes m
      LEFT JOIN agendas a ON m.agenda_id = a.id
      WHERE m.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의록을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('회의록 조회 오류:', error);
    res.status(500).json({ message: '회의록 조회 중 오류가 발생했습니다.' });
  }
});

// 새 회의록 생성
router.post('/', auth, async (req, res) => {
  try {
    const {
      meeting_id,
      agenda_id,
      sketch_content,
      final_content,
      discussion_points,
      category,
      responsible_department
    } = req.body;
    
    const query = `
      INSERT INTO minutes (meeting_id, agenda_id, sketch_content, final_content, 
                          discussion_points, category, responsible_department)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const values = [meeting_id, agenda_id, sketch_content, final_content, 
                   discussion_points, category, responsible_department];
    const result = await pool.query(query, values);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('회의록 생성 오류:', error);
    res.status(500).json({ message: '회의록 생성 중 오류가 발생했습니다.' });
  }
});

// 회의록 수정
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      sketch_content,
      final_content,
      discussion_points,
      category,
      responsible_department
    } = req.body;
    
    const query = `
      UPDATE minutes 
      SET sketch_content = $1, final_content = $2, discussion_points = $3,
          category = $4, responsible_department = $5
      WHERE id = $6
      RETURNING *
    `;
    
    const values = [sketch_content, final_content, discussion_points, 
                   category, responsible_department, id];
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의록을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('회의록 수정 오류:', error);
    res.status(500).json({ message: '회의록 수정 중 오류가 발생했습니다.' });
  }
});

// 회의록 삭제
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'DELETE FROM minutes WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의록을 찾을 수 없습니다.' });
    }
    
    res.json({ message: '회의록이 삭제되었습니다.' });
  } catch (error) {
    console.error('회의록 삭제 오류:', error);
    res.status(500).json({ message: '회의록 삭제 중 오류가 발생했습니다.' });
  }
});

// 회의록 스케치 내용 업데이트
router.patch('/:id/sketch', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { sketch_content } = req.body;
    
    const query = 'UPDATE minutes SET sketch_content = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [sketch_content, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의록을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('회의록 스케치 업데이트 오류:', error);
    res.status(500).json({ message: '회의록 스케치 업데이트 중 오류가 발생했습니다.' });
  }
});

// 최종 회의록 내용 업데이트
router.patch('/:id/final', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { final_content } = req.body;
    
    const query = 'UPDATE minutes SET final_content = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [final_content, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의록을 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('최종 회의록 업데이트 오류:', error);
    res.status(500).json({ message: '최종 회의록 업데이트 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
