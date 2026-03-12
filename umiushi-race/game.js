const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const bgm = new Audio('assets/sounds/Sunset_Serenade.mp3');
const BGM_MAX_VOLUME = 0.2;
const BGM_FADE_OUT_SEC = 2.0;
bgm.loop = false;
bgm.volume = BGM_MAX_VOLUME;
let isBgmStarted = false;
let isBgmFadingOut = false;
let bgmFadeTimer = null;
let hasUserInteracted = false;

const umiushiImages = {
    player: new Image(),
    npc1: new Image(),
    npc2: new Image()
};
umiushiImages.player.src = 'assets/aoumiushi.png';
umiushiImages.npc1.src = 'assets/rival1.png';
umiushiImages.npc2.src = 'assets/rival2.png';

let isGameOver = false;
let umiushis = [];
const COUNTDOWN_STEPS = ['3', '2', '1', 'スタート'];
const COUNTDOWN_INTERVAL_MS = 1000;
const START_TEXT_DURATION_MS = 700;
const PLAYER_WOBBLE = 0.3;
const PLAYER_BIG_WOBBLE_CHANCE = 0.015;
const PLAYER_BIG_WOBBLE = 1.0;
const PLAYER_SPEED = 0.36;
const RIVAL_SPEED = 0.3;
const RIVAL_PROFILES = {
    npc1: {
        speed: RIVAL_SPEED * 1.02,
        goalAssist: 0.085,
        centerPull: 0.045,
        wobble: 0.11,
        bigWobbleChance: 0.014,
        bigWobble: 0.34,
        zigzagAmp: 0.022,
        zigzagFreq: 0.011,
        zigzagPhase: 0.0
    },
    npc2: {
        speed: RIVAL_SPEED * 1.00,
        goalAssist: 0.075,
        centerPull: 0.065,
        wobble: 0.12,
        bigWobbleChance: 0.015,
        bigWobble: 0.30,
        zigzagAmp: 0.028,
        zigzagFreq: 0.015,
        zigzagPhase: Math.PI * 0.5
    }
};
let countdownText = COUNTDOWN_STEPS[0];
let raceStarted = false;
let countdownTimer = null;
let countdownStartTimer = null;

function createRaceRivalProfile(baseProfile) {
    return {
        speed: baseProfile.speed * (0.95 + Math.random() * 0.10),
        goalAssist: baseProfile.goalAssist * (0.92 + Math.random() * 0.16),
        centerPull: baseProfile.centerPull * (0.92 + Math.random() * 0.16),
        wobble: baseProfile.wobble * (0.85 + Math.random() * 0.30),
        bigWobbleChance: baseProfile.bigWobbleChance * (0.85 + Math.random() * 0.30),
        bigWobble: baseProfile.bigWobble * (0.85 + Math.random() * 0.30),
        zigzagAmp: baseProfile.zigzagAmp * (0.88 + Math.random() * 0.24),
        zigzagFreq: baseProfile.zigzagFreq * (0.92 + Math.random() * 0.16),
        zigzagPhase: baseProfile.zigzagPhase + (Math.random() - 0.5) * 0.4
    };
}

function initUmiushis() {
    const npc1Profile = createRaceRivalProfile(RIVAL_PROFILES.npc1);
    const npc2Profile = createRaceRivalProfile(RIVAL_PROFILES.npc2);

    umiushis = [
        { id: 'player', name: 'あなた', x: canvas.width / 2, y: canvas.height - 40, radius: 15, speed: PLAYER_SPEED, angle: -Math.PI / 2, status: 'racing' },
        { id: 'npc1', name: '水色のライバル', x: canvas.width / 4, y: canvas.height - 40, radius: 15, speed: npc1Profile.speed, angle: -Math.PI / 2, status: 'racing', profile: npc1Profile },
        { id: 'npc2', name: '黄色のライバル', x: canvas.width * 3 / 4, y: canvas.height - 40, radius: 15, speed: npc2Profile.speed, angle: -Math.PI / 2, status: 'racing', profile: npc2Profile }
    ];
}

initUmiushis();

