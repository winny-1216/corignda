const express = require('express');
const router = express.Router();

const { upload } = require('../services/uploadService');

// 上传图片
router.post('/', upload.single('img'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ msg: '没有选图片' });
  }

  const imgUrl = `/uploads/${req.file.filename}`;

  res.json({ imgUrl });
});

module.exports = router;
