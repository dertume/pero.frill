/* MindOS — Neural Desktop */

(function () {
  "use strict";

  // ---------- Constants
  const DESKTOP_ID = "desktop";
  const WINDOWS_LAYER_ID = "windows-layer";
  const NOTIFICATIONS_ID = "notifications";
  const TASKBAR_WINDOWS_ID = "taskbar-windows";
  const TASKBAR_CLOCK_ID = "taskbar-clock";
  const BOOT_SCREEN_ID = "boot-screen";
  const BOOT_LOG_ID = "boot-log";
  const BOOT_START_ID = "boot-start";

  const FS_KEY = "mindos.fs";
  const SETTINGS_KEY = "mindos.settings";

  const DEFAULT_NOTIFICATIONS = [
    "Загружаю подсознание...",
    "Уровень тревоги: стабилен",
    "Новая мысль сохранена",
    "Синапсы синхронизированы",
    "Фокус: 83%",
    "Кэш воспоминаний обновлён"
  ];

  // ---------- State
  let zIndexCounter = 100;
  const windowsByAppId = new Map();
  const taskbarButtons = new Map();

  // ---------- Settings
  const Settings = {
    load() {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      const defaults = { audio: true, notifications: true };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaults));
      return defaults;
    },
    save(next) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    },
    get(key) {
      const s = this.load();
      return s[key];
    },
    set(key, value) {
      const s = this.load();
      s[key] = value;
      this.save(s);
      return s;
    }
  };

  // ---------- Filesystem (LocalStorage)
  const Filesystem = {
    load() {
      try {
        const raw = localStorage.getItem(FS_KEY);
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      const seeded = this._seed();
      this.save(seeded);
      return seeded;
    },
    save(fs) {
      localStorage.setItem(FS_KEY, JSON.stringify(fs));
    },
    _seed() {
      const now = new Date().toISOString();
      return {
        ideas: [
          { id: uid(), title: "Схема интерфейса MindOS", body: "Пиксель-арт + голографика. Окна как модули сознания.", createdAt: now },
          { id: uid(), title: "Звук на запуске", body: "Короткий эмбиент из 2–3 осцилляторов.", createdAt: now }
        ],
        dreams: [
          { id: uid(), title: "Карта вдохновения", body: "Путешествие, горные озёра, астрофото.", createdAt: now }
        ],
        fears: [
          { id: uid(), title: "Потеря фокуса", body: "Отвлечения забирают внимание.", createdAt: now }
        ],
        memories: [
          { id: uid(), title: "Первый прототип", body: "Чёрный фон, неоновые акценты, курсор мигает.", createdAt: now }
        ],
        trash: []
      };
    },
    add(dir, item) {
      const fs = this.load();
      if (!fs[dir]) return false;
      fs[dir].unshift({ ...item, id: uid(), createdAt: new Date().toISOString() });
      this.save(fs);
      return true;
    },
    remove(dir, id) {
      const fs = this.load();
      if (!fs[dir]) return false;
      const idx = fs[dir].findIndex((x) => x.id === id);
      if (idx === -1) return false;
      const [removed] = fs[dir].splice(idx, 1);
      fs.trash.unshift({ ...removed, from: dir, removedAt: new Date().toISOString() });
      this.save(fs);
      return true;
    },
    restore(id) {
      const fs = this.load();
      const idx = fs.trash.findIndex((x) => x.id === id);
      if (idx === -1) return false;
      const [item] = fs.trash.splice(idx, 1);
      const dest = item.from && fs[item.from] ? item.from : "ideas";
      delete item.from;
      delete item.removedAt;
      fs[dest].unshift(item);
      this.save(fs);
      return true;
    },
    purge(id) {
      const fs = this.load();
      const idx = fs.trash.findIndex((x) => x.id === id);
      if (idx === -1) return false;
      fs.trash.splice(idx, 1);
      this.save(fs);
      return true;
    }
  };

  // ---------- Audio Manager (Web Audio)
  const AudioManager = (function () {
    let ctx = null;
    let masterGain = null;

    function ensure() {
      if (ctx) return ctx;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);
      return ctx;
    }

    function playAmbientBoot(durationMs = 1600) {
      if (!Settings.get("audio")) return;
      ensure();

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();

      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.value = 220; // A3
      osc2.frequency.value = 277.18; // C#4 (a bit dissonant futuristic)

      filter.type = "lowpass";
      filter.frequency.value = 1200;

      const gain = ctx.createGain();
      gain.gain.value = 0.0;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      const t0 = now + 0.02;
      const t1 = t0 + durationMs / 1000;

      gain.gain.linearRampToValueAtTime(0.0, t0);
      gain.gain.linearRampToValueAtTime(0.5, t0 + 0.2);
      gain.gain.linearRampToValueAtTime(0.35, t0 + 0.6);
      gain.gain.linearRampToValueAtTime(0.0, t1);

      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.linearRampToValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.9, t0 + 0.05);
      masterGain.gain.linearRampToValueAtTime(0.9, t1 - 0.05);
      masterGain.gain.linearRampToValueAtTime(0.3, t1);

      osc1.start(t0);
      osc2.start(t0 + 0.03);
      osc1.stop(t1);
      osc2.stop(t1);
    }

    return { playAmbientBoot };
  })();

  // ---------- Notifications
  const Notifications = (function () {
    const container = () => document.getElementById(NOTIFICATIONS_ID);

    function show(message, timeoutMs = 3800) {
      if (!Settings.get("notifications")) return;
      const el = document.createElement("div");
      el.className = "toast";
      el.textContent = message;
      container().appendChild(el);
      gsap.fromTo(
        el,
        { x: 120, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" }
      );
      setTimeout(() => {
        gsap.to(el, {
          x: 120,
          opacity: 0,
          duration: 0.35,
          ease: "power3.in",
          onComplete: () => el.remove()
        });
      }, timeoutMs);
    }

    function startDaemon() {
      let i = 0;
      setInterval(() => {
        i = (i + 1) % DEFAULT_NOTIFICATIONS.length;
        show(DEFAULT_NOTIFICATIONS[i]);
      }, 15000);
    }

    return { show, startDaemon };
  })();

  // ---------- Window Manager
  const WindowManager = (function () {
    const windowsLayer = () => document.getElementById(WINDOWS_LAYER_ID);
    const taskbar = () => document.getElementById(TASKBAR_WINDOWS_ID);

    function bringToFront(win) {
      zIndexCounter += 1;
      win.style.zIndex = String(zIndexCounter);
    }

    function createTaskbarButton(appId, title) {
      const btn = document.createElement("button");
      btn.className = "px-2 py-1 border border-white/10 rounded text-xs font-mono text-white/80 hover:border-neon-purple/50 hover:shadow-neon transition";
      btn.dataset.app = appId;
      btn.textContent = title;
      btn.addEventListener("click", () => toggleMinimize(appId));
      document.getElementById(TASKBAR_WINDOWS_ID).appendChild(btn);
      taskbarButtons.set(appId, btn);
      return btn;
    }

    function removeTaskbarButton(appId) {
      const btn = taskbarButtons.get(appId);
      if (btn) btn.remove();
      taskbarButtons.delete(appId);
    }

    function toggleMinimize(appId) {
      const state = windowsByAppId.get(appId);
      if (!state) return;
      if (state.minimized) {
        state.minimized = false;
        state.el.style.pointerEvents = "auto";
        state.el.style.visibility = "visible";
        bringToFront(state.el);
        gsap.fromTo(state.el, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out" });
      } else {
        state.minimized = true;
        gsap.to(state.el, {
          scale: 0.96,
          opacity: 0,
          duration: 0.2,
          ease: "power2.in",
          onComplete: () => {
            state.el.style.pointerEvents = "none";
            state.el.style.visibility = "hidden";
          }
        });
      }
    }

    function close(appId) {
      const state = windowsByAppId.get(appId);
      if (!state) return;
      gsap.to(state.el, {
        y: 20,
        opacity: 0,
        duration: 0.2,
        ease: "power2.in",
        onComplete: () => {
          state.el.remove();
          windowsByAppId.delete(appId);
          removeTaskbarButton(appId);
        }
      });
    }

    function toggleMaximize(appId) {
      const state = windowsByAppId.get(appId);
      if (!state) return;
      const el = state.el;
      if (!state.maximized) {
        // save previous position/size
        state.prevRect = {
          left: el.offsetLeft,
          top: el.offsetTop,
          width: el.offsetWidth,
          height: el.offsetHeight
        };
        state.maximized = true;
        bringToFront(el);
        gsap.to(el, {
          left: 10,
          top: 10,
          width: window.innerWidth - 20,
          height: window.innerHeight - 70,
          duration: 0.25,
          ease: "power2.out"
        });
      } else {
        state.maximized = false;
        const r = state.prevRect || { left: 100, top: 100, width: 560, height: 360 };
        gsap.to(el, { left: r.left, top: r.top, width: r.width, height: r.height, duration: 0.25, ease: "power2.out" });
      }
    }

    function attachDrag(appId, el) {
      const titlebar = el.querySelector(".titlebar");
      let startX = 0;
      let startY = 0;
      let startLeft = 0;
      let startTop = 0;
      let dragging = false;

      function onDown(e) {
        const state = windowsByAppId.get(appId);
        if (state && state.maximized) return; // no drag when maximized
        dragging = true;
        bringToFront(el);
        const evt = e.touches ? e.touches[0] : e;
        startX = evt.clientX;
        startY = evt.clientY;
        startLeft = el.offsetLeft;
        startTop = el.offsetTop;
        titlebar.style.cursor = "grabbing";
        document.addEventListener("mousemove", onMove);
        document.addEventListener("touchmove", onMove, { passive: false });
        document.addEventListener("mouseup", onUp, { once: true });
        document.addEventListener("touchend", onUp, { once: true });
      }

      function onMove(e) {
        if (!dragging) return;
        const evt = e.touches ? e.touches[0] : e;
        const dx = evt.clientX - startX;
        const dy = evt.clientY - startY;
        let nextLeft = startLeft + dx;
        let nextTop = startTop + dy;
        // clamp to viewport
        const maxLeft = window.innerWidth - Math.min(el.offsetWidth, window.innerWidth);
        const maxTop = window.innerHeight - 80; // leave space for taskbar
        nextLeft = clamp(nextLeft, 0, Math.max(0, maxLeft));
        nextTop = clamp(nextTop, 0, Math.max(0, maxTop));
        el.style.left = `${nextLeft}px`;
        el.style.top = `${nextTop}px`;
        e.preventDefault();
      }

      function onUp() {
        dragging = false;
        titlebar.style.cursor = "grab";
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("touchmove", onMove);
      }

      titlebar.addEventListener("mousedown", onDown);
      titlebar.addEventListener("touchstart", onDown, { passive: true });
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    function createWindow(appId, options) {
      const title = options.title || appId;
      const w = document.createElement("div");
      w.className = "mind-window";
      w.dataset.app = appId;
      w.style.left = `${100 + Math.random() * 160}px`;
      w.style.top = `${80 + Math.random() * 120}px`;
      w.style.width = options.width ? `${options.width}px` : "560px";
      w.style.height = options.height ? `${options.height}px` : "360px";
      w.style.zIndex = String(++zIndexCounter);

      w.innerHTML = `
        <div class="titlebar">
          <div class="title">${title}</div>
          <div class="controls">
            <div class="window-btn min" title="Свернуть"></div>
            <div class="window-btn max" title="Максимизировать"></div>
            <div class="window-btn close" title="Закрыть"></div>
          </div>
        </div>
        <div class="content"></div>
      `;

      // wire controls
      const btnMin = w.querySelector(".window-btn.min");
      const btnMax = w.querySelector(".window-btn.max");
      const btnClose = w.querySelector(".window-btn.close");
      btnMin.addEventListener("click", () => toggleMinimize(appId));
      btnMax.addEventListener("click", () => toggleMaximize(appId));
      btnClose.addEventListener("click", () => close(appId));

      attachDrag(appId, w);

      windowsLayer().appendChild(w);
      gsap.fromTo(w, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, ease: "power2.out" });

      const tbBtn = createTaskbarButton(appId, title);

      const state = {
        el: w,
        appId,
        minimized: false,
        maximized: false,
        prevRect: null,
        taskbarBtn: tbBtn
      };
      windowsByAppId.set(appId, state);

      // Focus on click
      w.addEventListener("mousedown", () => bringToFront(w));

      return w;
    }

    function ensureWindow(appId, options, onCreate) {
      if (windowsByAppId.has(appId)) {
        const st = windowsByAppId.get(appId);
        if (st.minimized) toggleMinimize(appId);
        bringToFront(st.el);
        return st.el;
      }
      const w = createWindow(appId, options);
      if (onCreate) onCreate(w);
      return w;
    }

    return { ensureWindow, toggleMinimize, toggleMaximize, close };
  })();

  // ---------- Apps / Renderers
  const Apps = {
    open(appId) {
      switch (appId) {
        case "ideas":
          return openCollection("ideas", "/ideas/");
        case "dreams":
          return openCollection("dreams", "/dreams/");
        case "fears":
          return openCollection("fears", "/fears/");
        case "memories":
          return openCollection("memories", "/memories/");
        case "trash":
          return openTrash();
        case "terminal":
          return openTerminal();
        case "settings":
          return openSettings();
        default:
          Notifications.show(`Неизвестное приложение: ${appId}`);
      }
    }
  };

  function openCollection(dir, title) {
    const w = WindowManager.ensureWindow(dir, { title, width: 640, height: 420 }, (el) => {
      renderCollection(el, dir);
    });
    // re-render on focus to reflect data changes
    w.addEventListener("focusin", () => renderCollection(w, dir));
    return w;
  }

  function renderCollection(winEl, dir) {
    const fs = Filesystem.load();
    const list = fs[dir] || [];
    const content = winEl.querySelector(".content");
    content.innerHTML = "";

    const header = document.createElement("div");
    header.className = "flex items-center justify-between mb-3";
    const title = document.createElement("div");
    title.className = "font-mono text-sm text-white/80";
    title.textContent = `${dir.toUpperCase()} · ${list.length}`;
    const actions = document.createElement("div");
    actions.className = "flex items-center gap-2";

    if (dir !== "trash") {
      // add form
      const inputTitle = document.createElement("input");
      inputTitle.className = "px-2 py-1 rounded bg-black/30 border border-white/10 text-sm font-mono";
      inputTitle.placeholder = "Заголовок";
      const inputBody = document.createElement("input");
      inputBody.className = "px-2 py-1 rounded bg-black/30 border border-white/10 text-sm font-mono w-64";
      inputBody.placeholder = "Содержимое";
      const addBtn = document.createElement("button");
      addBtn.className = "px-2 py-1 border border-white/10 rounded text-xs font-mono hover:border-neon-purple/50 hover:shadow-neon transition";
      addBtn.textContent = "Добавить";
      addBtn.addEventListener("click", () => {
        const t = inputTitle.value.trim();
        const b = inputBody.value.trim();
        if (!t && !b) return;
        Filesystem.add(dir, { title: t || "Без названия", body: b || "" });
        inputTitle.value = "";
        inputBody.value = "";
        Notifications.show("Новая мысль сохранена");
        renderCollection(winEl, dir);
      });
      actions.appendChild(inputTitle);
      actions.appendChild(inputBody);
      actions.appendChild(addBtn);
    } else {
      const purgeAll = document.createElement("button");
      purgeAll.className = "px-2 py-1 border border-white/10 rounded text-xs font-mono hover:border-neon-purple/50 hover:shadow-neon transition";
      purgeAll.textContent = "Очистить корзину";
      purgeAll.addEventListener("click", () => {
        const fs2 = Filesystem.load();
        fs2.trash = [];
        Filesystem.save(fs2);
        Notifications.show("Корзина очищена");
        renderCollection(winEl, dir);
      });
      actions.appendChild(purgeAll);
    }

    header.appendChild(title);
    header.appendChild(actions);
    content.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-2";

    for (const item of list) {
      const card = document.createElement("div");
      card.className = "item-card";

      const h = document.createElement("div");
      h.className = "font-mono text-white/90 text-sm mb-1";
      h.textContent = item.title || "(без названия)";

      const meta = document.createElement("div");
      meta.className = "text-[11px] text-white/50 font-mono mb-1";
      meta.textContent = new Date(item.createdAt || Date.now()).toLocaleString();

      const b = document.createElement("div");
      b.className = "text-sm text-white/80";
      b.innerHTML = renderTextContent(item.body || "");

      const row = document.createElement("div");
      row.className = "mt-2 flex items-center gap-2";
      const delBtn = document.createElement("button");
      delBtn.className = "px-2 py-1 border border-white/10 rounded text-xs font-mono hover:border-neon-purple/50 transition";
      if (dir !== "trash") {
        delBtn.textContent = "Удалить";
        delBtn.addEventListener("click", () => {
          Filesystem.remove(dir, item.id);
          Notifications.show("Элемент перемещён в корзину");
          renderCollection(winEl, dir);
        });
      } else {
        delBtn.textContent = "Удалить навсегда";
        delBtn.addEventListener("click", () => {
          Filesystem.purge(item.id);
          Notifications.show("Удалено навсегда");
          renderCollection(winEl, dir);
        });
        const restoreBtn = document.createElement("button");
        restoreBtn.className = "px-2 py-1 border border-white/10 rounded text-xs font-mono hover:border-neon-purple/50 transition";
        restoreBtn.textContent = "Восстановить";
        restoreBtn.addEventListener("click", () => {
          Filesystem.restore(item.id);
          Notifications.show("Восстановлено из корзины");
          renderCollection(winEl, dir);
        });
        row.appendChild(restoreBtn);
      }

      row.appendChild(delBtn);
      card.appendChild(h);
      card.appendChild(meta);
      card.appendChild(b);
      card.appendChild(row);
      grid.appendChild(card);
    }

    content.appendChild(grid);
  }

  function openTrash() {
    return WindowManager.ensureWindow("trash", { title: "/trash/", width: 640, height: 420 }, (el) => {
      renderCollection(el, "trash");
    });
  }

  function openTerminal() {
    return WindowManager.ensureWindow("terminal", { title: "terminal", width: 640, height: 380 }, (el) => {
      const content = el.querySelector(".content");
      content.innerHTML = `
        <div class="terminal">
          <div class="output" id="term-out"></div>
          <div class="prompt">
            <span class="font-mono text-neon-cyan">mindos$</span>
            <input class="input" id="term-in" autocomplete="off" spellcheck="false" />
            <span class="cursor-blink"></span>
          </div>
        </div>
      `;
      const out = content.querySelector("#term-out");
      const inp = content.querySelector("#term-in");

      function println(text = "") {
        const line = document.createElement("div");
        line.textContent = text;
        out.appendChild(line);
        out.scrollTop = out.scrollHeight;
      }

      function handle(cmdLine) {
        const [cmd, ...rest] = splitArgs(cmdLine.trim());
        switch ((cmd || "").toLowerCase()) {
          case "help":
            println("Доступные команды: help, ls, open <dir>, stats, echo <text>, notify <text>, save <dir> \"title\" \"body\", clear, date");
            break;
          case "ls":
            println("/ideas /dreams /fears /memories /trash");
            break;
          case "open": {
            const target = (rest[0] || "").replaceAll("/", "");
            if (!target) { println("Usage: open <dir>"); break; }
            Apps.open(target);
            println(`Открываю ${target}...`);
            break;
          }
          case "stats": {
            const fs = Filesystem.load();
            println(`ideas=${fs.ideas.length} dreams=${fs.dreams.length} fears=${fs.fears.length} memories=${fs.memories.length} trash=${fs.trash.length}`);
            break;
          }
          case "echo":
            println(rest.join(" "));
            break;
          case "notify":
            Notifications.show(rest.join(" ") || "Системное сообщение");
            println("[ok]");
            break;
          case "save": {
            // save <dir> "title" "body"
            if (rest.length < 3) { println('Usage: save <dir> "title" "body"'); break; }
            const dir = rest[0];
            const quoted = cmdLine.match(/\"([^\"]*)\"/g) || [];
            const title = (quoted[0] || "").replaceAll('"', "");
            const body = (quoted[1] || "").replaceAll('"', "");
            if (!dir) { println("Укажите директорию"); break; }
            const ok = Filesystem.add(dir, { title, body });
            println(ok ? "[saved]" : "[error]");
            break;
          }
          case "clear":
            out.innerHTML = "";
            break;
          case "date":
            println(new Date().toString());
            break;
          case "":
            break;
          default:
            println(`Команда не найдена: ${cmd}`);
        }
      }

      println("MindOS terminal. Введите 'help'.");
      inp.focus();
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const val = inp.value;
          println(`$ ${val}`);
          handle(val);
          inp.value = "";
        }
      });
    });
  }

  function openSettings() {
    return WindowManager.ensureWindow("settings", { title: "settings", width: 520, height: 320 }, (el) => {
      const s = Settings.load();
      const content = el.querySelector(".content");
      content.innerHTML = "";

      const section = document.createElement("div");
      section.className = "space-y-4";

      // audio toggle
      const audioRow = toggleRow("Ambient звук при старте", s.audio, (val) => Settings.set("audio", val));
      const notifRow = toggleRow("Показывать уведомления", s.notifications, (val) => Settings.set("notifications", val));

      const resetBtn = document.createElement("button");
      resetBtn.className = "px-3 py-2 border border-white/10 rounded text-sm font-mono hover:border-neon-purple/50 hover:shadow-neon transition";
      resetBtn.textContent = "Сбросить данные";
      resetBtn.addEventListener("click", () => {
        localStorage.removeItem(FS_KEY);
        Filesystem.load(); // reseed
        Notifications.show("Данные сброшены");
      });

      section.appendChild(audioRow);
      section.appendChild(notifRow);
      section.appendChild(resetBtn);
      content.appendChild(section);
    });
  }

  function toggleRow(label, value, onChange) {
    const row = document.createElement("div");
    row.className = "flex items-center justify-between border border-white/10 rounded px-3 py-2";
    const span = document.createElement("span");
    span.className = "font-mono text-sm text-white/80";
    span.textContent = label;
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = !!value;
    input.addEventListener("change", () => onChange(!!input.checked));
    row.appendChild(span);
    row.appendChild(input);
    return row;
  }

  // ---------- Desktop / Boot / Taskbar
  function initDesktop() {
    // clock
    const clock = document.getElementById(TASKBAR_CLOCK_ID);
    const tick = () => {
      const d = new Date();
      const s = d.toLocaleString(undefined, { hour: "2-digit", minute: "2-digit" });
      clock.textContent = s;
    };
    tick();
    setInterval(tick, 30000);

    // icons
    const icons = document.querySelectorAll("#desktop-icons .mind-icon");
    icons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const app = btn.dataset.app;
        Apps.open(app);
      });
    });

    // bring desktop visible
    const desktop = document.getElementById(DESKTOP_ID);
    desktop.classList.remove("hidden");
    desktop.style.opacity = "0";
    gsap.to(desktop, { opacity: 1, duration: 0.6, ease: "power2.out" });

    // icon intro animation
    gsap.fromTo(
      icons,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: "power2.out", stagger: 0.05 }
    );

    // notifications daemon
    Notifications.startDaemon();
  }

  function runBootSequence() {
    const logEl = document.getElementById(BOOT_LOG_ID);
    const startBtn = document.getElementById(BOOT_START_ID);

    const steps = [
      "Booting MindOS...",
      "Powering neurons... [OK]",
      "Loading cortical subsystems... [OK]",
      "Mounting /ideas /dreams /fears /memories /trash ... [OK]",
      "Starting notification daemon... [OK]",
      "Initializing neural interface... [OK]",
    ];

    function appendLine(text) {
      const div = document.createElement("div");
      div.textContent = text;
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
    }

    startBtn.addEventListener("click", () => {
      // start audio unlocked by gesture
      try { AudioManager.playAmbientBoot(); } catch (_) {}

      startBtn.disabled = true;
      let i = 0;
      const timer = setInterval(() => {
        appendLine(steps[i]);
        i += 1;
        if (i >= steps.length) {
          clearInterval(timer);
          // hide boot, show desktop
          const boot = document.getElementById(BOOT_SCREEN_ID);
          gsap.to(boot, {
            opacity: 0,
            duration: 0.6,
            ease: "power2.inOut",
            onComplete: () => {
              boot.style.display = "none";
              initDesktop();
            }
          });
        }
      }, 400);
    });
  }

  // ---------- Utilities
  function uid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function escapeHtml(str) {
    return str
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  // naive markdown to HTML for small notes
  function mdToHtml(src) {
    let s = escapeHtml(src);
    // inline code
    s = s.replace(/`([^`]+)`/g, '<code class="px-1 rounded bg-black/40 border border-white/10">$1<\/code>');
    // bold **text**
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1<\/strong>');
    // italic *text*
    s = s.replace(/\*([^*]+)\*/g, '<em>$1<\/em>');
    // links [text](url)
    s = s.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a class="text-neon-cyan underline" href="$2" target="_blank" rel="noopener">$1<\/a>');
    // simple lists: lines starting with - or *
    if (/^(?:- |\* )./m.test(s)) {
      const lines = s.split(/\n/);
      let out = "";
      let inList = false;
      for (const line of lines) {
        if (/^(?:- |\* ).+/.test(line)) {
          if (!inList) { out += "<ul class=\"list-disc pl-5 my-2\">"; inList = true; }
          out += `<li>${line.replace(/^(?:- |\* )/, "")}</li>`;
        } else {
          if (inList) { out += "</ul>"; inList = false; }
          out += line + "\n";
        }
      }
      if (inList) out += "</ul>";
      s = out;
    }
    // line breaks
    s = s.replace(/\n/g, "<br>");
    return s;
  }

  function renderTextContent(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return "";
    // try JSON
    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try {
        const obj = JSON.parse(trimmed);
        const pretty = escapeHtml(JSON.stringify(obj, null, 2));
        return `<pre class=\"font-mono text-[12px] leading-5 bg-black/30 border border-white/10 rounded p-2 overflow-auto\">${pretty}</pre>`;
      } catch (_) {
        // fall back to markdown
      }
    }
    return mdToHtml(trimmed);
  }

  // ---------- Startup
  document.addEventListener("DOMContentLoaded", () => {
    // Ensure FS seeded
    Filesystem.load();
    // Boot screen sequence
    runBootSequence();
  });
})();
