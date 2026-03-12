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

function initUmiushis() {
    umiushis = [
        { id: 'player', name: 'あなた', x: canvas.width / 2, y: canvas.height - 40, radius: 15, speed: 0.3, angle: -Math.PI / 2, status: 'racing' },
        { id: 'npc1', name: '青いライバル', x: canvas.width / 4, y: canvas.height - 40, radius: 15, speed: 0.3, angle: -Math.PI / 2, status: 'racing' },
        { id: 'npc2', name: '赤いライバル', x: canvas.width * 3 / 4, y: canvas.height - 40, radius: 15, speed: 0.3, angle: -Math.PI / 2, status: 'racing' }
    ];
}

initUmiushis();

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
    if (isBgmStarted) return;
    bgm.volume = BGM_MAX_VOLUME;
    bgm.play().then(() => {
        isBgmStarted = true;
    }).catch(() => {
        // Autoplay can be blocked until user interaction.
    });
}

canvas.addEventListener('pointerdown', (e) => {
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
    if (isGameOver) return;

    umiushis.forEach(u => {
        if (u.status !== 'racing') return;

        if (u.id === 'player') {
            u.angle += (Math.random() - 0.5) * 0.5;
            if (Math.random() < 0.02) {
                u.angle += (Math.random() - 0.5) * 1.6;
            }
        } else {
            // Rival wobble is slightly smaller so they move a bit straighter.
            u.angle += (Math.random() - 0.5) * 0.12;
            if (Math.random() < 0.01) {
                u.angle += (Math.random() - 0.5) * 0.4;
            }
        }

        let currentSpeed = u.speed;
        if (Math.random() < 0.01) {
            currentSpeed = u.speed * 0.1;
        }

        if (u.id !== 'player') {
            if (u.x < 60) {
                u.angle += 0.2;
            } else if (u.x > canvas.width - 60) {
                u.angle -= 0.2;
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
}

function resetGame() {
    initUmiushis();
    isGameOver = false;
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();
