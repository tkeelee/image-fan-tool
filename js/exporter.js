/**
 * 图片导出模块
 * 负责将Canvas内容导出为图片文件
 */

class ImageExporter {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        const exportBtn = document.getElementById('exportBtn');
        exportBtn.addEventListener('click', () => {
            this.exportImage();
        });
    }

    /**
     * 导出图片
     */
    async exportImage() {
        try {
            // 检查是否有图片
            if (!window.imageHandler?.hasImages()) {
                alert('请先添加图片');
                return;
            }

            // 显示导出状态
            this.setExportState(true);

            // 创建高分辨率画布
            const exportCanvas = this.createExportCanvas();
            
            // 渲染到导出画布
            await this.renderToExportCanvas(exportCanvas);
            
            // 导出图片
            this.downloadImage(exportCanvas);

        } catch (error) {
            console.error('导出失败:', error);
            alert('导出失败，请重试');
        } finally {
            this.setExportState(false);
        }
    }

    /**
     * 创建导出用的高分辨率画布
     * @param {Object} dimensions - 画布尺寸
     * @returns {HTMLCanvasElement} 导出画布
     */
    createExportCanvas(dimensions) {
        const canvas = document.createElement('canvas');
        const scale = 2; // 2倍分辨率
        
        // 设置画布尺寸
        canvas.width = dimensions.width * scale;
        canvas.height = dimensions.height * scale;
        
        const ctx = canvas.getContext('2d');
        
        // 设置高质量渲染
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // 缩放上下文以支持高分辨率
        ctx.scale(scale, scale);
        
        return canvas;
    }

    /**
     * 计算导出内容的边界
     * @param {Array} images - 图片列表
     * @param {Object} settings - 导出设置
     * @returns {Object} 边界信息 {minX, minY, maxX, maxY, width, height}
     */
    calculateContentBounds(images, settings) {
        // 临时计算配置
        const fanConfig = this.calculateExportFanConfig(images.length, settings);
        
        let minX = settings.centerX;
        let minY = settings.centerY;
        let maxX = settings.centerX;
        let maxY = settings.centerY;
        
        // 考虑圆心大小
        const centerRadius = settings.centerSize / 2;
        minX = Math.min(minX, settings.centerX - centerRadius);
        minY = Math.min(minY, settings.centerY - centerRadius);
        maxX = Math.max(maxX, settings.centerX + centerRadius);
        maxY = Math.max(maxY, settings.centerY + centerRadius);
        
        // 遍历所有图片位置
        images.forEach((imageData, index) => {
            const pos = this.calculateExportImagePosition(index, fanConfig);
            // 估算图片边界（考虑旋转后的最大可能占用空间）
            const halfSize = settings.imageSize / 2 + 20; // +20 buffer for shadows/borders
            
            minX = Math.min(minX, pos.centerX - halfSize);
            minY = Math.min(minY, pos.centerY - halfSize);
            maxX = Math.max(maxX, pos.centerX + halfSize);
            maxY = Math.max(maxY, pos.centerY + halfSize + 60); // +60 for title
        });
        
        // 添加边距
        const padding = 100;
        
        return {
            minX: minX - padding,
            minY: minY - padding,
            maxX: maxX + padding,
            maxY: maxY + padding,
            width: (maxX - minX) + (padding * 2),
            height: (maxY - minY) + (padding * 2)
        };
    }

    /**
     * 导出图片
     */
    async exportImage() {
        try {
            // 检查是否有图片
            if (!window.imageHandler?.hasImages()) {
                alert('请先添加图片');
                return;
            }

            // 显示导出状态
            this.setExportState(true);

            // 获取当前设置
            const settings = window.fanRenderer?.getSettings() || {};
            const images = window.imageHandler?.getImages() || [];
            
            // 调整设置用于高分辨率导出
            // 预设一个足够大的中心点进行计算
            const tempSettings = {
                angle: settings.angle,
                radius: settings.radius * 2,
                imageSize: settings.imageSize * 2,
                textSize: (settings.textSize || 16) * 1.5,
                centerSize: (settings.centerSize || 100) * 2,
                centerText: settings.centerText || '',
                centerFontSize: (settings.centerFontSize || 20) * 1.5,
                showLines: settings.showLines !== false,
                centerX: 2000, // 临时中心点
                centerY: 2000
            };
            
            // 计算内容边界
            const bounds = this.calculateContentBounds(images, tempSettings);
            
            // 修正中心点，使内容居中
            const exportSettings = {
                ...tempSettings,
                centerX: 2000 - bounds.minX,
                centerY: 2000 - bounds.minY
            };

            // 创建适配内容的画布
            const exportCanvas = this.createExportCanvas({
                width: bounds.width,
                height: bounds.height
            });
            
            // 渲染到导出画布
            await this.renderToExportCanvas(exportCanvas, exportSettings, images);
            
            // 导出图片
            this.downloadImage(exportCanvas);

        } catch (error) {
            console.error('导出失败:', error);
            alert('导出失败，请重试');
        } finally {
            this.setExportState(false);
        }
    }

    /**
     * 渲染到导出画布
     * @param {HTMLCanvasElement} exportCanvas - 导出画布
     * @param {Object} exportSettings - 导出设置
     * @param {Array} images - 图片列表
     */
    async renderToExportCanvas(exportCanvas, exportSettings, images) {
        const ctx = exportCanvas.getContext('2d');
        this.currentExportSettings = exportSettings; // 保存当前设置供drawExportImageAtPosition使用
        
        // 清空画布并设置背景
        // 移除 fillRect 以支持透明背景，或者如果需要白色背景保留
        // 这里保留白色背景以确保文字清晰可见
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, exportCanvas.width / 2, exportCanvas.height / 2); // 注意scale影响

        // 计算扇形参数
        const fanConfig = this.calculateExportFanConfig(images.length, exportSettings);
        
        // 绘制连接线（如果启用）
        if (exportSettings.showLines) {
            images.forEach((imageData, index) => {
                const position = this.calculateExportImagePosition(index, fanConfig);
                this.drawExportConnectionLine(ctx, position, exportSettings);
            });
        }
        
        // 渲染每张图片
        await Promise.all(images.map(async (imageData, index) => {
            const position = this.calculateExportImagePosition(index, fanConfig);
            await this.drawExportImageAtPosition(ctx, imageData, position);
        }));

        // 绘制圆心
        this.drawExportCenter(ctx, exportSettings);

        // 添加水印
        this.addWatermark(ctx, exportCanvas.width / 4, exportCanvas.height / 4 * 2 - 30);
    }

    /**
     * 计算导出用扇形配置
     * @param {number} imageCount - 图片数量
     * @param {Object} settings - 导出设置
     * @returns {Object} 扇形配置
     */
    calculateExportFanConfig(imageCount, settings) {
        const totalAngle = this.degreeToRadian(settings.angle);
        let startAngle, angleStep;
        
        // 与FanRenderer保持一致的逻辑
        if (settings.angle >= 360) {
            // 360度时，均匀分布，避免重叠，从上方开始顺时针
            startAngle = -Math.PI / 2;
            angleStep = imageCount > 0 ? (Math.PI * 2) / imageCount : 0;
        } else {
            // 扇形朝上，中心对准-90度(12点钟)
            startAngle = -Math.PI / 2 - totalAngle / 2;
            angleStep = imageCount > 1 ? totalAngle / (imageCount - 1) : 0;
        }
        
        return {
            totalAngle,
            startAngle,
            angleStep,
            radius: settings.radius,
            centerX: settings.centerX,
            centerY: settings.centerY,
            imageSize: settings.imageSize,
            textSize: settings.textSize,
            centerSize: settings.centerSize,
            centerText: settings.centerText,
            centerFontSize: settings.centerFontSize,
            showLines: settings.showLines
        };
    }

    /**
     * 计算导出图片位置
     * @param {number} index - 图片索引
     * @param {Object} fanConfig - 扇形配置
     * @returns {Object} 位置信息
     */
    calculateExportImagePosition(index, fanConfig) {
        const { startAngle, angleStep, radius, centerX, centerY, imageSize } = fanConfig;
        
        const currentAngle = startAngle + (index * angleStep);
        const imageX = centerX + radius * Math.cos(currentAngle);
        const imageY = centerY + radius * Math.sin(currentAngle);
        
        return {
            x: imageX - imageSize / 2,
            y: imageY - imageSize / 2,
            centerX: imageX,
            centerY: imageY,
            titleX: imageX,
            titleY: imageY + imageSize / 2 + 40, // 增大标题间距
            angle: currentAngle,
            size: imageSize
        };
    }

    /**
     * 在导出画布上绘制图片
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {Object} imageData - 图片数据
     * @param {Object} position - 位置信息
     */
    async drawExportImageAtPosition(ctx, imageData, position) {
        const { centerX, centerY, titleX, titleY } = position;
        
        try {
            // 确保图片已加载
            await this.ensureImageLoaded(imageData.element);
            
            // 计算保持比例的图片尺寸
            // 注意：fanRenderer中的calculateAspectRatio是公用的，这里需要类似的逻辑
            // 由于是导出，所有尺寸都是预览的2倍（或其他倍数），我们直接利用settings中的imageSize
            
            // 获取当前设置
            const settings = window.fanRenderer?.getSettings() || {};
            // 导出时的最大尺寸是settings.imageSize的倍数（这里已经在传入的exportSettings中处理了）
            // 但是我们需要重新计算长宽比
            
            const maxSize = this.currentExportSettings.imageSize; // 需要在renderToExportCanvas中保存
            
            const aspectRatio = imageData.element.width / imageData.element.height;
            let drawWidth, drawHeight;
            
            if (aspectRatio > 1) {
                drawWidth = maxSize;
                drawHeight = maxSize / aspectRatio;
            } else {
                drawHeight = maxSize;
                drawWidth = maxSize * aspectRatio;
            }
            
            const drawX = centerX - drawWidth / 2;
            const drawY = centerY - drawHeight / 2;
            
            // 绘制图片
            ctx.save();
            
            // 创建圆角剪切区域
            this.createExportRoundedRectClip(ctx, drawX, drawY, drawWidth, drawHeight, 16);
            
            // 绘制图片
            ctx.drawImage(imageData.element, drawX, drawY, drawWidth, drawHeight);
            
            ctx.restore();
            
            // 绘制边框
            this.drawExportImageBorder(ctx, drawX, drawY, drawWidth, drawHeight);
            
            // 绘制标题（紧贴图片下方）
            const adjustedTitleY = drawY + drawHeight + 10;
            this.drawExportImageTitle(ctx, imageData.title, centerX, adjustedTitleY, drawWidth);
            
        } catch (error) {
            console.error('导出绘制图片失败:', error);
            // this.drawExportPlaceholder(ctx, x, y, size, imageData.name);
        }
    }

    /**
     * 确保图片已加载
     * @param {HTMLImageElement} img - 图片元素
     * @returns {Promise} Promise对象
     */
    ensureImageLoaded(img) {
        return new Promise((resolve, reject) => {
            if (img.complete) {
                resolve();
            } else {
                img.onload = resolve;
                img.onerror = reject;
            }
        });
    }

    /**
     * 创建导出用圆角矩形剪切区域
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {number} radius - 圆角半径
     */
    createExportRoundedRectClip(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + width, y, x + width, y + height, radius);
        ctx.arcTo(x + width, y + height, x, y + height, radius);
        ctx.arcTo(x, y + height, x, y, radius);
        ctx.arcTo(x, y, x + width, y, radius);
        ctx.closePath();
        ctx.clip();
    }

    /**
     * 绘制导出图片边框
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} size - 尺寸
     */
    drawExportImageBorder(ctx, x, y, width, height) {
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        
        // 兼容性处理
        if (ctx.roundRect) {
            ctx.roundRect(x, y, width, height, 16);
        } else {
            this.drawRoundedRect(ctx, x, y, width, height, 16);
        }
        
        ctx.stroke();
        ctx.restore();
    }

    /**
     * 绘制导出图片标题
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {string} title - 标题文本
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} imageSize - 图片尺寸
     */
    drawExportImageTitle(ctx, title, x, y, imageWidth) {
        if (!title) return;
        
        ctx.save();
        
        // 动态调整文字大小（导出时放大2倍）
        const fontSize = Math.max(24, Math.min(48, imageWidth / 6));
        
        // 设置文字样式
        ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = '#2d3748';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        
        // 限制文字长度
        const maxWidth = imageWidth + 40;
        let displayText = title;
        
        if (ctx.measureText(title).width > maxWidth) {
            while (ctx.measureText(displayText + '...').width > maxWidth && displayText.length > 0) {
                displayText = displayText.slice(0, -1);
            }
            displayText += '...';
        }
        
        // 绘制文字（无背景，带描边）
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeText(displayText, x, y);
        
        ctx.fillText(displayText, x, y);
        
        ctx.restore();
    }

    /**
     * 绘制导出占位符
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} size - 尺寸
     * @param {string} name - 文件名
     */
    drawExportPlaceholder(ctx, x, y, size, name) {
        ctx.save();
        
        ctx.fillStyle = '#f7fafc';
        ctx.fillRect(x, y, size, size);
        
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, size, size);
        
        ctx.fillStyle = '#a0aec0';
        ctx.font = 'bold 36px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('❌', x + size/2, y + size/2);
        
        ctx.restore();
    }

    /**
     * 添加水印
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    addWatermark(ctx, centerX, centerY) {
        ctx.save();
        
        // 设置水印样式
        ctx.font = '18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = 'rgba(160, 174, 192, 0.6)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // 绘制水印文字
        const watermarkText = '🦚 图片扇形拼接工具';
        const watermarkY = centerY + 380; // 底部位置
        
        // 水印背景
        const textMetrics = ctx.measureText(watermarkText);
        const textWidth = textMetrics.width;
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        
        // 兼容性处理
        if (ctx.roundRect) {
            ctx.roundRect(centerX - textWidth/2 - 10, watermarkY - 12, textWidth + 20, 24, 12);
        } else {
            this.drawRoundedRect(ctx, centerX - textWidth/2 - 10, watermarkY - 12, textWidth + 20, 24, 12);
        }
        
        ctx.fill();
        
        // 水印文字
        ctx.fillStyle = 'rgba(160, 174, 192, 0.8)';
        ctx.fillText(watermarkText, centerX, watermarkY);
        
        ctx.restore();
    }

    /**
     * 下载图片
     * @param {HTMLCanvasElement} canvas - 画布
     */
    downloadImage(canvas) {
        try {
            // 创建下载链接
            const link = document.createElement('a');
            const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
            const filename = `fan-images-${timestamp}.png`;
            
            // 转换为Blob
            canvas.toBlob((blob) => {
                if (blob) {
                    const url = URL.createObjectURL(blob);
                    link.href = url;
                    link.download = filename;
                    
                    // 触发下载
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    
                    // 清理URL
                    setTimeout(() => URL.revokeObjectURL(url), 100);
                    
                    // 显示成功消息
                    this.showSuccessMessage(filename);
                } else {
                    throw new Error('无法生成图片');
                }
            }, 'image/png', 0.95);
            
        } catch (error) {
            console.error('下载失败:', error);
            alert('下载失败，请重试');
        }
    }

    /**
     * 显示成功消息
     * @param {string} filename - 文件名
     */
    showSuccessMessage(filename) {
        // 可以在这里添加更友好的成功提示
        alert(`图片已成功保存为: ${filename}`);
    }

    /**
     * 设置导出状态
     * @param {boolean} exporting - 是否正在导出
     */
    setExportState(exporting) {
        const exportBtn = document.getElementById('exportBtn');
        
        if (exporting) {
            exportBtn.textContent = '导出中...';
            exportBtn.disabled = true;
        } else {
            exportBtn.textContent = '导出为PNG';
            exportBtn.disabled = !window.imageHandler?.hasImages();
        }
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
     * 绘制导出连接线
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {Object} position - 位置信息
     * @param {Object} settings - 导出设置
     */
    drawExportConnectionLine(ctx, position, settings) {
        const { centerX, centerY } = position;
        
        ctx.save();
        
        // 设置线条样式
        ctx.strokeStyle = 'rgba(79, 172, 254, 0.6)';
        ctx.lineWidth = 4; // 导出时线条更粗
        ctx.setLineDash([]);
        
        // 计算起点（圆心边缘）
        const angle = Math.atan2(centerY - settings.centerY, centerX - settings.centerX);
        const startX = settings.centerX + (settings.centerSize / 2) * Math.cos(angle);
        const startY = settings.centerY + (settings.centerSize / 2) * Math.sin(angle);
        
        // 绘制连接线
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(centerX, centerY);
        ctx.stroke();
        
        ctx.restore();
    }

    /**
     * 绘制导出圆心
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     * @param {Object} settings - 导出设置
     */
    drawExportCenter(ctx, settings) {
        const { centerX, centerY, centerSize, centerText, centerFontSize } = settings;
        const radius = centerSize / 2;
        
        ctx.save();
        
        // 绘制圆心背景
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制圆心边框
        ctx.strokeStyle = '#4facfe';
        ctx.lineWidth = 6; // 导出时边框更粗
        ctx.stroke();
        
        // 绘制圆心文字
        if (centerText) {
            ctx.fillStyle = '#2d3748';
            ctx.font = `bold ${centerFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // 限制文字长度
            const maxWidth = centerSize - 40;
            let displayText = centerText;
            
            if (ctx.measureText(centerText).width > maxWidth) {
                while (ctx.measureText(displayText + '...').width > maxWidth && displayText.length > 0) {
                    displayText = displayText.slice(0, -1);
                }
                displayText += '...';
            }
            
            ctx.fillText(displayText, centerX, centerY);
        }
        
        ctx.restore();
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
