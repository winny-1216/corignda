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
  try {
    const collections = getCollections();

    return res.json({
      code: 0,
      message: 'success',
      data: collections
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      code: 500,
      message: '获取错题集失败'
    });
  }
});

// 新增错题集
router.post('/', (req, res) => {
  try {
    const { title, subject } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        code: 400,
        message: '错题集名称不能为空'
      });
    }

    const collections = getCollections();
    const now = new Date().toISOString();

    const newCollection = {
      id: `c_${Date.now()}`,
      title: title.trim(),
      subject: subject || '',
      createdAt: now,
      updatedAt: now
    };

    collections.push(newCollection);
    saveCollections(collections);

    return res.json({
      code: 0,
      message: '创建成功',
      data: newCollection
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      code: 500,
      message: '创建错题集失败'
    });
  }
});

// 修改错题集
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, subject } = req.body;

    const collections = getCollections();
    const collection = collections.find((item) => item.id === id);

    if (!collection) {
      return res.status(404).json({
        code: 404,
        message: '找不到错题集'
      });
    }

    if (title !== undefined) {
      if (!title || !title.trim()) {
        return res.status(400).json({
          code: 400,
          message: '错题集名称不能为空'
        });
      }

      collection.title = title.trim();
    }

    if (subject !== undefined) {
      collection.subject = subject || '';
    }

    collection.updatedAt = new Date().toISOString();

    saveCollections(collections);

    return res.json({
      code: 0,
      message: '修改成功',
      data: collection
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      code: 500,
      message: '修改错题集失败'
    });
  }
});

// 删除错题集，并级联删除题目和图片
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const collections = getCollections();
    const collectionIndex = collections.findIndex((item) => item.id === id);

    if (collectionIndex === -1) {
      return res.status(404).json({
        code: 404,
        message: '找不到错题集'
      });
    }

    const questions = getQuestions();

    const relatedQuestions = questions.filter(
      (item) => item.collectionId === id
    );

    relatedQuestions.forEach((question) => {
      const images = Array.isArray(question.images)
        ? question.images
        : [];

      images.forEach((imageUrl) => {
        deleteImage(imageUrl);
      });
    });

    const remainingQuestions = questions.filter(
      (item) => item.collectionId !== id
    );

    saveQuestions(remainingQuestions);

    collections.splice(collectionIndex, 1);
    saveCollections(collections);

    return res.json({
      code: 0,
      message: '删除成功',
      data: { success: true }
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      code: 500,
      message: '删除错题集失败'
    });
  }
});

module.exports = router;
