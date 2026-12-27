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

  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw new Error('服务器返回了无法解析的数据');
  }

  if (!response.ok) {
    throw new Error(result.msg || result.message || '请求失败');
  }

  // 后端直接返回数组或对象，没有 { code, data } 包装
  return result;
}

async function getCollections(subject = '') {
  if (USE_MOCK) {
    const collections = getMockCollections();

    return subject
      ? collections.filter((item) => item.subject === subject)
      : collections;
  }

  const list = await request('/api/book');

  // 后端目前只保存 name，没有 subject、createdAt、updatedAt
  const normalized = list.map((item) => ({
    id: item.id,
    title: item.name,
    name: item.name,
    subject: item.subject || '',
    createdAt: item.createdAt || '',
    updatedAt: item.updatedAt || ''
  }));

  return subject
    ? normalized.filter((item) => item.subject === subject)
    : normalized;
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

  const name = data.title || data.name;

  const created = await request('/api/book', {
    method: 'POST',
    body: JSON.stringify({ name })
  });

  return {
    id: created.id,
    title: created.name,
    name: created.name,
    subject: data.subject || '',
    createdAt: created.createdAt || '',
    updatedAt: created.updatedAt || ''
  };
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

  const name = data.title || data.name;

  const updated = await request(`/api/book/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name })
  });

  return {
    id: updated.id,
    title: updated.name,
    name: updated.name,
    subject: data.subject || '',
    createdAt: updated.createdAt || '',
    updatedAt: updated.updatedAt || ''
  };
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

  return request(`/api/book/${id}`, {
    method: 'DELETE'
  });
}

async function getQuestions(collectionId) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    return questions.filter((item) => item.collectionId === collectionId);
  }

  const list = await request(`/api/error/${collectionId}`);

  // 后端字段：bookId、title、content、imgUrl
  // 前端页面可能使用：collectionId、question、imageUrl
  return list.map((item) => ({
    id: item.id,
    collectionId: item.bookId,
    bookId: item.bookId,
    title: item.title,
    question: item.content,
    content: item.content,
    imageUrl: item.imgUrl,
    imgUrl: item.imgUrl,
    analysis: item.analysis || '',
    mistakeReason: item.mistakeReason || '',
    subject: item.subject || '',
    knowledgePoint: item.knowledgePoint || '',
    createdAt: item.createdAt || '',
    updatedAt: item.updatedAt || ''
  }));
}

async function createQuestion(data) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    const now = new Date().toISOString();

    const item = {
      id: `q_${Date.now()}`,
      ...data,
      createdAt: now,
      updatedAt: now
    };

    questions.unshift(item);
    writeJSON(QUESTIONS_KEY, questions);
    return item;
  }

  const payload = {
    bookId: Number(data.collectionId || data.bookId),
    title: data.title || '',
    content: data.question || data.content || '',
    imgUrl: data.imageUrl || data.imgUrl || ''
  };

  const created = await request('/api/error', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  return {
    id: created.id,
    collectionId: created.bookId,
    bookId: created.bookId,
    title: created.title,
    question: created.content,
    content: created.content,
    imageUrl: created.imgUrl,
    imgUrl: created.imgUrl
  };
}

async function updateQuestion(id, data) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    const index = questions.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('错题不存在');

    questions[index] = {
      ...questions[index],
      ...data,
      updatedAt: new Date().toISOString()
    };

    writeJSON(QUESTIONS_KEY, questions);
    return questions[index];
  }

  const payload = {
    title: data.title || '',
    content: data.question || data.content || '',
    imgUrl: data.imageUrl || data.imgUrl || ''
  };

  const updated = await request(`/api/error/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });

  return {
    id: updated.id,
    collectionId: updated.bookId,
    bookId: updated.bookId,
    title: updated.title,
    question: updated.content,
    content: updated.content,
    imageUrl: updated.imgUrl,
    imgUrl: updated.imgUrl
  };
}

async function deleteQuestion(id) {
  if (USE_MOCK) {
    const questions = getMockQuestions();
    const index = questions.findIndex((item) => item.id === id);

    if (index === -1) throw new Error('错题不存在');

    questions.splice(index, 1);
    writeJSON(QUESTIONS_KEY, questions);

    return { success: true };
  }

  return request(`/api/error/${id}`, {
    method: 'DELETE'
  });
}

async function uploadImage(file) {
  const formData = new FormData();
  formData.append('img', file);

  const response = await fetch(API_BASE + '/api/upload', {
    method: 'POST',
    body: formData
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.msg || '图片上传失败');
  }

  return result.imgUrl;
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
  uploadImage
};
