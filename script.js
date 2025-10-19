// MindOS - Neural Interface Operating System

// Global State
const state = {
    windows: [],
    nextWindowId: 1,
    activeWindow: null,
    folders: {
        ideas: {
            icon: '💡',
            title: 'Ideas',
            files: [
                { name: 'quantum_thoughts.md', icon: '📝', content: 'What if consciousness is just a pattern of quantum entanglement across neural networks?' },
                { name: 'startup_idea.md', icon: '🚀', content: 'Build an AI that helps people discover their true purpose by analyzing their past decisions and emotions.' },
                { name: 'creative_spark.md', icon: '✨', content: 'Art project: Create music from brainwave patterns. Each emotion has its own frequency.' }
            ]
        },
        dreams: {
            icon: '✨',
            title: 'Dreams',
            files: [
                { name: 'life_goals.md', icon: '🎯', content: 'Travel the world. Write a book. Build something that matters. Learn to play piano. Master meditation.' },
                { name: 'career_vision.md', icon: '💼', content: 'Become a creator. Work on projects that inspire. Help others achieve their potential. Build a life of freedom and purpose.' },
                { name: 'personal_growth.md', icon: '🌱', content: 'Learn to let go. Be more present. Practice gratitude daily. Develop deeper connections with others.' }
            ]
        },
        fears: {
            icon: '👁️',
            title: 'Fears',
            files: [
                { name: 'anxiety_log.md', icon: '😰', content: 'Fear of failure. Fear of not being enough. Imposter syndrome creeping in at night.' },
                { name: 'social_fears.md', icon: '👥', content: 'What if they judge me? What if I say the wrong thing? The fear of being truly seen.' },
                { name: 'existential.md', icon: '🌌', content: 'Am I wasting my time? Is this the right path? The endless what-ifs that haunt at 3 AM.' }
            ]
        },
        memories: {
            icon: '🌙',
            title: 'Memories',
            files: [
                { name: 'childhood.md', icon: '👶', content: 'Summer nights catching fireflies. The smell of grandma\'s kitchen. First day of school butterflies.' },
                { name: 'defining_moments.md', icon: '⭐', content: 'That conversation that changed everything. The day I decided to take a chance. When I realized who I really am.' },
                { name: 'lessons_learned.md', icon: '📚', content: 'Every failure taught me resilience. Pain taught me empathy. Loss taught me to appreciate what I have.' }
            ]
        },
        trash: {
            icon: '🗑️',
            title: 'Trash',
            files: [
                { name: 'old_regrets.md', icon: '💔', content: 'Things I wish I hadn\'t said. Decisions I can\'t take back. But maybe it\'s time to let them go.' },
                { name: 'toxic_patterns.md', icon: '🔄', content: 'Old habits that no longer serve me. Negative thought loops. Time to empty this out.' },
                { name: 'past_versions.md', icon: '👻', content: 'Who I used to be. Who I thought I had to be. Ghosts of former selves.' }
            ]
        }
    }
};

// Initialize on load
window.addEventListener('DOMContentLoaded', () => {
    bootSequence();
    loadFromStorage();
});

// Boot Sequence
function bootSequence() {
    const bootScreen = document.getElementById('boot-screen');
    const desktop = document.getElementById('desktop');
    
    // Play ambient sound
    playAmbientSound();
    
    // Hide boot screen after animation
    setTimeout(() => {
        bootScreen.classList.add('fade-out');
        setTimeout(() => {
            bootScreen.style.display = 'none';
            desktop.classList.remove('hidden');
            initializeDesktop();
            showWelcomeNotification();
        }, 500);
    }, 5500);
}

