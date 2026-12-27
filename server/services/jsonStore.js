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

function getCollections() {
  return readJson(collectionsPath, []);
}

function saveCollections(collections) {
  writeJson(collectionsPath, collections);
}

function getQuestions() {
  return readJson(questionsPath, []);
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
