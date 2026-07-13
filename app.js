const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = 480;
canvas.height = 720;

const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const levelEl = document.getElementById("level");
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const finalScoreEl = document.getElementById("finalScore");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

let score = 0;
let lives = 3;
let level = 1;
let gameRunning = false;
let animationId;

// ---- Player ----
const player = {
  x: canvas.width / 2 - 20,
  y: canvas.height - 80,
  width: 40,
  height: 40,
  speed: 6,
  color: "#4dd0ff"
};

let bullets = [];
let enemies = [];
let particles = [];
let keys = {};
let enemySpawnTimer = 0;
let enemySpawnInterval = 70;

// ---- Input ----
document.addEventListener("keydown", (e) => {
  keys[e.key] = true;
  if (e.key === " ") e.preventDefault();
});
document.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

let shootCooldown = 0;

function handleInput() {
  if ((keys["ArrowLeft"] || keys["a"]) && player.x > 0) {
    player.x -= player.speed;
  }
  if ((keys["ArrowRight"] || keys["d"]) && player.x < canvas.width - player.width) {
    player.x += player.speed;
  }
  if (keys[" "] && shootCooldown <= 0) {
    shootBullet();
    shootCooldown = 15;
  }
  if (shootCooldown > 0) shootCooldown--;
}

function shootBullet() {
  bullets.push({
    x: player.x + player.width / 2 - 3,
    y: player.y,
    width: 6,
    height: 14,
    speed: 9
  });
}

// ---- Enemies ----
function spawnEnemy() {
  const size = 30 + Math.random() * 20;
  enemies.push({
    x: Math.random() * (canvas.width - size),
    y: -size,
    width: size,
    height: size,
    speed: 1.5 + Math.random() * 1.5 + level * 0.3,
    color: `hsl(${Math.random() * 40 + 280}, 90%, 65%)`
  });
}

// ---- Particles (explosion effect) ----
function createExplosion(x, y, color) {
  for (let i = 0; i < 12; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      life: 30,
      color
    });
  }
}

// ---- Drawing ----
function drawPlayer() {
  ctx.save();
  ctx.shadowColor = player.color;
  ctx.shadowBlur = 20;
  ctx.fillStyle = player.color;
  ctx.beginPath();
  ctx.moveTo(player.x + player.width / 2, player.y);
  ctx.lineTo(player.x + player.width, player.y + player.height);
  ctx.lineTo(player.x, player.y + player.height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBullets() {
  ctx.fillStyle = "#ffe066";
  ctx.shadowColor = "#ffe066";
  ctx.shadowBlur = 10;
  bullets.forEach(b => ctx.fillRect(b.x, b.y, b.width, b.height));
  ctx.shadowBlur = 0;
}

function drawEnemies() {
  enemies.forEach(e => {
    ctx.save();
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 15;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawParticles() {
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / 30;
    ctx.fillRect(p.x, p.y, 4, 4);
    ctx.globalAlpha = 1;
  });
}

function drawStars() {
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 40; i++) {
    const x = (i * 97) % canvas.width;
    const y = (i * 53 + Date.now() / 20) % canvas.height;
    ctx.fillRect(x, y, 2, 2);
  }
}

// ---- Update ----
function update() {
  handleInput();

  bullets.forEach(b => b.y -= b.speed);
  bullets = bullets.filter(b => b.y + b.height > 0);

  enemies.forEach(e => e.y += e.speed);

  // enemy reaches bottom
  enemies = enemies.filter(e => {
    if (e.y > canvas.height) {
      loseLife();
      return false;
    }
    return true;
  });

  // bullet-enemy collision
  bullets.forEach((b, bi) => {
    enemies.forEach((e, ei) => {
      if (
        b.x < e.x + e.width &&
        b.x + b.width > e.x &&
        b.y < e.y + e.height &&
        b.y + b.height > e.y
      ) {
        createExplosion(e.x + e.width / 2, e.y + e.height / 2, e.color);
        enemies.splice(ei, 1);
        bullets.splice(bi, 1);
        score += 10;
        scoreEl.textContent = score;
        if (score % 100 === 0) levelUp();
      }
    });
  });

  // player-enemy collision
  enemies.forEach((e, ei) => {
    if (
      player.x < e.x + e.width &&
      player.x + player.width > e.x &&
      player.y < e.y + e.height &&
      player.y + player.height > e.y
    ) {
      createExplosion(e.x + e.width / 2, e.y + e.height / 2, e.color);
      enemies.splice(ei, 1);
      loseLife();
    }
  });

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);

  enemySpawnTimer++;
  if (enemySpawnTimer >= enemySpawnInterval) {
    spawnEnemy();
    enemySpawnTimer = 0;
  }
}

function loseLife() {
  lives--;
  livesEl.textContent = "❤️".repeat(Math.max(lives, 0));
  if (lives <= 0) endGame();
}

function levelUp() {
  level++;
  levelEl.textContent = level;
  enemySpawnInterval = Math.max(25, enemySpawnInterval - 5);
}

// ---- Game Loop ----
function gameLoop() {
  if (!gameRunning) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawStars();
  update();
  drawPlayer();
  drawBullets();
  drawEnemies();
  drawParticles();
  animationId = requestAnimationFrame(gameLoop);
}

// ---- Game State ----
function startGame() {
  score = 0;
  lives = 3;
  level = 1;
  bullets = [];
  enemies = [];
  particles = [];
  enemySpawnInterval = 70;
  player.x = canvas.width / 2 - 20;

  scoreEl.textContent = score;
  livesEl.textContent = "❤️❤️❤️";
  levelEl.textContent = level;

  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");

  gameRunning = true;
  gameLoop();
}

function endGame() {
  gameRunning = false;
  cancelAnimationFrame(animationId);
  finalScoreEl.textContent = score;
  gameOverScreen.classList.remove("hidden");
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);