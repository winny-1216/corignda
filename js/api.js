const USE_MOCK = true;
const API_BASE = '';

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
    question: '已知函数 f(x)=x²-2x，求它的单调递增区间。',
    analysis: 'f(x)=(x-1)²-1，对称轴为 x=1，因此单调递增区间为 [1,+∞)。',
    mistakeReason: '混淆了二次函数的对称轴和单调区间。',
    subject: '数学',
    knowledgePoint: '二次函数',
    imageUrl: '',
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

  const result = await response.json();

  if (!response.ok || result.code !== 0) {
    throw new Error(result.message || '请求失败');
  }

  return result.data;
}

async function getCollections(subject = '') {
  if (USE_MOCK) {
    const collections = getMockCollections();

    return subject
      ? collections.filter((item) => item.subject === subject)
      : collections;
  }

  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return request(`/api/collections${query}`);
}

async function createCollection(data) {
  if (USE_MOCK) {
    const collections = getMockCollections();
    const now = new Date().toISOString();

    const item = {
      id: `c_${Date.now()}`,
      ...data,
      createdAt: now,
      updatedAt: now
    };

    collections.unshift(item);
    writeJSON(COLLECTIONS_KEY, collections);
    return item;
  }

  return request('/api/collections', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function updateCollection(id, data) {
  if (USE_MOCK) {
    const collections = getMockCollections();
    const index = collections.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('错题集不存在');

    collections[index] = {
      ...collections[index],
      ...data,
      updatedAt: new Date().toISOString()
    };

    writeJSON(COLLECTIONS_KEY, collections);
    return collections[index];
  }

  return request(`/api/collections/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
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

async function getQuestions(collectionId) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    return questions.filter((item) => item.collectionId === collectionId);
  }

  return request(`/api/collections/${collectionId}/questions`);
}

window.CorigndaAPI = {
  getCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  getQuestions
};
