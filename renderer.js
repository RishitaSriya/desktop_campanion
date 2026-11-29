// ═══════════════════════════════════════════════════════════════
//  CONFIG — adjust these to customize your desktop companion
// ═══════════════════════════════════════════════════════════════

const CONFIG = {
  petHeight: 150,
  messageBubbleMaxWidth: 260,
  messageTextAlign: 'center',
  walkSpeed: 1.2,
  walkBobInterval: 450,
  messageIntervalMs: 45000,
  messageDisplayMs: 6000,
  sleepCycleMs: 3 * 60 * 1000,
  sleepDurationMs: 60 * 1000,
  focusDurationMs: 25 * 60 * 1000,
  breakDurationMs: 5 * 60 * 1000,
  treatDropDurationMs: 900,
  gravitySlideDurationMs: 500,
  messages: [
    'breathe in... hold it... breathe out...',
    'take a sip of your tea/coffee',
    'you are coding poetry today',
    'a tiny step forward is still progress',
    'relax your shoulders, you\'re doing great',
    'your future self will thank you for this break',
    'even small commits move mountains',
    'you\'ve got this — one line at a time',
  ],
};

// ═══════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════

const State = {
  WALKING: 'walking',
  FOCUS: 'focus',
  BREAK: 'break',
  SLEEP: 'sleep',
  DRAGGING: 'dragging',
  EATING: 'eating',
};

let currentState = State.WALKING;
let petX = 0;
let direction = 1;
let walkFrame = 0;
let lastWalkTime = 0;
let animationFrameId = null;

let focusEndTime = null;
let focusTotalMs = 0;
let sessionType = null;

let sleepTimer = null;
let sleepEndTime = null;
let lastSleepCycle = Date.now();

let messageTimer = null;
let messageHideTimer = null;

let isDragging = false;
let dragStartX = 0;
let dragStartPetX = 0;
let lastMouseX = 0;
let lastMouseY = 0;

let containerWidth = 420;
let petWidth = 0;

// ═══════════════════════════════════════════════════════════════
//  DOM
// ═══════════════════════════════════════════════════════════════

const petContainer = document.getElementById('pet-container');
const petSprite = document.getElementById('pet-sprite');
const messageBubble = document.getElementById('message-bubble');
const messageText = document.getElementById('message-text');
const focusBarContainer = document.getElementById('focus-bar-container');
const focusBarFill = document.getElementById('focus-bar-fill');
const focusCountdown = document.getElementById('focus-countdown');
const effectsLayer = document.getElementById('effects-layer');
const treatLayer = document.getElementById('treat-layer');

document.documentElement.style.setProperty('--pet-height', `${CONFIG.petHeight}px`);
messageBubble.style.maxWidth = `${CONFIG.messageBubbleMaxWidth}px`;
messageText.style.textAlign = CONFIG.messageTextAlign;

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════

function init() {
  petSprite.style.height = `${CONFIG.petHeight}px`;
  petWidth = petSprite.naturalWidth
    ? (petSprite.naturalWidth / petSprite.naturalHeight) * CONFIG.petHeight
    : CONFIG.petHeight * 0.8;

  containerWidth = document.getElementById('app').clientWidth;
  petX = (containerWidth - petWidth) / 2;
  updatePetPosition();

  setupEventListeners();
  setupPetActions();
  startMessageCycle();
  startSleepCycle();
  lastWalkTime = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);
}

function setupEventListeners() {
  petContainer.addEventListener('mousedown', onDragStart);
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);

  petContainer.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    window.desktopPet.showContextMenu();
  });

  petContainer.addEventListener('dblclick', onDoubleClick);

  petSprite.addEventListener('load', () => {
    petWidth = (petSprite.naturalWidth / petSprite.naturalHeight) * CONFIG.petHeight;
  });
}

