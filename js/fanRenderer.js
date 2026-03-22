/**
 * 扇形渲染模块
 * 负责计算扇形坐标和绘制图片效果
 */

class FanRenderer {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.settings = {
            angle: 180,        // 扇形角度
            radius: 350,       // 扇形半径
            imageSize: 120,    // 图片大小
            textSize: 16,      // 标题文字大小
            centerSize: 100,   // 圆心直径
            centerText: '',    // 圆心文字
            centerFontSize: 20, // 圆心字体大小
            showLines: true,   // 显示连接线
            centerX: 600,      // 画布中心X
            centerY: 450       // 画布中心Y
        };
        
        // 视图变换参数
        this.view = {
            scale: 1,
            offsetX: 0,
            offsetY: 0
        };
        
        this.init();
    }

    init() {
        this.canvas = document.getElementById('previewCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.bindEvents();
        this.updateEmptyState();
    }

    bindEvents() {
        // 角度控制
        const angleSlider = document.getElementById('angleSlider');
        const angleInput = document.getElementById('angleInput');
        
        angleSlider.addEventListener('input', (e) => {
            this.settings.angle = parseInt(e.target.value);
            angleInput.value = this.settings.angle;
            this.render();
        });
        
        angleInput.addEventListener('input', (e) => {
            const value = Math.max(30, Math.min(360, parseInt(e.target.value) || 30));
            this.settings.angle = value;
            angleSlider.value = value;
            this.render();
        });

        // 预设角度按钮
        const presetBtns = document.querySelectorAll('.preset-btn');
        presetBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const angle = parseInt(e.target.dataset.angle);
                this.settings.angle = angle;
                angleSlider.value = angle;
                angleInput.value = angle;
                
                // 更新按钮状态
                presetBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                this.render();
            });
        });

        // 图片大小控制
        const imageSizeSlider = document.getElementById('imageSizeSlider');
        const sizeValue = document.getElementById('sizeValue');
        
        imageSizeSlider.addEventListener('input', (e) => {
            this.settings.imageSize = parseInt(e.target.value);
            sizeValue.textContent = this.settings.imageSize + 'px';
            this.render();
        });

        // 扇形半径控制
        const radiusSlider = document.getElementById('radiusSlider');
        const radiusValue = document.getElementById('radiusValue');
        
        radiusSlider.addEventListener('input', (e) => {
            this.settings.radius = parseInt(e.target.value);
            radiusValue.textContent = this.settings.radius + 'px';
            this.render();
        });

        // 标题文字大小控制
        const textSizeSlider = document.getElementById('textSizeSlider');
        const textSizeValue = document.getElementById('textSizeValue');
        
        textSizeSlider.addEventListener('input', (e) => {
            this.settings.textSize = parseInt(e.target.value);
            textSizeValue.textContent = this.settings.textSize + 'px';
            this.render();
        });

        // 圆心大小控制
        const centerSizeSlider = document.getElementById('centerSizeSlider');
        const centerSizeValue = document.getElementById('centerSizeValue');
        
        centerSizeSlider.addEventListener('input', (e) => {
            this.settings.centerSize = parseInt(e.target.value);
            centerSizeValue.textContent = this.settings.centerSize + 'px';
            this.render();
        });

        // 圆心文字输入
        const centerText = document.getElementById('centerText');
        centerText.addEventListener('input', (e) => {
            this.settings.centerText = e.target.value;
            this.render();
        });

        // 圆心字体大小控制
        const centerFontSlider = document.getElementById('centerFontSlider');
        const centerFontValue = document.getElementById('centerFontValue');
        
        centerFontSlider.addEventListener('input', (e) => {
            this.settings.centerFontSize = parseInt(e.target.value);
            centerFontValue.textContent = this.settings.centerFontSize + 'px';
            this.render();
        });

        // 显示连接线控制
        const showLines = document.getElementById('showLines');
        showLines.addEventListener('change', (e) => {
            this.settings.showLines = e.target.checked;
            this.render();
        });
    }

    /**
     * 渲染扇形效果
     */
    render() {
        // 清空画布
        this.clearCanvas();
        
        // 获取图片数据
        const images = window.imageHandler?.getImages() || [];
        
        if (images.length === 0) {
            this.updateEmptyState();
            return;
        }

        // 隐藏空状态
        this.hideEmptyState();
        
        this.ctx.save();
        
        // 应用视图变换（缩放和平移）
        // 以画布中心为缩放基准点
        const canvasCenterX = this.canvas.width / 2;
        const canvasCenterY = this.canvas.height / 2;
        
        this.ctx.translate(canvasCenterX + this.view.offsetX, canvasCenterY + this.view.offsetY);
        this.ctx.scale(this.view.scale, this.view.scale);
        this.ctx.translate(-canvasCenterX, -canvasCenterY); // 移回原点
        
        // 计算扇形参数
        const fanConfig = this.calculateFanConfig(images.length);
        
        // 绘制扇形辅助线（可选）
        this.drawFanGuides(fanConfig);
        
        // 绘制连接线（如果启用）
        if (this.settings.showLines) {
            images.forEach((imageData, index) => {
                const position = this.calculateImagePosition(index, fanConfig);
                this.drawConnectionLine(position);
            });
        }
        
        // 渲染每张图片
        images.forEach((imageData, index) => {
            const position = this.calculateImagePosition(index, fanConfig);
            this.drawImageAtPosition(imageData, position);
        });

        // 绘制圆心
        this.drawCenter();
        
        this.ctx.restore();
    }

    /**
     * 计算扇形配置
     * @param {number} imageCount - 图片数量
     * @returns {Object} 扇形配置
     */
    calculateFanConfig(imageCount) {
        const totalAngle = this.degreeToRadian(this.settings.angle);
        let startAngle, angleStep;
        
        // 调整为扇形朝上（弧度在上方）
        // 0度在右侧(3点钟)，-90度在上方(12点钟)
        // 我们希望扇形中心在-90度
        
        if (this.settings.angle >= 360) {
            // 360度时，均匀分布，避免重叠，从上方开始顺时针
            startAngle = -Math.PI / 2; 
            angleStep = imageCount > 0 ? (Math.PI * 2) / imageCount : 0;
        } else {
            // 扇形朝上，中心对准-90度(12点钟)
            // 起始角度 = -90度 - (总角度/2)
            startAngle = -Math.PI / 2 - totalAngle / 2;
            angleStep = imageCount > 1 ? totalAngle / (imageCount - 1) : 0;
        }
        
        return {
            totalAngle,
            startAngle,
            angleStep,
            radius: this.settings.radius,
            centerX: this.settings.centerX,
            centerY: this.settings.centerY,
            imageSize: this.settings.imageSize
        };
    }

    /**
     * 计算图片位置
     * @param {number} index - 图片索引
     * @param {Object} fanConfig - 扇形配置
     * @returns {Object} 位置信息
     */
    calculateImagePosition(index, fanConfig) {
        const { startAngle, angleStep, radius, centerX, centerY, imageSize } = fanConfig;
        
        // 计算当前图片的角度
        const currentAngle = startAngle + (index * angleStep);
        
        // 计算图片中心位置
        const imageX = centerX + radius * Math.cos(currentAngle);
        const imageY = centerY + radius * Math.sin(currentAngle);
        
        // 计算图片左上角位置
        const x = imageX - imageSize / 2;
        const y = imageY - imageSize / 2;
        
        // 计算标题位置
        const titleX = imageX;
        const titleY = imageY + imageSize / 2 + 20;
        
        return {
            x,
            y,
            centerX: imageX,
            centerY: imageY,
            titleX,
            titleY,
            angle: currentAngle,
            size: imageSize
        };
    }

    /**
     * 在指定位置绘制图片
     * @param {Object} imageData - 图片数据
     * @param {Object} position - 位置信息
     */
    drawImageAtPosition(imageData, position) {
        const { centerX, centerY } = position;
        
        try {
            // 计算保持比例的图片尺寸
            // 这里使用 imageSize 作为最大边长限制
            const { drawWidth, drawHeight, drawX, drawY } = this.calculateAspectRatio(
                imageData.element, centerX, centerY, this.settings.imageSize
            );
            
            // 绘制图片
            this.ctx.save();
            
            // 创建圆角矩形剪切区域
            this.createRoundedRectClip(drawX, drawY, drawWidth, drawHeight, 8);
            
            // 绘制图片
            this.ctx.drawImage(imageData.element, drawX, drawY, drawWidth, drawHeight);
            
            this.ctx.restore();
            
            // 绘制图片边框
            this.drawImageBorder(drawX, drawY, drawWidth, drawHeight);
            
            // 绘制标题（紧贴图片下方）
            const titleY = drawY + drawHeight + 5;
            this.drawImageTitle(imageData.title, centerX, titleY, drawWidth);
            
        } catch (error) {
            console.error('绘制图片失败:', error);
            // 绘制占位符
            this.drawPlaceholder(centerX - this.settings.imageSize/2, centerY - this.settings.imageSize/2, this.settings.imageSize, imageData.name);
        }
    }

    /**
     * 计算保持长宽比的图片尺寸
     * @param {HTMLImageElement} img - 图片元素
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     * @param {number} maxSize - 最大尺寸
     * @returns {Object} 绘制参数
     */
    calculateAspectRatio(img, centerX, centerY, maxSize) {
        // 确保img对象有效
        if (!img || !img.width || !img.height) {
            return {
                drawWidth: maxSize,
                drawHeight: maxSize,
                drawX: centerX - maxSize / 2,
                drawY: centerY - maxSize / 2
            };
        }

        const aspectRatio = img.width / img.height;
        let drawWidth, drawHeight;
        
        // 逻辑修正：确保图片不会被拉伸，同时保持在maxSize限制内
        if (aspectRatio > 1) {
            // 横图：宽度定为maxSize，高度自适应
            drawWidth = maxSize;
            drawHeight = maxSize / aspectRatio;
        } else {
            // 竖图：高度定为maxSize，宽度自适应
            drawHeight = maxSize;
            drawWidth = maxSize * aspectRatio;
        }
        
        return {
            drawWidth,
            drawHeight,
            drawX: centerX - drawWidth / 2,
            drawY: centerY - drawHeight / 2
        };
    }

    /**
     * 绘制连接线
     * @param {Object} position - 位置信息
     */
    drawConnectionLine(position) {
        const { centerX, centerY } = position;
        
        this.ctx.save();
        
        // 设置线条样式
        this.ctx.strokeStyle = 'rgba(79, 172, 254, 0.6)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([]);
        
        // 计算起点（圆心边缘）
        const angle = Math.atan2(centerY - this.settings.centerY, centerX - this.settings.centerX);
        const startX = this.settings.centerX + (this.settings.centerSize / 2) * Math.cos(angle);
        const startY = this.settings.centerY + (this.settings.centerSize / 2) * Math.sin(angle);
        
        // 绘制连接线
        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.lineTo(centerX, centerY);
        this.ctx.stroke();
        
        this.ctx.restore();
    }

    /**
     * 绘制圆心
     */
    drawCenter() {
        const { centerX, centerY, centerSize, centerText, centerFontSize } = this.settings;
        const radius = centerSize / 2;
        
        this.ctx.save();
        
        // 绘制圆心背景
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 绘制圆心边框
        this.ctx.strokeStyle = '#4facfe';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
        
        // 绘制圆心文字
        if (centerText) {
            this.ctx.fillStyle = '#2d3748';
            this.ctx.font = `bold ${centerFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            
            // 限制文字长度
            const maxWidth = centerSize - 20;
            let displayText = centerText;
            
            if (this.ctx.measureText(centerText).width > maxWidth) {
                while (this.ctx.measureText(displayText + '...').width > maxWidth && displayText.length > 0) {
                    displayText = displayText.slice(0, -1);
                }
                displayText += '...';
            }
            
            this.ctx.fillText(displayText, centerX, centerY);
        }
        
        this.ctx.restore();
    }

    /**
     * 创建圆角矩形剪切区域
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {number} radius - 圆角半径
     */
    createRoundedRectClip(x, y, width, height, radius) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.arcTo(x + width, y, x + width, y + height, radius);
        this.ctx.arcTo(x + width, y + height, x, y + height, radius);
        this.ctx.arcTo(x, y + height, x, y, radius);
        this.ctx.arcTo(x, y, x + width, y, radius);
        this.ctx.closePath();
        this.ctx.clip();
    }

    /**
     * 绘制图片边框
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度（可选，默认等于宽度）
     */
    drawImageBorder(x, y, width, height = width) {
        this.ctx.save();
        this.ctx.strokeStyle = '#e2e8f0';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        
        // 兼容性处理：如果roundRect不存在，使用手动绘制圆角矩形
        if (this.ctx.roundRect) {
            this.ctx.roundRect(x, y, width, height, 8);
        } else {
            this.drawRoundedRect(this.ctx, x, y, width, height, 8);
        }
        
        this.ctx.stroke();
        this.ctx.restore();
    }

    /**
     * 绘制图片标题
     * @param {string} title - 标题文本
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    drawImageTitle(title, x, y, imageWidth) {
        if (!title) return;
        
        this.ctx.save();
        
        // 根据图片宽度动态调整文字大小
        const fontSize = Math.max(12, Math.min(24, imageWidth / 6));
        
        // 设置文字样式
        this.ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        this.ctx.fillStyle = '#2d3748'; // 更深的颜色以增加对比度
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'top';
        
        // 限制文字长度
        const maxWidth = imageWidth + 20;
        let displayText = title;
        
        if (this.ctx.measureText(title).width > maxWidth) {
            while (this.ctx.measureText(displayText + '...').width > maxWidth && displayText.length > 0) {
                displayText = displayText.slice(0, -1);
            }
            displayText += '...';
        }
        
        // 绘制文字（无背景，带描边以增加可读性）
        this.ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        this.ctx.shadowBlur = 4;
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.strokeText(displayText, x, y);
        
        this.ctx.fillText(displayText, x, y);
        
        this.ctx.restore();
    }

    /**
     * 绘制占位符
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} size - 尺寸
     * @param {string} name - 文件名
     */
    drawPlaceholder(x, y, size, name) {
        this.ctx.save();
        
        // 绘制占位符背景
        this.ctx.fillStyle = '#f7fafc';
        this.ctx.fillRect(x, y, size, size);
        
        // 绘制边框
        this.ctx.strokeStyle = '#e2e8f0';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, size, size);
        
        // 绘制错误图标
        this.ctx.fillStyle = '#a0aec0';
        this.ctx.font = '24px serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('❌', x + size/2, y + size/2);
        
        this.ctx.restore();
    }

    /**
     * 绘制扇形辅助线（调试用）
     * @param {Object} fanConfig - 扇形配置
     */
    drawFanGuides(fanConfig) {
        if (!this.showGuides) return;
        
        const { startAngle, totalAngle, radius, centerX, centerY } = fanConfig;
        
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(79, 172, 254, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([5, 5]);
        
        // 绘制扇形边缘
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, startAngle, startAngle + totalAngle);
        this.ctx.stroke();
        
        // 绘制半径线
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY);
        this.ctx.lineTo(centerX + radius * Math.cos(startAngle), centerY + radius * Math.sin(startAngle));
        this.ctx.moveTo(centerX, centerY);
        this.ctx.lineTo(centerX + radius * Math.cos(startAngle + totalAngle), centerY + radius * Math.sin(startAngle + totalAngle));
        this.ctx.stroke();
        
        this.ctx.restore();
    }

    /**
     * 清空画布
     */
    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制背景
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * 更新空状态显示
     */
    updateEmptyState() {
        const emptyState = document.getElementById('emptyState');
        emptyState.style.display = 'flex';
    }

    /**
     * 隐藏空状态
     */
    hideEmptyState() {
        const emptyState = document.getElementById('emptyState');
        emptyState.style.display = 'none';
    }

    /**
     * 角度转弧度
     * @param {number} degree - 角度值
     * @returns {number} 弧度值
     */
    degreeToRadian(degree) {
        return (degree * Math.PI) / 180;
    }

    /**
     * 弧度转角度
     * @param {number} radian - 弧度值
     * @returns {number} 角度值
     */
    radianToDegree(radian) {
        return (radian * 180) / Math.PI;
    }

    /**
     * 获取当前设置
     * @returns {Object} 设置对象
     */
    getSettings() {
        return { ...this.settings };
    }

    /**
     * 设置显示辅助线
     * @param {boolean} show - 是否显示
     */
    setShowGuides(show) {
        this.showGuides = show;
        this.render();
    }

    /**
     * 设置缩放比例
     * @param {number} zoom - 缩放比例
     */
    setZoom(zoom) {
        this.view.scale = zoom;
        this.render();
    }

    /**
     * 设置平移偏移量
     * @param {number} x - X偏移
     * @param {number} y - Y偏移
     */
    setOffset(x, y) {
        this.view.offsetX = x;
        this.view.offsetY = y;
        this.render();
    }

    /**
     * 手动绘制圆角矩形（兼容性函数）
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {number} radius - 圆角半径
     */
    drawRoundedRect(ctx, x, y, width, height, radius) {
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.arcTo(x + width, y, x + width, y + radius, radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
        ctx.lineTo(x + radius, y + height);
        ctx.arcTo(x, y + height, x, y + height - radius, radius);
        ctx.lineTo(x, y + radius);
        ctx.arcTo(x, y, x + radius, y, radius);
        ctx.closePath();
    }
}

// 类定义完成，实例将在HTML中创建
