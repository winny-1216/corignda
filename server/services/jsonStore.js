const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const collectionsPath = path.join(dataDir, 'collections.json');
const questionsPath = path.join(dataDir, 'questions.json');

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function readJson(filePath, fallback) {
  ensureDataDir();

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
    return fallback;
  }

  let raw = fs.readFileSync(filePath, 'utf8');

  // 去掉 UTF-8 BOM
  if (raw.charCodeAt(0) === 0xFEFF) {
    raw = raw.slice(1);
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error(`JSON 解析失败：${filePath}`, error);
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function normalizeCollection(item) {
  const now = new Date().toISOString();

  return {
    id: String(item.id),
    title: item.title || item.name || '未命名错题集',
    subject: item.subject || '',
    createdAt: item.createdAt || item.createTime || now,
    updatedAt: item.updatedAt || item.updateTime || now
  };
}

function normalizeQuestion(item) {
  const now = new Date().toISOString();

  let images = [];

  if (Array.isArray(item.images)) {
    images = item.images;
  } else if (item.imgUrl) {
    images = [item.imgUrl];
  } else if (item.imageUrl) {
    images = [item.imageUrl];
  }

  return {
    id: String(item.id),
    collectionId: String(
      item.collectionId ?? item.bookId ?? ''
    ),
    title: item.title || '',
    subject: item.subject || '',
    question: item.question || item.content || '',
    analysis: item.analysis || '',
    mistakeReason: item.mistakeReason || '',
    knowledgePoint: item.knowledgePoint || '',
    images,
    createdAt: item.createdAt || item.createTime || now,
    updatedAt: item.updatedAt || item.updateTime || now
  };
}

function getCollections() {
  const collections = readJson(collectionsPath, []);

  if (!Array.isArray(collections)) {
    return [];
  }

  return collections.map(normalizeCollection);
}

function saveCollections(collections) {
  writeJson(collectionsPath, collections);
}

function getQuestions() {
  const questions = readJson(questionsPath, []);

  if (!Array.isArray(questions)) {
    return [];
  }

  return questions.map(normalizeQuestion);
}

function saveQuestions(questions) {
  writeJson(questionsPath, questions);
}

module.exports = {
  getCollections,
  saveCollections,
  getQuestions,
  saveQuestions
};
