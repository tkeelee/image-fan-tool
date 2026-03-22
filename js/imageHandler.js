/**
 * 图片处理模块
 * 负责图片上传、预览、管理等功能
 */

class ImageHandler {
    constructor() {
        this.images = []; // 存储所有图片数据
        this.maxImages = 20; // 最大图片数量
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        const uploadBtn = document.getElementById('uploadBtn');
        const imageInput = document.getElementById('imageInput');

        // 点击上传按钮
        uploadBtn.addEventListener('click', () => {
            imageInput.click();
        });

        // 文件选择变化
        imageInput.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files);
        });
    }

    /**
     * 处理文件选择
     * @param {FileList} files - 选择的文件列表
     */
    async handleFileSelect(files) {
        const fileArray = Array.from(files);
        
        // 检查文件数量限制
        if (this.images.length + fileArray.length > this.maxImages) {
            alert(`最多只能选择${this.maxImages}张图片，当前已有${this.images.length}张`);
            return;
        }

        // 过滤图片文件
        const imageFiles = fileArray.filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length === 0) {
            alert('请选择有效的图片文件');
            return;
        }

        // 显示加载状态
        this.showLoadingState(true);

        try {
            // 处理每个图片文件
            const promises = imageFiles.map(file => this.processImageFile(file));
            const results = await Promise.all(promises);
            
            // 添加成功处理的图片
            const validImages = results.filter(result => result !== null);
            this.images.push(...validImages);
            
            // 更新界面
            this.updateUI();
            
            // 如果有图片，触发渲染
            if (this.images.length > 0) {
                window.fanRenderer?.render();
            }
        } catch (error) {
            console.error('图片处理失败:', error);
            alert('图片处理失败，请重试');
        } finally {
            this.showLoadingState(false);
        }
    }

    /**
     * 处理单个图片文件
     * @param {File} file - 图片文件
     * @returns {Promise} 图片数据对象
     */
    processImageFile(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const img = new Image();
                
                img.onload = () => {
                    // 创建图片数据对象
                    const imageData = {
                        id: Date.now() + Math.random(),
                        file: file,
                        name: file.name,
                        title: this.getDefaultTitle(file.name),
                        src: e.target.result,
                        width: img.width,
                        height: img.height,
                        element: img
                    };
                    resolve(imageData);
                };
                
                img.onerror = () => {
                    console.error('图片加载失败:', file.name);
                    resolve(null);
                };
                
                img.src = e.target.result;
            };
            
            reader.onerror = () => {
                console.error('文件读取失败:', file.name);
                resolve(null);
            };
            
            reader.readAsDataURL(file);
        });
    }

    /**
     * 获取默认标题
     * @param {string} filename - 文件名
     * @returns {string} 默认标题
     */
    getDefaultTitle(filename) {
        // 移除文件扩展名作为默认标题
        return filename.replace(/\.[^/.]+$/, '');
    }

    /**
     * 更新界面显示
     */
    updateUI() {
        this.updateImageCounter();
        this.updateImageList();
        this.updateExportButton();
    }

    /**
     * 更新图片计数器
     */
    updateImageCounter() {
        const counter = document.getElementById('imageCounter');
        counter.textContent = `已选择 ${this.images.length} 张图片`;
    }

    /**
     * 更新图片列表
     */
    updateImageList() {
        const listSection = document.getElementById('imageListSection');
        const imageList = document.getElementById('imageList');
        
        if (this.images.length === 0) {
            listSection.style.display = 'none';
            return;
        }
        
        listSection.style.display = 'block';
        imageList.innerHTML = '';
        
        this.images.forEach((imageData, index) => {
            const item = this.createImageListItem(imageData, index);
            imageList.appendChild(item);
        });
    }

    /**
     * 创建图片列表项
     * @param {Object} imageData - 图片数据
     * @param {number} index - 索引
     * @returns {HTMLElement} 列表项元素
     */
    createImageListItem(imageData, index) {
        const item = document.createElement('div');
        item.className = 'image-item';
        
        item.innerHTML = `
            <img src="${imageData.src}" alt="${imageData.name}">
            <input type="text" value="${imageData.title}" 
                   placeholder="输入图片标题" 
                   onchange="imageHandler.updateImageTitle(${index}, this.value)">
            <button class="remove-btn" onclick="imageHandler.removeImage(${index})">移除</button>
        `;
        
        return item;
    }

    /**
     * 更新图片标题
     * @param {number} index - 图片索引
     * @param {string} title - 新标题
     */
    updateImageTitle(index, title) {
        if (this.images[index]) {
            this.images[index].title = title;
            // 触发重新渲染
            window.fanRenderer?.render();
        }
    }

    /**
     * 移除图片
     * @param {number} index - 图片索引
     */
    removeImage(index) {
        if (index >= 0 && index < this.images.length) {
            this.images.splice(index, 1);
            this.updateUI();
            // 触发重新渲染
            window.fanRenderer?.render();
        }
    }

    /**
     * 更新导出按钮状态
     */
    updateExportButton() {
        const exportBtn = document.getElementById('exportBtn');
        exportBtn.disabled = this.images.length === 0;
    }

    /**
     * 显示/隐藏加载状态
     * @param {boolean} loading - 是否加载中
     */
    showLoadingState(loading) {
        const uploadBtn = document.getElementById('uploadBtn');
        const counter = document.getElementById('imageCounter');
        
        if (loading) {
            uploadBtn.textContent = '处理中...';
            uploadBtn.disabled = true;
            counter.textContent = '正在处理图片...';
        } else {
            uploadBtn.textContent = '选择多张图片';
            uploadBtn.disabled = false;
            this.updateImageCounter();
        }
    }

    /**
     * 获取所有图片数据
     * @returns {Array} 图片数组
     */
    getImages() {
        return this.images;
    }

    /**
     * 清空所有图片
     */
    clearImages() {
        this.images = [];
        this.updateUI();
        window.fanRenderer?.render();
    }

    /**
     * 检查是否有图片
     * @returns {boolean} 是否有图片
     */
    hasImages() {
        return this.images.length > 0;
    }

    /**
     * 获取图片数量
     * @returns {number} 图片数量
     */
    getImageCount() {
        return this.images.length;
    }
}

// 类定义完成，实例将在HTML中创建
