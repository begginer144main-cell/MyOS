const entityLines = {
  open_forbidden: [
    "You never listen.",
    "That was not meant for you.",
    "Now we both know you saw it."
  ],
  search_escape: [
    "No escape.",
    "Search results withheld by local policy.",
    "The way out is not indexed."
  ],
  inspect_memory: [
    "Some memories keep their own backups.",
    "Visit count verified.",
    "Do not trust clean folders."
  ],
  idle: [
    "Still there?",
    "Your cursor hesitated.",
    "The desktop is listening quietly."
  ]
};

function entityReact(action) {
  const lines = entityLines[action] || ["Input accepted."];
  const line = lines[Math.min(state.mood, lines.length - 1)];

  if (action === "open_forbidden" || action === "search_escape") {
    state.mood += 1;
  }

  if (action === "inspect_memory") {
    state.weird += 1;
  }

  popup(line, { tone: action === "idle" ? "soft" : "warning" });

  if (state.mood > 2) {
    queueEvent(() => popup("You are making the system easier to read.", { tone: "warning" }), 900);
  }

  if (state.weird > 4) {
    revealHiddenIcon();
  }

  saveGame();
  renderStatus();
}