// Ambient Sound
function playAmbientSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Create oscillators for ambient drone
        const osc1 = audioContext.createOscillator();
        const osc2 = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.value = 110; // A2
        osc2.frequency.value = 165; // E3
        
        gainNode.gain.value = 0;
        gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.5);
        gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 3);
        
        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        osc1.start();
        osc2.start();
        osc1.stop(audioContext.currentTime + 3);
        osc2.stop(audioContext.currentTime + 3);
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Initialize Desktop
function initializeDesktop() {
    updateClock();
    setInterval(updateClock, 1000);
    
    // Setup icon listeners
    const icons = document.querySelectorAll('.icon');
    icons.forEach(icon => {
        icon.addEventListener('dblclick', () => {
            const folder = icon.dataset.folder;
            if (folder === 'terminal') {
                openTerminal();
            } else {
                openFolder(folder);
            }
        });
    });
    
    // Random system notifications
    setInterval(() => {
        const messages = [
            { title: 'System Status', message: 'Загружаю подсознание...' },
            { title: 'Neural Monitor', message: 'Уровень тревоги: стабилен' },
            { title: 'Thought Processor', message: 'Новая мысль сохранена в /ideas/' },
            { title: 'Memory Manager', message: 'Синхронизация воспоминаний...' },
            { title: 'Dream Monitor', message: 'Обнаружена новая цель' },
            { title: 'Emotional Core', message: 'Creativity: ⚡ 87%' }
        ];
        
        const msg = messages[Math.floor(Math.random() * messages.length)];
        showNotification(msg.title, msg.message);
    }, 30000); // Every 30 seconds
}

// Clock
function updateClock() {
    const clock = document.getElementById('clock');
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    clock.textContent = `${hours}:${minutes}`;
}

// Window Management
function openFolder(folderId) {
    const folder = state.folders[folderId];
    if (!folder) return;
    
    // Check if window already exists
    const existing = state.windows.find(w => w.folderId === folderId);
    if (existing) {
        focusWindow(existing.id);
        return;
    }
    
    const windowId = state.nextWindowId++;
    const windowEl = createWindow(windowId, folder.icon + ' ' + folder.title, folderId);
    
    // Generate file list
    const content = `
        <ul class="file-list">
            ${folder.files.map((file, idx) => `
                <li class="file-item" data-file-idx="${idx}">
                    <span class="file-icon">${file.icon}</span>
                    <span class="file-name">${file.name}</span>
                </li>
            `).join('')}
        </ul>
        <div class="file-content" id="file-content-${windowId}" style="display: none;"></div>
    `;
    
    windowEl.querySelector('.window-content').innerHTML = content;
    
    // Add file click listeners
    windowEl.querySelectorAll('.file-item').forEach(item => {
        item.addEventListener('click', () => {
            const fileIdx = parseInt(item.dataset.fileIdx);
            const file = folder.files[fileIdx];
            const contentEl = document.getElementById(`file-content-${windowId}`);
            contentEl.innerHTML = `<strong>${file.icon} ${file.name}</strong><br><br>${file.content}`;
            contentEl.style.display = 'block';
        });
    });
    
    state.windows.push({ id: windowId, element: windowEl, folderId });
    addToTaskbar(windowId, folder.title);
    positionWindow(windowEl);
}

function openTerminal() {
    const windowId = state.nextWindowId++;
    const windowEl = createWindow(windowId, '⌨️ Terminal', 'terminal');
    
    const content = `
        <div class="terminal-content">
            <div class="terminal-output" id="terminal-output-${windowId}">
                <div class="terminal-line">MindOS Terminal v1.0</div>
                <div class="terminal-line">Type 'help' for available commands</div>
                <div class="terminal-line">────────────────────────────────────</div>
            </div>
            <div class="terminal-input-line">
                <span class="terminal-prompt">mind@os:~$</span>
                <input type="text" class="terminal-input" id="terminal-input-${windowId}" autocomplete="off">
                <span class="terminal-cursor"></span>
            </div>
        </div>
    `;
    
    windowEl.querySelector('.window-content').innerHTML = content;
    
    const input = document.getElementById(`terminal-input-${windowId}`);
    const output = document.getElementById(`terminal-output-${windowId}`);
    
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const command = input.value.trim();
            if (command) {
                executeCommand(command, output);
                input.value = '';
            }
        }
    });
    
    input.focus();
    
    state.windows.push({ id: windowId, element: windowEl, folderId: 'terminal' });
    addToTaskbar(windowId, 'Terminal');
    positionWindow(windowEl);
}

