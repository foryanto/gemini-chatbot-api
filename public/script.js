// DOM Elements
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const sendBtn = document.getElementById('send-btn');
const themeToggleBtn = document.getElementById('theme-toggle');

// History state matching backend API specification: { role: 'user' | 'model', text: string }
const conversation = [];

/* ==========================================================================
   1. Theme Switcher Logic (Dark Mode Toggle)
   ========================================================================== */
function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  }
}

themeToggleBtn?.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
});

initTheme();

/* ==========================================================================
   2. Chat Form Submission & Messaging Flow
   ========================================================================== */
chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userText = userInput.value.trim();
  if (!userText) return;

  // Add user message to conversation history & UI
  conversation.push({ role: 'user', text: userText });
  appendMessage('user', userText);

  // Disable controls and clear input during pending request
  userInput.value = '';
  userInput.disabled = true;
  if (sendBtn) sendBtn.disabled = true;

  // Render animated typing indicator for bot
  const botMessageElement = appendLoadingMessage();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    if (!response.ok) {
      throw new Error(`Server status: ${response.status}`);
    }

    const data = await response.json();

    if (data && data.result) {
      // Format Markdown response using marked.js
      renderMarkdownMessage(botMessageElement, data.result);
      conversation.push({ role: 'model', text: data.result });
    } else {
      throw new Error('No result returned from server');
    }
  } catch (error) {
    console.error('Chat API Error:', error);

    // Rollback last user message on failure so history stays synchronized
    conversation.pop();

    // Display fallback error message
    botMessageElement.textContent = 'Gagal mendapatkan tanggapan dari server. Silakan coba lagi.';
    botMessageElement.classList.add('error');
  } finally {
    // Re-enable form controls & refocus
    userInput.disabled = false;
    if (sendBtn) sendBtn.disabled = false;
    userInput.focus();

    scrollToBottom();
  }
});

/* ==========================================================================
   3. DOM Helper Functions
   ========================================================================== */

/**
 * Appends a user or bot message bubble to the chat box.
 * @param {'user'|'bot'} sender 
 * @param {string} text 
 * @returns {HTMLDivElement}
 */
function appendMessage(sender, text) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message-wrapper', sender);

  const messageElement = document.createElement('div');
  messageElement.classList.add('message', sender);
  messageElement.textContent = text;

  wrapper.appendChild(messageElement);
  chatBox.appendChild(wrapper);
  scrollToBottom();
  return messageElement;
}

/**
 * Appends a bot message bubble containing the loading dots animation.
 * @returns {HTMLDivElement}
 */
function appendLoadingMessage() {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message-wrapper', 'bot');

  const messageElement = document.createElement('div');
  messageElement.classList.add('message', 'bot');
  messageElement.innerHTML = `
    <div class="typing-indicator" aria-label="Bot sedang berpikir">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;

  wrapper.appendChild(messageElement);
  chatBox.appendChild(wrapper);
  scrollToBottom();
  return messageElement;
}

/**
 * Renders Markdown text into HTML inside the specified message element.
 * @param {HTMLDivElement} element 
 * @param {string} markdownText 
 */
function renderMarkdownMessage(element, markdownText) {
  if (window.marked) {
    element.innerHTML = window.marked.parse(markdownText);
  } else {
    // Fallback if marked library fails to load
    element.textContent = markdownText;
  }
  scrollToBottom();
}

/**
 * Auto-scrolls the chat box container to the latest message.
 */
function scrollToBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}
