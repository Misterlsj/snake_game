const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const tileCount = 16;
const tileSize = canvas.width / tileCount;

let snake;
let direction;
let nextDirection;
let food;
let score;
let highScore = parseInt(localStorage.getItem("snakeHighScore") || "0", 10);
let isRunning = false;
let isGameOver = false;
let speedLevel;
let speed;
let lastTime = 0;

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const speedLabelEl = document.getElementById("speedLabel");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const overlay = document.getElementById("gameOverOverlay");
const finalScoreEl = document.getElementById("finalScore");
const scoreCommentEl = document.getElementById("scoreComment");
const overlayRetryBtn = document.getElementById("overlayRetryBtn");

highScoreEl.textContent = highScore;

function resetGame() {
    overlay.classList.remove("show");
    snake = [
        { x: Math.floor(tileCount / 2), y: Math.floor(tileCount / 2) },
        { x: Math.floor(tileCount / 2) - 1, y: Math.floor(tileCount / 2) },
        { x: Math.floor(tileCount / 2) - 2, y: Math.floor(tileCount / 2) }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    speedLevel = 1;
    speed = 5;
    isGameOver = false;
    scoreEl.textContent = score;
    updateSpeedLabel();
    placeFood();
}

function placeFood() {
    let valid = false;
    while (!valid) {
        const x = Math.floor(Math.random() * tileCount);
        const y = Math.floor(Math.random() * tileCount);
        valid = !snake.some(seg => seg.x === x && seg.y === y);
        if (valid) {
            food = { x, y };
        }
    }
}

function updateSpeedLabel() {
    speedLabelEl.textContent = "速度 Lv." + speedLevel;
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const delta = timestamp - lastTime;

    if (isRunning && !isGameOver) {
        const interval = 1000 / speed;
        if (delta >= interval) {
            lastTime = timestamp;
            update();
            draw();
        }
    }

    requestAnimationFrame(gameLoop);
}

function update() {
    if (isGameOver) return;

    direction = nextDirection;

    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        endGame();
        return;
    }

    if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
        endGame();
        return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreEl.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = highScore;
            localStorage.setItem("snakeHighScore", String(highScore));
        }
        if (score % 30 === 0) {
            speedLevel += 1;
            speed += 1.5;
            updateSpeedLabel();
        }
        placeFood();
    } else {
        snake.pop();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let x = 0; x < tileCount; x++) {
        for (let y = 0; y < tileCount; y++) {
            if ((x + y) % 2 === 0) {
                ctx.fillStyle = "#0f172a";
            } else {
                ctx.fillStyle = "#020617";
            }
            ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
        }
    }

    for (let i = 0; i < snake.length; i++) {
        const seg = snake[i];
        const cx = seg.x * tileSize + tileSize / 2;
        const cy = seg.y * tileSize + tileSize / 2;
        
        // 蛇身半径，稍微留点缝隙看起来更像一节节
        const r = tileSize / 2 - 1.5;

        if (i === 0) {
            // 蛇头：明亮的橙黄色
            ctx.fillStyle = "#fbbf24"; 
        } else {
            // 蛇身：渐变的蓝绿色，看起来清爽
            const hue = 170 + (i * 2) % 60; 
            ctx.fillStyle = `hsl(${hue}, 85%, 60%)`;
        }

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // 绘制眼睛（仅蛇头）
        if (i === 0) {
            ctx.fillStyle = "#1e293b"; // 深色眼珠
            const eyeOffset = r * 0.6; // 眼睛距离中心的距离
            const eyeRadius = r * 0.28; // 眼睛大小

            // 根据方向计算眼睛位置
            let eye1x, eye1y, eye2x, eye2y;
            
            // 垂直方向偏移（用于左右眼分开）
            const perpX = -direction.y; 
            const perpY = direction.x;
            
            // 前进方向偏移（眼睛在脸的前方）
            const fwdX = direction.x; 
            const fwdY = direction.y;

            // 计算两只眼睛的中心坐标
            // 基础位置：圆心 + 前进方向 * 0.3 (稍微靠前)
            const baseX = cx + fwdX * (r * 0.3);
            const baseY = cy + fwdY * (r * 0.3);

            // 分别向两侧偏移
            eye1x = baseX + perpX * (r * 0.5);
            eye1y = baseY + perpY * (r * 0.5);
            eye2x = baseX - perpX * (r * 0.5);
            eye2y = baseY - perpY * (r * 0.5);

            ctx.beginPath();
            ctx.arc(eye1x, eye1y, eyeRadius, 0, Math.PI * 2);
            ctx.arc(eye2x, eye2y, eyeRadius, 0, Math.PI * 2);
            ctx.fill();

            // 眼神高光
            ctx.fillStyle = "#ffffff";
            const shineR = eyeRadius * 0.4;
            ctx.beginPath();
            ctx.arc(eye1x + 1, eye1y - 1, shineR, 0, Math.PI * 2);
            ctx.arc(eye2x + 1, eye2y - 1, shineR, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const cx = food.x * tileSize + tileSize / 2;
    const cy = food.y * tileSize + tileSize / 2;
    const radius = tileSize * 0.32;

    const foodGlow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.5);
    foodGlow.addColorStop(0, "rgba(56, 189, 248, 0.9)");
    foodGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = foodGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    const foodGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    foodGrad.addColorStop(0, "#22d3ee");
    foodGrad.addColorStop(1, "#38bdf8");
    ctx.fillStyle = foodGrad;
    ctx.beginPath();
    ctx.roundRect(cx - radius, cy - radius, radius * 2, radius * 2, 6);
    ctx.fill();
}

function endGame() {
    isGameOver = true;
    isRunning = false;
    startBtn.textContent = "重玩"; // 失败后变成重玩
    pauseBtn.textContent = "暂停";
    
    // 震动反馈 (如果设备支持)
    if (navigator.vibrate) navigator.vibrate(200);

    // 显示弹窗
    finalScoreEl.textContent = score;
    
    // 生成评价
    let comment = "再接再厉！";
    if (score === 0) comment = "这就结束了？😅";
    else if (score < 50) comment = "手感还没热起来吧？";
    else if (score < 150) comment = "不错，渐入佳境！";
    else if (score < 300) comment = "高手竟在我身边！";
    else comment = "神级操作，膜拜大佬！🙇";
    
    if (score >= highScore && score > 0) {
        comment = "🎉 新纪录！太强了！";
    }
    
    scoreCommentEl.textContent = comment;
    overlay.classList.add("show");
}

function changeDirection(newDir) {
    if (newDir.x === -direction.x && newDir.y === -direction.y) return;
    nextDirection = newDir;
}

document.addEventListener("keydown", e => {
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        changeDirection({ x: 0, y: -1 });
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        changeDirection({ x: 0, y: 1 });
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        changeDirection({ x: -1, y: 0 });
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        changeDirection({ x: 1, y: 0 });
    } else if (e.key === " ") {
        e.preventDefault();
        togglePause();
    }
});

