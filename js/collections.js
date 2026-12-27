const collectionList = document.getElementById('collectionList');
const emptyState = document.getElementById('emptyState');
const subjectFilter = document.getElementById('subjectFilter');

const createModal = document.getElementById('createModal');
const createCollectionBtn = document.getElementById('createCollectionBtn');
const cancelCreateBtn = document.getElementById('cancelCreateBtn');
const confirmCreateBtn = document.getElementById('confirmCreateBtn');
const titleInput = document.getElementById('collectionTitle');
const subjectInput = document.getElementById('collectionSubject');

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
    ...new Set(collections.map((item) => item.subject).filter(Boolean))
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
        <a class="btn btn-primary btn-small" href="questions.html?collectionId=${encodeURIComponent(collection.id)}">
          查看题目
        </a>
        <button class="btn btn-danger btn-small" data-delete-id="${escapeHTML(collection.id)}">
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
    const collections = await window.CorigndaAPI.getCollections(subject);
    renderSubjectOptions(collections);
    renderCollections(collections);
  } catch (error) {
    console.error(error);
    alert('加载错题集失败：' + error.message);
  }
}

function openCreateModal() {
  titleInput.value = '';
  subjectInput.value = '';
  createModal.style.display = 'flex';
  titleInput.focus();
}

function closeCreateModal() {
  createModal.style.display = 'none';
}

async function handleCreateCollection() {
  const title = titleInput.value.trim();
  const subject = subjectInput.value.trim();

  if (!title) {
    alert('请输入错题集名称');
    return;
  }

  try {
    await window.CorigndaAPI.createCollection({
      title,
      subject
    });

    closeCreateModal();
    await loadCollections();
  } catch (error) {
    console.error(error);
    alert('创建失败：' + error.message);
  }
}

async function handleDeleteCollection(event) {
  const button = event.target.closest('[data-delete-id]');

  if (!button) return;

  const id = button.dataset.deleteId;
  const confirmed = confirm('确定删除这个错题集吗？该操作不可撤销。');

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

subjectFilter.addEventListener('change', loadCollections);
collectionList.addEventListener('click', handleDeleteCollection);

loadCollections();
