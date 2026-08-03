/* ==========================================================================
   Rock Festival Custom Timetable & Photo Archiving App Frontend Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    let extractedLineup = [];
    let selectedArtistSet = new Set();
    let stageColorMap = {};
    let selectedTimetableFile = null;
    const MAX_SELECTED_ARTISTS = 10;

    const defaultStageColors = ['#EAB308', '#10B981', '#06B6D4', '#E11D48', '#8B5CF6', '#F97316'];

    // Navigation Tabs
    const navModeTimetable = document.getElementById('nav-mode-timetable');
    const navModeArchive = document.getElementById('nav-mode-archive');
    const pageTimetable = document.getElementById('page-timetable');
    const pageArchive = document.getElementById('page-archive');

    if (navModeTimetable && navModeArchive) {
        navModeTimetable.addEventListener('click', () => {
            navModeTimetable.classList.add('active');
            navModeArchive.classList.remove('active');
            pageTimetable.classList.remove('hidden');
            pageArchive.classList.add('hidden');
        });

        navModeArchive.addEventListener('click', () => {
            navModeArchive.classList.add('active');
            navModeTimetable.classList.remove('active');
            pageArchive.classList.remove('hidden');
            pageTimetable.classList.add('hidden');
        });
    }

    // Theme Selector
    const themeBtns = document.querySelectorAll('.theme-btn');
    const lockscreenCanvas = document.getElementById('lockscreen-canvas');

    themeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            themeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const selectedTheme = btn.getAttribute('data-theme');
            if (lockscreenCanvas) {
                lockscreenCanvas.className = `phone-frame theme-${selectedTheme}`;
            }
        });
    });

    // DOM References
    const timetableFileInput = document.getElementById('timetable-file-input');
    const timetableDropzone = document.getElementById('timetable-dropzone');
    const fileInfoBox = document.getElementById('file-info');
    const selectedFilename = document.getElementById('selected-filename');
    const btnResetFile = document.getElementById('btn-reset-file');
    const btnAnalyze = document.getElementById('btn-analyze');
    const loadingSpinner = document.getElementById('loading-spinner');
    const errorMessage = document.getElementById('error-message');

    const lineupSection = document.getElementById('lineup-section');
    const lineupGrid = document.getElementById('lineup-grid');
    const btnSelectAll = document.getElementById('btn-select-all');
    const btnDeselectAll = document.getElementById('btn-deselect-all');
    const countNum = document.getElementById('count-num');

    const previewSection = document.getElementById('preview-section');
    const previewTimeline = document.getElementById('preview-timeline');
    const btnDownloadPng = document.getElementById('btn-download-png');

    const mediaFilesInput = document.getElementById('media-files-input');
    const mediaDropzone = document.getElementById('media-dropzone');
    const mediaProcessStatus = document.getElementById('media-process-status');
    const galleryContainer = document.getElementById('gallery-container');

    // Assign Stage Colors
    function assignStageColors(lineup) {
        stageColorMap = {};
        let colorIdx = 0;

        lineup.forEach(item => {
            const stage = (item.stage || 'STAGE').trim();
            if (!(stage in stageColorMap)) {
                if (item.stage_color && item.stage_color.startsWith('#')) {
                    stageColorMap[stage] = item.stage_color;
                } else {
                    stageColorMap[stage] = defaultStageColors[colorIdx % defaultStageColors.length];
                    colorIdx++;
                }
            }
        });
    }

    function getStageColor(stage) {
        const key = (stage || 'STAGE').trim();
        return stageColorMap[key] || '#06B6D4';
    }

    // File Selection & Drag-Drop Handling
    if (timetableDropzone && timetableFileInput) {
        timetableDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            timetableDropzone.classList.add('dragover');
        });

        timetableDropzone.addEventListener('dragleave', () => {
            timetableDropzone.classList.remove('dragover');
        });

        timetableDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            timetableDropzone.classList.remove('dragover');
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                const file = e.dataTransfer.files[0];
                timetableFileInput.files = e.dataTransfer.files;
                handleTimetableFileSelect(file);
            }
        });

        timetableFileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files.length > 0) {
                handleTimetableFileSelect(e.target.files[0]);
            }
        });
    }

    function handleTimetableFileSelect(file) {
        if (!file || !file.type.startsWith('image/')) {
            showError('이미지 파일(PNG, JPG, JPEG)만 업로드 가능합니다.');
            return;
        }
        hideError();
        selectedTimetableFile = file;
        
        if (selectedFilename) {
            selectedFilename.textContent = file.name;
        }
        if (timetableDropzone) {
            timetableDropzone.classList.add('hidden');
        }
        if (fileInfoBox) {
            fileInfoBox.classList.remove('hidden');
        }
        if (btnAnalyze) {
            btnAnalyze.removeAttribute('disabled');
            btnAnalyze.style.opacity = '1';
            btnAnalyze.style.cursor = 'pointer';
        }
    }

    if (btnResetFile) {
        btnResetFile.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectedTimetableFile = null;
            if (timetableFileInput) timetableFileInput.value = '';
            if (fileInfoBox) fileInfoBox.classList.add('hidden');
            if (timetableDropzone) timetableDropzone.classList.remove('hidden');
            if (btnAnalyze) {
                btnAnalyze.setAttribute('disabled', 'disabled');
                btnAnalyze.style.opacity = '0.4';
                btnAnalyze.style.cursor = 'not-allowed';
            }
            hideError();
        });
    }

    // Button Analyze Event Listener
    if (btnAnalyze) {
        btnAnalyze.addEventListener('click', async (e) => {
            e.preventDefault();
            
            if (!selectedTimetableFile && timetableFileInput.files.length > 0) {
                selectedTimetableFile = timetableFileInput.files[0];
            }

            if (!selectedTimetableFile) {
                showError('분석할 타임테이블 이미지 파일을 선택해 주세요.');
                return;
            }

            const formData = new FormData();
            formData.append('timetable_image', selectedTimetableFile);

            if (loadingSpinner) loadingSpinner.classList.remove('hidden');
            btnAnalyze.setAttribute('disabled', 'disabled');
            btnAnalyze.style.opacity = '0.5';
            hideError();

            try {
                const response = await fetch('/analyze-timetable', {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();

                if (!data.success) {
                    throw new Error(data.error || '타임테이블 분석에 실패했습니다.');
                }

                extractedLineup = data.lineup || [];
                if (extractedLineup.length === 0) {
                    showError('타임테이블에서 아티스트 정보를 찾지 못했습니다.');
                    return;
                }

                assignStageColors(extractedLineup);
                const defaultSelected = extractedLineup.slice(0, MAX_SELECTED_ARTISTS).map(item => item.artist);
                selectedArtistSet = new Set(defaultSelected);

                renderLineupGrid();
                renderLockscreenPreview();

                if (lineupSection) lineupSection.classList.remove('hidden');
                if (previewSection) previewSection.classList.remove('hidden');
                if (lineupSection) lineupSection.scrollIntoView({ behavior: 'smooth' });

            } catch (err) {
                showError(err.message);
            } finally {
                if (loadingSpinner) loadingSpinner.classList.add('hidden');
                btnAnalyze.removeAttribute('disabled');
                btnAnalyze.style.opacity = '1';
            }
        });
    }

    function showError(msg) {
        if (errorMessage) {
            errorMessage.textContent = msg;
            errorMessage.classList.remove('hidden');
        }
    }

    function hideError() {
        if (errorMessage) {
            errorMessage.textContent = '';
            errorMessage.classList.add('hidden');
        }
    }

    function renderLineupGrid() {
        if (!lineupGrid) return;
        lineupGrid.innerHTML = '';

        extractedLineup.forEach(item => {
            const isSelected = selectedArtistSet.has(item.artist);
            const stageColor = getStageColor(item.stage);

            const card = document.createElement('div');
            card.className = `artist-card ${isSelected ? 'selected' : ''}`;
            if (isSelected) {
                card.style.borderColor = stageColor;
                card.style.background = `${stageColor}1A`;
            }

            card.innerHTML = `
                <div class="artist-card-header">
                    <span class="stage-badge" style="background-color: ${stageColor}; color: #FFFFFF;">${escapeHtml(item.stage || 'STAGE')}</span>
                    <i class="fa-solid ${isSelected ? 'fa-circle-check' : 'fa-circle'} check-icon" style="color: ${isSelected ? stageColor : '#9CA3AF'};"></i>
                </div>
                <div class="artist-name">${escapeHtml(item.artist)}</div>
                <div class="time-slot"><i class="fa-regular fa-clock"></i> ${escapeHtml(item.start_time || '00:00')} ~ ${escapeHtml(item.end_time || '00:00')}</div>
            `;

            card.addEventListener('click', () => {
                if (selectedArtistSet.has(item.artist)) {
                    selectedArtistSet.delete(item.artist);
                } else {
                    if (selectedArtistSet.size >= MAX_SELECTED_ARTISTS) {
                        alert(`안심영역(상단 1/4 시계, 하단 1/9 하단바) 보호를 위해 아티스트는 최대 ${MAX_SELECTED_ARTISTS}명까지만 선택할 수 있습니다.`);
                        return;
                    }
                    selectedArtistSet.add(item.artist);
                }
                renderLineupGrid();
                renderLockscreenPreview();
            });

            lineupGrid.appendChild(card);
        });

        if (countNum) countNum.textContent = selectedArtistSet.size;
    }

    if (btnSelectAll) {
        btnSelectAll.addEventListener('click', () => {
            const firstN = extractedLineup.slice(0, MAX_SELECTED_ARTISTS).map(item => item.artist);
            selectedArtistSet = new Set(firstN);
            renderLineupGrid();
            renderLockscreenPreview();
        });
    }

    if (btnDeselectAll) {
        btnDeselectAll.addEventListener('click', () => {
            selectedArtistSet.clear();
            renderLineupGrid();
            renderLockscreenPreview();
        });
    }

    function renderLockscreenPreview() {
        if (!previewTimeline) return;
        previewTimeline.innerHTML = '';

        const selectedList = extractedLineup
            .filter(item => selectedArtistSet.has(item.artist))
            .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));

        if (selectedList.length === 0) {
            previewTimeline.innerHTML = `<div style="text-align:center; color:#8E9BAE; padding:30px; font-size:0.85rem;">선택된 아티스트가 없습니다.<br>위에서 아티스트를 선택해 주세요.</div>`;
            return;
        }

        const count = selectedList.length;
        let itemPadding = '8px 12px';
        let artistFontSize = '0.95rem';
        let timeFontSize = '0.8rem';
        let gapSize = '6px';

        if (count > 6) {
            itemPadding = '6px 10px';
            artistFontSize = '0.85rem';
            timeFontSize = '0.72rem';
        }
        if (count > 8) {
            itemPadding = '5px 8px';
            artistFontSize = '0.78rem';
            timeFontSize = '0.65rem';
        }

        previewTimeline.style.gap = gapSize;

        selectedList.forEach(item => {
            const stageColor = getStageColor(item.stage);
            const row = document.createElement('div');
            row.className = 'preview-item';
            row.style.padding = itemPadding;
            row.style.borderLeft = `4px solid ${stageColor}`;

            const startTime = item.start_time || '00:00';
            const endTime = item.end_time || '00:00';

            row.innerHTML = `
                <div class="preview-item-info">
                    <span class="preview-artist" style="font-size: ${artistFontSize}">${escapeHtml(item.artist)}</span>
                    <span class="preview-stage" style="color: ${stageColor}; font-weight: 800; font-size: 0.7rem;">${escapeHtml(item.stage || 'STAGE')}</span>
                </div>
                <div class="preview-time" style="font-size: ${timeFontSize}">${escapeHtml(startTime)} ~ ${escapeHtml(endTime)}</div>
            `;
            previewTimeline.appendChild(row);
        });
    }

    // PNG Download
    if (btnDownloadPng) {
        btnDownloadPng.addEventListener('click', () => {
            if (selectedArtistSet.size === 0) {
                alert('배경화면에 포함할 아티스트를 1개 이상 선택해주세요!');
                return;
            }

            btnDownloadPng.disabled = true;
            btnDownloadPng.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> PNG 이미지 생성 중...`;

            html2canvas(lockscreenCanvas, {
                scale: 2,
                useCORS: true
            }).then(canvas => {
                const link = document.createElement('a');
                link.download = `rockfest-lockscreen-${Date.now()}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();

                btnDownloadPng.disabled = false;
                btnDownloadPng.innerHTML = `<i class="fa-solid fa-download"></i> 잠금화면 PNG 다운로드 (html2canvas)`;
            }).catch(err => {
                console.error(err);
                alert('이미지 저장 중 오류가 발생했습니다.');
                btnDownloadPng.disabled = false;
                btnDownloadPng.innerHTML = `<i class="fa-solid fa-download"></i> 잠금화면 PNG 다운로드 (html2canvas)`;
            });
        });
    }

    // Photo Archiving Logic with Overlapping Time Handling & Stage Color for Artist Name
    if (mediaDropzone && mediaFilesInput) {
        mediaDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            mediaDropzone.classList.add('dragover');
        });

        mediaDropzone.addEventListener('dragleave', () => {
            mediaDropzone.classList.remove('dragover');
        });

        mediaDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            mediaDropzone.classList.remove('dragover');
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                processMediaFiles(Array.from(e.dataTransfer.files));
            }
        });

        mediaFilesInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files.length > 0) {
                processMediaFiles(Array.from(e.target.files));
            }
        });
    }

    function processMediaFiles(files) {
        if (!mediaProcessStatus || !galleryContainer) return;
        mediaProcessStatus.textContent = `${files.length}개의 미디어 파일 촬영 시간(lastModified) 분석 중...`;
        mediaProcessStatus.classList.remove('hidden');

        const artistAlbums = {};
        const unclassifiedFiles = [];

        files.forEach(file => {
            const modifiedDate = new Date(file.lastModified);
            const hours = String(modifiedDate.getHours()).padStart(2, '0');
            const minutes = String(modifiedDate.getMinutes()).padStart(2, '0');
            const fileTimeStr = `${hours}:${minutes}`;

            // Find all matching artists for this file's time
            const matchedList = extractedLineup.filter(item => {
                return item.start_time && item.end_time && (fileTimeStr >= item.start_time && fileTimeStr <= item.end_time);
            });

            if (matchedList.length === 1) {
                const name = matchedList[0].artist;
                const stageColor = getStageColor(matchedList[0].stage);
                if (!artistAlbums[name]) {
                    artistAlbums[name] = { info: matchedList[0], stageColor: stageColor, isOverlap: false, items: [] };
                }
                artistAlbums[name].items.push({ file, fileTimeStr });
            } else if (matchedList.length > 1) {
                const artistNames = matchedList.map(a => a.artist).join(' 또는 ');
                const albumTitle = `${artistNames}`;
                const overlapInfo = {
                    artist: albumTitle,
                    start_time: matchedList[0].start_time,
                    end_time: matchedList[matchedList.length - 1].end_time,
                    stage: '시간대 중복'
                };
                if (!artistAlbums[albumTitle]) {
                    artistAlbums[albumTitle] = { info: overlapInfo, stageColor: '#E11D48', isOverlap: true, items: [] };
                }
                artistAlbums[albumTitle].items.push({ file, fileTimeStr });
            } else {
                unclassifiedFiles.push({ file, fileTimeStr });
            }
        });

        renderGalleryAlbums(artistAlbums, unclassifiedFiles);
        mediaProcessStatus.textContent = `아카이빙 완료! 총 ${files.length}개 파일이 촬영 시간대별로 분류되었습니다.`;
    }

    function renderGalleryAlbums(artistAlbums, unclassifiedFiles) {
        galleryContainer.innerHTML = '';
        const albumKeys = Object.keys(artistAlbums);

        if (albumKeys.length === 0 && unclassifiedFiles.length === 0) {
            galleryContainer.innerHTML = `<div style="text-align:center; color:#8E9BAE; padding:30px;">분류된 미디어가 없습니다. 먼저 1번 단계에서 타임테이블을 분석해 주세요.</div>`;
            return;
        }

        albumKeys.forEach(albumKey => {
            const albumData = artistAlbums[albumKey];
            const albumCard = document.createElement('div');
            albumCard.className = 'artist-album-card';

            const stageColor = albumData.stageColor || '#2563EB';
            const badgeText = albumData.isOverlap ? '시간대 중복' : (albumData.info.stage || 'STAGE');

            albumCard.style.borderLeft = `5px solid ${stageColor}`;

            albumCard.innerHTML = `
                <div class="album-header">
                    <div class="album-artist-info">
                        <h3 style="color: ${stageColor}; font-weight: 800; font-size: 1.25rem;"><i class="fa-solid fa-compact-disc"></i> ${escapeHtml(albumData.info.artist)}</h3>
                        <span><i class="fa-regular fa-clock"></i> 공연 시간대: ${escapeHtml(albumData.info.start_time)} ~ ${escapeHtml(albumData.info.end_time)} (<strong style="color:${stageColor};">${badgeText}</strong>)</span>
                    </div>
                    <span class="album-count" style="background: ${stageColor}; color: #FFF;">${albumData.items.length}개 수집</span>
                </div>
                <div class="media-grid"></div>
            `;

            galleryContainer.appendChild(albumCard);
            const gridEl = albumCard.querySelector('.media-grid');

            albumData.items.forEach(item => {
                const thumb = createMediaThumbnail(item.file, item.fileTimeStr);
                gridEl.appendChild(thumb);
            });
        });

        if (unclassifiedFiles.length > 0) {
            const unclassCard = document.createElement('div');
            unclassCard.className = 'artist-album-card';
            unclassCard.style.borderLeft = '5px solid #6B7280';

            unclassCard.innerHTML = `
                <div class="album-header">
                    <div class="album-artist-info">
                        <h3 style="color:#6B7280;"><i class="fa-solid fa-folder-open"></i> 기타 페스티벌 현장 사진/동영상</h3>
                        <span>공연 시간대 외 촬영된 미디어</span>
                    </div>
                    <span class="album-count" style="background:#6B7280; color:#FFF;">${unclassifiedFiles.length}개</span>
                </div>
                <div class="media-grid"></div>
            `;

            galleryContainer.appendChild(unclassCard);
            const gridEl = unclassCard.querySelector('.media-grid');

            unclassifiedFiles.forEach(item => {
                const thumb = createMediaThumbnail(item.file, item.fileTimeStr);
                gridEl.appendChild(thumb);
            });
        }
    }

    function createMediaThumbnail(file, timeStr) {
        const wrapper = document.createElement('div');
        wrapper.style.position = 'relative';

        if (file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.className = 'media-thumb';
            img.src = URL.createObjectURL(file);
            img.alt = file.name;
            wrapper.appendChild(img);
        } else if (file.type.startsWith('video/')) {
            const video = document.createElement('video');
            video.className = 'media-thumb';
            video.src = URL.createObjectURL(file);
            video.controls = true;
            wrapper.appendChild(video);
        }

        const badge = document.createElement('span');
        badge.style.position = 'absolute';
        badge.style.bottom = '6px';
        badge.style.left = '6px';
        badge.style.background = 'rgba(0,0,0,0.75)';
        badge.style.color = '#FFF';
        badge.style.fontSize = '0.7rem';
        badge.style.padding = '2px 5px';
        badge.style.borderRadius = '4px';
        badge.textContent = timeStr;
        wrapper.appendChild(badge);

        return wrapper;
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
});
