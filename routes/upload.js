const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticate } = require('../middleware/auth');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = file.fieldname.includes('story') ? 'stories' :
                 file.fieldname.includes('image') ? 'images' : 
                 file.fieldname.includes('video') ? 'videos' : 'files';
    const dir = path.join(uploadsDir, type);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = file.fieldname + '-' + uniqueSuffix + ext;
    cb(null, name);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|gif|webp/;
  const allowedVideoTypes = /mp4|webm|ogg|mov/;
  
  if (file.fieldname.includes('image') || file.fieldname.includes('story')) {
    if (allowedImageTypes.test(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('نوع الصورة غير مدعوم. استخدم: jpg, png, gif, webp'));
    }
  } else if (file.fieldname.includes('video') || file.fieldname.includes('story')) {
    if (allowedVideoTypes.test(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('نوع الفيديو غير مدعوم. استخدم: mp4, webm, ogg, mov'));
    }
  } else {
    cb(null, true);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB for stories
  },
  fileFilter
});

// Upload story image
router.post('/story/image', authenticate, upload.single('storyImage'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
  }

  const fileUrl = `/uploads/stories/${req.file.filename}`;
  res.json({
    message: 'تم رفع صورة الستوري بنجاح',
    url: fileUrl,
    filename: req.file.filename,
    type: 'image'
  });
});

// Upload story video
router.post('/story/video', authenticate, upload.single('storyVideo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
  }

  const fileUrl = `/uploads/stories/${req.file.filename}`;
  res.json({
    message: 'تم رفع فيديو الستوري بنجاح',
    url: fileUrl,
    filename: req.file.filename,
    type: 'video'
  });
});

// Upload single image
router.post('/image', authenticate, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
  }

  const fileUrl = `/uploads/images/${req.file.filename}`;
  res.json({
    message: 'تم رفع الصورة بنجاح',
    url: fileUrl,
    filename: req.file.filename
  });
});

// Upload multiple images
router.post('/images', authenticate, upload.array('images', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'لم يتم رفع أي ملفات' });
  }

  const files = req.files.map(file => ({
    url: `/uploads/images/${file.filename}`,
    filename: file.filename
  }));

  res.json({
    message: 'تم رفع الصور بنجاح',
    files
  });
});

// Upload video
router.post('/video', authenticate, upload.single('video'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
  }

  const fileUrl = `/uploads/videos/${req.file.filename}`;
  res.json({
    message: 'تم رفع الفيديو بنجاح',
    url: fileUrl,
    filename: req.file.filename
  });
});

// Upload file
router.post('/file', authenticate, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
  }

  const fileUrl = `/uploads/files/${req.file.filename}`;
  res.json({
    message: 'تم رفع الملف بنجاح',
    url: fileUrl,
    filename: req.file.filename
  });
});

// Serve uploaded files
router.use('/uploads', express.static(uploadsDir));

module.exports = router;
