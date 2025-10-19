// MindOS - Neural Interface System
class MindOS {
    constructor() {
        this.windows = new Map();
        this.windowCounter = 0;
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        this.currentWindow = null;
        this.notifications = [
            "Загружаю подсознание...",
            "Уровень тревоги: стабилен",
            "Новая мысль сохранена",
            "Обрабатываю воспоминания...",
            "Синхронизация с реальностью...",
            "Анализирую эмоции...",
            "Обновляю мечты...",
            "Очищаю кэш страхов..."
        ];
        
        this.init();
    }

    init() {
        this.setupBootScreen();
        this.setupDesktop();
        this.setupCursor();
        this.setupNotifications();
        this.setupTime();
        this.loadFromStorage();
    }

    setupBootScreen() {
        const bootScreen = document.getElementById('boot-screen');
        const desktop = document.getElementById('desktop');
        
        // Animate boot lines
        const bootLines = document.querySelectorAll('.boot-line');
        bootLines.forEach((line, index) => {
            setTimeout(() => {
                line.style.opacity = '1';
                line.style.transform = 'translateX(0)';
            }, index * 500);
        });

        // Complete boot sequence
        setTimeout(() => {
            bootScreen.style.opacity = '0';
            setTimeout(() => {
                bootScreen.style.display = 'none';
                desktop.classList.remove('hidden');
                desktop.classList.add('fade-in');
                this.playAmbientSound();
            }, 1000);
        }, 3000);
    }

