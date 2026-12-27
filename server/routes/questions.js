const express = require('express');
const router = express.Router();

const {
  getQuestions,
  saveQuestions
} = require('../services/jsonStore');

const { deleteImage } = require('../services/uploadService');

// 获取指定错题集下的题目
router.get('/:bookId', (req, res) => {
  const bookId = Number(req.params.bookId);
  const questions = getQuestions();

  const result = questions.filter(item => item.bookId === bookId);
  res.json(result);
});

// 新增题目
router.post('/', (req, res) => {
  const { bookId, title, content, imgUrl } = req.body;

  if (!bookId || !title) {
    return res.status(400).json({ msg: '参数不全' });
  }

  const questions = getQuestions();

  const newQuestion = {
    id: Date.now(),
    bookId: Number(bookId),
    title,
    content,
    imgUrl
  };

  questions.push(newQuestion);
  saveQuestions(questions);

  res.json(newQuestion);
});

// 修改题目
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const questions = getQuestions();
  const question = questions.find(item => item.id === id);

  if (!question) {
    return res.status(404).json({ msg: '找不到错题' });
  }

  const { title, content, imgUrl, bookId } = req.body;

  if (title !== undefined) question.title = title;
  if (content !== undefined) question.content = content;
  if (imgUrl !== undefined) question.imgUrl = imgUrl;
  if (bookId !== undefined) question.bookId = Number(bookId);

  saveQuestions(questions);
  res.json(question);
});

// 删除题目
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const questions = getQuestions();
  const index = questions.findIndex(item => item.id === id);

  if (index === -1) {
    return res.status(404).json({ msg: '找不到错题' });
  }

  const question = questions[index];
  deleteImage(question.imgUrl);

  questions.splice(index, 1);
  saveQuestions(questions);

  res.json({ msg: '删除成功' });
});

module.exports = router;
