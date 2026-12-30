const express = require('express');
const router = express.Router();

const { analyzeQuestion, AiError } = require('../services/aiService');

router.post('/analyze', async (req, res) => {
  const {
    title = '',
    question = '',
    subject = '',
    knowledgePoint = '',
    images = []
  } = req.body || {};

  try {
    const data = await analyzeQuestion({
      title,
      question,
      subject,
      knowledgePoint,
      images
    });

    console.log('[ai] success', { title, subject });

    return res.json({
      code: 0,
      message: 'success',
      data
    });
  } catch (err) {
    if (err instanceof AiError) {
      console.warn('[ai] fail', err.code, err.message, { title, subject });

      return res.status(err.status).json({
        code: err.code,
        message: err.message,
        data: null
      });
    }

    console.error('[ai] unexpected error', err);

    return res.status(502).json({
      code: 'AI_ERROR',
      message: 'AI 服务异常，请手动填写',
      data: null
    });
  }
});

module.exports = router;