function clearCountdownTimer() {
    if (countdownTimer === null) return;
    clearInterval(countdownTimer);
    countdownTimer = null;
}

function clearCountdownStartTimer() {
    if (countdownStartTimer === null) return;
    clearTimeout(countdownStartTimer);
    countdownStartTimer = null;
}

function startRaceCountdown() {
    clearCountdownTimer();
    clearCountdownStartTimer();
    raceStarted = false;
    countdownText = COUNTDOWN_STEPS[0];

    let stepIndex = 0;
    countdownTimer = setInterval(() => {
        stepIndex += 1;

        if (stepIndex < COUNTDOWN_STEPS.length) {
            countdownText = COUNTDOWN_STEPS[stepIndex];
            return;
        }

        clearCountdownTimer();
        countdownStartTimer = setTimeout(() => {
            countdownText = '';
            raceStarted = true;
            startBgmIfNeeded();
            countdownStartTimer = null;
        }, START_TEXT_DURATION_MS);
    }, COUNTDOWN_INTERVAL_MS);
}

startRaceCountdown();

function clearBgmFadeTimer() {
    if (bgmFadeTimer === null) return;
    clearInterval(bgmFadeTimer);
    bgmFadeTimer = null;
}

function startBgmFadeOut() {
    if (isBgmFadingOut) return;
    isBgmFadingOut = true;
    clearBgmFadeTimer();

    const stepMs = 50;
    const totalSteps = Math.max(1, Math.floor((BGM_FADE_OUT_SEC * 1000) / stepMs));
    let step = 0;

    bgmFadeTimer = setInterval(() => {
        step += 1;
        const ratio = Math.min(1, step / totalSteps);
        bgm.volume = Math.max(0, BGM_MAX_VOLUME * (1 - ratio));

        if (ratio >= 1) {
            clearBgmFadeTimer();
        }
    }, stepMs);
}

function stopBgm() {
    clearBgmFadeTimer();
    isBgmFadingOut = false;
    isBgmStarted = false;
    bgm.pause();
    bgm.currentTime = 0;
    bgm.volume = BGM_MAX_VOLUME;
}

bgm.addEventListener('timeupdate', () => {
    if (!isBgmStarted || isBgmFadingOut) return;
    if (!Number.isFinite(bgm.duration) || bgm.duration <= 0) return;

    const remainingSec = bgm.duration - bgm.currentTime;
    if (remainingSec <= BGM_FADE_OUT_SEC) {
        startBgmFadeOut();
    }
});

bgm.addEventListener('ended', () => {
    if (!isBgmStarted) return;
    clearBgmFadeTimer();
    isBgmFadingOut = false;
    bgm.currentTime = 0;
    bgm.volume = BGM_MAX_VOLUME;
    bgm.play().catch(() => {
        // If playback is blocked, retry on next user input.
        isBgmStarted = false;
    });
});

function startBgmIfNeeded() {
    if (isBgmStarted || !raceStarted || !hasUserInteracted) return;
    bgm.volume = BGM_MAX_VOLUME;
    bgm.play().then(() => {
        isBgmStarted = true;
    }).catch(() => {
        // Autoplay can be blocked until user interaction.
    });
}

canvas.addEventListener('pointerdown', (e) => {
    hasUserInteracted = true;
    startBgmIfNeeded();
    if (isGameOver) return;

    const player = umiushis.find(u => u.id === 'player');
    if (!player || player.status !== 'racing') return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;

    if (clickX < canvas.width / 2) {
        player.angle -= 0.4;
    } else {
        player.angle += 0.4;
    }
});

