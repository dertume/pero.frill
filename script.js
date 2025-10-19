// MindOS - Neural Interface JavaScript
class MindOS {
    constructor() {
        this.windows = new Map();
        this.windowZIndex = 1000;
        this.systemMessages = [
            "Загружаю подсознание...",
            "Уровень тревоги: стабилен",
            "Новая мысль сохранена",
            "Синхронизация нейронных связей...",
            "Обновление эмоционального состояния",
            "Архивирование дневных воспоминаний",
            "Оптимизация когнитивных процессов"
        ];
        this.anxietyLevels = ["Low", "Stable", "Elevated", "High"];
        this.currentAnxietyIndex = 0;
        
        this.folderData = {
            ideas: {
                title: "Ideas & Inspirations",
                icon: "💡",
                items: [
                    {
                        title: "Neural Network Dreams",
                        content: "What if consciousness could be mapped like a network topology? Each thought as a node, each emotion as a weighted connection...",
                        date: new Date().toLocaleDateString()
                    },
                    {
                        title: "Digital Minimalism",
                        content: "The art of conscious technology use. Every notification is a request for attention - choose wisely.",
                        date: new Date().toLocaleDateString()
                    }
                ]
            },
            dreams: {
                title: "Dreams & Aspirations",
                icon: "🌙",
                items: [
                    {
                        title: "Build Something Beautiful",
                        content: "Create technology that enhances human connection rather than replacing it. Code with empathy.",
                        date: new Date().toLocaleDateString()
                    },
                    {
                        title: "Digital Zen Garden",
                        content: "A space where technology and mindfulness intersect. Where every interaction is intentional.",
                        date: new Date().toLocaleDateString()
                    }
                ]
            },
            fears: {
                title: "Fears & Anxieties",
                icon: "⚡",
                items: [
                    {
                        title: "Imposter Syndrome",
                        content: "The persistent feeling of not belonging in tech spaces. Remember: everyone started somewhere.",
                        date: new Date().toLocaleDateString()
                    },
                    {
                        title: "Technology Overwhelm",
                        content: "The fear of being left behind by rapidly evolving tech. Focus on fundamentals, not trends.",
                        date: new Date().toLocaleDateString()
                    }
                ]
            },
            memories: {
                title: "Core Memories",
                icon: "📸",
                items: [
                    {
                        title: "First Hello World",
                        content: "The moment when code first came alive. That magical feeling of creation through logic and creativity.",
                        date: new Date().toLocaleDateString()
                    },
                    {
                        title: "Late Night Debugging",
                        content: "3 AM, finally finding that elusive bug. The satisfaction of solving complex problems through persistence.",
                        date: new Date().toLocaleDateString()
                    }
                ]
            },
            trash: {
                title: "Forgotten Thoughts",
                icon: "🗑️",
                items: [
                    {
                        title: "Perfectionism Paralysis",
                        content: "The need to make everything perfect before sharing. Sometimes done is better than perfect.",
                        date: new Date().toLocaleDateString()
                    }
                ]
            }
        };

        this.terminalCommands = {
            help: () => this.getHelpText(),
            ls: () => "ideas/  dreams/  fears/  memories/  trash/",
            pwd: () => "/mind/consciousness/",
            whoami: () => "neural_entity@mindos",
            status: () => this.getSystemStatus(),
            anxiety: () => this.getAnxietyReport(),
            thoughts: () => this.getRandomThought(),
            clear: () => "CLEAR",
            neofetch: () => this.getSystemInfo(),
            meditation: () => "Initiating mindfulness protocol...\n\nBreathe in... hold... breathe out...\n\nMindfulness level: Enhanced",
            dream: () => "Accessing dream state...\n\n🌙 Loading subconscious imagery...\n✨ Dreams are the mind's way of processing reality\n🌟 Current dream: Building bridges between minds"
        };

        this.init();
    }

    init() {
        this.loadData();
        this.showBootScreen();
        this.setupEventListeners();
        this.startSystemProcesses();
    }

    showBootScreen() {
        const bootScreen = document.getElementById('bootScreen');
        const desktop = document.getElementById('desktop');
        
        // Play ambient sound
        setTimeout(() => {
            const ambientSound = document.getElementById('ambientSound');
            ambientSound.volume = 0.3;
            ambientSound.play().catch(() => {
                // Audio autoplay might be blocked
                console.log('Audio autoplay blocked');
            });
        }, 1000);

        // Hide boot screen and show desktop after 5 seconds
        setTimeout(() => {
            bootScreen.style.opacity = '0';
            bootScreen.style.transition = 'opacity 1s ease-out';
            
            setTimeout(() => {
                bootScreen.classList.add('hidden');
                desktop.classList.remove('hidden');
                this.showWelcomeNotification();
            }, 1000);
        }, 5000);
    }