function setupPetActions() {
  window.desktopPet.onPetAction((action) => {
    switch (action) {
      case 'start-focus':
        startFocusSession();
        break;
      case 'start-break':
        startBreakSession();
        break;
      case 'end-session':
        endSession();
        break;
    }
  });
}

// ═══════════════════════════════════════════════════════════════
//  GAME LOOP
// ═══════════════════════════════════════════════════════════════

function gameLoop(timestamp) {
  const dt = timestamp - lastWalkTime;
  lastWalkTime = timestamp;

  if (currentState === State.WALKING || currentState === State.BREAK) {
    updateWalking(dt);
  }

  if (currentState === State.FOCUS) {
    updateFocusTimer();
  }

  if (currentState === State.SLEEP) {
    maybeSpawnZzz();
  }

  animationFrameId = requestAnimationFrame(gameLoop);
}

function updateWalking(dt) {
  const speed = currentState === State.BREAK ? CONFIG.walkSpeed * 1.4 : CONFIG.walkSpeed;
  petX += direction * speed * (dt / 16);

  const minX = 8;
  const maxX = containerWidth - petWidth - 8;

  if (petX <= minX) {
    petX = minX;
    direction = 1;
  } else if (petX >= maxX) {
    petX = maxX;
    direction = -1;
  }

  petContainer.classList.toggle('facing-left', direction < 0);
  walkFrame = Math.floor(Date.now() / CONFIG.walkBobInterval) % 2;
  petSprite.src = walkFrame === 0 ? 'assets/walk-1.png' : 'assets/walk-2.png';
  updatePetPosition();
}

function updatePetPosition() {
  petContainer.style.left = `${petX}px`;
  petContainer.style.transform = 'none';
}

// ═══════════════════════════════════════════════════════════════
//  FOCUS / BREAK SESSIONS
// ═══════════════════════════════════════════════════════════════

function startFocusSession() {
  endSession(false);
  currentState = State.FOCUS;
  sessionType = 'focus';
  focusTotalMs = CONFIG.focusDurationMs;
  focusEndTime = Date.now() + focusTotalMs;

  setPetStateClasses(['focus-mode']);
  petSprite.src = 'assets/focus.png';
  petContainer.classList.remove('walking', 'facing-left');

  focusBarContainer.classList.remove('hidden');
  updateFocusTimer();
  hideMessage();
  clearSleepTimer();
}

function startBreakSession() {
  endSession(false);
  currentState = State.BREAK;
  sessionType = 'break';
  focusTotalMs = CONFIG.breakDurationMs;
  focusEndTime = Date.now() + focusTotalMs;

  setPetStateClasses(['walking']);
  petSprite.src = 'assets/walk-1.png';

  focusBarContainer.classList.remove('hidden');
  focusBarFill.style.background = 'linear-gradient(90deg, #81c784, #a5d6a7, #fff59d)';
  updateFocusTimer();
  hideMessage();
  clearSleepTimer();
}

function updateFocusTimer() {
  if (!focusEndTime) return;

  const remaining = Math.max(0, focusEndTime - Date.now());
  const elapsed = focusTotalMs - remaining;
  const pct = (elapsed / focusTotalMs) * 100;

  focusBarFill.style.width = `${100 - pct}%`;
  focusCountdown.textContent = formatTime(remaining);

  if (remaining <= 0) {
    onSessionComplete();
  }
}

function onSessionComplete() {
  if (sessionType === 'focus') {
    showMessage('great focus session! time for a break 🌿');
    startBreakSession();
  } else {
    showMessage('break\'s over — ready when you are ✨');
    endSession();
  }
}

function endSession(showResume = true) {
  focusEndTime = null;
  sessionType = null;
  focusBarContainer.classList.add('hidden');
  focusBarFill.style.width = '100%';
  focusBarFill.style.background = '';

  if (currentState === State.FOCUS || currentState === State.BREAK) {
    currentState = State.WALKING;
    setPetStateClasses(['walking']);
    petSprite.src = 'assets/walk-1.png';
    if (showResume) showMessage('back to strolling~');
    startSleepCycle();
    startMessageCycle();
  }
}

