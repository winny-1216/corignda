require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const collectionsRouter = require('./routes/collections');
const questionsRouter = require('./routes/questions');
const uploadRouter = require('./routes/upload');

const app = express();
const PORT = process.env.PORT || 3000;

const aiRouter = require('./routes/ai');


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/ai', aiRouter);


// 前端静态页面
app.use(express.static(path.join(__dirname, '..')));

// 上传图片访问
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
);

// 业务接口
app.use('/api/collections', collectionsRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/upload', uploadRouter);


// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    code: 0,
    message: 'success',
    data: { status: 'ok' }
  });
});

// 统一错误处理
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ msg: '服务器出错' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
