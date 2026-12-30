const questionListEl = document.getElementById('questionList');
const collectionTitleEl = document.getElementById('collectionTitle');
const collectionInfoEl = document.getElementById('collectionInfo');
const createQuestionBtn = document.getElementById('createQuestionBtn');

const modalEl = document.getElementById('questionModal');
const modalTitleEl = document.getElementById('modalTitle');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelBtn');
const questionForm = document.getElementById('questionForm');

const titleInput = document.getElementById('titleInput');
const subjectInput = document.getElementById('subjectInput');
const contentInput = document.getElementById('contentInput');
const analysisInput = document.getElementById('analysisInput');
const mistakeReasonInput = document.getElementById('mistakeReasonInput');
const knowledgePointInput = document.getElementById('knowledgePointInput');

const imageInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');

const detailModalEl = document.getElementById('questionDetailModal');
const detailContentEl = document.getElementById('questionDetailContent');
const closeDetailBtn = document.getElementById('closeDetailBtn');

const params = new URLSearchParams(window.location.search);
const collectionId = params.get('collectionId');

const shouldCreateFromDraft = params.get('draft') === '1';

let currentQuestions = [];
let editingQuestionId = null;
let selectedImages = [];

function escapeHTML(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getQuestionImages(question) {
  if (Array.isArray(question?.images)) {
    return question.images.filter(Boolean);
  }

  if (question?.imageUrl) {
    return [question.imageUrl];
  }

  if (question?.imgUrl) {
    return [question.imgUrl];
  }

  return [];
}

function openModal(question = null) {
  editingQuestionId = question ? question.id : null;
  modalTitleEl.textContent = question ? '编辑题目' : '新建题目';

  titleInput.value = question?.title || '';
  subjectInput.value = question?.subject || '';
  contentInput.value = question?.question || question?.content || '';
  analysisInput.value = question?.analysis || '';
  mistakeReasonInput.value = question?.mistakeReason || '';
  knowledgePointInput.value = question?.knowledgePoint || '';

  selectedImages = question ? getQuestionImages(question) : [];
  imageInput.value = '';

  renderImagePreview();
  modalEl.classList.add('show');
}

function closeModal() {
  modalEl.classList.remove('show');
  editingQuestionId = null;
  selectedImages = [];
  questionForm.reset();
  imagePreview.innerHTML = '';
}

function renderImagePreview() {
  if (!selectedImages.length) {
    imagePreview.innerHTML = '';
    return;
  }

  imagePreview.innerHTML = selectedImages.map((imageUrl, index) => `
    <div class="image-preview-item">
      <img src="${escapeHTML(imageUrl)}" alt="题目图片预览" />
      <button
        type="button"
        class="remove-image-btn"
        data-image-index="${index}"
      >
        删除
      </button>
    </div>
  `).join('');
}

async function loadCollectionInfo() {
  try {
    const collections = await CorigndaAPI.getCollections();
    const collection = collections.find(
      (item) => String(item.id) === String(collectionId)
    );

    if (collection) {
      collectionTitleEl.textContent =
        collection.title || collection.name || '错题列表';
      collectionInfoEl.textContent = `共 ${currentQuestions.length} 道题`;
    } else {
      collectionTitleEl.textContent = '错题列表';
      collectionInfoEl.textContent = '未找到对应错题集';
    }
  } catch (error) {
    console.error(error);
  }
}

async function createQuestionFromDraft() {
  const draftRaw = localStorage.getItem('corignda_question_draft');

  if (!draftRaw) {
    return;
  }

  let draft;

  try {
    draft = JSON.parse(draftRaw);
  } catch (error) {
    console.error(error);
    localStorage.removeItem('corignda_question_draft');
    return;
  }

  try {
    await window.CorigndaAPI.createQuestion({
      collectionId: String(collectionId),
      title: draft.title || '',
      subject: draft.subject || '',
      question: draft.question || '',
      analysis: draft.analysis || '',
      mistakeReason: draft.mistakeReason || '',
      knowledgePoint: draft.knowledgePoint || '',
      images: Array.isArray(draft.images) ? draft.images : []
    });

    localStorage.removeItem('corignda_question_draft');

    alert('题目已自动保存');
  } catch (error) {
    console.error(error);
    alert('草稿保存失败，请手动录入：' + error.message);
  }
}

async function loadQuestions() {
  if (!collectionId) {
    questionListEl.innerHTML = `
      <div class="empty-state">
        缺少错题集 ID，请先选择或创建一个错题集。
      </div>
    `;

    createQuestionBtn.disabled = true;
    return;
  }

  createQuestionBtn.disabled = false;

  questionListEl.innerHTML = '<div class="loading">加载中...</div>';

  try {
    currentQuestions = await CorigndaAPI.getQuestions(collectionId);
    renderQuestions();
    await loadCollectionInfo();
  } catch (error) {
    console.error(error);
    questionListEl.innerHTML = `
      <div class="empty-state">加载失败：${escapeHTML(error.message)}</div>
    `;
  }
}

function renderQuestions() {
  if (!currentQuestions.length) {
    questionListEl.innerHTML = `
      <div class="empty-state">
        暂无题目，点击右上角“新建题目”添加。
      </div>
    `;

    collectionInfoEl.textContent = '共 0 道题';
    return;
  }

  questionListEl.innerHTML = currentQuestions.map((question) => {
    const images = getQuestionImages(question);
    const content = question.question || question.content || '';

    return `
      <article
        class="question-card"
        data-id="${escapeHTML(question.id)}"
        tabindex="0"
        role="button"
        aria-label="查看题目详情"
      >
        <div class="question-card-header">
          <h3>${escapeHTML(question.title || '未命名题目')}</h3>
          <span class="tag">
            ${escapeHTML(question.subject || '未分类')}
          </span>
        </div>

        <p class="question-preview">
          ${escapeHTML(content)}
        </p>

        ${images.length ? `
          <div class="question-images">
            ${images.slice(0, 3).map((imageUrl) => `
              <img
                class="question-image"
                src="${escapeHTML(imageUrl)}"
                alt="题目图片"
              />
            `).join('')}
          </div>
        ` : ''}

        <div class="question-card-footer">
          <span class="question-detail-hint">点击查看详情</span>

          <div class="question-actions">
            <button
              class="btn btn-secondary btn-small"
              data-action="edit"
            >
              编辑
            </button>
            <button
              class="btn btn-danger btn-small"
              data-action="delete"
            >
              删除
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  collectionInfoEl.textContent = `共 ${currentQuestions.length} 道题`;
}

function openQuestionDetail(question) {
  const images = getQuestionImages(question);
  const content = question.question || question.content || '';

  detailContentEl.innerHTML = `
    <div class="detail-header">
      <h2 data-detail-id="${escapeHTML(question.id)}">
        ${escapeHTML(question.title || '未命名题目')}
      </h2>
      <span class="tag">
        ${escapeHTML(question.subject || '未分类')}
      </span>
    </div>

    <div class="detail-section">
      <h4>题目内容</h4>
      <p>${escapeHTML(content)}</p>
    </div>

    ${images.length ? `
      <div class="detail-section">
        <h4>题目图片</h4>
        <div class="detail-images">
          ${images.map((imageUrl) => `
            <img
              src="${escapeHTML(imageUrl)}"
              alt="题目图片"
            />
          `).join('')}
        </div>
      </div>
    ` : ''}

    ${question.analysis ? `
      <div class="detail-section">
        <h4>解析</h4>
        <p>${escapeHTML(question.analysis)}</p>
      </div>
    ` : ''}

    ${question.mistakeReason ? `
      <div class="detail-section">
        <h4>错因分析</h4>
        <p>${escapeHTML(question.mistakeReason)}</p>
      </div>
    ` : ''}

    ${question.knowledgePoint ? `
      <div class="detail-section">
        <h4>知识点</h4>
        <p>${escapeHTML(question.knowledgePoint)}</p>
      </div>
    ` : ''}

    <div class="detail-actions">
      <button
        class="btn btn-secondary"
        data-detail-action="edit"
      >
        编辑
      </button>
      <button
        class="btn btn-danger"
        data-detail-action="delete"
      >
        删除
      </button>
    </div>
  `;

  detailModalEl.classList.add('show');
}

function closeQuestionDetail() {
  detailModalEl.classList.remove('show');
  detailContentEl.innerHTML = '';
}

async function handleAnalyze() {
  const analyzeBtn = document.getElementById('analyzeBtn');
  const title = titleInput.value.trim();
  const question = contentInput.value.trim();

  if (!question && !selectedImages.length) {
    alert('请先填写题目内容或上传题目图片，再进行 AI 分析');
    return;
  }

  if (!question && selectedImages.length > 0) {
    alert('当前 AI 暂不支持识别图片，请先填写题目文字后再分析。');
    return;
  }

  const formInputs = [
    titleInput,
    subjectInput,
    contentInput,
    analysisInput,
    mistakeReasonInput,
    knowledgePointInput,
    imageInput
  ];

  if (analyzeBtn) {
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'AI 分析中...';
  }

  formInputs.forEach((input) => {
    input.disabled = true;
  });

  try {
    const result = await CorigndaAPI.analyzeQuestion({
      title,
      question,
      subject: subjectInput.value.trim(),
      knowledgePoint: knowledgePointInput.value.trim(),
      images: selectedImages
    });

    if (result.analysis) {
      analysisInput.value = result.analysis;
    }

    if (result.mistakeReason) {
      mistakeReasonInput.value = result.mistakeReason;
    }

    if (result.knowledgePoint) {
      knowledgePointInput.value = result.knowledgePoint;
    }

    if (result.suggestion) {
      console.log('AI 学习建议：', result.suggestion);
    }

    alert('AI 分析完成，请检查并补充内容');
  } catch (error) {
    console.error(error);
    alert(error.message || 'AI 分析失败，请手动填写');
  } finally {
    if (analyzeBtn) {
      analyzeBtn.disabled = false;
      analyzeBtn.textContent = 'AI 分析题目';
    }

    formInputs.forEach((input) => {
      input.disabled = false;
    });
  }
}

async function handleSubmit(event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const question = contentInput.value.trim();

  if (!title || !question) {
    alert('请填写题目标题和题目内容');
    return;
  }

  const payload = {
    collectionId: String(collectionId),
    title,
    subject: subjectInput.value.trim(),
    question,
    analysis: analysisInput.value.trim(),
    mistakeReason: mistakeReasonInput.value.trim(),
    knowledgePoint: knowledgePointInput.value.trim(),
    images: [...selectedImages]
  };

  try {
    if (editingQuestionId) {
      await CorigndaAPI.updateQuestion(editingQuestionId, payload);
    } else {
      await CorigndaAPI.createQuestion(payload);
    }

    closeModal();
    await loadQuestions();
  } catch (error) {
    console.error(error);
    alert(error.message || '保存失败');
  }
}

async function handleListClick(event) {
  const actionButton = event.target.closest('button[data-action]');

  if (actionButton) {
    event.stopPropagation();

    const card = actionButton.closest('.question-card');
    const id = card?.dataset.id;
    const action = actionButton.dataset.action;

    const question = currentQuestions.find(
      (item) => String(item.id) === String(id)
    );

    if (!question) return;

    if (action === 'edit') {
      openModal(question);
    }

    if (action === 'delete') {
      if (!confirm('确定删除这道题吗？')) return;

      try {
        await CorigndaAPI.deleteQuestion(id);
        await loadQuestions();
      } catch (error) {
        alert(error.message || '删除失败');
      }
    }

    return;
  }

  const card = event.target.closest('.question-card');

  if (!card) return;

  const id = card.dataset.id;
  const question = currentQuestions.find(
    (item) => String(item.id) === String(id)
  );

  if (question) {
    openQuestionDetail(question);
  }
}

async function handleDetailAction(event) {
  const button = event.target.closest('[data-detail-action]');
  if (!button) return;

  const detailTitle = detailContentEl.querySelector('[data-detail-id]');
  const id = detailTitle?.dataset.detailId;
  const action = button.dataset.detailAction;

  const question = currentQuestions.find(
    (item) => String(item.id) === String(id)
  );

  if (!question) return;

  if (action === 'edit') {
    closeQuestionDetail();
    openModal(question);
  }

  if (action === 'delete') {
    if (!confirm('确定删除这道题吗？')) return;

    try {
      await CorigndaAPI.deleteQuestion(question.id);
      closeQuestionDetail();
      await loadQuestions();
    } catch (error) {
      alert(error.message || '删除失败');
    }
  }
}

function handleCardKeydown(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return;

  const card = event.target.closest('.question-card');
  if (!card) return;

  event.preventDefault();

  const question = currentQuestions.find(
    (item) => String(item.id) === String(card.dataset.id)
  );

  if (question) {
    openQuestionDetail(question);
  }
}

createQuestionBtn.addEventListener('click', () => openModal());
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
questionForm.addEventListener('submit', handleSubmit);

questionListEl.addEventListener('click', handleListClick);
questionListEl.addEventListener('keydown', handleCardKeydown);

closeDetailBtn.addEventListener('click', closeQuestionDetail);
detailModalEl.addEventListener('click', (event) => {
  if (event.target === detailModalEl) {
    closeQuestionDetail();
  }
});
detailContentEl.addEventListener('click', handleDetailAction);

imageInput.addEventListener('change', async () => {
  const files = Array.from(imageInput.files || []);
  if (!files.length) return;

  try {
    for (const file of files) {
      const imageUrl = await CorigndaAPI.uploadImage(file);
      selectedImages.push(imageUrl);
    }

    renderImagePreview();
  } catch (error) {
    console.error(error);
    alert(error.message || '图片上传失败');
  } finally {
    imageInput.value = '';
  }
});

imagePreview.addEventListener('click', (event) => {
  const removeBtn = event.target.closest('.remove-image-btn');
  if (!removeBtn) return;

  const index = Number(removeBtn.dataset.imageIndex);
  selectedImages.splice(index, 1);
  renderImagePreview();
});

modalEl.addEventListener('click', (event) => {
  if (event.target === modalEl) closeModal();
});

const analyzeBtn = document.getElementById('analyzeBtn');

if (analyzeBtn) {
  analyzeBtn.addEventListener('click', handleAnalyze);
}

async function initQuestionsPage() {
  if (!collectionId) {
    questionListEl.innerHTML = `
      <div class="empty-state">
        缺少错题集 ID，请先选择或创建一个错题集。
      </div>
    `;

    createQuestionBtn.disabled = true;
    return;
  }

  createQuestionBtn.disabled = false;

  await loadQuestions();

  if (shouldCreateFromDraft) {
    await createQuestionFromDraft();
    await loadQuestions();
  }
}

initQuestionsPage();
