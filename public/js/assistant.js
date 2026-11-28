function resetInventoryAssistant() {
  const messages = document.getElementById('inventory-chat-messages');
  const welcome = messages && messages.querySelector('[data-welcome]');
  if (!messages || !welcome) return;
  messages.replaceChildren(welcome.cloneNode(true));
  document.getElementById('inventory-chat-panel').hidden = true;
  document.getElementById('inventory-chat-launcher').setAttribute('aria-expanded', 'false');
  document.getElementById('inventory-chat-input').value = '';
}

document.addEventListener('DOMContentLoaded', () => {
  const panel = document.getElementById('inventory-chat-panel');
  const launcher = document.getElementById('inventory-chat-launcher');
  const closeButton = document.getElementById('inventory-chat-close');
  const form = document.getElementById('inventory-chat-form');
  const input = document.getElementById('inventory-chat-input');
  const messages = document.getElementById('inventory-chat-messages');
  const sendButton = form.querySelector('button[type="submit"]');
  let sending = false;

  function setPanelOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
    else launcher.focus();
  }

  function appendMessage(sender, text) {
    const message = document.createElement('div');
    message.className = `inventory-chat-message ${sender === 'user' ? 'assistant-message-user' : 'assistant-message-bot'}`;
    if (sender !== 'welcome') message.dataset.dynamic = 'true';

    const content = document.createElement('p');
    content.textContent = text;
    message.appendChild(content);

    if (sender !== 'welcome') {
      const time = document.createElement('time');
      time.dateTime = new Date().toISOString();
      time.textContent = new Intl.DateTimeFormat('es', {
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date());
      message.appendChild(time);
    }

    messages.appendChild(message);
    const dynamicMessages = messages.querySelectorAll('[data-dynamic="true"]');
    if (dynamicMessages.length > 40) dynamicMessages[0].remove();
    messages.scrollTop = messages.scrollHeight;
    return message;
  }

  launcher.addEventListener('click', () => setPanelOpen(panel.hidden));
  closeButton.addEventListener('click', () => setPanelOpen(false));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setPanelOpen(false);
  });

  document.querySelectorAll('[data-assistant-prompt]').forEach(button => {
    button.addEventListener('click', () => {
      if (sending) return;
      input.value = button.dataset.assistantPrompt;
      form.requestSubmit();
    });
  });

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || sending) return;

    appendMessage('user', message);
    input.value = '';
    sending = true;
    sendButton.disabled = true;
    input.disabled = true;
    const pendingMessage = appendMessage('assistant', 'Consultando el inventario…');

    try {
      const response = await fetch('/api/assistant/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo consultar el inventario.');
      pendingMessage.querySelector('p').textContent = result.answer;
    } catch (error) {
      pendingMessage.querySelector('p').textContent = error.message || 'No se pudo consultar el inventario. Inténtalo nuevamente.';
    } finally {
      sending = false;
      sendButton.disabled = false;
      input.disabled = false;
      input.focus();
      messages.scrollTop = messages.scrollHeight;
    }
  });
});
