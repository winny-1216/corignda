const express = require('express');
const router = express.Router();

const {
  getQuestions,
  saveQuestions,
  getCollections
} = require('../services/jsonStore');

const { deleteImage } = require('../services/uploadService');


// 获取指定错题集下的题目
router.get('/:collectionId', (req, res) => {
  const { collectionId } = req.params;
  const questions = getQuestions();

  const result = questions.filter(
    item => String(item.collectionId) === String(collectionId)
  );

  res.json({
    code: 0,
    message: 'success',
    data: result
  });
});

// 新增题目
router.post('/', (req, res) => {
  const {
    collectionId,
    title,
    subject,
    question,
    analysis,
    mistakeReason,
    knowledgePoint,
    images
  } = req.body;

  if (!collectionId || !title || !question) {
    return res.status(400).json({
      code: 1,
      message: 'collectionId、title 和 question 不能为空',
      data: null
    });
  }

  const collections = getCollections();
  const collectionExists = collections.some(
    (item) => String(item.id) === String(collectionId)
);

if (!collectionExists) {
  return res.status(404).json({
    code: 1,
    message: '对应的错题集不存在',
    data: null
  });
}

  const questions = getQuestions();
  const now = new Date().toISOString();

  const newQuestion = {
    id: `q_${Date.now()}`,
    collectionId: String(collectionId),
    title,
    subject: subject || '',
    question,
    analysis: analysis || '',
    mistakeReason: mistakeReason || '',
    knowledgePoint: knowledgePoint || '',
    images: Array.isArray(images) ? images : [],
    createdAt: now,
    updatedAt: now
  };

  questions.push(newQuestion);
  saveQuestions(questions);

  res.json({
    code: 0,
    message: 'success',
    data: newQuestion
  });
});

// 修改题目
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const questions = getQuestions();

  const question = questions.find(
    item => String(item.id) === String(id)
  );

  if (!question) {
    return res.status(404).json({
      code: 1,
      message: '找不到题目',
      data: null
    });
  }

  const {
    collectionId,
    title,
    subject,
    question: questionText,
    analysis,
    mistakeReason,
    knowledgePoint,
    images
  } = req.body;

  if (collectionId !== undefined) {
    question.collectionId = String(collectionId);
  }
  if (title !== undefined) question.title = title;
  if (subject !== undefined) question.subject = subject;
  if (questionText !== undefined) question.question = questionText;
  if (analysis !== undefined) question.analysis = analysis;
  if (mistakeReason !== undefined) {
    question.mistakeReason = mistakeReason;
  }
  if (knowledgePoint !== undefined) {
    question.knowledgePoint = knowledgePoint;
  }
  if (images !== undefined) {
    question.images = Array.isArray(images) ? images : [];
  }

  question.updatedAt = new Date().toISOString();

  saveQuestions(questions);

  res.json({
    code: 0,
    message: 'success',
    data: question
  });
});

// 删除题目
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const questions = getQuestions();

  const index = questions.findIndex(
    item => String(item.id) === String(id)
  );

  if (index === -1) {
    return res.status(404).json({
      code: 1,
      message: '找不到题目',
      data: null
    });
  }

  const question = questions[index];

  // 删除题目关联的图片
  if (Array.isArray(question.images)) {
    question.images.forEach(imageUrl => {
      deleteImage(imageUrl);
    });
  }

  questions.splice(index, 1);
  saveQuestions(questions);

  res.json({
    code: 0,
    message: '删除成功',
    data: null
  });
});

module.exports = router;
