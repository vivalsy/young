const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const auth = require('../middleware/auth');

// 모든 회의 조회
router.get('/', auth, async (req, res) => {
  try {
    const query = `
      SELECT m.*, u.username as author_name, u.organization as author_organization
      FROM meetings m
      LEFT JOIN users u ON m.author_id = u.id
      ORDER BY m.meeting_date DESC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('회의 조회 오류:', error);
    res.status(500).json({ message: '회의 조회 중 오류가 발생했습니다.' });
  }
});

// 특정 회의 조회
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT m.*, u.username as author_name, u.organization as author_organization
      FROM meetings m
      LEFT JOIN users u ON m.author_id = u.id
      WHERE m.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의를 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('회의 조회 오류:', error);
    res.status(500).json({ message: '회의 조회 중 오류가 발생했습니다.' });
  }
});

// 새 회의 생성
router.post('/', auth, async (req, res) => {
  try {
    const {
      title,
      meeting_date,
      location,
      attendees,
      webex_link,
      webex_meeting_key,
      webex_password
    } = req.body;
    
    const author_id = req.user.id;
    
    const query = `
      INSERT INTO meetings (title, meeting_date, location, author_id, attendees, webex_link, webex_meeting_key, webex_password)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [title, meeting_date, location, author_id, attendees, webex_link, webex_meeting_key, webex_password];
    const result = await pool.query(query, values);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('회의 생성 오류:', error);
    res.status(500).json({ message: '회의 생성 중 오류가 발생했습니다.' });
  }
});

// 회의 수정
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      meeting_date,
      location,
      attendees,
      webex_link,
      webex_meeting_key,
      webex_password,
      status
    } = req.body;
    
    const query = `
      UPDATE meetings 
      SET title = $1, meeting_date = $2, location = $3, attendees = $4, 
          webex_link = $5, webex_meeting_key = $6, webex_password = $7, status = $8
      WHERE id = $9
      RETURNING *
    `;
    
    const values = [title, meeting_date, location, attendees, webex_link, webex_meeting_key, webex_password, status, id];
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의를 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('회의 수정 오류:', error);
    res.status(500).json({ message: '회의 수정 중 오류가 발생했습니다.' });
  }
});

// 회의 삭제
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'DELETE FROM meetings WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의를 찾을 수 없습니다.' });
    }
    
    res.json({ message: '회의가 삭제되었습니다.' });
  } catch (error) {
    console.error('회의 삭제 오류:', error);
    res.status(500).json({ message: '회의 삭제 중 오류가 발생했습니다.' });
  }
});

// 회의 상태 업데이트
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const query = 'UPDATE meetings SET status = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [status, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '회의를 찾을 수 없습니다.' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('회의 상태 업데이트 오류:', error);
    res.status(500).json({ message: '회의 상태 업데이트 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
