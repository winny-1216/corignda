const AI_API_URL = process.env.AI_API_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
const AI_MODEL = process.env.AI_MODEL || 'qwen-plus';
const AI_API_KEY = process.env.AI_API_KEY || '';
const TIMEOUT_MS = 15000;

const OUTPUT_FIELDS = ['analysis', 'mistakeReason', 'knowledgePoint', 'suggestion'];

class AiError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function buildPrompt({ title, question, subject, knowledgePoint, images }) {
  const imageNote = Array.isArray(images) && images.length
    ? `\n题目图片数量：${images.length}（如有图片识别结果请一并参考）`
    : '';

  return [
    '你是错题分析助手。请根据题目输出严格的 JSON 对象，不要输出 Markdown 代码块或多余文字。',
    'JSON 必须且只包含以下四个字符串字段：',
    'analysis（详细解析与解题步骤）、mistakeReason（常见错因分析）、',
    'knowledgePoint（涉及的知识点）、suggestion（针对性学习建议）。',
    '',
    `标题：${title || '（无）'}`,
    `学科：${subject || '（无）'}`,
    `已知知识点：${knowledgePoint || '（无）'}`,
    `题目：${question}`,
    imageNote
  ].join('\n');
}

async function requestAI(prompt) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  try {
    const resp = await fetch(AI_API_URL, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${AI_API_KEY}`
      },
      body: JSON.stringify({
        model: AI_MODEL,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: '只输出合法 JSON，不要 Markdown 代码块。' },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (resp.status === 401) {
      throw new AiError('AUTH_FAILED', 'API Key 无效，请手动填写', 502);
    }
    if (resp.status === 429) {
      throw new AiError('QUOTA_EXCEEDED', 'AI 额度不足或请求过于频繁，请手动填写', 502);
    }
    if (!resp.ok) {
      throw new AiError('AI_ERROR', `AI 服务异常（HTTP ${resp.status}），请手动填写`, 502);
    }

    const json = await resp.json();
    const content = json && json.choices && json.choices[0] && json.choices[0].message
      ? json.choices[0].message.content
      : '';

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      throw new AiError('BAD_FORMAT', 'AI 返回格式错误，请手动填写或重试', 502);
    }

    const data = {};
    for (const field of OUTPUT_FIELDS) {
      data[field] = typeof parsed[field] === 'string' ? parsed[field] : '';
    }
    return data;
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err.name === 'AbortError') {
      throw new AiError('TIMEOUT', 'AI 响应超时，请手动填写或重试', 504);
    }
    throw new AiError('AI_ERROR', 'AI 请求失败，请手动填写', 502);
  } finally {
    clearTimeout(timer);
  }
}

async function analyzeQuestion(input = {}) {
  const question = String(input.question || '').trim();
  if (!question) {
    throw new AiError('EMPTY_QUESTION', '题目内容不能为空', 400);
  }
  if (!AI_API_KEY) {
    throw new AiError('NO_API_KEY', 'AI 未配置，请手动填写', 503);
  }

  const prompt = buildPrompt({ ...input, question });
  return requestAI(prompt);
}

module.exports = { analyzeQuestion, AiError };
