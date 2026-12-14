(function () {
  "use strict";

  const H = window.Habits;
  const STORAGE_KEY = "habit-streak-tracker.v1";
  const COLORS = ["#3ddc97", "#5b9dff", "#ffb547", "#ff6b9a", "#b38cff", "#4dd6e6"];
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const els = {
    form: document.getElementById("add-form"),
    name: document.getElementById("habit-name"),
    colors: document.getElementById("colors"),
    list: document.getElementById("list"),
    empty: document.getElementById("empty"),
    summary: document.getElementById("summary"),
    todayLabel: document.getElementById("today-label"),
    tpl: document.getElementById("habit-tpl"),
    exportBtn: document.getElementById("export-btn"),
    importInput: document.getElementById("import-input"),
  };

  let selectedColor = COLORS[0];
  let habits = load();

  function today() {
    return H.dateKey(new Date());
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data.filter(isValidHabit) : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (e) {
      /* storage unavailable: keep working in memory */
    }
  }

  function isValidHabit(h) {
    return h && typeof h.id === "string" && typeof h.name === "string" && Array.isArray(h.days);
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function renderColors() {
    els.colors.innerHTML = "";
    COLORS.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.style.background = c;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", "Colour " + c);
      b.setAttribute("aria-checked", String(c === selectedColor));
      b.addEventListener("click", () => {
        selectedColor = c;
        renderColors();
      });
      els.colors.appendChild(b);
    });
  }

  function toggle(id, key) {
    habits = habits.map((h) => (h.id === id ? { ...h, days: H.toggleDay(h.days, key) } : h));
    save();
    render();
  }

  function remove(id) {
    habits = habits.filter((h) => h.id !== id);
    save();
    render();
  }

  function renderHabit(h, todayKey) {
    const node = els.tpl.content.firstElementChild.cloneNode(true);
    node.style.setProperty("--c", h.color || COLORS[0]);
    node.querySelector(".name").textContent = h.name;

    const doneToday = h.days.includes(todayKey);
    const todayBtn = node.querySelector(".today-btn");
    todayBtn.textContent = doneToday ? "Done today ✓" : "Mark today";
    todayBtn.classList.toggle("done", doneToday);
    todayBtn.addEventListener("click", () => toggle(h.id, todayKey));

    const del = node.querySelector(".del");
    del.addEventListener("click", () => {
      if (del.classList.contains("armed")) return remove(h.id);
      del.classList.add("armed");
      del.textContent = "Delete?";
      setTimeout(() => {
        del.classList.remove("armed");
        del.innerHTML = "&times;";
      }, 2500);
    });

    const cur = H.currentStreak(h.days, todayKey);
    node.querySelector(".s-current").textContent = cur + (cur === 1 ? " day" : " days");
    node.querySelector(".s-best").textContent = H.longestStreak(h.days) + "";
    node.querySelector(".s-rate").textContent = H.completionRate(h.days, h.created, todayKey, 30) + "%";

    const set = new Set(h.days);
    const week = node.querySelector(".week");
    H.lastNDays(todayKey, 7).forEach((key) => {
      const d = H.parseKey(key);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "day" + (set.has(key) ? " on" : "") + (key === todayKey ? " is-today" : "");
      b.innerHTML = WEEKDAYS[d.getDay()] + "<b>" + d.getDate() + "</b>";
      b.title = key + (set.has(key) ? " — done" : " — not done");
      b.setAttribute("aria-pressed", String(set.has(key)));
      b.addEventListener("click", () => toggle(h.id, key));
      week.appendChild(b);
    });

    // 12-week heatmap, columns are weeks starting Sunday.
    const heat = node.querySelector(".heat");
    const todayDow = H.parseKey(todayKey).getDay();
    const start = H.addDays(todayKey, -(11 * 7 + todayDow));
    for (let i = 0; i < 12 * 7; i++) {
      const key = H.addDays(start, i);
      const cell = document.createElement("span");
      cell.className = "cell" + (set.has(key) ? " on" : "") + (key > todayKey ? " future" : "");
      cell.title = key;
      heat.appendChild(cell);
    }
    return node;
  }

  function render() {
    const todayKey = today();
    els.todayLabel.textContent = H.parseKey(todayKey).toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });

    els.list.innerHTML = "";
    habits.forEach((h) => els.list.appendChild(renderHabit(h, todayKey)));
    els.empty.hidden = habits.length > 0;

    const doneCount = habits.filter((h) => h.days.includes(todayKey)).length;
    els.summary.innerHTML = habits.length
      ? "<strong>" + doneCount + "/" + habits.length + "</strong> done today"
      : "Start a streak today";
  }

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = els.name.value.trim();
    if (!name) return;
    habits.push({ id: uid(), name, color: selectedColor, created: today(), days: [] });
    els.name.value = "";
    save();
    render();
  });

  els.exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(habits, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "habits-" + today() + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  els.importInput.addEventListener("change", async () => {
    const file = els.importInput.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data)) {
        habits = data.filter(isValidHabit);
        save();
        render();
      }
    } catch (e) {
      els.summary.textContent = "Could not read that file";
    }
    els.importInput.value = "";
  });

  // Re-render after midnight so "today" stays correct on an open tab.
  setInterval(() => {
    if (els.todayLabel.dataset.key !== today()) {
      els.todayLabel.dataset.key = today();
      render();
    }
  }, 60000);

  renderColors();
  render();
  els.todayLabel.dataset.key = today();
})();
