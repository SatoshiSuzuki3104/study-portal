import { conversations } from './conversations.mjs?v=2';

const STORAGE_KEY = 'nexus.home.conversations.v1';
const RARE_CHANCE = 0.06;

function mountConversation() {
  const scene = document.getElementById('nx-observatory');
  const bubble = scene?.querySelector('.nx-greeting');
  const guide = scene?.querySelector('.nx-observatory-guide');
  const home = document.getElementById('homePane');
  const artwork = window.NexusCharacterArt;
  if (!bubble || !guide || !home || !artwork) return;

  const portrait = document.createElement('div');
  portrait.className = 'nx-observer';
  portrait.hidden = true;
  portrait.setAttribute('aria-hidden', 'true');
  portrait.append(document.createElement('i'));
  guide.append(portrait);
  bubble.insertAdjacentHTML(
    'beforeend',
    `<output class="nx-conversation-line" role="status" aria-atomic="true" hidden>
      <em class="nx-conversation-speaker"></em><q class="nx-line-text"></q>
      <i class="nx-rare-conversation" hidden>レア会話</i>
    </output><button type="button" class="nx-conversation-next">会話を聞く</button>
    <button type="button" class="nx-conversation-close" hidden>閉じる</button>`,
  );
  const speech = bubble.querySelector('.nx-conversation-line');
  const speaker = speech.querySelector('.nx-conversation-speaker');
  const text = speech.querySelector('.nx-line-text');
  const rare = speech.querySelector('.nx-rare-conversation');
  const next = bubble.querySelector('.nx-conversation-next');
  const close = bubble.querySelector('.nx-conversation-close');
  const pools = {
    normal: conversations.filter(({ rare }) => !rare),
    rare: conversations.filter(({ rare }) => rare),
  };
  let history = {};
  try {
    history = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    // Retain this page's in-memory history when storage is unavailable.
  }
  let conversation;
  let turn = 0;

  function startConversation() {
    const isRare = !history.lastWasRare && Math.random() < RARE_CHANCE;
    const group = isRare ? 'rare' : 'normal';
    const pool = pools[group];
    let seen = Array.isArray(history[group]) ? history[group] : [];
    let available = pool.filter(({ id }) => !seen.includes(id));
    if (!available.length) {
      available = pool.filter(({ id }) => id !== seen.at(-1));
      seen = [];
    }
    conversation = available[Math.floor(Math.random() * available.length)];
    history = { ...history, [group]: [...seen, conversation.id], lastWasRare: isRare };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // The in-memory history is still available.
    }
    turn = 0;
  }

  next.addEventListener('click', () => {
    if (home.hidden || document.hidden) return;
    if (!conversation || turn === conversation.turns.length - 1) {
      startConversation();
    } else {
      turn += 1;
    }

    renderTurn();
  });

  bubble.addEventListener('keydown', (event) => {
    if (!conversation || event.repeat || event.defaultPrevented) return;
    if (event.key === 'Escape') close.click();
    else if (event.key === 'ArrowLeft' && turn > 0) {
      turn -= 1;
      renderTurn();
    } else if (event.key === 'ArrowRight') next.click();
    else return;
    event.preventDefault();
  });

  function renderTurn() {
    const [id, expression, line] = conversation.turns[turn];
    const character = artwork.characters.find((entry) => entry.id === id);
    const { src, position, scale } = character.images.joy;
    portrait.style.backgroundImage = `url("${src}")`;
    portrait.style.backgroundPosition = `${position}% center`;
    portrait.style.backgroundSize = `${scale * 100}% 100%`;
    portrait.dataset.expression = expression;
    portrait.hidden = false;
    scene.dataset.conversation = '';
    speech.hidden = false;
    speaker.dataset.progress = `${turn + 1} / ${conversation.turns.length}`;
    speaker.textContent = character.name;
    text.textContent = line;
    rare.hidden = !conversation.rare;
    close.hidden = false;
    next.textContent = turn === conversation.turns.length - 1 ? '別の会話' : '次の発言';
  }

  close.addEventListener('click', () => {
    conversation = undefined;
    delete scene.dataset.conversation;
    portrait.hidden = true;
    speech.hidden = true;
    close.hidden = true;
    next.textContent = '会話を聞く';
    next.focus({ preventScroll: true });
  });
}

document.addEventListener('DOMContentLoaded', mountConversation, { once: true });
