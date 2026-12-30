const collectionList = document.getElementById('collectionList');
const emptyState = document.getElementById('emptyState');
const subjectFilter = document.getElementById('subjectFilter');

const createModal = document.getElementById('createModal');
const createCollectionBtn = document.getElementById('createCollectionBtn');
const cancelCreateBtn = document.getElementById('cancelCreateBtn');
const confirmCreateBtn = document.getElementById('confirmCreateBtn');
const titleInput = document.getElementById('collectionTitle');
const subjectInput = document.getElementById('collectionSubject');

const urlParams = new URLSearchParams(window.location.search);
const isSelectMode = urlParams.get('action') === 'select';

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '未知时间';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderSubjectOptions(collections) {
  const subjects = [
    ...new Set(
      collections
        .map((item) => item.subject)
        .filter(Boolean)
    )
  ];

  const currentValue = subjectFilter.value;

  subjectFilter.innerHTML = '<option value="">全部科目</option>';

  subjects.forEach((subject) => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    subjectFilter.appendChild(option);
  });

  subjectFilter.value = currentValue;
}

function renderCollections(collections) {
  collectionList.innerHTML = '';

  if (collections.length === 0) {
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  collections.forEach((collection) => {
    const card = document.createElement('article');
    card.className = 'card collection-card';

    card.innerHTML = `
      <div class="collection-card-header">
        <h3>${escapeHTML(collection.title)}</h3>
        <span class="tag">${escapeHTML(collection.subject || '未分类')}</span>
      </div>

      <p class="muted">创建时间：${formatDate(collection.createdAt)}</p>
      <p class="muted">更新时间：${formatDate(collection.updatedAt)}</p>

      <div class="collection-actions">
       ${isSelectMode ? `
        <button
          type="button"
          class="btn btn-primary btn-small"
          data-select-id="${escapeHTML(collection.id)}"
        >
          选择此错题集
        </button>
      ` : `
        <a
          class="btn btn-primary btn-small"
          href="questions.html?collectionId=${encodeURIComponent(collection.id)}"
        >
          查看题目
        </a>
      `}


        <button
          class="btn btn-danger btn-small"
          data-delete-id="${escapeHTML(collection.id)}"
        >
          删除
        </button>
      </div>
    `;

    collectionList.appendChild(card);
  });
}

async function loadCollections() {
  const subject = subjectFilter.value;

  try {
    const allCollections =
      await window.CorigndaAPI.getCollections();

    const filteredCollections = subject
      ? allCollections.filter((item) => item.subject === subject)
      : allCollections;

    renderSubjectOptions(allCollections);
    renderCollections(filteredCollections);
  } catch (error) {
    console.error(error);
    alert('加载错题集失败：' + error.message);
  }
}

function openCreateModal() {
  titleInput.value = '';
  subjectInput.value = '';
  delete createModal.dataset.editingId;

  createModal.classList.add('show');
  titleInput.focus();
}

function closeCreateModal() {
  createModal.classList.remove('show');
}

async function handleCreateCollection() {
  const title = titleInput.value.trim();
  const subject = subjectInput.value.trim();

  if (!title) {
    alert('请输入错题集名称');
    return;
  }

  confirmCreateBtn.disabled = true;

  try {
    const createdCollection =
      await window.CorigndaAPI.createCollection({
        title,
        subject
      });

    closeCreateModal();

    if (isSelectMode && createdCollection?.id) {
      const hasDraft = Boolean(localStorage.getItem('corignda_question_draft'));

      const url = hasDraft
        ? `questions.html?collectionId=${encodeURIComponent(createdCollection.id)}&draft=1`
        : `questions.html?collectionId=${encodeURIComponent(createdCollection.id)}`;

      window.location.href = url;
      return;
    }


    subjectFilter.value = '';
    await loadCollections();
  } catch (error) {
    console.error(error);
    alert('创建失败：' + error.message);
  } finally {
    confirmCreateBtn.disabled = false;
  }
}


async function handleDeleteCollection(event) {
  const button = event.target.closest('[data-delete-id]');

  if (!button) return;

  const id = button.dataset.deleteId;
  const confirmed = confirm(
    '确定删除这个错题集吗？该错题集下的题目也会被删除。'
  );

  if (!confirmed) return;

  try {
    await window.CorigndaAPI.deleteCollection(id);
    await loadCollections();
  } catch (error) {
    console.error(error);
    alert('删除失败：' + error.message);
  }
}

createCollectionBtn.addEventListener('click', openCreateModal);
cancelCreateBtn.addEventListener('click', closeCreateModal);
confirmCreateBtn.addEventListener('click', handleCreateCollection);

createModal.addEventListener('click', (event) => {
  if (event.target === createModal) {
    closeCreateModal();
  }
});

[titleInput, subjectInput].forEach((input) => {
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleCreateCollection();
    }
  });
});

subjectFilter.addEventListener('change', loadCollections);
collectionList.addEventListener('click', handleDeleteCollection);

collectionList.addEventListener('click', (event) => {
  const selectButton = event.target.closest('[data-select-id]');

  if (!selectButton || !isSelectMode) return;

  const collectionId = selectButton.dataset.selectId;
  const hasDraft = Boolean(localStorage.getItem('corignda_question_draft'));

  const url = hasDraft
    ? `questions.html?collectionId=${encodeURIComponent(collectionId)}&draft=1`
    : `questions.html?collectionId=${encodeURIComponent(collectionId)}`;

  window.location.href = url;
});


if (isSelectMode) {
  const pageTitle = document.querySelector('.page-title');
  const pageDescription = document.querySelector('.page-description');

  if (pageTitle) {
    pageTitle.textContent = '选择错题集';
  }

  if (pageDescription) {
    pageDescription.textContent = '选择已有错题集，或新建一个错题集后开始录入题目。';
  }
}


loadCollections();

if (urlParams.get('action') === 'create') {
  openCreateModal();
}