// ==========================================================================
// Enterprise IT Support Agentic RAG Copilot - Frontend Application Logic
// ==========================================================================

const chat = document.getElementById('chat');
const form = document.getElementById('chatForm');
const question = document.getElementById('question');
const sendBtn = document.getElementById('sendBtn');
const trace = document.getElementById('trace');
const sourceBadge = document.getElementById('sourceBadge');
const sourceDetails = document.getElementById('sourceDetails');
const sourceUsed = document.getElementById('sourceUsed');
const flowSteps = document.querySelectorAll('.flow-step');
const clearChatBtn = document.getElementById('clearChatBtn');

// Configure Marked.js if loaded
if (window.marked) {
  marked.setOptions({
    gfm: true,
    breaks: true,
  });
}

function escapeHtml(s = '') {
  return String(s).replace(/[&<>'"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[c]));
}

function renderMarkdown(content = '') {
  if (window.marked && typeof marked.parse === 'function') {
    try {
      return marked.parse(content);
    } catch (e) {
      console.warn('Marked parsing error:', e);
    }
  }
  return escapeHtml(content).replace(/\n/g, '<br>');
}

// --------------------------------------------------------------------------
// Chat Message Rendering
// --------------------------------------------------------------------------

function addMessage(role, text, source = '', citations = []) {
  const wrap = document.createElement('div');
  wrap.className = `message ${role}`;

  if (role === 'user') {
    wrap.innerHTML = `
      <div class="bubble">
        <div class="bubble-header">
          <span class="speaker-name">You</span>
        </div>
        <div class="bubble-content">
          ${escapeHtml(text).replace(/\n/g, '<br>')}
        </div>
      </div>
    `;
  } else {
    // Assistant Message
    const badgeClass = source === 'private_kb' ? 'private_kb' : (source === 'web_search' ? 'web_search' : 'direct');
    const badgeText = source === 'private_kb' ? 'Private KB' : (source === 'web_search' ? 'Web Search Fallback' : (source || 'Assistant'));

    let citationsHtml = '';
    if (citations && citations.length > 0) {
      const citeItems = citations.map(c => {
        const isWeb = Boolean(c.url);
        const icon = isWeb ? '🌐' : '🔒';
        if (isWeb) {
          return `<a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer" class="citation-chip">${icon} ${escapeHtml(c.title)}</a>`;
        }
        return `<span class="citation-chip">${icon} ${escapeHtml(c.title)}</span>`;
      }).join('');

      citationsHtml = `
        <div class="citations-box">
          <div class="citations-title">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
            Evidence Citations
          </div>
          <div class="citations-list">${citeItems}</div>
        </div>
      `;
    }

    wrap.innerHTML = `
      <div class="avatar ai">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 2 7 12 12 22 7 12 2"/>
          <polyline points="2 17 12 22 22 17"/>
          <polyline points="2 12 12 17 22 12"/>
        </svg>
      </div>
      <div class="bubble">
        <div class="bubble-header">
          <span class="speaker-name">AI IT Support Copilot</span>
          <span class="badge-source ${badgeClass}">${escapeHtml(badgeText)}</span>
        </div>
        <div class="bubble-content markdown-body">
          ${renderMarkdown(text)}
        </div>
        ${citationsHtml}
        <div class="bubble-footer">
          <button class="btn-copy" onclick="copyBubbleText(this)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <span>Copy</span>
          </button>
        </div>
      </div>
    `;
  }

  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
  return wrap;
}

// Copy button helper
window.copyBubbleText = function(btn) {
  const bubble = btn.closest('.bubble');
  const content = bubble.querySelector('.markdown-body') || bubble.querySelector('.bubble-content');
  const text = content.innerText;
  navigator.clipboard.writeText(text).then(() => {
    const label = btn.querySelector('span');
    const oldText = label.textContent;
    label.textContent = 'Copied!';
    setTimeout(() => { label.textContent = oldText; }, 2000);
  });
};

// --------------------------------------------------------------------------
// Animated Thinking Loader
// --------------------------------------------------------------------------

let thinkingInterval = null;

const THINKING_MESSAGES = [
  'Routing query through LangGraph...',
  'Searching private Pinecone vector index...',
  'Evaluating retrieved document relevance...',
  'Checking evidence confidence grade...',
  'Generating verified, grounded response...'
];

function showThinkingLoader() {
  const wrap = document.createElement('div');
  wrap.className = 'message assistant loading';
  wrap.id = 'thinkingLoader';

  wrap.innerHTML = `
    <div class="avatar ai">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="12 2 2 7 12 12 22 7 12 2"/>
        <polyline points="2 17 12 22 22 17"/>
        <polyline points="2 12 12 17 22 12"/>
      </svg>
    </div>
    <div class="thinking-bubble">
      <div class="thinking-content">
        <div class="thinking-brain">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        </div>
        <div class="thinking-meta">
          <div class="thinking-title-row">
            <span class="thinking-title">Agent reasoning</span>
            <div class="dots-loader">
              <span></span><span></span><span></span>
            </div>
          </div>
          <span class="thinking-step-text" id="thinkingTicker">${THINKING_MESSAGES[0]}</span>
        </div>
      </div>
    </div>
  `;

  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;

  let msgIndex = 0;
  thinkingInterval = setInterval(() => {
    msgIndex = (msgIndex + 1) % THINKING_MESSAGES.length;
    const ticker = document.getElementById('thinkingTicker');
    if (ticker) {
      ticker.textContent = THINKING_MESSAGES[msgIndex];
    }
  }, 1400);
}

function removeThinkingLoader() {
  if (thinkingInterval) {
    clearInterval(thinkingInterval);
    thinkingInterval = null;
  }
  const loader = document.getElementById('thinkingLoader');
  if (loader) {
    loader.remove();
  }
}

// --------------------------------------------------------------------------
// Trace Rendering & State Machine Highlighting
// --------------------------------------------------------------------------

function renderTrace(items = [], isRunning = false) {
  if (isRunning) {
    trace.innerHTML = `
      <div class="trace-item active">
        <span class="trace-icon">▶</span>
        <span>Executing LangGraph Agent Workflow...</span>
      </div>
    `;
    return;
  }

  if (!items || items.length === 0) {
    trace.innerHTML = `
      <div class="empty">
        <div class="empty-icon">⚡</div>
        <p>No trace recorded for this query.</p>
      </div>
    `;
    return;
  }

  trace.innerHTML = items.map((step, idx) => {
    const isGood = step.includes('GOOD');
    const isWeak = step.includes('WEAK');
    const isWeb = step.includes('Web') || step.includes('Tavily');
    const isPrivate = step.includes('KB') || step.includes('Private');

    let badgeIcon = `${idx + 1}`;
    if (isGood) badgeIcon = '✓';
    else if (isWeak) badgeIcon = '⚠';
    else if (isWeb) badgeIcon = '🌐';
    else if (isPrivate) badgeIcon = '🔒';

    return `
      <div class="trace-item">
        <span class="trace-icon">${badgeIcon}</span>
        <span>${escapeHtml(step)}</span>
      </div>
    `;
  }).join('');
}

function updateWorkflowSteps(traceItems = []) {
  flowSteps.forEach(el => el.classList.remove('active', 'done'));

  if (!traceItems || traceItems.length === 0) return;

  const text = traceItems.join(' ').toLowerCase();

  if (text.includes('router') || text.includes('route')) {
    setFlowStep('route', 'done');
  }
  if (text.includes('private kb') || text.includes('retrieval')) {
    setFlowStep('retrieve', 'done');
  }
  if (text.includes('kb evidence grade') || text.includes('grade')) {
    setFlowStep('grade_kb', 'done');
  }
  if (text.includes('web fallback') || text.includes('tavily')) {
    setFlowStep('web', 'done');
  }
  if (text.includes('rewrite') || text.includes('retry')) {
    setFlowStep('rewrite', 'done');
  }
  if (text.includes('answer generation') || text.includes('grounded')) {
    setFlowStep('answer', 'done');
  }
}

function setFlowStep(key, status) {
  const el = document.querySelector(`.flow-step[data-step="${key}"]`);
  if (el) {
    el.classList.add(status);
  }
}

// --------------------------------------------------------------------------
// Core Query Execution
// --------------------------------------------------------------------------

async function askAgent(q) {
  if (!q || !q.trim()) return;
  const cleanQ = q.trim();

  // User Bubble
  addMessage('user', cleanQ);
  question.value = '';
  autoResizeTextarea();

  // Show Loaders
  showThinkingLoader();
  renderTrace([], true);

  if (sourceBadge) {
    sourceBadge.className = 'source-pill running';
    sourceBadge.textContent = 'RUNNING';
  }
  if (sourceDetails) sourceDetails.textContent = 'Graph state active...';
  if (sourceUsed) sourceUsed.textContent = 'Running';

  // Disable UI
  if (sendBtn) {
    sendBtn.disabled = true;
    var originalBtnContent = sendBtn.innerHTML;
    sendBtn.innerHTML = `<span class="spinner"></span> <span>Analyzing...</span>`;
  }

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: cleanQ }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || `Server responded with status ${res.status}`);
    }

    // Remove thinking indicator and render response
    removeThinkingLoader();
    addMessage('assistant', data.answer, data.source_used, data.citations || []);

    // Update Trace
    renderTrace(data.trace || []);
    updateWorkflowSteps(data.trace || []);

    // Update Source Badge
    const src = data.source_used || 'completed';
    if (sourceBadge) {
      sourceBadge.className = `source-pill ${src}`;
      sourceBadge.textContent = src.toUpperCase();
    }
    if (sourceUsed) sourceUsed.textContent = src;

    if (sourceDetails) {
      if (src === 'private_kb') {
        sourceDetails.textContent = 'Answered strictly from Pinecone Private KB';
      } else if (src === 'web_search') {
        sourceDetails.textContent = 'Answered via Tavily Web Search Fallback';
      } else {
        sourceDetails.textContent = `Completed (${src})`;
      }
    }

  } catch (err) {
    removeThinkingLoader();
    addMessage('assistant', `⚠️ **Error processing request:**\n\n${err.message}`, 'error');
    renderTrace([`Workflow execution failed: ${err.message}`]);

    if (sourceBadge) {
      sourceBadge.className = 'source-pill idle';
      sourceBadge.textContent = 'ERROR';
    }
    if (sourceUsed) sourceUsed.textContent = 'Error';
    if (sourceDetails) sourceDetails.textContent = err.message;
  } finally {
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.innerHTML = originalBtnContent;
    }
    question.focus();
  }
}

