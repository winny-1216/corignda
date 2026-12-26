const USE_MOCK = true;
const API_BASE = 'http://localhost:3000';

const mockCollections = [
  {
    id: 'c_demo_1',
    title: '高一数学错题集',
    subject: '数学',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

const mockQuestions = [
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
    return subject
      ? mockCollections.filter((item) => item.subject === subject)
      : mockCollections;
  }

  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return request(`/api/collections${query}`);
}

async function createCollection(data) {
  if (USE_MOCK) {
    const now = new Date().toISOString();
    const item = {
      id: `c_${Date.now()}`,
      ...data,
      createdAt: now,
      updatedAt: now
    };
    mockCollections.unshift(item);
    return item;
  }

  return request('/api/collections', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function updateCollection(id, data) {
  if (USE_MOCK) {
    const index = mockCollections.findIndex((item) => item.id === id);
    if (index === -1) throw new Error('错题集不存在');

    mockCollections[index] = {
      ...mockCollections[index],
      ...data,
      updatedAt: new Date().toISOString()
    };
    return mockCollections[index];
  }

  return request(`/api/collections/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

async function deleteCollection(id) {
  if (USE_MOCK) {
    const index = mockCollections.findIndex((item) => item.id === id);
    if (index === -1) throw new Error('错题集不存在');
    mockCollections.splice(index, 1);
    return { success: true };
  }

  return request(`/api/collections/${id}`, {
    method: 'DELETE'
  });
}

async function getQuestions(collectionId) {
  if (USE_MOCK) {
    return mockQuestions.filter((item) => item.collectionId === collectionId);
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