function formatTime(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

// ═══════════════════════════════════════════════════════════════
//  SLEEP
// ═══════════════════════════════════════════════════════════════

function startSleepCycle() {
  clearSleepTimer();
  lastSleepCycle = Date.now();

  sleepTimer = setInterval(() => {
    if (currentState !== State.WALKING) return;
    if (Date.now() - lastSleepCycle >= CONFIG.sleepCycleMs) {
      enterSleep();
    }
  }, 5000);
}

function clearSleepTimer() {
  if (sleepTimer) {
    clearInterval(sleepTimer);
    sleepTimer = null;
  }
}

function enterSleep() {
  if (currentState !== State.WALKING) return;

  currentState = State.SLEEP;
  sleepEndTime = Date.now() + CONFIG.sleepDurationMs;
  lastSleepCycle = Date.now();

  setPetStateClasses([]);
  petContainer.classList.remove('walking');
  petSprite.src = 'assets/sleep.png';
  hideMessage();

  spawnZzz();
  const zzzInterval = setInterval(() => {
    if (currentState !== State.SLEEP) {
      clearInterval(zzzInterval);
      return;
    }
    spawnZzz();
  }, 1200);

  setTimeout(() => {
    clearInterval(zzzInterval);
    if (currentState === State.SLEEP) {
      exitSleep();
    }
  }, CONFIG.sleepDurationMs);
}

function exitSleep() {
  if (currentState !== State.SLEEP) return;
  currentState = State.WALKING;
  setPetStateClasses(['walking']);
  petSprite.src = 'assets/walk-1.png';
  showMessage('*stretch* good nap~');
}

function maybeSpawnZzz() {
  if (Math.random() < 0.02) spawnZzz();
}

function spawnZzz() {
  const el = document.createElement('img');
  el.src = 'assets/zzz.png';
  el.className = 'float-effect zzz';
  el.draggable = false;
  el.style.left = `${petX + petWidth / 2 - 16 + (Math.random() * 20 - 10)}px`;
  el.style.bottom = `${CONFIG.petHeight + 20}px`;
  effectsLayer.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

// ═══════════════════════════════════════════════════════════════
//  MESSAGES
// ═══════════════════════════════════════════════════════════════

function startMessageCycle() {
  if (messageTimer) clearInterval(messageTimer);
  messageTimer = setInterval(() => {
    if (currentState === State.WALKING || currentState === State.BREAK) {
      const msg = CONFIG.messages[Math.floor(Math.random() * CONFIG.messages.length)];
      showMessage(msg);
    }
  }, CONFIG.messageIntervalMs);
}

function showMessage(text) {
  if (currentState === State.FOCUS || currentState === State.SLEEP) return;

  messageText.textContent = text;
  messageBubble.classList.remove('hidden');
  requestAnimationFrame(() => messageBubble.classList.add('show'));

  if (messageHideTimer) clearTimeout(messageHideTimer);
  messageHideTimer = setTimeout(hideMessage, CONFIG.messageDisplayMs);
}

function hideMessage() {
  messageBubble.classList.remove('show');
  setTimeout(() => messageBubble.classList.add('hidden'), 400);
}

// ═══════════════════════════════════════════════════════════════
//  DRAG & DROP PHYSICS
// ═══════════════════════════════════════════════════════════════

function onDragStart(e) {
  if (e.button !== 0) return;
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;

  currentState = State.DRAGGING;
  setPetStateClasses(['dragging', 'dangling']);
  petContainer.classList.remove('walking', 'sliding');
  hideMessage();
}

function onDragMove(e) {
  if (!isDragging) return;

  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;

  window.desktopPet.dragWindow(dx, dy);
}

async function onDragEnd() {
  if (!isDragging) return;
  isDragging = false;

  const restoreState = sessionType === 'focus'
    ? State.FOCUS
    : sessionType === 'break'
      ? State.BREAK
      : currentState === State.SLEEP
        ? State.SLEEP
        : State.WALKING;

  setPetStateClasses([]);
  petContainer.classList.remove('dangling');
  petContainer.classList.add('sliding');

  await window.desktopPet.slideWindowToBottom();

  setTimeout(() => {
    petContainer.classList.remove('sliding');
    currentState = restoreState;

    if (currentState === State.FOCUS) {
      setPetStateClasses(['focus-mode']);
      petSprite.src = 'assets/focus.png';
    } else if (currentState === State.BREAK || currentState === State.WALKING) {
      setPetStateClasses(['walking']);
      petSprite.src = 'assets/walk-1.png';
    } else if (currentState === State.SLEEP) {
      petSprite.src = 'assets/sleep.png';
    }
  }, CONFIG.gravitySlideDurationMs);
}

// ═══════════════════════════════════════════════════════════════
//  FEEDING (double-click treat)
// ═══════════════════════════════════════════════════════════════

function onDoubleClick(e) {
  if (currentState === State.EATING) return;
  dropTreat(e.clientX);
}

function dropTreat(clickX) {
  const treat = document.createElement('img');
  treat.src = 'assets/treat.png';
  treat.className = 'treat-falling falling';
  treat.draggable = false;

  const appRect = document.getElementById('app').getBoundingClientRect();
  const startX = clickX - appRect.left - 14;
  const petCenterX = petX + petWidth / 2;
  const dropDistance = CONFIG.petHeight + 8;

  treat.style.left = `${startX}px`;
  treat.style.top = '0px';
  treat.style.setProperty('--drop-distance', `${dropDistance}px`);
  treatLayer.appendChild(treat);

  setTimeout(() => {
    treat.classList.remove('falling');
    treat.classList.add('caught');
    const catchX = petCenterX - startX - 14;
    const catchY = dropDistance;
    treat.style.setProperty('--catch-x', `${catchX}px`);
    treat.style.setProperty('--catch-y', `${catchY}px`);

    setTimeout(() => {
      treat.remove();
      eatTreat();
    }, 300);
  }, CONFIG.treatDropDurationMs);
}

function eatTreat() {
  const prevState = currentState;
  currentState = State.EATING;
  setPetStateClasses(['eating']);
  petContainer.classList.remove('walking');

  for (let i = 0; i < 5; i++) {
    setTimeout(() => spawnHeart(), i * 200);
  }

  setTimeout(() => {
    showMessage('thank you! that was delicious ♥');
    if (prevState === State.FOCUS) {
      currentState = State.FOCUS;
      setPetStateClasses(['focus-mode']);
      petSprite.src = 'assets/focus.png';
    } else if (prevState === State.BREAK) {
      currentState = State.BREAK;
      setPetStateClasses(['walking']);
      petSprite.src = 'assets/walk-1.png';
    } else {
      currentState = State.WALKING;
      setPetStateClasses(['walking']);
      petSprite.src = 'assets/walk-1.png';
    }
  }, 1200);
}

function spawnHeart() {
  const el = document.createElement('span');
  el.className = 'float-effect heart';
  el.textContent = ['♥', '💕', '✨'][Math.floor(Math.random() * 3)];
  el.style.left = `${petX + petWidth / 2 + (Math.random() * 30 - 15)}px`;
  el.style.bottom = `${CONFIG.petHeight / 2}px`;
  effectsLayer.appendChild(el);
  setTimeout(() => el.remove(), 1800);
}

// ═══════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════

function setPetStateClasses(extra) {
  petContainer.className = '';
  extra.forEach((cls) => petContainer.classList.add(cls));
}

// ═══════════════════════════════════════════════════════════════
//  BOOT
// ═══════════════════════════════════════════════════════════════

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
