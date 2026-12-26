const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 前端静态页面
app.use(express.static(path.join(__dirname, '..')));

// 上传图片访问
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 健康检查接口
app.get('/api/health', (req, res) => {
  res.json({
    code: 0,
    message: 'success',
    data: { status: 'ok' }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