    setupDesktop() {
        // Desktop icons
        document.querySelectorAll('.desktop-icon').forEach(icon => {
            icon.addEventListener('dblclick', (e) => {
                const folder = e.currentTarget.dataset.folder;
                this.openWindow(folder);
            });
        });

        // Start button
        document.getElementById('start-button').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleStartMenu();
        });

        // Start menu items
        document.querySelectorAll('.start-menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const folder = e.currentTarget.dataset.folder;
                this.openWindow(folder);
                this.toggleStartMenu();
            });
        });

        // Close start menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.start-menu') && !e.target.closest('.start-button')) {
                this.closeStartMenu();
            }
        });
    }

    setupCursor() {
        const cursor = document.getElementById('cursor');
        
        document.addEventListener('mousemove', (e) => {
            cursor.style.left = e.clientX - 10 + 'px';
            cursor.style.top = e.clientY - 10 + 'px';
        });

        document.addEventListener('mousedown', () => {
            cursor.style.transform = 'scale(0.8)';
        });

        document.addEventListener('mouseup', () => {
            cursor.style.transform = 'scale(1)';
        });
    }

    setupNotifications() {
        const notification = document.getElementById('notification');
        
        setInterval(() => {
            const randomNotification = this.notifications[Math.floor(Math.random() * this.notifications.length)];
            notification.textContent = randomNotification;
            notification.style.animation = 'none';
            setTimeout(() => {
                notification.style.animation = 'notification-pulse 2s ease-in-out infinite';
            }, 10);
        }, 5000);
    }

    setupTime() {
        const timeElement = document.getElementById('system-time');
        
        const updateTime = () => {
            const now = new Date();
            const timeString = now.toLocaleTimeString('ru-RU', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            timeElement.textContent = timeString;
        };
        
        updateTime();
        setInterval(updateTime, 1000);
    }

    toggleStartMenu() {
        const startMenu = document.getElementById('start-menu');
        startMenu.classList.toggle('hidden');
        if (!startMenu.classList.contains('hidden')) {
            startMenu.classList.add('slide-in');
        }
    }

    closeStartMenu() {
        const startMenu = document.getElementById('start-menu');
        startMenu.classList.add('hidden');
        startMenu.classList.remove('slide-in');
    }

    openWindow(folder) {
        if (this.windows.has(folder)) {
            this.bringToFront(folder);
            return;
        }

        const windowId = `window-${++this.windowCounter}`;
        const windowElement = this.createWindow(folder, windowId);
        
        document.getElementById('windows-container').appendChild(windowElement);
        this.windows.set(folder, { element: windowElement, id: windowId });
        
        this.bringToFront(folder);
        this.saveToStorage();
    }

    createWindow(folder, windowId) {
        const window = document.createElement('div');
        window.className = 'window';
        window.id = windowId;
        window.style.left = (100 + this.windowCounter * 30) + 'px';
        window.style.top = (100 + this.windowCounter * 30) + 'px';

        const content = this.getWindowContent(folder);
        
        window.innerHTML = `
            <div class="window-header" onmousedown="mindOS.startDrag(event, '${folder}')">
                <span>${content.title}</span>
                <div class="window-controls">
                    <button class="window-control minimize" onclick="mindOS.minimizeWindow('${folder}')">−</button>
                    <button class="window-control maximize" onclick="mindOS.maximizeWindow('${folder}')">□</button>
                    <button class="window-control close" onclick="mindOS.closeWindow('${folder}')">×</button>
                </div>
            </div>
            <div class="window-content">
                ${content.html}
            </div>
        `;

        return window;
    }

    getWindowContent(folder) {
        const contents = {
            ideas: {
                title: "💡 Ideas & Inspiration",
                html: `
                    <h2>💡 Ideas & Inspiration</h2>
                    <p>Добро пожаловать в папку идей! Здесь хранятся все ваши творческие мысли и вдохновения.</p>
                    <ul>
                        <li>Новый проект веб-приложения</li>
                        <li>Идея для рассказа о космосе</li>
                        <li>Концепция мобильной игры</li>
                        <li>Дизайн логотипа для стартапа</li>
                        <li>Идея для подкаста о технологиях</li>
                    </ul>
                    <p><em>Добавьте новую идею, просто подумав о ней...</em></p>
                `
            },
            dreams: {
                title: "🌙 Dreams & Goals",
                html: `
                    <h2>🌙 Dreams & Goals</h2>
                    <p>Ваши мечты и цели живут здесь. Каждая мечта — это семя будущего.</p>
                    <ul>
                        <li>Путешествие по Японии</li>
                        <li>Изучение нового языка программирования</li>
                        <li>Написание книги</li>
                        <li>Открытие собственного кафе</li>
                        <li>Изучение астрономии</li>
                    </ul>
                    <p><em>Мечты сбываются, когда мы верим в них достаточно сильно.</em></p>
                `
            },
            fears: {
                title: "😰 Fears & Anxieties",
                html: `
                    <h2>😰 Fears & Anxieties</h2>
                    <p>Страхи — это часть нас, но они не должны управлять нами. Здесь мы их анализируем.</p>
                    <ul>
                        <li>Страх неудачи в проектах</li>
                        <li>Тревога о будущем</li>
                        <li>Боязнь публичных выступлений</li>
                        <li>Страх одиночества</li>
                        <li>Тревога о здоровье близких</li>
                    </ul>
                    <p><em>Признание страха — первый шаг к его преодолению.</em></p>
                `
            },
            memories: {
                title: "🧠 Memories",
                html: `
                    <h2>🧠 Memories</h2>
                    <p>Драгоценные воспоминания, которые формируют нашу личность.</p>
                    <ul>
                        <li>Первый день в школе</li>
                        <li>Встреча с лучшим другом</li>
                        <li>День рождения бабушки</li>
                        <li>Первая поездка на море</li>
                        <li>Выпускной вечер</li>
                    </ul>
                    <p><em>Воспоминания — это сокровища, которые никто не может у нас отнять.</em></p>
                `
            },
            trash: {
                title: "🗑️ Trash",
                html: `
                    <h2>🗑️ Trash</h2>
                    <p>Забытые мысли и идеи, которые больше не нужны.</p>
                    <ul>
                        <li>Старая идея для проекта</li>
                        <li>Ненужные переживания</li>
                        <li>Забытые планы</li>
                        <li>Устаревшие цели</li>
                        <li>Неактуальные страхи</li>
                    </ul>
                    <p><em>Иногда нужно очистить разум от лишнего...</em></p>
                `
            },
            terminal: {
                title: "💻 Neural Terminal",
                html: `
                    <div class="terminal">
                        <div class="terminal-line">
                            <span class="terminal-prompt">mind@neural:~$</span> <span class="terminal-output">welcome to MindOS terminal</span>
                        </div>
                        <div class="terminal-line">
                            <span class="terminal-prompt">mind@neural:~$</span> <span class="terminal-output">system status: operational</span>
                        </div>
                        <div class="terminal-line">
                            <span class="terminal-prompt">mind@neural:~$</span> <span class="terminal-output">memory usage: 78%</span>
                        </div>
                        <div class="terminal-line">
                            <span class="terminal-prompt">mind@neural:~$</span> <span class="terminal-output">dream processor: active</span>
                        </div>
                        <div class="terminal-line">
                            <span class="terminal-prompt">mind@neural:~$</span> <input type="text" class="terminal-input" placeholder="введите команду..." onkeypress="mindOS.handleTerminalInput(event)">
                        </div>
                    </div>
                `
            }
        };

        return contents[folder] || { title: "Unknown", html: "<p>Содержимое недоступно</p>" };
    }

    handleTerminalInput(event) {
        if (event.key === 'Enter') {
            const input = event.target;
            const command = input.value.toLowerCase().trim();
            
            // Add command to terminal history
            const terminal = input.closest('.terminal');
            const newLine = document.createElement('div');
            newLine.className = 'terminal-line';
            newLine.innerHTML = `<span class="terminal-prompt">mind@neural:~$</span> <span class="terminal-output">${command}</span>`;
            
            terminal.insertBefore(newLine, input.parentElement);
            
            // Process command
            let output = this.processTerminalCommand(command);
            if (output) {
                const outputLine = document.createElement('div');
                outputLine.className = 'terminal-line';
                outputLine.innerHTML = `<span class="terminal-output">${output}</span>`;
                terminal.insertBefore(outputLine, input.parentElement);
            }
            
            input.value = '';
            terminal.scrollTop = terminal.scrollHeight;
        }
    }

    processTerminalCommand(command) {
        const commands = {
            'help': 'Доступные команды: help, clear, status, memory, dreams, fears, ideas',
            'clear': () => { 
                const terminal = document.querySelector('.terminal');
                const lines = terminal.querySelectorAll('.terminal-line');
                lines.forEach(line => line.remove());
                return null;
            },
            'status': 'Система работает нормально. Уровень тревоги: низкий. Память: 78%',
            'memory': 'Анализ памяти... Найдено 1247 воспоминаний. Активных: 23',
            'dreams': 'Активные мечты: 5. Цели на этот год: 12. Прогресс: 67%',
            'fears': 'Обнаружено 8 активных страхов. Рекомендуется медитация.',
            'ideas': 'Творческих идей: 15. В разработке: 3. Новых сегодня: 2'
        };
        
        if (commands[command]) {
            return typeof commands[command] === 'function' ? commands[command]() : commands[command];
        }
        
        return `Команда "${command}" не найдена. Введите "help" для списка команд.`;
    }

    startDrag(event, folder) {
        this.isDragging = true;
        this.currentWindow = folder;
        const windowElement = this.windows.get(folder).element;
        const rect = windowElement.getBoundingClientRect();
        
        this.dragOffset.x = event.clientX - rect.left;
        this.dragOffset.y = event.clientY - rect.top;
        
        this.bringToFront(folder);
        
        document.addEventListener('mousemove', this.drag.bind(this));
        document.addEventListener('mouseup', this.stopDrag.bind(this));
        
        event.preventDefault();
    }

    drag(event) {
        if (!this.isDragging || !this.currentWindow) return;
        
        const windowElement = this.windows.get(this.currentWindow).element;
        const x = event.clientX - this.dragOffset.x;
        const y = event.clientY - this.dragOffset.y;
        
        windowElement.style.left = Math.max(0, Math.min(x, window.innerWidth - 200)) + 'px';
        windowElement.style.top = Math.max(0, Math.min(y, window.innerHeight - 100)) + 'px';
    }

    stopDrag() {
        this.isDragging = false;
        this.currentWindow = null;
        this.dragOffset = { x: 0, y: 0 };
        
        document.removeEventListener('mousemove', this.drag);
        document.removeEventListener('mouseup', this.stopDrag);
        
        this.saveToStorage();
    }

    bringToFront(folder) {
        const windowElement = this.windows.get(folder).element;
        windowElement.style.zIndex = 1000;
        
        // Lower z-index of other windows
        this.windows.forEach((window, key) => {
            if (key !== folder) {
                window.element.style.zIndex = 10;
            }
        });
    }

    minimizeWindow(folder) {
        const windowElement = this.windows.get(folder).element;
        windowElement.style.display = 'none';
    }

    maximizeWindow(folder) {
        const windowElement = this.windows.get(folder).element;
        if (windowElement.style.width === '100vw') {
            windowElement.style.width = '400px';
            windowElement.style.height = '300px';
            windowElement.style.left = '100px';
            windowElement.style.top = '100px';
        } else {
            windowElement.style.width = '100vw';
            windowElement.style.height = 'calc(100vh - 60px)';
            windowElement.style.left = '0';
            windowElement.style.top = '0';
        }
    }

    closeWindow(folder) {
        const windowElement = this.windows.get(folder).element;
        windowElement.style.animation = 'fadeOut 0.3s ease-out';
        
        setTimeout(() => {
            windowElement.remove();
            this.windows.delete(folder);
            this.saveToStorage();
        }, 300);
    }

    playAmbientSound() {
        // Create ambient sound using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(220, audioContext.currentTime);
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.5);
            gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 2);
        } catch (error) {
            console.log('Audio not supported');
        }
    }

    saveToStorage() {
        const state = {
            windows: Array.from(this.windows.entries()).map(([folder, window]) => ({
                folder,
                left: window.element.style.left,
                top: window.element.style.top,
                width: window.element.style.width,
                height: window.element.style.height
            }))
        };
        localStorage.setItem('mindOS_state', JSON.stringify(state));
    }

    loadFromStorage() {
        const saved = localStorage.getItem('mindOS_state');
        if (saved) {
            try {
                const state = JSON.parse(saved);
                // Restore window positions when windows are opened
                this.savedState = state;
            } catch (error) {
                console.log('Failed to load saved state');
            }
        }
    }
}

// Initialize MindOS when page loads
let mindOS;
document.addEventListener('DOMContentLoaded', () => {
    mindOS = new MindOS();
});

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: scale(1); }
        to { opacity: 0; transform: scale(0.8); }
    }
`;
document.head.appendChild(style);