    setupEventListeners() {
        // Desktop icon clicks
        document.querySelectorAll('.desktop-icon').forEach(icon => {
            icon.addEventListener('dblclick', (e) => {
                const folder = e.currentTarget.dataset.folder;
                if (folder === 'terminal') {
                    this.openTerminal();
                } else {
                    this.openFolder(folder);
                }
            });
        });

        // Prevent context menu
        document.addEventListener('contextmenu', (e) => e.preventDefault());

        // Window management
        document.addEventListener('mousedown', (e) => {
            if (e.target.closest('.window')) {
                this.bringWindowToFront(e.target.closest('.window'));
            }
        });
    }

    openFolder(folderName) {
        if (this.windows.has(folderName)) {
            this.bringWindowToFront(this.windows.get(folderName));
            return;
        }

        const folderData = this.folderData[folderName];
        const window = this.createWindow(folderData.title, 600, 500);
        const content = this.createFolderContent(folderName, folderData);
        
        window.querySelector('.window-content').appendChild(content);
        this.windows.set(folderName, window);
        
        this.addToTaskbar(folderName, folderData.title);
    }

    openTerminal() {
        if (this.windows.has('terminal')) {
            this.bringWindowToFront(this.windows.get('terminal'));
            return;
        }

        const window = this.createWindow('MindOS Terminal', 700, 400);
        const terminal = this.createTerminal();
        
        window.querySelector('.window-content').style.padding = '0';
        window.querySelector('.window-content').appendChild(terminal);
        this.windows.set('terminal', window);
        
        this.addToTaskbar('terminal', 'Terminal');
        
        // Focus terminal input
        setTimeout(() => {
            terminal.querySelector('.terminal-input').focus();
        }, 100);
    }

    createWindow(title, width = 500, height = 400) {
        const template = document.getElementById('windowTemplate');
        const window = template.content.cloneNode(true).querySelector('.window');
        
        window.style.width = width + 'px';
        window.style.height = height + 'px';
        window.style.left = Math.random() * (window.innerWidth - width) + 'px';
        window.style.top = Math.random() * (window.innerHeight - height - 100) + 'px';
        window.style.zIndex = ++this.windowZIndex;
        
        window.querySelector('.window-title').textContent = title;
        
        // Window controls
        const closeBtn = window.querySelector('.close-btn');
        const minimizeBtn = window.querySelector('.minimize-btn');
        const maximizeBtn = window.querySelector('.maximize-btn');
        
        closeBtn.addEventListener('click', () => this.closeWindow(window));
        minimizeBtn.addEventListener('click', () => this.minimizeWindow(window));
        maximizeBtn.addEventListener('click', () => this.maximizeWindow(window));
        
        // Make window draggable
        this.makeDraggable(window);
        
        document.getElementById('windowsContainer').appendChild(window);
        return window;
    }

    createFolderContent(folderName, folderData) {
        const template = document.getElementById('folderTemplate');
        const content = template.content.cloneNode(true).querySelector('.folder-content');
        
        content.querySelector('.folder-title').textContent = folderData.title;
        
        const itemsContainer = content.querySelector('.folder-items');
        const addForm = content.querySelector('.add-item-form');
        const addBtn = content.querySelector('.add-item-btn');
        
        // Render existing items
        this.renderFolderItems(itemsContainer, folderData.items);
        
        // Add item functionality
        addBtn.addEventListener('click', () => {
            addForm.classList.remove('hidden');
            addForm.querySelector('.item-title').focus();
        });
        
        content.querySelector('.save-btn').addEventListener('click', () => {
            const title = addForm.querySelector('.item-title').value.trim();
            const itemContent = addForm.querySelector('.item-content').value.trim();
            
            if (title && itemContent) {
                const newItem = {
                    title,
                    content: itemContent,
                    date: new Date().toLocaleDateString()
                };
                
                folderData.items.unshift(newItem);
                this.renderFolderItems(itemsContainer, folderData.items);
                this.saveData();
                
                // Reset form
                addForm.querySelector('.item-title').value = '';
                addForm.querySelector('.item-content').value = '';
                addForm.classList.add('hidden');
                
                this.showNotification('Item Added', `New ${folderName.slice(0, -1)} saved successfully`);
            }
        });
        
        content.querySelector('.cancel-btn').addEventListener('click', () => {
            addForm.classList.add('hidden');
            addForm.querySelector('.item-title').value = '';
            addForm.querySelector('.item-content').value = '';
        });
        
        return content;
    }

