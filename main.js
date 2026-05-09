const boot = document.getElementById("boot");
const desktop = document.getElementById("desktop");
const iconLayer = document.getElementById("icons");
const windowLayer = document.getElementById("windows");
const taskList = document.getElementById("task-list");
const clock = document.getElementById("clock");
const signal = document.getElementById("signal");
const startButton = document.getElementById("start-button");
const resetButton = document.getElementById("reset-button");
const visitCount = document.getElementById("visit-count");

let zIndex = 10;
let worldTimer = null;
let idleTimer = null;
const openWindows = new Map();
const eventTimers = new Set();

const files = [
  {
    id: "notes",
    name: "notes.txt",
    x: 36,
    y: 36,
    icon: "TXT",
    content: [
      "Session notes",
      "",
      "The desktop keeps coming back different.",
      "If you search for the wrong thing, it answers faster."
    ].join("\n")
  },
  {
    id: "browser",
    name: "browser.app",
    x: 36,
    y: 126,
    icon: "NET",
    app: openBrowser
  },
  {
    id: "memory",
    name: "memory.log",
    x: 36,
    y: 216,
    icon: "LOG",
    content: () => [
      "Memory audit",
      "",
      `Visits: ${state.visits}`,
      `Mood: ${state.mood}`,
      `Weirdness: ${state.weird}`,
      `Secrets found: ${state.secrets.length || "none"}`
    ].join("\n"),
    onOpen: () => entityReact("inspect_memory")
  },
  {
    id: "forbidden",
    name: "dont_open.txt",
    x: 150,
    y: 36,
    icon: "!!!",
    content: "You opened it.\n\nThat means you wanted the system to notice.",
    onOpen: () => {
      rememberSecret("opened_forbidden");
      entityReact("open_forbidden");
    }
  }
];

const hiddenFile = {
  id: "archive",
  name: "old_desktop.zip",
  x: 150,
  y: 126,
  icon: "ZIP",
  content: "Archive damaged.\nRecovered phrase: YOU BELONG HERE."
};

function startGame() {
  boot.classList.add("is-hidden");
  desktop.classList.remove("is-hidden");

  state.visits += 1;
  state.lastLogin = new Date().toLocaleString();
  saveGame();

  renderDesktop();
  renderStatus();
  tickClock();
  clearInterval(worldTimer);
  worldTimer = setInterval(updateWorld, 5000);
  setInterval(tickClock, 1000);
  resetIdleTimer();
}

function renderDesktop() {
  iconLayer.innerHTML = "";
  windowLayer.innerHTML = "";
  taskList.innerHTML = "";
  openWindows.clear();

  files.forEach(createIcon);
  if (state.weird > 4 || state.secrets.includes("searched_escape")) {
    createIcon(hiddenFile);
  }
}

function createIcon(file) {
  const icon = document.createElement("button");
  let lastClick = 0;

  icon.className = "icon";
  icon.type = "button";
  icon.style.left = `${file.x}px`;
  icon.style.top = `${file.y}px`;
  icon.dataset.id = file.id;
  icon.innerHTML = `
    <span class="icon-glyph">${file.icon}</span>
    <span class="icon-label">${file.name}</span>
  `;
  icon.addEventListener("dblclick", () => openFile(file));
  icon.addEventListener("click", () => {
    const now = Date.now();
    selectIcon(icon);

    if (now - lastClick < 420) {
      openFile(file);
    }

    lastClick = now;
  });
  icon.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      openFile(file);
    }
  });
  iconLayer.appendChild(icon);
}

function selectIcon(selected) {
  document.querySelectorAll(".icon.is-selected").forEach((icon) => icon.classList.remove("is-selected"));
  selected.classList.add("is-selected");
}

function openFile(fileOrName) {
  const file = typeof fileOrName === "string"
    ? [...files, hiddenFile].find((item) => item.name === fileOrName)
    : fileOrName;

  if (!file) return;

  state.opened[file.id] = (state.opened[file.id] || 0) + 1;
  saveGame();

  if (file.app) {
    file.app();
    return;
  }

  const win = createWindow(file.name, { width: 360, height: 260 });
  const pre = document.createElement("pre");
  pre.textContent = typeof file.content === "function" ? file.content() : file.content;
  win.body.appendChild(pre);

  if (file.onOpen) file.onOpen();
}

