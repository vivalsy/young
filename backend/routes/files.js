const express = require('express');
const router = express.Router();
const multer = require('multer');
const AWS = require('aws-sdk');
const pool = require('../config/database');
const auth = require('../middleware/auth');

// AWS S3 설정
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

// Multer 설정 (로컬 임시 저장)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB 제한
  },
  fileFilter: (req, file, cb) => {
    // 허용할 파일 타입
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'audio/wav',
      'audio/mp3',
      'audio/mpeg'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('지원하지 않는 파일 형식입니다.'), false);
    }
  }
});

// 파일 업로드
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '파일이 업로드되지 않았습니다.' });
    }

    const { meeting_id, agenda_id, category } = req.body;
    const file = req.file;
    
    // S3에 파일 업로드
    const bucketKey = `meetings/${meeting_id}/${category}/${Date.now()}_${file.originalname}`;
    
    const uploadParams = {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: bucketKey,
      Body: file.buffer,
      ContentType: file.mimetype,
      Metadata: {
        originalName: file.originalname,
        uploadedBy: req.user.id.toString()
      }
    };

    const uploadResult = await s3.upload(uploadParams).promise();
    
    // 데이터베이스에 파일 정보 저장
    const query = `
      INSERT INTO files (meeting_id, agenda_id, file_name, file_path, file_type, file_size, bucket_key, category)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [
      meeting_id,
      agenda_id,
      file.originalname,
      uploadResult.Location,
      file.mimetype,
      file.size,
      bucketKey,
      category
    ];
    
    const result = await pool.query(query, values);
    
    res.status(201).json({
      message: '파일이 성공적으로 업로드되었습니다.',
      file: result.rows[0],
      s3Url: uploadResult.Location
    });
    
  } catch (error) {
    console.error('파일 업로드 오류:', error);
    res.status(500).json({ message: '파일 업로드 중 오류가 발생했습니다.' });
  }
});

// 특정 회의의 모든 파일 조회
router.get('/meeting/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const query = `
      SELECT * FROM files 
      WHERE meeting_id = $1 
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [meetingId]);
    res.json(result.rows);
  } catch (error) {
    console.error('파일 조회 오류:', error);
    res.status(500).json({ message: '파일 조회 중 오류가 발생했습니다.' });
  }
});

// 특정 안건의 모든 파일 조회
router.get('/agenda/:agendaId', auth, async (req, res) => {
  try {
    const { agendaId } = req.params;
    const query = `
      SELECT * FROM files 
      WHERE agenda_id = $1 
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [agendaId]);
    res.json(result.rows);
  } catch (error) {
    console.error('파일 조회 오류:', error);
    res.status(500).json({ message: '파일 조회 중 오류가 발생했습니다.' });
  }
});

// 파일 다운로드 URL 생성
router.get('/:id/download', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 파일 정보 조회
    const query = 'SELECT * FROM files WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '파일을 찾을 수 없습니다.' });
    }
    
    const file = result.rows[0];
    
    // S3에서 서명된 URL 생성 (15분 유효)
    const signedUrl = await s3.getSignedUrlPromise('getObject', {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: file.bucket_key,
      Expires: 900 // 15분
    });
    
    res.json({
      downloadUrl: signedUrl,
      fileName: file.file_name,
      fileType: file.file_type
    });
    
  } catch (error) {
    console.error('파일 다운로드 URL 생성 오류:', error);
    res.status(500).json({ message: '파일 다운로드 URL 생성 중 오류가 발생했습니다.' });
  }
});

// 파일 삭제
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 파일 정보 조회
    const query = 'SELECT * FROM files WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: '파일을 찾을 수 없습니다.' });
    }
    
    const file = result.rows[0];
    
    // S3에서 파일 삭제
    const deleteParams = {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: file.bucket_key
    };
    
    await s3.deleteObject(deleteParams).promise();
    
    // 데이터베이스에서 파일 정보 삭제
    const deleteQuery = 'DELETE FROM files WHERE id = $1 RETURNING *';
    await pool.query(deleteQuery, [id]);
    
    res.json({ message: '파일이 성공적으로 삭제되었습니다.' });
    
  } catch (error) {
    console.error('파일 삭제 오류:', error);
    res.status(500).json({ message: '파일 삭제 중 오류가 발생했습니다.' });
  }
});

// 음성 파일 스크립트 및 AI 분석 업데이트
router.patch('/:id/voice-data', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { voice_script, ai_analysis } = req.body;
    
    // 해당 파일이 음성 파일인지 확인
    const fileQuery = 'SELECT * FROM files WHERE id = $1 AND file_type LIKE \'audio/%\'';
    const fileResult = await pool.query(fileQuery, [id]);
    
    if (fileResult.rows.length === 0) {
      return res.status(400).json({ message: '음성 파일이 아닙니다.' });
    }
    
    // 관련 안건의 음성 스크립트와 AI 분석 업데이트
    const agendaQuery = `
      UPDATE agendas 
      SET voice_script = $1, ai_analysis = $2 
      WHERE id = $3
      RETURNING *
    `;
    
    const agendaResult = await pool.query(agendaQuery, [voice_script, ai_analysis, fileResult.rows[0].agenda_id]);
    
    res.json({
      message: '음성 데이터가 업데이트되었습니다.',
      agenda: agendaResult.rows[0]
    });
    
  } catch (error) {
    console.error('음성 데이터 업데이트 오류:', error);
    res.status(500).json({ message: '음성 데이터 업데이트 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
