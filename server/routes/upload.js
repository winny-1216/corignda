const express = require('express');
const router = express.Router();

const { upload } = require('../services/uploadService');

// 上传图片
router.post('/', upload.single('img'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      code: 1,
      message: '没有选择图片',
      data: null
    });
  }

  const imgUrl = `/uploads/${req.file.filename}`;

  return res.json({
    code: 0,
    message: '上传成功',
    data: {
      url: imgUrl,
      imgUrl
    }
  });
});

module.exports = router;
