const DRAFT_KEY = 'corignda_question_draft';

const titleInput = document.getElementById('titleInput');
const subjectInput = document.getElementById('subjectInput');
const questionInput = document.getElementById('questionInput');
const imageInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');
const analyzeBtn = document.getElementById('analyzeBtn');
const analysisInput = document.getElementById('analysisInput');
const mistakeReasonInput = document.getElementById('mistakeReasonInput');
const knowledgePointInput = document.getElementById('knowledgePointInput');
const nextBtn = document.getElementById('nextBtn');

let selectedImages = [];

function saveDraft(draft) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

imageInput.addEventListener('change', async () => {
  const files = Array.from(imageInput.files || []);

  for (const file of files) {
    try {
      const url = await window.CorigndaAPI.uploadImage(file);

      selectedImages.push(url);

      const img = document.createElement('img');
      img.src = url;
      img.className = 'preview-image';
      imagePreview.appendChild(img);
    } catch (error) {
      console.error(error);
      alert('图片上传失败：' + error.message);
    }
  }

  imageInput.value = '';
});

async function handleAnalyze() {
  const title = titleInput.value.trim();
  const question = questionInput.value.trim();

  if (!question && selectedImages.length === 0) {
    alert('请先填写题目内容或上传题目图片');
    return;
  }

  if (!question && selectedImages.length > 0) {
    alert('当前 AI 暂不支持识别图片，请先填写题目文字。');
    return;
  }

  const formInputs = [
    titleInput,
    subjectInput,
    questionInput,
    analysisInput,
    mistakeReasonInput,
    knowledgePointInput,
    imageInput
  ];

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'AI 分析中...';

  formInputs.forEach((input) => {
    input.disabled = true;
  });

  try {
    const result = await window.CorigndaAPI.analyzeQuestion({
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

    alert('AI 分析完成，请检查内容');
  } catch (error) {
    console.error(error);
    alert(error.message || 'AI 分析失败，请手动填写');
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'AI 分析题目';

    formInputs.forEach((input) => {
      input.disabled = false;
    });
  }
}

analyzeBtn.addEventListener('click', handleAnalyze);

nextBtn.addEventListener('click', () => {
  const title = titleInput.value.trim();
  const question = questionInput.value.trim();

  if (!title || !question) {
    alert('请先填写题目标题和题目内容');
    return;
  }

  const draft = {
    title,
    subject: subjectInput.value.trim(),
    question,
    analysis: analysisInput.value.trim(),
    mistakeReason: mistakeReasonInput.value.trim(),
    knowledgePoint: knowledgePointInput.value.trim(),
    images: selectedImages,
    createdAt: new Date().toISOString()
  };

  saveDraft(draft);

  window.location.href =
    'collections.html?action=select&from=upload';
});
