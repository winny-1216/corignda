(function () {
  const API = window.CorignaAPI;
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  const questionEl = document.getElementById('question');
  const analysisEl = document.getElementById('analysis');
  const reasonEl = document.getElementById('reason');
  const knowledgeEl = document.getElementById('knowledgePoint');
  const timeEl = document.getElementById('time');
  const imgBox = document.getElementById('imgBox');
  const editBtn = document.getElementById('editBtn');
  const delBtn = document.getElementById('delBtn');

  async function load() {
    if (!id) {
      questionEl.textContent = '（缺少错题 ID）';
      return;
    }
    try {
      const all = await API.getQuestions();
      const item = (all || []).find(q => String(q.id) === String(id));
      if (!item) {
        questionEl.textContent = '（未找到该错题）';
        return;
      }
      questionEl.textContent = item.question || '（无题目）';
      analysisEl.textContent = item.analysis || '（无解析）';
      reasonEl.textContent = item.mistakeReason || '（无错因分析）';
      knowledgeEl.textContent = item.knowledgePoint || '（无知识点）';
      timeEl.textContent = item.updatedAt || item.createdAt || '';
      const img = item.imageUrl || item.imgUrl;
      if (img) imgBox.innerHTML = `< img src="${img}" alt="题目图片">`;
      editBtn.onclick = () => location.href = 'editor.html?id=' + id;
      delBtn.onclick = async () => {
        if (!confirm('确定删除这道错题吗？')) return;
        try {
          await API.deleteQuestion(id);
          alert('已删除');
          location.href = 'questions.html';
        } catch (e) {
          alert('删除失败：' + e.message);
        }
      };
    } catch (e) {
      questionEl.textContent = '加载失败：' + e.message;
    }
  }

  load();
})();