function update() {
    if (isGameOver || !raceStarted) return;
    const nowMs = Date.now();

    umiushis.forEach(u => {
        if (u.status !== 'racing') return;

        if (u.id === 'player') {
            u.angle += (Math.random() - 0.5) * PLAYER_WOBBLE;
            if (Math.random() < PLAYER_BIG_WOBBLE_CHANCE) {
                u.angle += (Math.random() - 0.5) * PLAYER_BIG_WOBBLE;
            }
        } else {
            const profile = u.profile || RIVAL_PROFILES[u.id];
            // Keep rivals mostly pointing to the goal so they finish more often.
            const towardGoal = -Math.PI / 2;
            u.angle += (towardGoal - u.angle) * profile.goalAssist;
            u.angle += Math.sin(nowMs * profile.zigzagFreq + profile.zigzagPhase) * profile.zigzagAmp;
            u.angle += (Math.random() - 0.5) * profile.wobble;
            if (Math.random() < profile.bigWobbleChance) {
                u.angle += (Math.random() - 0.5) * profile.bigWobble;
            }

            // Pull rivals gently toward center to reduce side outs.
            const centerOffset = (canvas.width / 2 - u.x) / (canvas.width / 2);
            u.angle += centerOffset * profile.centerPull;
        }

        let currentSpeed = u.speed;
        if (Math.random() < 0.01) {
            currentSpeed = u.speed * (u.id === 'player' ? 0.2 : 0.1);
        }

        if (u.id !== 'player') {
            if (u.x < 60) {
                u.angle += 0.3;
            } else if (u.x > canvas.width - 60) {
                u.angle -= 0.3;
            }
        }

        u.x += Math.cos(u.angle) * currentSpeed;
        u.y += Math.sin(u.angle) * currentSpeed;

        if (u.x < u.radius || u.x > canvas.width - u.radius || u.y > canvas.height - u.radius) {
            u.status = 'out';

            if (u.id === 'player') {
                isGameOver = true;
                stopBgm();
                setTimeout(() => {
                    alert('コースアウトしました。再挑戦！');
                    resetGame();
                }, 100);
            }
        }

        if (u.y < 0 && !isGameOver) {
            u.status = 'goal';
            isGameOver = true;
            stopBgm();
            draw();

            setTimeout(() => {
                if (u.id === 'player') {
                    alert('1位でゴール。おめでとう！');
                } else {
                    alert(`${u.name} が先にゴールしました。`);
                }
                resetGame();
            }, 100);
        }
    });
}

function draw() {
    const bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGradient.addColorStop(0, '#4facfe');
    bgGradient.addColorStop(1, '#00f2fe');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ffb300';
    ctx.fillRect(0, 0, canvas.width, 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ゴール', canvas.width / 2, 10);

    umiushis.forEach(u => {
        if (u.status === 'out') {
            ctx.globalAlpha = 1.0;

            ctx.fillStyle = 'white';
            ctx.fillRect(u.x - 25, u.y - 45, 50, 20);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 1;
            ctx.strokeRect(u.x - 25, u.y - 45, 50, 20);

            ctx.beginPath();
            ctx.moveTo(u.x - 5, u.y - 25);
            ctx.lineTo(u.x + 5, u.y - 25);
            ctx.lineTo(u.x, u.y - 15);
            ctx.fillStyle = 'white';
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = 'red';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('OUT', u.x, u.y - 35);

            ctx.globalAlpha = 0.5;
        } else {
            ctx.globalAlpha = 1.0;
        }

        ctx.save();
        ctx.translate(u.x, u.y);
        ctx.rotate(u.angle + Math.PI / 2);

        const imgWidth = 40;
        const imgHeight = 60;
        const img = umiushiImages[u.id];
        ctx.drawImage(img, -imgWidth / 2, -imgHeight / 2, imgWidth, imgHeight);

        ctx.restore();

        if (u.id === 'player' && u.status === 'racing') {
            ctx.fillStyle = '#ff1744';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText('↑あなた', u.x, u.y + 35);
        }

        ctx.globalAlpha = 1.0;
    });

    if (!raceStarted && countdownText) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#ffffff';
        ctx.font = countdownText === 'スタート' ? 'bold 48px sans-serif' : 'bold 72px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(countdownText, canvas.width / 2, canvas.height / 2);
    }
}

function resetGame() {
    clearCountdownTimer();
    clearCountdownStartTimer();
    initUmiushis();
    isGameOver = false;
    countdownText = COUNTDOWN_STEPS[0];
    raceStarted = false;
    startRaceCountdown();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();
