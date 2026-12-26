const DRAFT_PREFIX = 'corignda_draft_';

function saveDraft(key, data) {
  try {
    localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('保存草稿失败：', error);
    return false;
  }
}

function getDraft(key) {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error('读取草稿失败：', error);
    return null;
  }
}

function clearDraft(key) {
  localStorage.removeItem(DRAFT_PREFIX + key);
}

window.CorigndaStorage = {
  saveDraft,
  getDraft,
  clearDraft
};
