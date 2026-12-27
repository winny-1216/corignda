const express = require('express');
const router = express.Router();

const {
  getCollections,
  saveCollections,
  getQuestions,
  saveQuestions
} = require('../services/jsonStore');

const { deleteImage } = require('../services/uploadService');

// 获取全部错题集
router.get('/', (req, res) => {
  const collections = getCollections();
  res.json(collections);
});

// 新增错题集
router.post('/', (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ msg: '名称不能为空' });
  }

  const collections = getCollections();

  const newCollection = {
    id: Date.now(),
    name
  };

  collections.push(newCollection);
  saveCollections(collections);

  res.json(newCollection);
});

// 修改错题集
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const collections = getCollections();
  const collection = collections.find(item => item.id === id);

  if (!collection) {
    return res.status(404).json({ msg: '找不到错题集' });
  }

  if (req.body.name !== undefined) {
    collection.name = req.body.name;
  }

  saveCollections(collections);
  res.json(collection);
});

// 删除错题集，并级联删除题目和图片
router.delete('/:id', (req, res) => {
  const collectionId = Number(req.params.id);

  const collections = getCollections();
  const collectionIndex = collections.findIndex(
    item => item.id === collectionId
  );

  if (collectionIndex === -1) {
    return res.status(404).json({ msg: '找不到错题集' });
  }

  const questions = getQuestions();
  const relatedQuestions = questions.filter(
    item => item.bookId === collectionId
  );

  relatedQuestions.forEach(question => {
    deleteImage(question.imgUrl);
  });

  const remainingQuestions = questions.filter(
    item => item.bookId !== collectionId
  );

  saveQuestions(remainingQuestions);

  collections.splice(collectionIndex, 1);
  saveCollections(collections);

  res.json({ msg: '删除成功' });
});

module.exports = router;