function executeCommand(command, output) {
    const addLine = (text, type = '') => {
        const line = document.createElement('div');
        line.className = `terminal-line ${type}`;
        line.textContent = text;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    };
    
    addLine(`mind@os:~$ ${command}`);
    
    const cmd = command.toLowerCase().split(' ')[0];
    
    switch(cmd) {
        case 'help':
            addLine('Available commands:', 'success');
            addLine('  ls        - List all folders');
            addLine('  status    - Show system status');
            addLine('  think     - Generate a random thought');
            addLine('  clear     - Clear terminal');
            addLine('  whoami    - Display user info');
            addLine('  neofetch  - System information');
            break;
            
        case 'ls':
            addLine('Folders:', 'success');
            Object.keys(state.folders).forEach(folder => {
                addLine(`  ${state.folders[folder].icon} /${folder}/`);
            });
            break;
            
        case 'status':
            addLine('System Status:', 'success');
            addLine('  Neural Interface: ONLINE');
            addLine('  Consciousness: ACTIVE');
            addLine('  Anxiety Level: ' + (Math.random() > 0.5 ? 'STABLE' : 'ELEVATED'));
            addLine('  Creativity: ' + Math.floor(Math.random() * 30 + 70) + '%');
            addLine('  Energy: ' + Math.floor(Math.random() * 40 + 60) + '%');
            break;
            
        case 'think':
            const thoughts = [
                'What if every decision creates a parallel universe?',
                'The mind is just a pattern recognizer looking at itself.',
                'Time is an illusion created by consciousness.',
                'We are the universe experiencing itself.',
                'Every memory is a rewrite of the past.'
            ];
            addLine(thoughts[Math.floor(Math.random() * thoughts.length)], 'success');
            break;
            
        case 'clear':
            output.innerHTML = '';
            break;
            
        case 'whoami':
            addLine('You are a consciousness exploring itself.', 'success');
            addLine('MindOS Version 1.0');
            break;
            
        case 'neofetch':
            addLine('         ◉          mind@consciousness', 'success');
            addLine('        ◉ ◉         OS: MindOS 1.0', 'success');
            addLine('       ◉   ◉        Kernel: Neural-5.0', 'success');
            addLine('      ◉ ◉ ◉ ◉       Uptime: ∞', 'success');
            addLine('     ◉ ◉ ◉ ◉ ◉      Memory: Infinite', 'success');
            addLine('                    CPU: Quantum Thought Processor', 'success');
            break;
            
        default:
            addLine(`Command not found: ${cmd}`, 'error');
            addLine('Type "help" for available commands', 'error');
    }
}

function createWindow(id, title, folderId) {
    const windowEl = document.createElement('div');
    windowEl.className = 'window';
    windowEl.dataset.windowId = id;
    
    windowEl.innerHTML = `
        <div class="window-titlebar">
            <div class="window-title">${title}</div>
            <div class="window-controls">
                <div class="window-control minimize" data-action="minimize">_</div>
                <div class="window-control maximize" data-action="maximize">□</div>
                <div class="window-control close" data-action="close">×</div>
            </div>
        </div>
        <div class="window-content"></div>
    `;
    
    // Window controls
    windowEl.querySelector('[data-action="minimize"]').addEventListener('click', () => minimizeWindow(id));
    windowEl.querySelector('[data-action="maximize"]').addEventListener('click', () => maximizeWindow(windowEl));
    windowEl.querySelector('[data-action="close"]').addEventListener('click', () => closeWindow(id));
    
    // Dragging
    const titlebar = windowEl.querySelector('.window-titlebar');
    let isDragging = false;
    let currentX;
    let currentY;
    let initialX;
    let initialY;
    
    titlebar.addEventListener('mousedown', (e) => {
        isDragging = true;
        initialX = e.clientX - (parseInt(windowEl.style.left) || 0);
        initialY = e.clientY - (parseInt(windowEl.style.top) || 0);
        focusWindow(id);
    });
    
    document.addEventListener('mousemove', (e) => {
        if (isDragging) {
            e.preventDefault();
            currentX = e.clientX - initialX;
            currentY = e.clientY - initialY;
            windowEl.style.left = currentX + 'px';
            windowEl.style.top = currentY + 'px';
        }
    });
    
    document.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    // Focus on click
    windowEl.addEventListener('mousedown', () => focusWindow(id));
    
    document.getElementById('windows-container').appendChild(windowEl);
    focusWindow(id);
    
    return windowEl;
}

