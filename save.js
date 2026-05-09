const DEFAULT_STATE = {
  name: "User",
  weird: 0,
  mood: 0,
  visits: 0,
  opened: {},
  secrets: [],
  lastLogin: ""
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem("myos_save"));
    return { ...DEFAULT_STATE, ...(saved || {}) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state = loadState();

function saveGame() {
  localStorage.setItem("myos_save", JSON.stringify(state));
}

function rememberSecret(secret) {
  if (!state.secrets.includes(secret)) {
    state.secrets.push(secret);
    saveGame();
  }
}

function resetGame() {
  localStorage.removeItem("myos_save");
  location.reload();
}