// --------------------------------------------------------------------------
// Event Listeners
// --------------------------------------------------------------------------

form.addEventListener('submit', e => {
  e.preventDefault();
  askAgent(question.value);
});

// Auto-expand textarea & Enter to send (Shift+Enter for newline)
function autoResizeTextarea() {
  question.style.height = 'auto';
  question.style.height = Math.min(question.scrollHeight, 160) + 'px';
}

question.addEventListener('input', autoResizeTextarea);

question.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (question.value.trim() && !sendBtn.disabled) {
      askAgent(question.value);
    }
  }
});

// Example queries
document.querySelectorAll('.example').forEach(btn => {
  btn.addEventListener('click', () => {
    const q = btn.getAttribute('data-q') || btn.textContent.trim();
    askAgent(q);
  });
});

// Clear Chat
clearChatBtn.addEventListener('click', () => {
  chat.innerHTML = `
    <div class="message assistant">
      <div class="avatar ai">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 2 7 12 12 22 7 12 2"/>
          <polyline points="2 17 12 22 22 17"/>
          <polyline points="2 12 12 17 22 12"/>
        </svg>
      </div>
      <div class="bubble">
        <div class="bubble-header">
          <span class="speaker-name">AI IT Support Copilot</span>
          <span class="badge-source system">Ready</span>
        </div>
        <div class="bubble-content markdown-body">
          <p>Conversation history cleared. Ready for your next IT support question!</p>
        </div>
      </div>
    </div>
  `;
  renderTrace([]);
  sourceBadge.className = 'source-pill idle';
  sourceBadge.textContent = 'IDLE';
  sourceDetails.textContent = 'Awaiting first query';
  flowSteps.forEach(el => el.classList.remove('active', 'done'));
});

