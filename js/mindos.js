/* MindOS core */
(function() {
  const desktopEl = document.getElementById('desktop');
  const windowsEl = document.getElementById('windows');
  const iconsEl = document.getElementById('desktop-icons');
  const taskbarItemsEl = document.getElementById('taskbar-items');
  const systemMessageEl = document.getElementById('system-message');
  const notificationsEl = document.getElementById('notifications');
  const clockEl = document.getElementById('clock');

  const bootEl = document.getElementById('boot-screen');
  const bootBar = document.querySelector('.boot-progress .bar');
  const ambient = document.getElementById('ambient-audio');
  let audioCtx = null; // created lazily for synth fallback
  let synthPlayed = false;

  const phrases = [
    'Загружаю подсознание...',
    'Уровень тревоги: стабилен',
    'Новая мысль сохранена',
    'Оптимизация синаптических связей...',
    'Мониторинг эмоционального фона: OK',
  ];

  const defaultState = {
    windows: {}, // id -> {x,y,w,h,minimized, z}
    content: {
      ideas: '# /ideas/\n- Идея: Нейро-интерфейс для сна\n- Идея: Мини-модели для личной памяти',
      dreams: '# /dreams/\n- Построить сад на крыше\n- Написать альбом ambient-треков',
      fears: '# /fears/\n- Потерять важные воспоминания\n- Никогда не начать',
      memories: '# /memories/\n- Летняя гроза 2010\n- Первый ноутбук и Windows 98',
      trash: '# /trash/\n- Забытое письмо\n- Несохранённая вкладка',
    },
    settings: { audio: true, notifications: true, theme: 'neon' }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem('mindos');
      if (!raw) return JSON.parse(JSON.stringify(defaultState));
      const parsed = JSON.parse(raw);
      return Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed);
    } catch(e) {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }
  function saveState() {
    localStorage.setItem('mindos', JSON.stringify(state));
  }

  let state = loadState();

  // Boot sequence
  function boot() {
    // Animate bar
    setTimeout(() => bootBar.style.width = '100%', 80);
    setTimeout(() => {
      bootEl.classList.add('hidden');
      desktopEl.classList.remove('hidden');
      notify("Initializing neural interface... [OK]");
      // Try play ambient quietly; will require gesture on some browsers
      tryPlayAudio();
    }, 1800);
  }

  function tryPlayAudio() {
    if (!state.settings.audio) return;
    const playOnce = () => {
      ambient.volume = 0.25;
      ambient.currentTime = 0;
      const p = ambient.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          playAmbientSynth();
        });
      }
      window.removeEventListener('pointerdown', playOnce);
      window.removeEventListener('keydown', playOnce);
    };
    // Attempt immediate; on failure, bind to first user gesture where we retry and fallback to synth
    ambient.play().then(() => {
      ambient.volume = 0.25;
    }).catch(() => {
      window.addEventListener('pointerdown', playOnce, { once: true });
      window.addEventListener('keydown', playOnce, { once: true });
    });
  }

  function playAmbientSynth() {
    if (synthPlayed) return; // only once per load
    synthPlayed = true;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const duration = 1.8;
      const now = audioCtx.currentTime;
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.02, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(220, now);
      const osc2 = audioCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(224, now); // slight detune for chorus

      // subtle vibrato
      const lfo = audioCtx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5, now);
      const lfoGain = audioCtx.createGain();
      lfoGain.gain.setValueAtTime(6, now); // cents
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.detune);
      lfoGain.connect(osc2.detune);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      osc1.stop(now + duration);
      osc2.stop(now + duration);
      lfo.stop(now + duration);
    } catch (e) {
      // ignore; audio might be blocked until gesture
    }
  }

  // Clock
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2,'0');
    const mm = String(now.getMinutes()).padStart(2,'0');
    clockEl.textContent = hh + ':' + mm;
  }
  setInterval(updateClock, 10000);
  updateClock();

  // System messages rotation
  let phraseIdx = 0;
  function rotatePhrase() {
    phraseIdx = (phraseIdx + 1) % phrases.length;
    setSystemMessage(phrases[phraseIdx]);
  }
  function setSystemMessage(msg) {
    systemMessageEl.textContent = msg;
  }
  setSystemMessage(phrases[0]);
  setInterval(rotatePhrase, 8000);

  // Notifications
  function notify(text) {
    if (!state.settings.notifications) return;
    const el = document.createElement('div');
    el.className = 'notification';
    el.textContent = text;
    notificationsEl.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transition = 'transform .4s ease, opacity .4s ease';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(10px)';
      setTimeout(() => el.remove(), 450);
    }, 4200);
  }

  // Simple Markdown renderer (subset)
  function renderMarkdown(src) {
    const esc = (s) => s.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    const lines = src.split(/\r?\n/);
    const out = [];
    for (let line of lines) {
      if (/^#\s+/.test(line)) {
        out.push('<h1>' + esc(line.replace(/^#\s+/, '')) + '</h1>');
      } else if (/^##\s+/.test(line)) {
        out.push('<h2>' + esc(line.replace(/^##\s+/, '')) + '</h2>');
      } else if (/^-\s+/.test(line)) {
        if (out.length === 0 || !out[out.length-1].startsWith('<ul')) out.push('<ul>');
        out.push('<li>' + esc(line.replace(/^-\s+/, '')) + '</li>');
      } else if (line.trim() === '') {
        if (out.length && out[out.length-1] !== '</ul>') {
          // close list if last opened
          let i = out.length - 1;
          let foundOpenUl = false;
          for (; i >= 0; i--) { if (out[i] === '<ul>') { foundOpenUl = true; break; } if (out[i] === '</ul>') break; }
          if (foundOpenUl) out.push('</ul>');
        }
        out.push('<p></p>');
      } else {
        out.push('<p>' + esc(line) + '</p>');
      }
    }
    // ensure ul closed
    const lastUl = out.lastIndexOf('<ul>');
    if (lastUl !== -1 && out.lastIndexOf('</ul>') < lastUl) out.push('</ul>');
    return '<div class="md">' + out.join('\n') + '</div>';
  }

  // Window management
  let zCounter = 1;
  function createWindow(id, title, bodyHTML, opts = {}) {
    const existing = document.querySelector('.window[data-id="' + id + '"]');
    if (existing) { focusWindow(existing); return existing; }

    const win = document.createElement('div');
    win.className = 'window';
    win.dataset.id = id;
    win.style.animation = 'windowIn .28s ease forwards';

    const header = document.createElement('div');
    header.className = 'window-header';
    const titleEl = document.createElement('div'); titleEl.className = 'window-title'; titleEl.textContent = title;
    const ctrls = document.createElement('div'); ctrls.className = 'window-controls';
    const btnClose = document.createElement('div'); btnClose.className = 'ctrl close';
    const btnMin = document.createElement('div'); btnMin.className = 'ctrl min';
    const btnMax = document.createElement('div'); btnMax.className = 'ctrl max';
    ctrls.append(btnMin, btnMax, btnClose);
    header.append(titleEl, ctrls);

    const body = document.createElement('div');
    body.className = 'window-body';
    body.innerHTML = bodyHTML;

    win.append(header, body);
    windowsEl.appendChild(win);

    // Position
    const rect = { x: 60 + (Object.keys(state.windows).length*24)%200, y: 60 + (Object.keys(state.windows).length*18)%120, w: 520, h: 340 };
    const saved = state.windows[id];
    const pos = Object.assign(rect, saved || {});
    setWindowRect(win, pos);

    // Drag
    enableDrag(win, header);

    // Controls
    btnClose.addEventListener('click', () => closeWindow(win));
    btnMin.addEventListener('click', () => minimizeWindow(win));
    btnMax.addEventListener('click', () => maximizeWindow(win));

    // Taskbar item
    addTaskbarItem(id, title);

    focusWindow(win);
    state.windows[id] = Object.assign({}, pos, { minimized: false, z: zCounter });
    saveState();
    return win;
  }

  function setWindowRect(win, {x,y,w,h}) {
    if (x != null) win.style.left = x + 'px';
    if (y != null) win.style.top = y + 'px';
    if (w != null) win.style.width = w + 'px';
    if (h != null) win.style.height = h + 'px';
  }

  function focusWindow(win) {
    const id = win.dataset.id;
    zCounter += 1;
    win.style.zIndex = zCounter;
    document.querySelectorAll('.window').forEach(w => w.classList.remove('active'));
    win.classList.add('active');
    if (state.windows[id]) { state.windows[id].z = zCounter; saveState(); }
  }

  function closeWindow(win) {
    const id = win.dataset.id;
    win.style.animation = 'windowOut .24s ease forwards';
    setTimeout(() => {
      const item = taskbarItemsEl.querySelector('[data-id="' + id + '"]');
      if (item) item.remove();
      win.remove();
      delete state.windows[id];
      saveState();
    }, 230);
  }

  function minimizeWindow(win) {
    const id = win.dataset.id;
    win.style.animation = 'windowOut .2s ease forwards';
    state.windows[id].minimized = true;
    saveState();
  }
  function maximizeWindow(win) {
    const id = win.dataset.id;
    const maximized = win.classList.toggle('maximized');
    if (maximized) {
      win.dataset.prevRect = JSON.stringify({
        x: parseInt(win.style.left||'0'), y: parseInt(win.style.top||'0'), w: parseInt(win.style.width||'600'), h: parseInt(win.style.height||'400')
      });
      setWindowRect(win, { x: 12, y: 12, w: windowsEl.clientWidth - 24, h: windowsEl.clientHeight - 24 });
    } else {
      const prev = JSON.parse(win.dataset.prevRect || '{}');
      setWindowRect(win, prev);
    }
    focusWindow(win);
    state.windows[id].minimized = false; saveState();
  }

  function addTaskbarItem(id, title) {
    let item = taskbarItemsEl.querySelector('[data-id="' + id + '"]');
    if (item) return;
    item = document.createElement('button');
    item.className = 'taskbar-item';
    item.dataset.id = id;
    item.textContent = title;
    item.addEventListener('click', () => {
      let win = document.querySelector('.window[data-id="' + id + '"]');
      if (!win) return;
      const minimized = state.windows[id]?.minimized;
      if (minimized) {
        state.windows[id].minimized = false;
        saveState();
        win.style.animation = 'windowIn .22s ease forwards';
      }
      focusWindow(win);
    });
    taskbarItemsEl.appendChild(item);
  }

  // Drag & drop
  function enableDrag(win, handle) {
    let dragging = false;
    let startX=0, startY=0, winX=0, winY=0;
    handle.addEventListener('pointerdown', (e) => {
      dragging = true; handle.setPointerCapture(e.pointerId);
      startX = e.clientX; startY = e.clientY;
      winX = parseInt(win.style.left||'0'); winY = parseInt(win.style.top||'0');
      focusWindow(win);
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX; const dy = e.clientY - startY;
      const nx = Math.max(0, Math.min(windowsEl.clientWidth - win.clientWidth, winX + dx));
      const ny = Math.max(0, Math.min(windowsEl.clientHeight - win.clientHeight, winY + dy));
      setWindowRect(win, { x: nx, y: ny });
    });
    window.addEventListener('pointerup', (e) => {
      if (!dragging) return; dragging = false; handle.releasePointerCapture(e.pointerId);
      const id = win.dataset.id;
      state.windows[id] = Object.assign({}, state.windows[id]||{}, {
        x: parseInt(win.style.left||'0'), y: parseInt(win.style.top||'0'), w: parseInt(win.style.width||'0')||undefined, h: parseInt(win.style.height||'0')||undefined,
      });
      saveState();
    });
  }

  // Desktop icons handlers
  iconsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button.icon');
    if (!btn) return;
    const id = btn.dataset.open;
    openApp(id);
  });

  function openApp(id) {
    switch(id) {
      case 'ideas': return openContent('ideas', '/ideas/');
      case 'dreams': return openContent('dreams', '/dreams/');
      case 'fears': return openContent('fears', '/fears/');
      case 'memories': return openContent('memories', '/memories/');
      case 'trash': return openContent('trash', '/trash/');
      case 'terminal': return openTerminal();
      case 'settings': return openSettings();
    }
  }

  function openContent(key, title) {
    const content = state.content[key] || '';
    const html = renderMarkdown(content);
    const win = createWindow(key, title, html);
    // enable inline edit via simple textarea toggle
    const body = win.querySelector('.window-body');
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.style.cssText = 'position:absolute; right:12px; top:8px; font-size:12px; padding:4px 8px; background: var(--glass); border:1px solid var(--border); border-radius:6px; color:var(--fg);';
    win.querySelector('.window-header').appendChild(editBtn);

    let editing = false;
    let textarea;
    editBtn.addEventListener('click', () => {
      editing = !editing;
      if (editing) {
        textarea = document.createElement('textarea');
        textarea.value = state.content[key] || '';
        textarea.style.cssText = 'width:100%;height:100%;background:transparent;color:var(--fg);border:none;outline:none;font-family:inherit;font-size:13px;';
        body.innerHTML = '';
        body.appendChild(textarea);
        editBtn.textContent = 'Save';
      } else {
        const newVal = textarea.value;
        state.content[key] = newVal;
        saveState();
        body.innerHTML = renderMarkdown(newVal);
        editBtn.textContent = 'Edit';
        notify('Новая мысль сохранена');
      }
    });
  }

  function openTerminal() {
    const win = createWindow('terminal', 'terminal', '<div class="terminal"><div class="output"></div><div class="input-line"><span>mind@os:~$ </span><span class="cmd"></span><span class="cursor"></span></div></div>');
    const term = win.querySelector('.terminal');
    const output = term.querySelector('.output');
    const cmdEl = term.querySelector('.cmd');

    const help = 'Команды: open [ideas|dreams|fears|memories|trash|settings], echo [text], help, clear';
    print('MindOS terminal. ' + help);

    function print(text) {
      const line = document.createElement('div');
      line.className = 'line';
      line.textContent = text;
      output.appendChild(line);
      output.scrollTop = output.scrollHeight;
    }

    let buffer = '';
    function handleKey(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const input = buffer.trim();
        print('mind@os:~$ ' + input);
        evaluate(input);
        buffer = '';
        cmdEl.textContent = '';
        return;
      }
      if (e.key === 'Backspace') {
        buffer = buffer.slice(0, -1);
        cmdEl.textContent = buffer;
        e.preventDefault();
        return;
      }
      if (e.key.length === 1) {
        buffer += e.key;
        cmdEl.textContent = buffer;
        e.preventDefault();
      }
    }
    win.addEventListener('pointerdown', () => focusWindow(win));
    window.addEventListener('keydown', handleKey);

    function evaluate(input) {
      const [cmd, ...args] = input.split(/\s+/);
      switch(cmd) {
        case 'help': print(help); break;
        case 'clear': output.innerHTML = ''; break;
        case 'echo': print(args.join(' ')); break;
        case 'open':
          const target = args[0];
          if (!target) { print('usage: open [app]'); break; }
          openApp(target);
          print('opening ' + target + '...');
          break;
        default:
          if (cmd) print('unknown: ' + cmd);
      }
    }
  }

  function openSettings() {
    const html = `
      <div>
        <div style="display:flex; gap:12px; align-items:center; margin-bottom:12px;">
          <label><input type="checkbox" id="toggle-audio" ${state.settings.audio ? 'checked' : ''}/> Звук</label>
          <label><input type="checkbox" id="toggle-noti" ${state.settings.notifications ? 'checked' : ''}/> Уведомления</label>
          <select id="theme-select">
            <option value="neon" ${state.settings.theme==='neon'?'selected':''}>Neon</option>
            <option value="mono" ${state.settings.theme==='mono'?'selected':''}>Mono</option>
          </select>
        </div>
        <div class="md">${renderMarkdown('# Settings\n- Переключайте звук и уведомления')}</div>
      </div>
    `;
    const win = createWindow('settings', 'settings', html);
    const audio = win.querySelector('#toggle-audio');
    const noti = win.querySelector('#toggle-noti');
    const theme = win.querySelector('#theme-select');
    audio.addEventListener('change', () => { state.settings.audio = audio.checked; saveState(); notify('Audio: ' + (audio.checked?'ON':'OFF')); });
    noti.addEventListener('change', () => { state.settings.notifications = noti.checked; saveState(); notify('Notifications: ' + (noti.checked?'ON':'OFF')); });
    theme.addEventListener('change', () => { state.settings.theme = theme.value; applyTheme(theme.value); saveState(); });
  }

  function applyTheme(theme) {
    if (theme === 'mono') {
      document.documentElement.style.setProperty('--neon', '#d9fffd');
      document.documentElement.style.setProperty('--cyan', '#d9fffd');
    } else {
      document.documentElement.style.setProperty('--neon', '#a26aff');
      document.documentElement.style.setProperty('--cyan', '#77ffe0');
    }
  }
  applyTheme(state.settings.theme);

  // Restore open windows from state
  function restoreWindows() {
    const entries = Object.entries(state.windows).sort((a,b)=> (a[1].z||0)-(b[1].z||0));
    for (const [id, data] of entries) {
      switch(id) {
        case 'ideas': openContent('ideas','/ideas/'); break;
        case 'dreams': openContent('dreams','/dreams/'); break;
        case 'fears': openContent('fears','/fears/'); break;
        case 'memories': openContent('memories','/memories/'); break;
        case 'trash': openContent('trash','/trash/'); break;
        case 'terminal': openTerminal(); break;
        case 'settings': openSettings(); break;
      }
      const win = document.querySelector('.window[data-id="' + id + '"]');
      if (!win) continue;
      setWindowRect(win, data);
      if (data.minimized) {
        win.style.animation = 'windowOut .0s linear forwards';
      }
    }
  }

  // Initialize
  window.addEventListener('load', () => {
    boot();
    restoreWindows();
  });
})();
