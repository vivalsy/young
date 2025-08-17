const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// 사용자 등록
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, organization } = req.body;
    
    // 필수 필드 검증
    if (!username || !email || !password) {
      return res.status(400).json({ message: '모든 필수 필드를 입력해주세요.' });
    }
    
    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: '유효한 이메일 주소를 입력해주세요.' });
    }
    
    // 비밀번호 길이 검증
    if (password.length < 6) {
      return res.status(400).json({ message: '비밀번호는 최소 6자 이상이어야 합니다.' });
    }
    
    // 중복 사용자 확인
    const existingUserQuery = 'SELECT id FROM users WHERE username = $1 OR email = $2';
    const existingUserResult = await pool.query(existingUserQuery, [username, email]);
    
    if (existingUserResult.rows.length > 0) {
      return res.status(400).json({ message: '이미 존재하는 사용자명 또는 이메일입니다.' });
    }
    
    // 비밀번호 해시화
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    // 사용자 생성
    const createUserQuery = `
      INSERT INTO users (username, email, password_hash, organization)
      VALUES ($1, $2, $3, $4)
      RETURNING id, username, email, organization, role, created_at
    `;
    
    const result = await pool.query(createUserQuery, [username, email, passwordHash, organization]);
    
    res.status(201).json({
      message: '사용자가 성공적으로 등록되었습니다.',
      user: result.rows[0]
    });
    
  } catch (error) {
    console.error('사용자 등록 오류:', error);
    res.status(500).json({ message: '사용자 등록 중 오류가 발생했습니다.' });
  }
});

// 사용자 로그인
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 필수 필드 검증
    if (!username || !password) {
      return res.status(400).json({ message: '사용자명과 비밀번호를 입력해주세요.' });
    }
    
    // 사용자 조회
    const userQuery = 'SELECT * FROM users WHERE username = $1 OR email = $1';
    const userResult = await pool.query(userQuery, [username]);
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: '잘못된 사용자명 또는 비밀번호입니다.' });
    }
    
    const user = userResult.rows[0];
    
    // 비밀번호 검증
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    
    if (!isPasswordValid) {
      return res.status(401).json({ message: '잘못된 사용자명 또는 비밀번호입니다.' });
    }
    
    // JWT 토큰 생성
    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        email: user.email,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
    
    // 응답에서 비밀번호 해시 제거
    const { password_hash, ...userWithoutPassword } = user;
    
    res.json({
      message: '로그인이 성공했습니다.',
      token,
      user: userWithoutPassword
    });
    
  } catch (error) {
    console.error('로그인 오류:', error);
    res.status(500).json({ message: '로그인 중 오류가 발생했습니다.' });
  }
});

// 현재 사용자 정보 조회
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: '인증 토큰이 필요합니다.' });
    }
    
    // JWT 토큰 검증
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 사용자 정보 조회
    const userQuery = 'SELECT id, username, email, organization, role, created_at FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [decoded.id]);
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }
    
    res.json({
      user: userResult.rows[0]
    });
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: '유효하지 않은 토큰입니다.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: '토큰이 만료되었습니다.' });
    }
    
    console.error('사용자 정보 조회 오류:', error);
    res.status(500).json({ message: '사용자 정보 조회 중 오류가 발생했습니다.' });
  }
});

// 비밀번호 변경
router.post('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: '인증 토큰이 필요합니다.' });
    }
    
    // JWT 토큰 검증
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 현재 사용자 조회
    const userQuery = 'SELECT * FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [decoded.id]);
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }
    
    const user = userResult.rows[0];
    
    // 현재 비밀번호 검증
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
    
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: '현재 비밀번호가 올바르지 않습니다.' });
    }
    
    // 새 비밀번호 길이 검증
    if (newPassword.length < 6) {
      return res.status(400).json({ message: '새 비밀번호는 최소 6자 이상이어야 합니다.' });
    }
    
    // 새 비밀번호 해시화
    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);
    
    // 비밀번호 업데이트
    const updateQuery = 'UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING id';
    await pool.query(updateQuery, [newPasswordHash, decoded.id]);
    
    res.json({ message: '비밀번호가 성공적으로 변경되었습니다.' });
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: '유효하지 않은 토큰입니다.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: '토큰이 만료되었습니다.' });
    }
    
    console.error('비밀번호 변경 오류:', error);
    res.status(500).json({ message: '비밀번호 변경 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