// --------------------------------------------------------------------------
// Document Ingestion Modal & Drag-Drop
// --------------------------------------------------------------------------

const modal = document.getElementById('uploadModal');
const openUploadBtn = document.getElementById('openUpload');
const closeUploadBtn = document.getElementById('closeUpload');
const modalBackdrop = modal.querySelector('.modal-backdrop');
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const dropText = document.getElementById('dropText');
const uploadBtn = document.getElementById('uploadBtn');
const uploadStatus = document.getElementById('uploadStatus');

openUploadBtn.onclick = () => modal.classList.remove('hidden');
closeUploadBtn.onclick = () => modal.classList.add('hidden');
modalBackdrop.onclick = () => modal.classList.add('hidden');

fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    const f = fileInput.files[0];
    dropText.innerHTML = `Selected: <strong>${escapeHtml(f.name)}</strong> (${(f.size / 1024).toFixed(1)} KB)`;
  }
});

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  if (e.dataTransfer.files.length > 0) {
    fileInput.files = e.dataTransfer.files;
    const f = fileInput.files[0];
    dropText.innerHTML = `Selected: <strong>${escapeHtml(f.name)}</strong> (${(f.size / 1024).toFixed(1)} KB)`;
  }
});

uploadBtn.onclick = async () => {
  const file = fileInput.files[0];
  const key = document.getElementById('adminKey').value.trim();

  if (!file) {
    uploadStatus.className = 'upload-status error';
    uploadStatus.textContent = 'Please choose a document file first.';
    return;
  }

  uploadStatus.className = 'upload-status loading';
  uploadStatus.innerHTML = `<span class="spinner"></span> Chunking, embedding, and indexing into Pinecone...`;
  uploadBtn.disabled = true;

  const fd = new FormData();
  fd.append('file', file);

  try {
    const res = await fetch('/api/ingest', {
      method: 'POST',
      headers: { 'X-Admin-Key': key },
      body: fd,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'Upload failed');
    }

    uploadStatus.className = 'upload-status success';
    uploadStatus.innerHTML = `✓ Successfully indexed <strong>${escapeHtml(data.file)}</strong> into Pinecone (${data.chunks} chunks)!`;
    fileInput.value = '';
    dropText.innerHTML = `<strong>Click to browse</strong> or drag & drop another document`;
  } catch (err) {
    uploadStatus.className = 'upload-status error';
    uploadStatus.textContent = `Error: ${err.message}`;
  } finally {
    uploadBtn.disabled = false;
  }
};
