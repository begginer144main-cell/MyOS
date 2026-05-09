const pages = {
  home: {
    title: "LocalNet",
    body: "A tiny offline browser. Try searches like help, memory, escape, weather, or myos."
  },
  help: {
    title: "Help",
    body: "Open files, drag windows, search strange words, and watch the signal in the taskbar."
  },
  memory: {
    title: "Memory Index",
    body: () => `Visits: ${state.visits}. Mood: ${state.mood}. Weirdness: ${state.weird}. Last login: ${state.lastLogin || "unknown"}.`
  },
  weather: {
    title: "Weather",
    body: "Indoor forecast: fluorescent, still, with a chance of monitor glow."
  },
  myos: {
    title: "About MyOS",
    body: "MyOS restores just enough of itself to make you wonder what is missing."
  }
};

function openBrowser() {
  const win = createWindow("Browser", { width: 440, height: 330 });
  win.body.classList.add("browser");

  const toolbar = document.createElement("form");
  toolbar.className = "browser-bar";
  toolbar.innerHTML = `
    <input aria-label="Search LocalNet" autocomplete="off" placeholder="Search LocalNet">
    <button type="submit">Go</button>
  `;

  const result = document.createElement("article");
  result.className = "browser-result";

  const input = toolbar.querySelector("input");

  function renderPage(key) {
    const page = pages[key] || {
      title: "Nothing Found",
      body: "The index turns up static and one blinking cursor."
    };
    result.innerHTML = "";
    const title = document.createElement("h3");
    const body = document.createElement("p");
    title.textContent = page.title;
    body.textContent = typeof page.body === "function" ? page.body() : page.body;
    result.append(title, body);
  }

  toolbar.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim().toLowerCase();

    if (query.includes("escape")) {
      result.innerHTML = "<h3>Blocked</h3><p>No escape.</p>";
      rememberSecret("searched_escape");
      entityReact("search_escape");
      return;
    }

    if (query.includes("memory")) {
      entityReact("inspect_memory");
      renderPage("memory");
      return;
    }

    renderPage(query || "home");
  });

  win.body.append(toolbar, result);
  renderPage("home");
  input.focus();
}