function positionWindow(windowEl) {
    const offset = (state.windows.length - 1) * 30;
    windowEl.style.left = (100 + offset) + 'px';
    windowEl.style.top = (80 + offset) + 'px';
    windowEl.style.width = '600px';
    windowEl.style.height = '450px';
}

function focusWindow(id) {
    state.activeWindow = id;
    state.windows.forEach(w => {
        w.element.style.zIndex = w.id === id ? '100' : '50';
    });
    
    // Update taskbar
    document.querySelectorAll('.taskbar-app').forEach(app => {
        app.classList.toggle('active', parseInt(app.dataset.windowId) === id);
    });
}

function minimizeWindow(id) {
    const window = state.windows.find(w => w.id === id);
    if (window) {
        window.element.classList.add('minimizing');
        setTimeout(() => {
            window.element.style.display = 'none';
            window.element.classList.remove('minimizing');
        }, 300);
    }
}

function maximizeWindow(windowEl) {
    if (windowEl.style.width === '100%') {
        windowEl.style.width = '600px';
        windowEl.style.height = '450px';
        windowEl.style.left = '100px';
        windowEl.style.top = '80px';
    } else {
        windowEl.style.width = '100%';
        windowEl.style.height = 'calc(100vh - 48px)';
        windowEl.style.left = '0';
        windowEl.style.top = '0';
    }
}

function closeWindow(id) {
    const index = state.windows.findIndex(w => w.id === id);
    if (index !== -1) {
        const window = state.windows[index];
        window.element.classList.add('minimizing');
        setTimeout(() => {
            window.element.remove();
            state.windows.splice(index, 1);
            removeFromTaskbar(id);
        }, 300);
    }
}

// Taskbar
function addToTaskbar(windowId, title) {
    const taskbarApps = document.getElementById('taskbar-apps');
    const app = document.createElement('div');
    app.className = 'taskbar-app active';
    app.dataset.windowId = windowId;
    app.textContent = title;
    
    app.addEventListener('click', () => {
        const window = state.windows.find(w => w.id === windowId);
        if (window) {
            if (window.element.style.display === 'none') {
                window.element.style.display = 'flex';
            }
            focusWindow(windowId);
        }
    });
    
    taskbarApps.appendChild(app);
}

function removeFromTaskbar(windowId) {
    const app = document.querySelector(`[data-window-id="${windowId}"]`);
    if (app) app.remove();
}

// Notifications
function showNotification(title, message, duration = 5000) {
    const container = document.getElementById('notifications');
    const notification = document.createElement('div');
    notification.className = 'notification';
    
    notification.innerHTML = `
        <div class="notification-title">${title}</div>
        <div class="notification-message">${message}</div>
    `;
    
    container.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

function showWelcomeNotification() {
    setTimeout(() => {
        showNotification('System Ready', 'Welcome to your consciousness. Double-click icons to explore.');
    }, 1000);
}

// LocalStorage
function saveToStorage() {
    try {
        localStorage.setItem('mindos_state', JSON.stringify({
            folders: state.folders,
            lastAccess: new Date().toISOString()
        }));
    } catch (e) {
        console.error('Failed to save to storage', e);
    }
}

function loadFromStorage() {
    try {
        const saved = localStorage.getItem('mindos_state');
        if (saved) {
            const data = JSON.parse(saved);
            if (data.folders) {
                // Merge saved data with default structure
                Object.keys(data.folders).forEach(key => {
                    if (state.folders[key]) {
                        state.folders[key].files = data.folders[key].files;
                    }
                });
            }
        }
    } catch (e) {
        console.error('Failed to load from storage', e);
    }
}

// Auto-save
setInterval(saveToStorage, 30000); // Save every 30 seconds
window.addEventListener('beforeunload', saveToStorage);
