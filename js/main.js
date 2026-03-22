/**
 * 主程序文件
 * 协调各个模块的工作和全局功能
 */

class FanImageTool {
    constructor() {
        this.version = '1.0.0';
        this.zoomLevel = 1;
        this.init();
    }

    init() {
        // 等待DOM加载完成
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.onDOMReady());
        } else {
            this.onDOMReady();
        }
    }

    onDOMReady() {
        console.log('🦚 图片扇形拼接工具启动中...');
        
        // 初始化各模块
        this.initializeModules();
        
        // 绑定全局事件
        this.bindGlobalEvents();
        
        // 绑定缩放事件
        this.bindZoomEvents();
        
        // 设置初始状态
        this.setInitialState();
        
        console.log('✅ 图片扇形拼接工具已就绪');
    }

    /**
     * 初始化各模块
     */
    initializeModules() {
        // 确保所有模块都已创建
        if (!window.imageHandler) {
            console.error('图片处理模块未加载');
            return;
        }
        
        if (!window.fanRenderer) {
            console.error('扇形渲染模块未加载');
            return;
        }
        
        if (!window.imageExporter) {
            console.error('图片导出模块未加载');
            return;
        }
        
        console.log('📦 所有模块已加载完成');
    }

    /**
     * 绑定缩放事件
     */
    bindZoomEvents() {
        const zoomInBtn = document.getElementById('zoomInBtn');
        const zoomOutBtn = document.getElementById('zoomOutBtn');
        const fitToScreenBtn = document.getElementById('fitToScreenBtn');
        const previewCanvas = document.getElementById('previewCanvas');
        
        if (zoomInBtn) {
            zoomInBtn.addEventListener('click', () => this.adjustZoom(0.1));
        }
        
        if (zoomOutBtn) {
            zoomOutBtn.addEventListener('click', () => this.adjustZoom(-0.1));
        }
        
        if (fitToScreenBtn) {
            fitToScreenBtn.addEventListener('click', () => this.fitToScreen());
        }
        
        // 鼠标滚轮缩放
        const canvasContainer = document.querySelector('.canvas-container');
        if (canvasContainer) {
            canvasContainer.addEventListener('wheel', (e) => {
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    const delta = e.deltaY > 0 ? -0.1 : 0.1;
                    this.adjustZoom(delta);
                }
            });
            
            // 鼠标拖拽移动画布
            this.setupPanZoom(canvasContainer, previewCanvas);
        }
    }

    /**
     * 调整缩放级别
     * @param {number} delta - 变化量
     */
    adjustZoom(delta) {
        const newZoom = Math.max(0.1, Math.min(5, this.zoomLevel + delta));
        this.setZoom(newZoom);
    }

    /**
     * 设置缩放级别
     * @param {number} level - 缩放级别
     */
    setZoom(level) {
        this.zoomLevel = level;
        const zoomLevelSpan = document.getElementById('zoomLevel');
        
        // 更新渲染器中的缩放设置
        if (window.fanRenderer) {
            window.fanRenderer.setZoom(this.zoomLevel);
        }
        
        if (zoomLevelSpan) {
            zoomLevelSpan.textContent = `${Math.round(this.zoomLevel * 100)}%`;
        }
    }

    /**
     * 适应屏幕大小
     */
    fitToScreen() {
        const container = document.querySelector('.canvas-container');
        const canvas = document.getElementById('previewCanvas');
        
        if (container && canvas) {
            const containerWidth = container.clientWidth - 40; // 留出边距
            const containerHeight = container.clientHeight - 40;
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            
            const scaleX = containerWidth / canvasWidth;
            const scaleY = containerHeight / canvasHeight;
            
            // 选择较小的缩放比例以确保完全显示
            const scale = Math.min(scaleX, scaleY, 1);
            this.setZoom(scale);
            
            // 重置滚动位置
            container.scrollLeft = (container.scrollWidth - container.clientWidth) / 2;
            container.scrollTop = (container.scrollHeight - container.clientHeight) / 2;
        }
    }

    /**
     * 设置平移和缩放交互
     * @param {HTMLElement} container - 容器元素
     * @param {HTMLElement} target - 目标元素
     */
    setupPanZoom(container, target) {
        let isDragging = false;
        let startX, startY, scrollLeft, scrollTop;
        
        container.addEventListener('mousedown', (e) => {
            // 如果点击的是画布区域且不是在操作滚动条
            if (e.target === container || e.target === target) {
                isDragging = true;
                container.classList.add('dragging');
                startX = e.pageX - container.offsetLeft;
                startY = e.pageY - container.offsetTop;
                scrollLeft = container.scrollLeft;
                scrollTop = container.scrollTop;
            }
        });
        
        container.addEventListener('mouseleave', () => {
            isDragging = false;
            container.classList.remove('dragging');
        });
        
        container.addEventListener('mouseup', () => {
            isDragging = false;
            container.classList.remove('dragging');
        });
        
        container.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            const x = e.pageX - container.offsetLeft;
            const y = e.pageY - container.offsetTop;
            const walkX = (x - startX) * 1.5; // 滚动速度
            const walkY = (y - startY) * 1.5;
            container.scrollLeft = scrollLeft - walkX;
            container.scrollTop = scrollTop - walkY;
        });
    }

    /**
     * 绑定全局事件
     */
    bindGlobalEvents() {
        // 窗口大小变化时调整画布
        window.addEventListener('resize', this.debounce(() => {
            this.handleWindowResize();
        }, 300));

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        // 拖拽功能
        this.setupDragAndDrop();

        // 防止默认的图片拖拽行为
        document.addEventListener('dragover', (e) => e.preventDefault());
        document.addEventListener('drop', (e) => e.preventDefault());
    }

    /**
     * 设置初始状态
     */
    setInitialState() {
        // 更新界面状态
        this.updateUIState();
        
        // 设置默认预设角度按钮状态
        const presetBtns = document.querySelectorAll('.preset-btn');
        const activeBtn = document.querySelector('.preset-btn[data-angle="180"]');
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
    }

    /**
     * 处理窗口大小变化
     */
    handleWindowResize() {
        // 重新渲染画布
        if (window.fanRenderer && window.imageHandler.hasImages()) {
            window.fanRenderer.render();
        }
    }

    /**
     * 处理键盘快捷键
     * @param {KeyboardEvent} e - 键盘事件
     */
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + O: 打开文件
        if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
            e.preventDefault();
            document.getElementById('uploadBtn').click();
        }
        
        // Ctrl/Cmd + S: 导出图片
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (window.imageHandler.hasImages()) {
                window.imageExporter.exportImage();
            }
        }
        
        // Delete: 清空所有图片
        if (e.key === 'Delete' && e.shiftKey) {
            e.preventDefault();
            this.confirmClearImages();
        }

        // 数字键1-3: 快速切换预设角度
        if (e.key >= '1' && e.key <= '3' && !e.ctrlKey && !e.altKey) {
            const angles = ['180', '270', '360'];
            const angle = angles[parseInt(e.key) - 1];
            if (angle) {
                this.setPresetAngle(parseInt(angle));
            }
        }
    }

    /**
     * 设置拖拽上传功能
     */
    setupDragAndDrop() {
        const dropZone = document.querySelector('.canvas-container');
        
        dropZone.addEventListener('dragenter', (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-over');
        });
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        dropZone.addEventListener('dragleave', (e) => {
            if (!dropZone.contains(e.relatedTarget)) {
                dropZone.classList.remove('drag-over');
            }
        });
        
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            
            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0) {
                window.imageHandler.handleFileSelect(files);
            }
        });
    }

    /**
     * 设置预设角度
     * @param {number} angle - 角度值
     */
    setPresetAngle(angle) {
        const angleSlider = document.getElementById('angleSlider');
        const angleInput = document.getElementById('angleInput');
        const presetBtns = document.querySelectorAll('.preset-btn');
        
        // 更新控件值
        angleSlider.value = angle;
        angleInput.value = angle;
        
        // 更新按钮状态
        presetBtns.forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.angle) === angle);
        });
        
        // 更新渲染器设置
        if (window.fanRenderer) {
            window.fanRenderer.settings.angle = angle;
            window.fanRenderer.render();
        }
    }

    /**
     * 确认清空图片
     */
    confirmClearImages() {
        if (window.imageHandler.hasImages()) {
            if (confirm('确定要清空所有图片吗？此操作不可撤销。')) {
                window.imageHandler.clearImages();
                this.updateUIState();
            }
        }
    }

    /**
     * 更新界面状态
     */
    updateUIState() {
        const hasImages = window.imageHandler?.hasImages() || false;
        const exportBtn = document.getElementById('exportBtn');
        
        // 更新导出按钮状态
        if (exportBtn) {
            exportBtn.disabled = !hasImages;
        }
    }

    /**
     * 防抖函数
     * @param {Function} func - 要防抖的函数
     * @param {number} wait - 等待时间
     * @returns {Function} 防抖后的函数
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * 显示帮助信息
     */
    showHelp() {
        const helpText = `
🦚 图片扇形拼接工具 - 使用帮助

📋 基本操作：
• 点击"选择多张图片"按钮上传图片
• 拖拽图片文件到预览区域
• 调节角度滑块或点击预设按钮
• 调节图片大小和扇形半径
• 点击"导出为PNG"保存作品

⌨️ 快捷键：
• Ctrl/Cmd + O: 选择图片
• Ctrl/Cmd + S: 导出图片
• Shift + Delete: 清空所有图片
• 1/2/3: 切换预设角度 (180°/270°/360°)

💡 使用技巧：
• 最多支持20张图片
• 支持JPG、PNG、GIF、WebP格式
• 可以编辑每张图片的标题
• 导出的图片为高分辨率PNG格式
• 建议图片尺寸相近以获得最佳效果

版本: ${this.version}
        `;
        
        alert(helpText);
    }

    /**
     * 获取应用信息
     * @returns {Object} 应用信息
     */
    getAppInfo() {
        return {
            name: '图片扇形拼接工具',
            version: this.version,
            imageCount: window.imageHandler?.getImageCount() || 0,
            settings: window.fanRenderer?.getSettings() || {}
        };
    }
}

// 添加拖拽样式
const dragStyle = document.createElement('style');
dragStyle.textContent = `
.canvas-container.drag-over {
    border-color: #4facfe !important;
    background-color: rgba(79, 172, 254, 0.1) !important;
    transform: scale(1.02);
    transition: all 0.2s ease;
}

.canvas-container.drag-over::after {
    content: "📁 释放文件以添加图片";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 1.2rem;
    color: #4facfe;
    font-weight: bold;
    background: rgba(255, 255, 255, 0.9);
    padding: 20px 30px;
    border-radius: 10px;
    box-shadow: 0 8px 25px rgba(0,0,0,0.1);
}
`;
document.head.appendChild(dragStyle);

// 类定义完成，实例将在HTML中创建
