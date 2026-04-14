const API_URL = 'http://localhost:5000';
const AUTO_DETECT_INTERVAL_MS = 1200;
let currentEmotion = null;
let player = null;
let isDetectingEmotion = false;
let autoDetectTimer = null;
let stableEmotion = null;
let stableEmotionStartMs = 0;

// DOM Elements
const mainSection = document.getElementById('mainSection');
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const captureBtn = document.getElementById('captureBtn');
const emotionResult = document.getElementById('emotionResult');
const emotionDisplay = document.getElementById('emotionDisplay');
const emotionBars = document.getElementById('emotionBars');
const playMusicBtn = document.getElementById('playMusicBtn');
const nowPlaying = document.getElementById('nowPlaying');
const videoTitle = document.getElementById('videoTitle');
const videoChannel = document.getElementById('videoChannel');
const youtubeLink = document.getElementById('youtubeLink');
const youtubePlayer = document.getElementById('youtubePlayer');
const loading = document.getElementById('loading');
const loadingText = document.getElementById('loadingText');
const languageSelect = document.getElementById('languageSelect');
const autoDetectToggle = document.getElementById('autoDetectToggle');
const holdDurationSelect = document.getElementById('holdDurationSelect');

// Initialize camera
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'user' } 
        });
        video.srcObject = stream;
    } catch (error) {
        console.error('Error accessing camera:', error);
        alert('Could not access camera. Please ensure camera permissions are granted.');
    }
}

// Show/hide loading
function showLoading(text) {
    loadingText.textContent = text;
    loading.style.display = 'flex';
}

function hideLoading() {
    loading.style.display = 'none';
}

// Initialize on page load
window.addEventListener('load', () => {
    mainSection.style.display = 'block';
    initCamera();
    startAutoDetectLoop();
});

function getHoldDurationMs() {
    const seconds = Number.parseInt(holdDurationSelect?.value || '5', 10);
    return Number.isNaN(seconds) ? 5000 : seconds * 1000;
}

function captureFrame() {
    const context = canvas.getContext('2d');
    if (!video.videoWidth || !video.videoHeight) {
        return null;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    return canvas.toDataURL('image/jpeg');
}

function resetStabilityTracking() {
    stableEmotion = null;
    stableEmotionStartMs = 0;
}

function processAutoEmotionLock(data) {
    const dominant = data.dominant_emotion;
    const confidence = Number(data?.emotions?.[dominant] ?? 0);

    // Ignore low-confidence predictions to avoid noisy auto-locking.
    if (confidence < 20) {
        resetStabilityTracking();
        return;
    }

    const now = Date.now();
    if (stableEmotion !== dominant) {
        stableEmotion = dominant;
        stableEmotionStartMs = now;
        return;
    }

    const stableForMs = now - stableEmotionStartMs;
    if (stableForMs >= getHoldDurationMs()) {
        currentEmotion = dominant;
        playMusicBtn.textContent = `🎶 Play ${dominant} Music`;
        stableEmotionStartMs = now;
    }
}

async function detectEmotion({ showSpinner = false, manual = false } = {}) {
    if (isDetectingEmotion) {
        return;
    }

    const imageData = captureFrame();
    if (!imageData) {
        return;
    }

    isDetectingEmotion = true;
    if (showSpinner) {
        showLoading('Detecting emotion...');
    }

    try {
        const response = await fetch(`${API_URL}/detect_emotion`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ image: imageData })
        });

        const data = await response.json();
        if (!response.ok || data.error) {
            throw new Error(data.error || `Request failed with ${response.status}`);
        }

        displayEmotion(data);

        if (manual || !autoDetectToggle?.checked) {
            currentEmotion = data.dominant_emotion;
            playMusicBtn.textContent = `🎶 Play ${data.dominant_emotion} Music`;
            resetStabilityTracking();
        } else {
            processAutoEmotionLock(data);
        }
    } catch (error) {
        console.error('Error detecting emotion:', error);
        if (showSpinner) {
            alert(error.message || 'Error detecting emotion');
        }
    } finally {
        if (showSpinner) {
            hideLoading();
        }
        isDetectingEmotion = false;
    }
}

function startAutoDetectLoop() {
    if (autoDetectTimer) {
        clearInterval(autoDetectTimer);
    }

    autoDetectTimer = setInterval(() => {
        if (!autoDetectToggle?.checked) {
            return;
        }
        detectEmotion({ showSpinner: false, manual: false });
    }, AUTO_DETECT_INTERVAL_MS);
}

// Capture image and detect emotion manually (fallback)
captureBtn.addEventListener('click', () => {
    detectEmotion({ showSpinner: true, manual: true });
});

autoDetectToggle?.addEventListener('change', () => {
    resetStabilityTracking();
});

holdDurationSelect?.addEventListener('change', () => {
    resetStabilityTracking();
});

// Display emotion results
function displayEmotion(data) {
    emotionResult.style.display = 'block';
    emotionDisplay.textContent = data.dominant_emotion;

    // Display emotion bars
    emotionBars.innerHTML = '';
    const emotions = data.emotions;

    for (const [emotion, value] of Object.entries(emotions)) {
        const barContainer = document.createElement('div');
        barContainer.className = 'emotion-bar';

        const label = document.createElement('label');
        label.textContent = emotion;

        const bar = document.createElement('div');
        bar.className = 'bar';

        const barFill = document.createElement('div');
        barFill.className = 'bar-fill';
        const normalized = value <= 1 ? value * 100 : value;
        const percent = Math.max(0, Math.min(100, normalized));
        barFill.style.width = `${percent}%`;

        bar.appendChild(barFill);
        barContainer.appendChild(label);
        barContainer.appendChild(bar);
        emotionBars.appendChild(barContainer);
    }

    // Update play button text
    if (currentEmotion) {
        playMusicBtn.textContent = `🎶 Play ${currentEmotion} Music`;
    }
}

// Play music based on emotion
playMusicBtn.addEventListener('click', () => {
    if (!currentEmotion) {
        alert('Please capture an emotion first');
        return;
    }
    
    showLoading('Finding the perfect song...');
    
    fetch(`${API_URL}/play_music`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            emotion: currentEmotion,
            language: languageSelect ? languageSelect.value : 'any'
        })
    })
    .then(response => response.json())
    .then(data => {
        hideLoading();
        if (data.error) {
            alert(data.error);
            return;
        }
        
        displayNowPlaying(data.video);
    })
    .catch(error => {
        console.error('Error playing music:', error);
        hideLoading();
        alert('Error playing music. Please check your YouTube API key.');
    });
});

// Display now playing
function displayNowPlaying(video) {
    nowPlaying.style.display = 'block';
    videoTitle.textContent = video.title;
    videoChannel.textContent = video.channel;
    youtubeLink.href = video.url;
    
    // Load YouTube video
    if (player) {
        player.loadVideoById(video.video_id);
    } else {
        player = new YT.Player('youtubePlayer', {
            height: '360',
            width: '100%',
            videoId: video.video_id,
            playerVars: {
                'playsinline': 1,
                'autoplay': 1
            }
        });
    }
}
