const App = {
    data: {
        currentPage: 'home',
        currentStyle: 'gothic',
        galleryFilter: 'all',
        diaryFilter: 'all',
        carouselIndex: 0,
        carouselInterval: null,
        gallery: [],
        stories: { gothic: [], y2k: [], ancient: [] },
        diary: [],
        playlist: [],
        currentSongIndex: -1,
        isPlaying: false,
        audio: new Audio(),
        tempGalleryImage: null,
        tempDiaryImages: [],
        tempMusicFile: null,
        tempCreatorAvatar: null,
        editItem: null,
        currentLightboxId: null,
        users: [],
        currentUser: null,
        creator: {
            name: '桃灼华',
            bio: '满天星光沿途散播，长夜尽头有灯火',
            avatar: ''
        }
    },

    init() {
        this.loadData();
        this.bindEvents();
        // 如果用户已登录，总是导航到首页
        if (this.data.currentUser) {
            this.navigateTo('#home');
        } else {
            this.navigateTo(window.location.hash || '#home');
        }
        this.initCarousel();
        this.initAudio();
    },

    loadData() {
        const savedData = localStorage.getItem('ocWebsiteData');
        if (savedData) {
            const parsed = JSON.parse(savedData);
            this.data.gallery = parsed.gallery || [];
            this.data.stories = parsed.stories || { gothic: [], y2k: [], ancient: [] };
            this.data.diary = parsed.diary || [];
            let playlist = parsed.playlist || [];
            playlist = playlist.map(song => {
                if (song.src === 'music/桃1.m4a' && song.title !== '桃1') {
                    song.title = '桃1';
                } else if (song.src === 'music/桃2.m4a' && song.title !== '桃2') {
                    song.title = '桃2';
                }
                return song;
            });
            this.data.playlist = playlist;
            this.data.users = parsed.users || [];
            this.data.currentUser = parsed.currentUser || null;
            this.data.creator = parsed.creator || {
                name: '桃灼华',
                bio: '满天星光沿途散播，长夜尽头有灯火',
                avatar: ''
            };
        } else {
            this.initSampleData();
        }
        this.updateUserUI();
        this.renderCreatorInfo();
    },

    initDefaultPlaylist() {
        return [
            { id: 1, title: '桃1', src: 'music/桃1.m4a', duration: '0:00' },
            { id: 2, title: '桃2', src: 'music/桃2.m4a', duration: '0:00' }
        ];
    },

    initSampleData() {
        this.data.gallery = [
            { id: 1, title: '作品1', tag: 'avatar', src: '', desc: '头像作品', order: 1 },
            { id: 2, title: '作品2', tag: 'q-version', src: '', desc: 'Q版作品', order: 2 },
            { id: 3, title: '作品3', tag: 'illustration', src: '', desc: '立绘作品', order: 3 },
            { id: 4, title: '作品4', tag: 'drawing', src: '', desc: '插图作品', order: 4 }
        ];
        this.data.stories = {
            gothic: [{ id: 1, title: '序章 - 命运的起点', content: '<p>在雾气笼罩的古老城堡中，主人公缓缓睁开眼睛...</p>' }],
            y2k: [{ id: 1, title: '序章 - 霓虹之夜', content: '<p>城市的霓虹灯闪烁不停...</p>' }],
            ancient: [{ id: 1, title: '序章 - 山河故人', content: '<p>江南烟雨朦胧，青石小巷尽头传来悠扬的笛声...</p>' }]
        };
        this.data.diary = [
            { id: 1, date: '2024-01-15', title: '完成了新服装设计！', content: '今天终于把OC的新衣服画完了...', images: [], tags: ['创作'], category: 'creation' }
        ];
        this.data.playlist = this.initDefaultPlaylist();
    },

    saveData() {
        const dataToSave = {
            gallery: this.data.gallery,
            stories: this.data.stories,
            diary: this.data.diary,
            playlist: this.data.playlist,
            users: this.data.users,
            currentUser: this.data.currentUser,
            creator: this.data.creator
        };
        localStorage.setItem('ocWebsiteData', JSON.stringify(dataToSave));
    },

    bindEvents() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(link.getAttribute('href'));
            });
        });

        document.querySelectorAll('.style-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchStoryStyle(btn.dataset.style));
        });

        document.querySelectorAll('.filter-tag').forEach(btn => {
            btn.addEventListener('click', () => this.filterGallery(btn.dataset.filter));
        });

        document.querySelectorAll('.diary-cat').forEach(btn => {
            btn.addEventListener('click', () => this.filterDiary(btn.dataset.cat));
        });

        document.querySelector('.mobile-menu-btn').addEventListener('click', () => {
            document.querySelector('.nav-menu').classList.toggle('open');
        });

        document.getElementById('play-btn').addEventListener('click', () => this.togglePlay());
        document.getElementById('prev-btn').addEventListener('click', () => this.playPrev());
        document.getElementById('next-btn').addEventListener('click', () => this.playNext());
        document.getElementById('progress-bar').addEventListener('input', (e) => this.seekAudio(e.target.value));
        document.getElementById('volume-bar').addEventListener('input', (e) => this.setVolume(e.target.value));
        document.getElementById('playlist-toggle').addEventListener('click', () => this.togglePlaylist());
        document.getElementById('close-playlist').addEventListener('click', () => this.togglePlaylist());
        document.getElementById('playlist-btn')?.addEventListener('click', () => this.togglePlaylist());

        this.data.audio.addEventListener('ended', () => this.playNext());
        this.data.audio.addEventListener('timeupdate', () => this.updateProgress());

        window.addEventListener('hashchange', () => this.navigateTo(window.location.hash));
    },

    initCarousel() {
        const dotsContainer = document.getElementById('carousel-dots');
        const slides = document.querySelectorAll('.carousel-slide');
        
        for (let i = 0; i < slides.length; i++) {
            const dot = document.createElement('div');
            dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
            dot.addEventListener('click', () => this.goToSlide(i));
            dotsContainer.appendChild(dot);
        }

        document.querySelector('.carousel-prev').addEventListener('click', () => this.prevSlide());
        document.querySelector('.carousel-next').addEventListener('click', () => this.nextSlide());

        this.data.carouselInterval = setInterval(() => this.nextSlide(), 5000);

        document.getElementById('hero-carousel').addEventListener('mouseenter', () => {
            clearInterval(this.data.carouselInterval);
        });
        document.getElementById('hero-carousel').addEventListener('mouseleave', () => {
            this.data.carouselInterval = setInterval(() => this.nextSlide(), 5000);
        });
    },

    goToSlide(index) {
        const slides = document.querySelectorAll('.carousel-slide');
        const dots = document.querySelectorAll('.carousel-dot');
        
        slides.forEach(s => s.classList.remove('active'));
        dots.forEach(d => d.classList.remove('active'));
        
        slides[index].classList.add('active');
        dots[index].classList.add('active');
        this.data.carouselIndex = index;
    },

    nextSlide() {
        const slides = document.querySelectorAll('.carousel-slide');
        const nextIndex = (this.data.carouselIndex + 1) % slides.length;
        this.goToSlide(nextIndex);
    },

    prevSlide() {
        const slides = document.querySelectorAll('.carousel-slide');
        const prevIndex = (this.data.carouselIndex - 1 + slides.length) % slides.length;
        this.goToSlide(prevIndex);
    },

    navigateTo(hash) {
        const page = hash.replace('#', '') || 'home';
        if (!['home', 'gallery', 'stories', 'diary', 'about'].includes(page)) {
            this.navigateTo('#home');
            return;
        }
        this.data.currentPage = page;
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        document.getElementById(page)?.classList.add('active');
        document.querySelector(`.nav-link[data-page="${page}"]`)?.classList.add('active');
        this.renderPage(page);
    },

    renderCreatorInfo() {
        const creatorName = document.getElementById('creator-name');
        const creatorBio = document.getElementById('creator-bio');
        const creatorAvatar = document.getElementById('creator-avatar');
        const heroAvatar = document.getElementById('hero-avatar-img');

        if (creatorName) creatorName.textContent = this.data.creator.name;
        if (creatorBio) creatorBio.textContent = this.data.creator.bio;
        if (creatorAvatar) creatorAvatar.src = this.data.creator.avatar || '';
        if (heroAvatar) heroAvatar.src = this.data.creator.avatar || 'picture/profile1.jpg';
    },

    renderPage(page) {
        switch(page) {
            case 'home': this.renderLatestWorks(); break;
            case 'gallery': this.renderGallery(); break;
            case 'stories': this.renderStories(); break;
            case 'diary': this.renderDiary(); break;
            case 'about': this.renderPlaylist(); break;
        }
    },

    renderLatestWorks() {
        const container = document.getElementById('latest-works');
        const sorted = [...this.data.gallery].sort((a, b) => (a.order || 0) - (b.order || 0));
        const latest = sorted.slice(0, 4);
        
        if (latest.length === 0 || !latest[0]?.src) {
            container.innerHTML = '<p style="text-align:center;color:var(--text-secondary);grid-column:1/-1;">暂无作品，去画廊上传吧</p>';
            return;
        }
        
        container.innerHTML = latest.map(item => `
            <div class="gallery-item" onclick="openLightbox(${item.id})">
                <img src="${item.src}" alt="${item.title}">
                <div class="overlay"><h4>${item.title}</h4><span>${item.desc}</span></div>
            </div>
        `).join('');
    },

    filterGallery(filter) {
        this.data.galleryFilter = filter;
        document.querySelectorAll('.filter-tag').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        this.renderGallery();
    },

    renderGallery() {
        const container = document.getElementById('gallery-grid');
        const sorted = [...this.data.gallery].sort((a, b) => (a.order || 0) - (b.order || 0));
        const filtered = this.data.galleryFilter === 'all' ? sorted : sorted.filter(item => item.tag === this.data.galleryFilter);
        const hasPermission = this.checkPermission();
        console.log('renderGallery - currentUser:', this.data.currentUser);
        console.log('renderGallery - hasPermission:', hasPermission);

        if (filtered.length === 0) {
            container.innerHTML = '<p style="text-align:center;color:var(--text-secondary);grid-column:1/-1;">暂无作品，点击下方按钮上传</p>';
            return;
        }

        container.innerHTML = filtered.map(item => `
            <div class="gallery-item" onclick="openLightbox(${item.id})">
                ${hasPermission ? `
                <div class="item-actions">
                    <button class="item-action-btn" onclick="event.stopPropagation(); editFromLightbox(${item.id})" title="编辑"><i class="fas fa-edit"></i></button>
                    <button class="item-action-btn delete" onclick="event.stopPropagation(); deleteFromGallery(${item.id})" title="删除"><i class="fas fa-trash"></i></button>
                </div>
                ` : ''}
                <img src="${item.src}" alt="${item.title}">
                <div class="overlay"><h4>${item.title}</h4><span>${item.desc}</span></div>
            </div>
        `).join('');
    },

    openLightbox(id) {
        const item = this.data.gallery.find(g => g.id == id);
        if (!item) return;
        const lightbox = document.getElementById('lightbox');
        lightbox.querySelector('.lightbox-img').src = item.src;
        lightbox.querySelector('.lightbox-title').textContent = item.title;
        lightbox.querySelector('.lightbox-desc').textContent = item.desc;
        lightbox.querySelector('.lightbox-tags').textContent = item.tag;
        
        const lightboxBtns = document.getElementById('lightbox-btns');
        const hasPermission = this.checkPermission();
        lightboxBtns.style.display = hasPermission ? 'flex' : 'none';
        
        lightbox.classList.add('open');
        this.data.currentLightboxId = id;
    },

    closeLightbox() {
        document.getElementById('lightbox').classList.remove('open');
    },

    switchStoryStyle(style) {
        this.data.currentStyle = style;
        document.querySelectorAll('.style-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.style === style);
        });
        this.renderStories();
    },

    renderStories() {
        const stories = this.data.stories[this.data.currentStyle] || [];
        const container = document.getElementById('chapter-list');
        container.innerHTML = stories.map((story, index) => `
            <li data-index="${index}" onclick="showStory(${index})">${story.title}</li>
        `).join('');
        
        if (stories.length > 0) this.showStory(0);
        else document.getElementById('story-content').innerHTML = '<div class="story-empty"><i class="fas fa-book-reader"></i><p>请从左侧选择章节开始阅读</p></div>';
    },

    showStory(index) {
        const stories = this.data.stories[this.data.currentStyle] || [];
        const story = stories[index];
        if (!story) return;
        document.querySelectorAll('.chapter-list li').forEach(li => {
            li.classList.toggle('active', parseInt(li.dataset.index) === index);
        });
        document.getElementById('story-content').innerHTML = `<h2 class="story-title">${story.title}</h2><div class="story-body">${story.content}</div>`;
    },

    filterDiary(filter) {
        this.data.diaryFilter = filter;
        document.querySelectorAll('.diary-cat').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.cat === filter);
        });
        this.renderDiary();
    },

    renderDiary() {
        const container = document.getElementById('diary-list');
        const filtered = this.data.diaryFilter === 'all' ? this.data.diary : this.data.diary.filter(item => item.category === this.data.diaryFilter);
        const hasPermission = this.checkPermission();

        if (filtered.length === 0) {
            container.innerHTML = '<p style="text-align:center;color:var(--text-secondary);">暂无日志，点击上方"新建日志"开始记录</p>';
            return;
        }

        container.innerHTML = filtered.map(item => `
            <div class="diary-item">
                <div class="diary-date">📅 ${item.date}</div>
                <h3 class="diary-title">${item.title}</h3>
                <p class="diary-content">${item.content}</p>
                ${item.images?.length ? `<div class="diary-images">${item.images.map(img => `<img src="${img}">`).join('')}</div>` : ''}
                <div class="diary-tags">${item.tags.map(tag => `<span class="diary-tag">#${tag}</span>`).join('')}</div>
                ${hasPermission ? `
                <div class="diary-actions">
                    <button onclick="editDiary(${item.id})">编辑</button>
                    <button onclick="deleteDiary(${item.id})">删除</button>
                </div>
                ` : ''}
            </div>
        `).join('');
    },

    editDiary(id) {
        const item = this.data.diary.find(d => d.id === id);
        if (!item) return;
        this.openUploadModal('diary', item);
    },

    deleteDiary(id) {
        if (!confirm('确定要删除这条日志吗？')) return;
        this.data.diary = this.data.diary.filter(d => d.id !== id);
        this.saveData();
        this.renderDiary();
    },

    deleteFromGallery(id) {
        if (!confirm('确定要删除这个作品吗？')) return;
        this.data.gallery = this.data.gallery.filter(g => g.id !== id);
        this.saveData();
        this.renderGallery();
    },

    renderPlaylist() {
        const container = document.getElementById('playlist-items');
        container.innerHTML = this.data.playlist.map((song, index) => `
            <li data-index="${index}" onclick="playSong(${index})" class="${index === this.data.currentSongIndex ? 'active' : ''}">
                <span class="song-title">${song.title}</span>
                <span class="song-duration">${song.duration}</span>
            </li>
        `).join('');
    },

    initAudio() { this.renderPlaylist(); },

    togglePlay() {
        if (this.data.currentSongIndex === -1 && this.data.playlist.length > 0) {
            this.playSong(0);
            return;
        }
        if (this.data.isPlaying) {
            this.data.audio.pause();
            document.getElementById('play-btn').innerHTML = '<i class="fas fa-play"></i>';
        } else {
            this.data.audio.play();
            document.getElementById('play-btn').innerHTML = '<i class="fas fa-pause"></i>';
        }
        this.data.isPlaying = !this.data.isPlaying;
    },

    playSong(index) {
        if (index < 0 || index >= this.data.playlist.length) return;
        this.data.currentSongIndex = index;
        const song = this.data.playlist[index];
        this.data.audio.src = song.src;
        this.data.audio.play();
        this.data.isPlaying = true;
        document.getElementById('play-btn').innerHTML = '<i class="fas fa-pause"></i>';
        document.querySelector('.player-title').textContent = song.title;
        this.renderPlaylist();
    },

    playPrev() {
        let newIndex = this.data.currentSongIndex - 1;
        if (newIndex < 0) newIndex = this.data.playlist.length - 1;
        this.playSong(newIndex);
    },

    playNext() {
        let newIndex = this.data.currentSongIndex + 1;
        if (newIndex >= this.data.playlist.length) newIndex = 0;
        this.playSong(newIndex);
    },

    seekAudio(value) {
        const duration = this.data.audio.duration;
        this.data.audio.currentTime = (value / 100) * duration;
    },

    updateProgress() {
        const progress = document.getElementById('progress-bar');
        const time = document.querySelector('.player-time');
        if (this.data.audio.duration) {
            const percent = (this.data.audio.currentTime / this.data.audio.duration) * 100;
            progress.value = percent;
            const current = this.formatTime(this.data.audio.currentTime);
            const total = this.formatTime(this.data.audio.duration);
            time.textContent = `${current} / ${total}`;
        }
    },

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    },

    setVolume(value) { this.data.audio.volume = value / 100; },

    togglePlaylist() { document.getElementById('playlist-panel').classList.toggle('open'); },

    openUploadModal(type, editItem = null) {
        const modal = document.getElementById('upload-modal');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');
        this.data.uploadType = type;
        this.data.editItem = editItem;
        this.data.tempGalleryImage = editItem?.src || null;
        this.data.tempDiaryImages = editItem?.images || [];
        this.data.tempMusicFile = null;

        switch(type) {
            case 'gallery':
                title.innerHTML = '<i class="fas fa-plus-circle"></i> ' + (editItem ? '编辑作品' : '上传作品');
                body.innerHTML = this.getGalleryForm(editItem);
                break;
            case 'story':
                title.innerHTML = '<i class="fas fa-plus-circle"></i> ' + (editItem ? '编辑章节' : '新建章节');
                body.innerHTML = this.getStoryForm(editItem);
                break;
            case 'diary':
                title.innerHTML = '<i class="fas fa-plus-circle"></i> ' + (editItem ? '编辑日志' : '新建日志');
                body.innerHTML = this.getDiaryForm(editItem);
                break;
            case 'music':
                title.innerHTML = '<i class="fas fa-plus-circle"></i> 添加音乐';
                body.innerHTML = this.getMusicForm();
                break;
        }
        modal.classList.add('open');
    },

    getGalleryForm(item = null) {
        return `
            <form onsubmit="submitGallery(event)">
                <div class="form-group"><label>标题</label><input type="text" name="title" value="${item?.title || ''}" required></div>
                <div class="form-group">
                    <label>分类</label>
                    <select name="tag">
                        <option value="avatar" ${item?.tag === 'avatar' ? 'selected' : ''}>头像</option>
                        <option value="q-version" ${item?.tag === 'q-version' ? 'selected' : ''}>Q版</option>
                        <option value="illustration" ${item?.tag === 'illustration' ? 'selected' : ''}>立绘</option>
                        <option value="drawing" ${item?.tag === 'drawing' ? 'selected' : ''}>插图</option>
                    </select>
                </div>
                <div class="form-group"><label>描述</label><input type="text" name="desc" value="${item?.desc || ''}"></div>
                <div class="form-group">
                    <label>图片</label>
                    <div class="image-upload-area" onclick="document.getElementById('gallery-image-input').click()">
                        <input type="file" id="gallery-image-input" accept="image/*" onchange="previewGalleryImage(this)">
                        <span>点击上传图片</span>
                    </div>
                    <div class="image-preview" id="gallery-preview">${item?.src ? `<img src="${item.src}">` : ''}</div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="cancel-btn" onclick="closeModal()">取消</button>
                    <button type="submit" class="submit-btn">保存</button>
                </div>
            </form>`;
    },

    getStoryForm(item = null) {
        return `
            <form onsubmit="submitStory(event)">
                <div class="form-group"><label>章节标题</label><input type="text" name="title" value="${item?.title || ''}" required></div>
                <div class="form-group">
                    <label>故事风格</label>
                    <select name="style">
                        <option value="gothic" ${(item?.style || this.data.currentStyle) === 'gothic' ? 'selected' : ''}>哥特风</option>
                        <option value="y2k" ${(item?.style || this.data.currentStyle) === 'y2k' ? 'selected' : ''}>千禧风</option>
                        <option value="ancient" ${(item?.style || this.data.currentStyle) === 'ancient' ? 'selected' : ''}>古风</option>
                    </select>
                </div>
                <div class="form-group"><label>内容</label><textarea name="content" rows="10" required>${item?.content?.replace(/<[^>]*>/g, '') || ''}</textarea></div>
                <div class="modal-actions">
                    <button type="button" class="cancel-btn" onclick="closeModal()">取消</button>
                    <button type="submit" class="submit-btn">保存</button>
                </div>
            </form>`;
    },

    getDiaryForm(item = null) {
        return `
            <form onsubmit="submitDiary(event)">
                <div class="form-group"><label>标题</label><input type="text" name="title" value="${item?.title || ''}" required></div>
                <div class="form-group">
                    <label>分类</label>
                    <select name="category">
                        <option value="daily" ${item?.category === 'daily' ? 'selected' : ''}>日常</option>
                        <option value="creation" ${item?.category === 'creation' ? 'selected' : ''}>创作</option>
                        <option value="inspiration" ${item?.category === 'inspiration' ? 'selected' : ''}>灵感</option>
                        <option value="thoughts" ${item?.category === 'thoughts' ? 'selected' : ''}>碎碎念</option>
                    </select>
                </div>
                <div class="form-group"><label>内容</label><textarea name="content" rows="6" required>${item?.content || ''}</textarea></div>
                <div class="form-group"><label>标签（用逗号分隔）</label><input type="text" name="tags" value="${item?.tags?.join(', ') || ''}" placeholder="创作, 日常, 灵感"></div>
                <div class="form-group">
                    <label>图片</label>
                    <div class="image-upload-area" onclick="document.getElementById('diary-image-input').click()">
                        <input type="file" id="diary-image-input" accept="image/*" multiple onchange="previewDiaryImages(this)">
                        <span>点击上传图片（可多选）</span>
                    </div>
                    <div class="image-preview" id="diary-preview"></div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="cancel-btn" onclick="closeModal()">取消</button>
                    <button type="submit" class="submit-btn">保存</button>
                </div>
            </form>`;
    },

    getMusicForm() {
        return `
            <form onsubmit="submitMusic(event)">
                <div class="form-group"><label>歌曲标题</label><input type="text" name="title" required></div>
                <div class="form-group">
                    <label>音频文件</label>
                    <div class="image-upload-area" onclick="document.getElementById('music-file-input').click()">
                        <input type="file" id="music-file-input" accept="audio/*" onchange="previewMusicFile(this)">
                        <span>点击上传音频文件</span>
                    </div>
                    <div id="music-file-preview" style="margin-top:10px;color:var(--text-secondary);"></div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="cancel-btn" onclick="closeModal()">取消</button>
                    <button type="submit" class="submit-btn">保存</button>
                </div>
            </form>`;
    },

    previewGalleryImage(input) {
        const preview = document.getElementById('gallery-preview');
        if (input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.innerHTML = `<img src="${e.target.result}">`;
                this.data.tempGalleryImage = e.target.result;
            };
            reader.readAsDataURL(input.files[0]);
        }
    },

    previewDiaryImages(input) {
        const preview = document.getElementById('diary-preview');
        preview.innerHTML = '';
        this.data.tempDiaryImages = [];
        if (input.files) {
            Array.from(input.files).forEach(file => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    preview.innerHTML += `<img src="${e.target.result}">`;
                    this.data.tempDiaryImages.push(e.target.result);
                };
                reader.readAsDataURL(file);
            });
        }
    },

    previewMusicFile(input) {
        const preview = document.getElementById('music-file-preview');
        if (input.files && input.files[0]) {
            preview.textContent = `已选择: ${input.files[0].name}`;
            this.data.tempMusicFile = input.files[0].name;
        }
    },

    submitGallery(e) {
        e.preventDefault();
        const form = e.target;
        const maxOrder = Math.max(...this.data.gallery.map(g => g.order || 0), 0);
        
        const newItem = {
            id: this.data.editItem ? this.data.editItem.id : Date.now(),
            title: form.title.value,
            tag: form.tag.value,
            desc: form.desc.value,
            src: this.data.tempGalleryImage || this.data.editItem?.src || '',
            order: this.data.editItem ? this.data.editItem.order : maxOrder + 1
        };

        if (this.data.editItem) {
            const index = this.data.gallery.findIndex(g => g.id === this.data.editItem.id);
            this.data.gallery[index] = newItem;
        } else {
            this.data.gallery.push(newItem);
        }

        this.saveData();
        this.closeModal();
        this.renderGallery();
    },

    submitStory(e) {
        e.preventDefault();
        const form = e.target;
        const style = form.style.value;
        
        const newStory = {
            id: this.data.editItem ? this.data.editItem.id : Date.now(),
            title: form.title.value,
            content: `<p>${form.content.value.replace(/\n/g, '</p><p>')}</p>`,
            style: style
        };

        if (this.data.editItem) {
            const index = this.data.stories[style].findIndex(s => s.id === this.data.editItem.id);
            this.data.stories[style][index] = newStory;
        } else {
            this.data.stories[style].push(newStory);
        }

        this.saveData();
        this.closeModal();
        this.renderStories();
    },

    submitDiary(e) {
        e.preventDefault();
        const form = e.target;
        
        const newItem = {
            id: this.data.editItem ? this.data.editItem.id : Date.now(),
            date: this.data.editItem?.date || new Date().toISOString().split('T')[0],
            title: form.title.value,
            content: form.content.value,
            category: form.category.value,
            tags: form.tags.value.split(',').map(t => t.trim()).filter(t => t),
            images: this.data.tempDiaryImages || this.data.editItem?.images || []
        };

        if (this.data.editItem) {
            const index = this.data.diary.findIndex(d => d.id === this.data.editItem.id);
            this.data.diary[index] = newItem;
        } else {
            this.data.diary.unshift(newItem);
        }

        this.saveData();
        this.closeModal();
        this.renderDiary();
    },

    submitMusic(e) {
        e.preventDefault();
        const form = e.target;
        
        const newSong = {
            id: Date.now(),
            title: form.title.value,
            src: `music/${this.data.tempMusicFile}`,
            duration: '0:00'
        };

        this.data.playlist.push(newSong);
        this.saveData();
        this.closeModal();
        this.renderPlaylist();
    },

    closeModal() {
        document.getElementById('upload-modal').classList.remove('open');
        this.data.tempGalleryImage = null;
        this.data.tempDiaryImages = [];
        this.data.tempMusicFile = null;
        this.data.tempCreatorAvatar = null;
        this.data.editItem = null;
    },

    showMoveModal() {
        this.closeLightbox();
        const modal = document.getElementById('sort-modal');
        const list = document.getElementById('sort-list');
        const sorted = [...this.data.gallery].sort((a, b) => (a.order || 0) - (b.order || 0));
        
        list.innerHTML = sorted.map((item, index) => `
            <li draggable="true" data-id="${item.id}">
                <span class="drag-handle"><i class="fas fa-grip-vertical"></i></span>
                <img src="${item.src}" style="width:50px;height:50px;object-fit:cover;border-radius:4px;">
                <span>${item.title}</span>
            </li>
        `).join('');

        this.initDragSort();
        modal.classList.add('open');
    },

    initDragSort() {
        const list = document.getElementById('sort-list');
        let draggedItem = null;

        list.querySelectorAll('li').forEach(li => {
            li.addEventListener('dragstart', (e) => {
                draggedItem = li;
                li.classList.add('dragging');
            });
            li.addEventListener('dragend', () => {
                li.classList.remove('dragging');
                draggedItem = null;
            });
            li.addEventListener('dragover', (e) => {
                e.preventDefault();
            });
            li.addEventListener('drop', (e) => {
                e.preventDefault();
                if (draggedItem && draggedItem !== li) {
                    const allLi = [...list.querySelectorAll('li')];
                    const fromIndex = allLi.indexOf(draggedItem);
                    const toIndex = allLi.indexOf(li);
                    if (fromIndex < toIndex) {
                        li.parentNode.insertBefore(draggedItem, li.nextSibling);
                    } else {
                        li.parentNode.insertBefore(draggedItem, li);
                    }
                }
            });
        });
    },

    saveSort() {
        const listItems = document.querySelectorAll('#sort-list li');
        listItems.forEach((li, index) => {
            const id = parseInt(li.dataset.id);
            const item = this.data.gallery.find(g => g.id === id);
            if (item) item.order = index + 1;
        });
        this.saveData();
        this.closeSortModal();
        this.renderGallery();
    },

    closeSortModal() {
        document.getElementById('sort-modal').classList.remove('open');
    },

    updateUserUI() {
        const loginBtn = document.getElementById('login-btn');
        const registerBtn = document.getElementById('register-btn');
        const userInfo = document.getElementById('user-info');
        const userName = document.getElementById('user-name');

        if (this.data.currentUser) {
            loginBtn.style.display = 'none';
            registerBtn.style.display = 'none';
            userInfo.style.display = 'flex';
            if (this.data.currentUser.username === '桃灼华') {
                userName.textContent = '生日快乐，桃灼华！';
            } else {
                userName.textContent = this.data.currentUser.username;
            }
            // 重新渲染画廊，确保编辑和删除按钮显示
            this.renderGallery();
        } else {
            loginBtn.style.display = 'inline-block';
            registerBtn.style.display = 'inline-block';
            userInfo.style.display = 'none';
            // 重新渲染画廊，确保编辑和删除按钮隐藏
            this.renderGallery();
        }
    },

    openLoginModal() {
        document.getElementById('login-modal').classList.add('open');
    },

    closeLoginModal() {
        document.getElementById('login-modal').classList.remove('open');
    },

    openRegisterModal() {
        document.getElementById('register-modal').classList.add('open');
    },

    closeRegisterModal() {
        document.getElementById('register-modal').classList.remove('open');
    },

    loginUser(e) {
        e.preventDefault();
        const form = e.target;
        const username = form.username.value;
        const password = form.password.value;

        const user = this.data.users.find(u => u.username === username && u.password === password);
        if (user) {
            this.data.currentUser = user;
            this.saveData();
            this.updateUserUI();
            this.closeLoginModal();
            this.navigateTo('#home');
            alert('登录成功！');
        } else {
            alert('用户名或密码错误！');
        }
    },

    registerUser(e) {
        e.preventDefault();
        const form = e.target;
        const username = form.username.value;
        const password = form.password.value;
        const confirmPassword = form.confirmPassword.value;

        if (password !== confirmPassword) {
            alert('两次输入的密码不一致！');
            return;
        }

        if (username === '桃灼华') {
            alert('此用户名已被系统保留，无法注册！');
            return;
        }

        if (this.data.users.some(u => u.username === username)) {
            alert('用户名已存在！');
            return;
        }

        const newUser = {
            id: Date.now(),
            username: username,
            password: password
        };

        this.data.users.push(newUser);
        this.data.currentUser = newUser;
        this.saveData();
        this.updateUserUI();
        this.closeRegisterModal();
        this.navigateTo('#home');
        alert('注册成功！');
    },

    logoutUser() {
        this.data.currentUser = null;
        this.saveData();
        this.updateUserUI();
        alert('已退出登录！');
    },

    checkPermission() {
        return this.data.currentUser && this.data.currentUser.username === '桃灼华';
    },

    checkUploadPermission(type) {
        if (!this.data.currentUser) {
            alert('请先登录！');
            this.openLoginModal();
            return;
        }
        if (!this.checkPermission()) {
            alert('只有桃灼华用户才能上传作品！');
            return;
        }
        this.openUploadModal(type);
    },

    checkEditCreatorPermission() {
        if (!this.data.currentUser) {
            alert('请先登录！');
            this.openLoginModal();
            return;
        }
        if (!this.checkPermission()) {
            alert('只有桃灼华用户才能编辑创作者资料！');
            return;
        }
        this.openEditCreatorModal();
    },

    openEditCreatorModal() {
        const modal = document.getElementById('upload-modal');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');

        title.innerHTML = '<i class="fas fa-edit"></i> 编辑创作者资料';
        body.innerHTML = `
            <form onsubmit="submitCreatorEdit(event)">
                <div class="form-group">
                    <label>名字</label>
                    <input type="text" name="name" value="${this.data.creator.name}" required>
                </div>
                <div class="form-group">
                    <label>个人签名</label>
                    <textarea name="bio" rows="4">${this.data.creator.bio}</textarea>
                </div>
                <div class="form-group">
                    <label>头像</label>
                    <div class="image-upload-area" onclick="document.getElementById('creator-avatar-input').click()">
                        <input type="file" id="creator-avatar-input" accept="image/*" onchange="previewCreatorAvatar(this)">
                        <span>点击上传头像</span>
                    </div>
                    <div class="image-preview" id="creator-avatar-preview">${this.data.creator.avatar ? `<img src="${this.data.creator.avatar}">` : ''}</div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="cancel-btn" onclick="closeModal()">取消</button>
                    <button type="submit" class="submit-btn">保存</button>
                </div>
            </form>
        `;
        modal.classList.add('open');
    },

    previewCreatorAvatar(input) {
        const preview = document.getElementById('creator-avatar-preview');
        if (input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.innerHTML = `<img src="${e.target.result}">`;
                this.data.tempCreatorAvatar = e.target.result;
            };
            reader.readAsDataURL(input.files[0]);
        }
    },

    submitCreatorEdit(e) {
        e.preventDefault();
        const form = e.target;
        
        this.data.creator.name = form.name.value;
        this.data.creator.bio = form.bio.value;
        if (this.data.tempCreatorAvatar) {
            this.data.creator.avatar = this.data.tempCreatorAvatar;
        }

        this.saveData();
        this.closeModal();
        this.renderCreatorInfo();
        alert('资料更新成功！');
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());

window.openUploadModal = (type, editItem = null) => App.openUploadModal(type, editItem);
window.closeModal = () => App.closeModal();
window.previewGalleryImage = (input) => App.previewGalleryImage(input);
window.previewDiaryImages = (input) => App.previewDiaryImages(input);
window.previewMusicFile = (input) => App.previewMusicFile(input);
window.submitGallery = (e) => App.submitGallery(e);
window.submitStory = (e) => App.submitStory(e);
window.submitDiary = (e) => App.submitDiary(e);
window.submitMusic = (e) => App.submitMusic(e);
window.editDiary = (id) => App.editDiary(id);
window.deleteDiary = (id) => App.deleteDiary(id);
window.deleteFromGallery = (id) => App.deleteFromGallery(id);
window.openLightbox = (id) => App.openLightbox(id);
window.showStory = (index) => App.showStory(index);
window.playSong = (index) => App.playSong(index);
window.editFromLightbox = (id) => { App.closeLightbox(); App.openUploadModal('gallery', App.data.gallery.find(g => g.id === id)); };
window.deleteFromLightbox = () => { if (confirm('确定要删除这个作品吗？')) { App.data.gallery = App.data.gallery.filter(g => g.id !== App.data.currentLightboxId); App.saveData(); App.closeLightbox(); App.renderGallery(); }};
window.showMoveModal = () => App.showMoveModal();
window.closeSortModal = () => App.closeSortModal();
window.saveSort = () => App.saveSort();

window.openLoginModal = () => App.openLoginModal();
window.closeLoginModal = () => App.closeLoginModal();
window.openRegisterModal = () => App.openRegisterModal();
window.closeRegisterModal = () => App.closeRegisterModal();
window.loginUser = (e) => App.loginUser(e);
window.registerUser = (e) => App.registerUser(e);
window.logoutUser = () => App.logoutUser();
window.checkUploadPermission = (type) => App.checkUploadPermission(type);
window.checkEditCreatorPermission = () => App.checkEditCreatorPermission();
window.previewCreatorAvatar = (input) => App.previewCreatorAvatar(input);
window.submitCreatorEdit = (e) => App.submitCreatorEdit(e);


document.querySelector('.lightbox-close')?.addEventListener('click', () => App.closeLightbox());
document.querySelector('.lightbox-prev')?.addEventListener('click', () => {
    const current = App.data.gallery.findIndex(g => g.id == App.data.currentLightboxId);
    const prev = current > 0 ? current - 1 : App.data.gallery.length - 1;
    App.openLightbox(App.data.gallery[prev]?.id);
});
document.querySelector('.lightbox-next')?.addEventListener('click', () => {
    const current = App.data.gallery.findIndex(g => g.id == App.data.currentLightboxId);
    const next = current < App.data.gallery.length - 1 ? current + 1 : 0;
    App.openLightbox(App.data.gallery[next]?.id);
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        App.closeLightbox();
        App.closeModal();
        App.closeSortModal();
    }
});
