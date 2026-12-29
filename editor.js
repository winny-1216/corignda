(function () {
  const API = window.CorignaAPI;
  const fileInput = document.getElementById('fileInput');
  const imgPreview = document.getElementById('imgPreview');
  const collectionIdEl = document.getElementById('collectionId');
  const titleEl = document.getElementById('title');
  const questionEl = document.getElementById('question');
  const analysisEl = document.getElementById('analysis');
  const reasonEl = document.getElementById('reason');
  const knowledgePointEl = document.getElementById('knowledgePoint');
  const saveBtn = document.getElementById('saveBtn');
  const aiBtn = document.getElementById('aiBtn');
  const delBtn = document.getElementById('delBtn');
  const pageTitle = document.getElementById('pageTitle');

  const params = new URLSearchParams(location.search);
  const editId = params.get('id');
  let isDirty = false;
  let images = [];
  let editingItem = null;

  function markDirty() {
    isDirty = true;
    saveDraft();
  }

  function saveDraft() {
    localStorage.setItem('draft_editor', JSON.stringify({
      collectionId: collectionIdEl.value,
      title: titleEl.value,
      question: questionEl.value,
      analysis: analysisEl.value,
      reason: reasonEl.value,
      knowledgePoint: knowledgePointEl.value
    }));
  }

  function restoreDraft() {
    const raw = localStorage.getItem('draft_editor');
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      collectionIdEl.value = d.collectionId || collectionIdEl.value;
      titleEl.value = d.title || '';
      questionEl.value = d.question || '';
      analysisEl.value = d.analysis || '';
      reasonEl.value = d.reason || '';
      knowledgePointEl.value = d.knowledgePoint || '';
      if (d.title || d.question) isDirty = true;
    } catch (e) {}
  }

  [titleEl, questionEl, analysisEl, reasonEl, knowledgePointEl, collectionIdEl]
    .forEach(el => el.addEventListener('input', markDirty));

  function renderImages() {
    imgPreview.innerHTML = '';
    images.forEach((src, idx) => {
      const item = document.createElement('div');
      item.className = 'img-item';
      item.innerHTML = `< img src="${src}"><button class="img-del" data-idx="${idx}">×</button>`;
      imgPreview.appendChild(item);
    });
    imgPreview.querySelectorAll('.img-del').forEach(btn => {
      btn.addEventListener('click', () => {
        images.splice(Number(btn.dataset.idx), 1);
        renderImages();
        isDirty = true;
      });
    });
  }

  fileInput.addEventListener('change', async () => {
    const files = Array.from(fileInput.files);
    fileInput.value = '';
    for (const file of files) {
      const preview = URL.createObjectURL(file);
      images.push(preview);
      renderImages();
      isDirty = true;
      try {
        const url = await API.uploadImage(file);
        const idx = images.indexOf(preview);
        if (idx > -1) images[idx] = url;
        renderImages();
      } catch (e) {
        alert(e.message || '图片上传失败');
      }
    }
  });

  async function loadCollections() {
    try {
      const list = await API.getCollections();
      collectionIdEl.innerHTML = '';
      (list || []).forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name || c.subject || c.id;
        collectionIdEl.appendChild(opt);
      });
    } catch (e) {
      collectionIdEl.innerHTML = '<option value="c_demo_1">默认错题集</option>';
    }
  }

  async function loadEditing() {
    if (!editId) return;
    pageTitle.textContent = '错题编辑';
    try {
      const all = await API.getQuestions();
      const item = (all || []).find(q => String(q.id) === String(editId));
      if (!item) return alert('错题不存在');
      editingItem = item;
      collectionIdEl.value = item.collectionId || '';
      titleEl.value = item.title || '';
      questionEl.value = item.question || '';
      analysisEl.value = item.analysis || '';
      reasonEl.value = item.mistakeReason || '';
      knowledgePointEl.value = item.knowledgePoint || '';
      const img = item.imageUrl || item.imgUrl;
      images = img ? [img] : [];
      renderImages();
      isDirty = false;
    } catch (e) {
      alert('加载失败：' + e.message);
    }
  }

  aiBtn.addEventListener('click', () => {
    aiBtn.textContent = '分析中...';
    aiBtn.disabled = true;
    setTimeout(() => {
      questionEl.value = questionEl.value || '（AI 识别出的题目）';
      analysisEl.value = analysisEl.value || '（AI 给出的解析）';
      reasonEl.value = reasonEl.value || '（AI 给出的错因分析）';
      aiBtn.textContent = 'AI 重新分析';
      aiBtn.disabled = false;
      isDirty = true;
      alert('分析完成，内容已回填，可手动修改');
    }, 800);
  });

  saveBtn.addEventListener('click', async () => {
    if (!titleEl.value.trim() || !questionEl.value.trim()) {
      alert('标题和题目为必填项');
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = '保存中...';
    const payload = {
      collectionId: collectionIdEl.value,
      title: titleEl.value.trim(),
      question: questionEl.value.trim(),
      analysis: analysisEl.value.trim(),
      mistakeReason: reasonEl.value.trim(),
      knowledgePoint: knowledgePointEl.value.trim(),
      imageUrl: images[0] || ''
    };
    try {
      let saved;
      if (editId) {
        saved = await API.updateQuestion(editId, payload);
      } else {
        saved = await API.createQuestion(payload);
      }
      isDirty = false;
      localStorage.removeItem('draft_editor');
      alert('保存成功');
      location.href = 'detail.html?id=' + (saved.id || editId);
    } catch (e) {
      alert('保存失败：' + e.message);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = '保存';
    }
  });

  delBtn.addEventListener('click', async () => {
    if (!editId) return alert('当前是新增模式，没有可删除的错题');
    if (!confirm('确定删除这道错题吗？')) return;
    try {
      await API.deleteQuestion(editId);
      isDirty = false;
      localStorage.removeItem('draft_editor');
      alert('已删除');
      location.href = 'questions.html';
    } catch (e) {
      alert('删除失败：' + e.message);
    }
  });

  window.addEventListener('beforeunload', e => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  (async function init() {
    await loadCollections();
    await loadEditing();
    if (!editId) restoreDraft();
  })();
})();