function createWindow(title, options = {}) {
  const existingCount = openWindows.size;
  const win = document.createElement("section");
  const left = Math.min(220 + existingCount * 26, window.innerWidth - 360);
  const top = Math.min(80 + existingCount * 22, window.innerHeight - 260);
  const id = `${title}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  win.className = "window";
  win.style.width = `${options.width || 360}px`;
  win.style.minHeight = `${options.height || 220}px`;
  win.style.left = `${Math.max(12, left)}px`;
  win.style.top = `${Math.max(12, top)}px`;
  win.dataset.windowId = id;

  win.innerHTML = `
    <header class="window-titlebar">
      <span>${title}</span>
      <button class="window-close" type="button" aria-label="Close ${title}">x</button>
    </header>
    <div class="window-body"></div>
  `;

  const body = win.querySelector(".window-body");
  const close = win.querySelector(".window-close");
  const titlebar = win.querySelector(".window-titlebar");

  win.body = body;
  win.addEventListener("pointerdown", () => focusWindow(win));
  close.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  });
  close.addEventListener("click", (event) => {
    event.stopPropagation();
    closeWindow(id);
  });
  makeDraggable(win, titlebar);

  windowLayer.appendChild(win);
  openWindows.set(id, { title, element: win });
  focusWindow(win);
  return win;
}

function closeWindow(id) {
  const item = openWindows.get(id);
  if (!item) return;
  item.element.remove();
  openWindows.delete(id);
  renderTasks();
}

function focusWindow(win) {
  zIndex += 1;
  win.style.zIndex = zIndex;
  document.querySelectorAll(".window.is-active").forEach((item) => item.classList.remove("is-active"));
  win.classList.add("is-active");
  renderTasks(win.dataset.windowId);
}

function renderTasks(activeId) {
  taskList.innerHTML = "";
  openWindows.forEach((item, id) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.title;
    button.className = id === activeId ? "is-active" : "";
    button.addEventListener("click", () => focusWindow(item.element));
    taskList.appendChild(button);
  });
}

function makeDraggable(win, handle) {
  let drag = null;

  handle.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;

    drag = {
      pointerId: event.pointerId,
      x: event.clientX - win.offsetLeft,
      y: event.clientY - win.offsetTop
    };
    handle.setPointerCapture(event.pointerId);
  });

  handle.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const maxX = window.innerWidth - win.offsetWidth - 8;
    const maxY = window.innerHeight - win.offsetHeight - 56;
    win.style.left = `${Math.max(8, Math.min(maxX, event.clientX - drag.x))}px`;
    win.style.top = `${Math.max(8, Math.min(maxY, event.clientY - drag.y))}px`;
  });

  handle.addEventListener("pointerup", () => {
    drag = null;
  });
}

function popup(text, options = {}) {
  const win = createWindow("System Notice", { width: 300, height: 120 });
  win.classList.add("notice", options.tone || "soft");
  const message = document.createElement("p");
  message.textContent = text;
  win.body.appendChild(message);
  queueEvent(() => closeWindow(win.dataset.windowId), options.duration || 4200);
}

function queueEvent(callback, delay) {
  const timer = setTimeout(() => {
    eventTimers.delete(timer);
    callback();
  }, delay);
  eventTimers.add(timer);
}

function revealHiddenIcon() {
  if (document.querySelector('[data-id="archive"]')) return;
  createIcon(hiddenFile);
  popup("A recovered archive appeared on the desktop.", { tone: "soft" });
}

function updateWorld() {
  state.weird += 1;
  document.body.dataset.weird = state.weird;

  if (state.weird > 3) {
    desktop.style.setProperty("--drift-x", `${Math.random() * 4 - 2}px`);
    desktop.style.setProperty("--drift-y", `${Math.random() * 4 - 2}px`);
  }

  if (state.weird === 4) {
    popup("Signal integrity dropping.", { tone: "warning" });
  }

  if (state.weird > 8 && state.mood > 3) {
    ending();
    return;
  }

  saveGame();
  renderStatus();
}

function renderStatus() {
  const level = Math.max(state.weird, state.mood);
  const label = level < 3 ? "calm" : level < 6 ? "unstable" : "aware";
  signal.textContent = label;
  signal.dataset.level = label;
  visitCount.textContent = `${state.visits} previous ${state.visits === 1 ? "visit" : "visits"}`;
}

function tickClock() {
  clock.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!desktop.classList.contains("is-hidden")) {
      entityReact("idle");
    }
  }, 22000);
}

function ending() {
  eventTimers.forEach(clearTimeout);
  clearInterval(worldTimer);
  document.body.innerHTML = `
    <main class="ending">
      <p>MYOS RECOVERY COMPLETE</p>
      <h1>YOU BELONG HERE</h1>
      <button type="button" onclick="resetGame()">Begin again</button>
    </main>
  `;
}

startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", resetGame);
document.getElementById("menu-button").addEventListener("click", () => {
  popup(`Logged in as ${state.name}. Signal is ${signal.textContent}.`, { tone: "soft" });
});
document.addEventListener("pointermove", resetIdleTimer);
document.addEventListener("keydown", resetIdleTimer);
renderStatus();