    renderFolderItems(container, items) {
        container.innerHTML = '';
        
        items.forEach(item => {
            const itemEl = document.createElement('div');
            itemEl.className = 'folder-item';
            itemEl.innerHTML = `
                <div class="item-title">${item.title}</div>
                <div class="item-content">${item.content}</div>
                <div class="item-date">${item.date}</div>
            `;
            container.appendChild(itemEl);
        });
    }

    createTerminal() {
        const template = document.getElementById('terminalTemplate');
        const terminal = template.content.cloneNode(true).querySelector('.terminal');
        const output = terminal.querySelector('.terminal-output');
        const input = terminal.querySelector('.terminal-input');
        
        // Welcome message
        this.addTerminalLine(output, 'MindOS Neural Terminal v2.1');
        this.addTerminalLine(output, 'Type "help" for available commands');
        this.addTerminalLine(output, '');
        
        // Handle input
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const command = input.value.trim();
                if (command) {
                    this.addTerminalLine(output, `mind@consciousness:~$ ${command}`);
                    this.executeCommand(output, command);
                }
                input.value = '';
            }
        });
        
        return terminal;
    }

    addTerminalLine(output, text, className = '') {
        const line = document.createElement('div');
        line.className = `terminal-line ${className}`;
        line.textContent = text;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    }

    executeCommand(output, command) {
        const cmd = command.toLowerCase().split(' ')[0];
        
        if (this.terminalCommands[cmd]) {
            const result = this.terminalCommands[cmd]();
            if (result === 'CLEAR') {
                output.innerHTML = '';
            } else {
                this.addTerminalLine(output, result);
            }
        } else {
            this.addTerminalLine(output, `Command not found: ${command}`);
            this.addTerminalLine(output, 'Type "help" for available commands');
        }
        
        this.addTerminalLine(output, '');
    }

    getHelpText() {
        return `Available commands:
help      - Show this help message
ls        - List mental directories
pwd       - Show current path
whoami    - Display current user
status    - Show system status
anxiety   - Check anxiety levels
thoughts  - Generate random thought
clear     - Clear terminal
neofetch  - Display system information
meditation - Start mindfulness session
dream     - Access dream state`;
    }

    getSystemStatus() {
        const uptime = Math.floor(Math.random() * 24);
        const memUsage = Math.floor(Math.random() * 40 + 60);
        return `System Status:
Uptime: ${uptime} hours
Memory Usage: ${memUsage}%
Neural Activity: High
Consciousness Level: Aware
Background Processes: 7 running`;
    }

    getAnxietyReport() {
        const level = this.anxietyLevels[this.currentAnxietyIndex];
        return `Anxiety Monitor:
Current Level: ${level}
Triggers Detected: ${Math.floor(Math.random() * 3)}
Coping Mechanisms: Active
Recommendation: ${level === 'High' ? 'Deep breathing exercise' : 'Maintain current state'}`;
    }

    getRandomThought() {
        const thoughts = [
            "What if every decision creates a parallel universe?",
            "The space between thoughts is where creativity lives",
            "Code is poetry written in logic",
            "Every bug is a teacher in disguise",
            "The mind is the ultimate user interface",
            "Consciousness is the universe experiencing itself",
            "In the silence between keystrokes, ideas are born"
        ];
        return thoughts[Math.floor(Math.random() * thoughts.length)];
    }

    getSystemInfo() {
        return `                    MindOS
                   -----------
        OS: MindOS Neural Interface v2.1
        Host: Human Consciousness
        Kernel: Thought-Process-5.4.0
        Uptime: Lifetime
        Packages: ∞ experiences
        Shell: /bin/consciousness
        Resolution: Variable
        CPU: Neural Network (Multi-core)
        Memory: Unlimited (with compression)
        
        Colors: ████ ████ ████ ████ ████ ████ ████ ████`;
    }

    makeDraggable(window) {
        const header = window.querySelector('.window-header');
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        
        header.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = parseInt(window.style.left);
            startTop = parseInt(window.style.top);
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
        
        function onMouseMove(e) {
            if (!isDragging) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            window.style.left = (startLeft + deltaX) + 'px';
            window.style.top = (startTop + deltaY) + 'px';
        }
        
        function onMouseUp() {
            isDragging = false;
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        }
    }

    closeWindow(window) {
        const windowId = this.getWindowId(window);
        if (windowId) {
            this.windows.delete(windowId);
            this.removeFromTaskbar(windowId);
        }
        
        window.style.animation = 'windowAppear 0.3s ease-out reverse';
        setTimeout(() => {
            window.remove();
        }, 300);
    }

    minimizeWindow(window) {
        window.style.transform = 'scale(0)';
        window.style.opacity = '0';
        window.style.transition = 'all 0.3s ease';
        
        setTimeout(() => {
            window.style.display = 'none';
        }, 300);
    }

    maximizeWindow(window) {
        if (window.dataset.maximized === 'true') {
            // Restore
            window.style.width = window.dataset.originalWidth;
            window.style.height = window.dataset.originalHeight;
            window.style.left = window.dataset.originalLeft;
            window.style.top = window.dataset.originalTop;
            window.dataset.maximized = 'false';
        } else {
            // Maximize
            window.dataset.originalWidth = window.style.width;
            window.dataset.originalHeight = window.style.height;
            window.dataset.originalLeft = window.style.left;
            window.dataset.originalTop = window.style.top;
            
            window.style.width = '100%';
            window.style.height = 'calc(100% - 40px)';
            window.style.left = '0';
            window.style.top = '0';
            window.dataset.maximized = 'true';
        }
    }

    bringWindowToFront(window) {
        window.style.zIndex = ++this.windowZIndex;
    }

    getWindowId(window) {
        for (const [id, win] of this.windows) {
            if (win === window) return id;
        }
        return null;
    }

    addToTaskbar(windowId, title) {
        const openWindows = document.getElementById('openWindows');
        const taskbarWindow = document.createElement('div');
        taskbarWindow.className = 'taskbar-window';
        taskbarWindow.textContent = title;
        taskbarWindow.dataset.windowId = windowId;
        
        taskbarWindow.addEventListener('click', () => {
            const window = this.windows.get(windowId);
            if (window) {
                if (window.style.display === 'none') {
                    window.style.display = 'block';
                    window.style.transform = 'scale(1)';
                    window.style.opacity = '1';
                    window.style.transition = 'all 0.3s ease';
                }
                this.bringWindowToFront(window);
            }
        });
        
        openWindows.appendChild(taskbarWindow);
    }

    removeFromTaskbar(windowId) {
        const taskbarWindow = document.querySelector(`[data-window-id="${windowId}"]`);
        if (taskbarWindow) {
            taskbarWindow.remove();
        }
    }

    showNotification(title, message) {
        const notifications = document.getElementById('notifications');
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.innerHTML = `
            <div class="notification-title">${title}</div>
            <div class="notification-message">${message}</div>
        `;
        
        notifications.appendChild(notification);
        
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => notification.remove(), 300);
        }, 4000);
    }

    showWelcomeNotification() {
        setTimeout(() => {
            this.showNotification('Neural Interface', 'MindOS successfully initialized');
        }, 1000);
        
        setTimeout(() => {
            this.showNotification('System Status', 'All cognitive processes online');
        }, 3000);
    }

    startSystemProcesses() {
        // Update system time
        this.updateSystemTime();
        setInterval(() => this.updateSystemTime(), 1000);
        
        // Random system messages
        setInterval(() => {
            const message = this.systemMessages[Math.floor(Math.random() * this.systemMessages.length)];
            this.showNotification('System', message);
        }, 30000);
        
        // Update anxiety level occasionally
        setInterval(() => {
            if (Math.random() < 0.3) {
                this.currentAnxietyIndex = Math.floor(Math.random() * this.anxietyLevels.length);
                document.querySelector('#anxietyLevel span').textContent = this.anxietyLevels[this.currentAnxietyIndex];
            }
        }, 45000);
    }

    updateSystemTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        document.getElementById('systemTime').textContent = timeString;
    }

    saveData() {
        localStorage.setItem('mindos_data', JSON.stringify(this.folderData));
    }

    loadData() {
        const saved = localStorage.getItem('mindos_data');
        if (saved) {
            try {
                this.folderData = JSON.parse(saved);
            } catch (e) {
                console.error('Failed to load saved data:', e);
            }
        }
    }
}

// Initialize MindOS when page loads
document.addEventListener('DOMContentLoaded', () => {
    new MindOS();
});