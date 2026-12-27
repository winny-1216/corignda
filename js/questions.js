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
const contentInput = document.getElementById('contentInput');
const imageInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');

const params = new URLSearchParams(window.location.search);
const collectionId = params.get('collectionId');

let currentQuestions = [];
let editingQuestionId = null;
let selectedImageUrl = '';

function escapeHTML(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function openModal(question = null) {
  editingQuestionId = question ? question.id : null;
  modalTitleEl.textContent = question ? '编辑题目' : '新建题目';

  titleInput.value = question?.title || '';
  contentInput.value = question?.question || question?.content || '';
  selectedImageUrl = question?.imageUrl || question?.imgUrl || '';
  imageInput.value = '';

  renderImagePreview();
  modalEl.classList.add('show');
}

function closeModal() {
  modalEl.classList.remove('show');
  editingQuestionId = null;
  selectedImageUrl = '';
  questionForm.reset();
  imagePreview.innerHTML = '';
}

function renderImagePreview() {
  if (!selectedImageUrl) {
    imagePreview.innerHTML = '';
    return;
  }

  imagePreview.innerHTML = `
    <img src="${escapeHTML(selectedImageUrl)}" alt="题目图片预览" />
  `;
}

async function loadCollectionInfo() {
  try {
    const collections = await CorigndaAPI.getCollections();
    const collection = collections.find(
      (item) => String(item.id) === String(collectionId)
    );

    if (collection) {
      collectionTitleEl.textContent = collection.title || collection.name || '错题列表';
      collectionInfoEl.textContent = `共 ${currentQuestions.length} 道题`;
    } else {
      collectionTitleEl.textContent = '错题列表';
      collectionInfoEl.textContent = '未找到对应错题集';
    }
  } catch (error) {
    console.error(error);
  }
}

async function loadQuestions() {
  if (!collectionId) {
    questionListEl.innerHTML = '<div class="empty-state">缺少错题集 ID</div>';
    return;
  }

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
    return;
  }

  questionListEl.innerHTML = currentQuestions.map((question) => {
    const imageUrl = question.imageUrl || question.imgUrl || '';
    const content = question.question || question.content || '';

    return `
      <article class="question-card" data-id="${escapeHTML(question.id)}">
        <h3>${escapeHTML(question.title)}</h3>
        ${imageUrl ? `<img class="question-image" src="${escapeHTML(imageUrl)}" alt="题目图片" />` : ''}
        <div class="question-content">${escapeHTML(content)}</div>
        <div class="question-actions">
          <button class="btn btn-secondary" data-action="edit">编辑</button>
          <button class="btn btn-danger" data-action="delete">删除</button>
        </div>
      </article>
    `;
  }).join('');
}

async function handleSubmit(event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const content = contentInput.value.trim();

  if (!title || !content) {
    alert('请填写题目标题和内容');
    return;
  }

  try {
    let imageUrl = selectedImageUrl;

    if (imageInput.files.length > 0) {
      imageUrl = await CorigndaAPI.uploadImage(imageInput.files[0]);
    }

    const payload = {
      collectionId: Number(collectionId),
      title,
      question: content,
      imageUrl
    };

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
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const card = button.closest('.question-card');
  const id = card?.dataset.id;
  const action = button.dataset.action;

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
}

createQuestionBtn.addEventListener('click', () => openModal());
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
questionForm.addEventListener('submit', handleSubmit);
questionListEl.addEventListener('click', handleListClick);

imageInput.addEventListener('change', async () => {
  const file = imageInput.files[0];
  if (!file) return;

  try {
    selectedImageUrl = await CorigndaAPI.uploadImage(file);
    renderImagePreview();
  } catch (error) {
    console.error(error);
    alert(error.message || '图片上传失败');
  }
});

modalEl.addEventListener('click', (event) => {
  if (event.target === modalEl) closeModal();
});

loadQuestions();
