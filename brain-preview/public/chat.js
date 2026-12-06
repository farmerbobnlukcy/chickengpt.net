const moods = ['Hunger', 'Fear', 'Suspicion', 'Smugness'];
const log = document.getElementById('messages');
const form = document.getElementById('chat-form');
const message = document.getElementById('message');
const status = document.getElementById('status');
const buttons = [...document.querySelectorAll('.suggestions button, #send')];
const encoder = new TextEncoder();

function showMoods(values) {
  if (!Array.isArray(values)) return;
  moods.forEach((name, index) => {
    document.getElementById(name).value = values[index];
    document.getElementById(name + '-value').value = values[index];
  });
}
function addMessage(speaker, text, kind) {
  const item = document.createElement('li');
  item.className = kind;
  const name = document.createElement('span');
  name.textContent = speaker;
  const copy = document.createElement('p');
  copy.textContent = text;
  item.append(name, copy);
  log.append(item);
  while (log.children.length > 25) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
}
async function send(text) {
  if (!text || buttons.at(-1).disabled) return;
  if (encoder.encode(text).byteLength > 380) {
    status.textContent = 'That’s a mouthful. Give the chicken a shorter message.';
    return;
  }
  addMessage('You', text, 'visitor');
  message.value = '';
  buttons.forEach(button => { button.disabled = true; });
  status.textContent = 'ChickenGPT is thinking…';
  try {
    const response = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text }),
    });
    const data = await response.json();
    showMoods(data.moods);
    addMessage('ChickenGPT', data.reply || data.error || 'The coop is quiet. Try again in a moment.', 'bot');
  } catch {
    addMessage('ChickenGPT', 'Something chewed through the coop’s network cable. Try again in a moment.', 'bot');
  } finally {
    buttons.forEach(button => { button.disabled = false; });
    status.textContent = '';
  }
}
form.addEventListener('submit', event => { event.preventDefault(); send(message.value.trim()); });
for (const button of document.querySelectorAll('.suggestions button')) {
  button.addEventListener('click', () => send(button.textContent));
}
const ready = fetch('/api/session').then(response => response.json()).then(data => showMoods(data.moods)).catch(() => {});
buttons.forEach(button => { button.disabled = true; });
ready.finally(() => buttons.forEach(button => { button.disabled = false; }));
