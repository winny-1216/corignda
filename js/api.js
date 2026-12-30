const USE_MOCK = false;

// 如果前端和后端通过同一个端口访问，保持空字符串。
// 如果前端用 Live Server 打开，而后端在 3000 端口，则使用 http://127.0.0.1:3000
const API_BASE = 'http://127.0.0.1:3000';

const COLLECTIONS_KEY = 'corignda_collections';
const QUESTIONS_KEY = 'corignda_questions';

const defaultCollections = [
  {
    id: 'c_demo_1',
    title: '高一数学错题集',
    subject: '数学',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

const defaultQuestions = [
  {
    id: 'q_demo_1',
    collectionId: 'c_demo_1',
    title: '函数单调性',
    subject: '数学',
    question: '已知函数 f(x)=x²-2x，求它的单调递增区间。',
    analysis: 'f(x)=(x-1)²-1，对称轴为 x=1，因此单调递增区间为 [1,+∞)。',
    mistakeReason: '混淆了二次函数的对称轴和单调区间。',
    knowledgePoint: '二次函数',
    images: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error('读取本地数据失败：', error);
    return fallback;
  }
}

function writeJSON(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getMockCollections() {
  const data = readJSON(COLLECTIONS_KEY, null);
  if (data) return data;

  writeJSON(COLLECTIONS_KEY, defaultCollections);
  return defaultCollections;
}

function getMockQuestions() {
  const data = readJSON(QUESTIONS_KEY, null);
  if (data) return data;

  writeJSON(QUESTIONS_KEY, defaultQuestions);
  return defaultQuestions;
}

async function request(path, options = {}) {
  const response = await fetch(API_BASE + path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw new Error('服务器返回了无法解析的数据');
  }

  if (!response.ok || result.code !== 0) {
    throw new Error(result.message || result.msg || '请求失败');
  }

  return result.data;
}

// ==================== 错题集 ====================

async function getCollections(subject = '') {
  if (USE_MOCK) {
    const collections = getMockCollections();

    return subject
      ? collections.filter((item) => item.subject === subject)
      : collections;
  }

  const list = await request('/api/collections');

  return subject
    ? list.filter((item) => item.subject === subject)
    : list;
}

async function createCollection(data) {
  if (USE_MOCK) {
    const collections = getMockCollections();
    const now = new Date().toISOString();

    const item = {
      id: `c_${Date.now()}`,
      title: data.title || '',
      subject: data.subject || '',
      createdAt: now,
      updatedAt: now
    };

    collections.unshift(item);
    writeJSON(COLLECTIONS_KEY, collections);
    return item;
  }

  return request('/api/collections', {
    method: 'POST',
    body: JSON.stringify({
      title: data.title || '',
      subject: data.subject || ''
    })
  });
}

async function updateCollection(id, data) {
  if (USE_MOCK) {
    const collections = getMockCollections();
    const index = collections.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('错题集不存在');

    collections[index] = {
      ...collections[index],
      title: data.title ?? collections[index].title,
      subject: data.subject ?? collections[index].subject,
      updatedAt: new Date().toISOString()
    };

    writeJSON(COLLECTIONS_KEY, collections);
    return collections[index];
  }

  return request(`/api/collections/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: data.title || '',
      subject: data.subject || ''
    })
  });
}

async function deleteCollection(id) {
  if (USE_MOCK) {
    const collections = getMockCollections();
    const index = collections.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('错题集不存在');

    collections.splice(index, 1);
    writeJSON(COLLECTIONS_KEY, collections);

    return { success: true };
  }

  return request(`/api/collections/${id}`, {
    method: 'DELETE'
  });
}

// ==================== 题目 ====================

async function getQuestions(collectionId) {
  if (USE_MOCK) {
    const questions = getMockQuestions();

    return collectionId
      ? questions.filter((item) => item.collectionId === collectionId)
      : questions;
  }

  return request(`/api/questions/${collectionId}`);
}

async function createQuestion(data) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    const now = new Date().toISOString();

    const item = {
      id: `q_${Date.now()}`,
      collectionId: data.collectionId,
      title: data.title || '',
      subject: data.subject || '',
      question: data.question || '',
      analysis: data.analysis || '',
      mistakeReason: data.mistakeReason || '',
      knowledgePoint: data.knowledgePoint || '',
      images: Array.isArray(data.images) ? data.images : [],
      createdAt: now,
      updatedAt: now
    };

    questions.unshift(item);
    writeJSON(QUESTIONS_KEY, questions);
    return item;
  }

  return request('/api/questions', {
    method: 'POST',
    body: JSON.stringify({
      collectionId: data.collectionId,
      title: data.title || '',
      subject: data.subject || '',
      question: data.question || '',
      analysis: data.analysis || '',
      mistakeReason: data.mistakeReason || '',
      knowledgePoint: data.knowledgePoint || '',
      images: Array.isArray(data.images) ? data.images : []
    })
  });
}

async function updateQuestion(id, data) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    const index = questions.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('题目不存在');

    questions[index] = {
      ...questions[index],
      collectionId: data.collectionId ?? questions[index].collectionId,
      title: data.title ?? questions[index].title,
      subject: data.subject ?? questions[index].subject,
      question: data.question ?? questions[index].question,
      analysis: data.analysis ?? questions[index].analysis,
      mistakeReason: data.mistakeReason ?? questions[index].mistakeReason,
      knowledgePoint: data.knowledgePoint ?? questions[index].knowledgePoint,
      images: Array.isArray(data.images)
        ? data.images
        : questions[index].images,
      updatedAt: new Date().toISOString()
    };

    writeJSON(QUESTIONS_KEY, questions);
    return questions[index];
  }

  return request(`/api/questions/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      collectionId: data.collectionId,
      title: data.title || '',
      subject: data.subject || '',
      question: data.question || '',
      analysis: data.analysis || '',
      mistakeReason: data.mistakeReason || '',
      knowledgePoint: data.knowledgePoint || '',
      images: Array.isArray(data.images) ? data.images : []
    })
  });
}

async function deleteQuestion(id) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    const index = questions.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('题目不存在');

    questions.splice(index, 1);
    writeJSON(QUESTIONS_KEY, questions);

    return { success: true };
  }

  return request(`/api/questions/${id}`, {
    method: 'DELETE'
  });
}

// ==================== 图片上传 ====================

async function uploadImage(file) {
  const formData = new FormData();
  formData.append('img', file);

  const response = await fetch(API_BASE + '/api/upload', {
    method: 'POST',
    body: formData
  });

  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw new Error('服务器返回了无法解析的数据');
  }

  if (!response.ok || result.code !== 0) {
    throw new Error(result.message || result.msg || '图片上传失败');
  }

  return result.data.url || result.data.imgUrl || result.imgUrl;
}

async function analyzeQuestion(payload) {
  return request('/api/ai/analyze', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

window.CorigndaAPI = {
  getCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  uploadImage,
  analyzeQuestion
};