document.querySelectorAll(".pad-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const dir = btn.getAttribute("data-dir");
        if (dir === "up") changeDirection({ x: 0, y: -1 });
        if (dir === "down") changeDirection({ x: 0, y: 1 });
        if (dir === "left") changeDirection({ x: -1, y: 0 });
        if (dir === "right") changeDirection({ x: 1, y: 0 });
    });
});

startBtn.addEventListener("click", () => {
    if (isGameOver) {
        resetGame();
        draw();
    }
    isRunning = true;
    isGameOver = false;
    startBtn.textContent = "继续";
});

pauseBtn.addEventListener("click", () => {
    togglePause();
});

restartBtn.addEventListener("click", () => {
    resetGame();
    draw();
    isRunning = true;
    isGameOver = false;
    startBtn.textContent = "继续";
    pauseBtn.textContent = "暂停";
});

overlayRetryBtn.addEventListener("click", () => {
    resetGame();
    draw();
    isRunning = true;
    isGameOver = false;
    startBtn.textContent = "继续";
});

function togglePause() {
    if (isGameOver) {
        // 如果游戏结束时按空格，也可以重开
        resetGame();
        draw();
        isRunning = true;
        isGameOver = false;
        startBtn.textContent = "继续";
        return;
    }
    isRunning = !isRunning;
    pauseBtn.textContent = isRunning ? "暂停" : "继续";
}

resetGame();
draw();
requestAnimationFrame(gameLoop);
