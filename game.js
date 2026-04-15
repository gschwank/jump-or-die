const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

/* ---------------- STATE ---------------- */

let gravity = 1.4;

let keys = {};
let level = 1;
let cameraY = 0;
let portalRotation = 0;
let lavaY = canvas.height;
let lavaWave = 0;

let platforms = [];
let meteors = [];
let portalSparks = [];

let keyObj;
let portalObj;

/* ---------------- INPUT ---------------- */

document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

/* ---------------- PLAYER ---------------- */

class Player {
    constructor() {
        this.radius = 18;
    }

    spawn(x, y) {
        this.x = x;
        this.y = y;
        this.velX = 0;
        this.velY = 0;
        this.onGround = false;
        this.hasKey = false;
    }

    update() {

        if (keys["ArrowLeft"] || keys["a"]) this.velX = -11;
        else if (keys["ArrowRight"] || keys["d"]) this.velX = 11;
        else this.velX = 0;

        if ((keys["ArrowUp"] || keys["w"]) && this.onGround) {
            this.velY = -22;
            this.onGround = false;
        }

        this.velY += gravity;

        this.x += this.velX;
        this.y += this.velY;

        this.onGround = false;

        for (let p of platforms) {
            if (
                this.velY >= 0 &&
                this.x > p.x &&
                this.x < p.x + p.width &&
                this.y + this.radius >= p.y &&
                this.y + this.radius <= p.y + 20
            ) {
                this.y = p.y - this.radius;
                this.velY = 0;
                this.onGround = true;
            }
        }

        // KEY
        if (!keyObj.collected &&
            Math.abs(this.x - keyObj.x) < 40 &&
            Math.abs(this.y - keyObj.y) < 40) {
            keyObj.collected = true;
            this.hasKey = true;
        }

        // PORTAL
        if (this.hasKey &&
            Math.abs(this.x - portalObj.x) < 60 &&
            Math.abs(this.y - portalObj.y) < 80) {
            level++;
            generateLevel();
        }

        // 💀 DEATH → RESET LEVEL
        if (this.y + this.radius > lavaY) {
            level = 1;
            generateLevel();
        }
    }

    draw() {
        ctx.shadowBlur = 25;
        ctx.shadowColor = "#00ffff";
        ctx.fillStyle = "#00ffff";
        ctx.beginPath();
        ctx.arc(this.x, this.y - cameraY, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

/* ---------------- PLATFORM ---------------- */

class Platform {
    constructor(x, y, width, moving = false) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = 20;

        this.moving = moving;
        this.baseX = x;

        this.range = 60 + level * 10;
        this.speed = 1.5 + level * 0.4;

        this.dir = Math.random() > 0.5 ? 1 : -1;
    }

    update() {
        if (this.moving) {
            this.x += this.speed * this.dir;
            if (Math.abs(this.x - this.baseX) > this.range) {
                this.dir *= -1;
            }
        }
    }

    draw() {
        let yPos = this.y - cameraY;

        ctx.shadowBlur = 15;
        ctx.shadowColor = "#66ffff";

        ctx.fillStyle = "#ccc";
        ctx.beginPath();
        ctx.roundRect(this.x, yPos, this.width, this.height, 12);
        ctx.fill();

        ctx.shadowBlur = 0;
    }
}

/* ---------------- METEOR ---------------- */

class Meteor {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = cameraY - 300;

        this.size = 15 + Math.random() * 25;
        this.speed = 8 + level * 1.0;

        this.trail = [];
    }

    update() {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 8) this.trail.shift();

        this.y += this.speed;
    }

    draw() {

        for (let i = 0; i < this.trail.length; i++) {
            let t = this.trail[i];
            ctx.globalAlpha = i / this.trail.length;
            ctx.fillStyle = "#ff6a00";
            ctx.beginPath();
            ctx.arc(t.x, t.y - cameraY, this.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalAlpha = 1;

        ctx.shadowBlur = 25;
        ctx.shadowColor = "#ff3300";

        let grad = ctx.createRadialGradient(
            this.x, this.y - cameraY, 2,
            this.x, this.y - cameraY, this.size
        );

        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.3, "#ff8800");
        grad.addColorStop(1, "#ff0000");

        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.arc(this.x, this.y - cameraY, this.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    }
}

let player = new Player();

/* ---------------- LEVEL ---------------- */

function generateLevel() {

    platforms = [];
    meteors = [];
    portalSparks = [];

    let startY = canvas.height - 120;
    let startX = canvas.width / 2 - 120;

    platforms.push(new Platform(startX, startY, 240));

    player.spawn(canvas.width / 2, startY - 20);

    lavaY = startY + 200;

    let lastX = startX;
    let lastY = startY;

    // 📏 SHORTER LEVEL
    let count = 15 + level * 2;

    for (let i = 0; i < count; i++) {

        let newX = lastX + (Math.random() > 0.5 ? 1 : -1) * (120 + level * 5);
        newX = Math.max(60, Math.min(canvas.width - 200, newX));

        let newY = lastY - (100 + level * 2);

        let moving = level >= 2 && Math.random() < (0.2 + level * 0.05);

        platforms.push(new Platform(newX, newY, 160, moving));

        lastX = newX;
        lastY = newY;
    }

    let mid = platforms[Math.floor(platforms.length / 2)];
    keyObj = { x: mid.x + mid.width / 2, y: mid.y - 50, collected: false };

    let top = platforms[platforms.length - 1];
    portalObj = { x: top.x + top.width / 2, y: top.y - 120 };
}

generateLevel();

/* ---------------- KEY ---------------- */

function drawKey() {
    if (keyObj.collected) return;

    ctx.save();
    ctx.translate(keyObj.x, keyObj.y - cameraY);

    ctx.shadowBlur = 35;
    ctx.shadowColor = "#00ffff";

    ctx.fillStyle = "#00ffff";

    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillRect(10, -3, 65, 6);
    ctx.fillRect(65, -3, 6, 16);
    ctx.fillRect(78, -3, 6, 10);

    ctx.restore();
}

/* ---------------- PORTAL ---------------- */

function drawPortal() {

    portalRotation += 0.08;

    let cx = portalObj.x;
    let cy = portalObj.y - cameraY;

    for (let i = 0; i < 25; i++) {
        portalSparks.push({
            x: cx + (Math.random() - 0.5) * 20,
            y: cy + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 70 + Math.random() * 20
        });
    }

    for (let s of portalSparks) {
        s.x += s.vx;
        s.y += s.vy;
        s.life--;

        ctx.globalAlpha = s.life / 90;
        ctx.fillStyle = "#d400ff";
        ctx.fillRect(s.x, s.y, 2.5, 2.5);
    }

    portalSparks = portalSparks.filter(s => s.life > 0);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(portalRotation);

    for (let i = 0; i < 8; i++) {
        ctx.beginPath();

        ctx.strokeStyle = `rgba(200,0,255,${0.15 + Math.random() * 0.3})`;
        ctx.lineWidth = 2 + Math.random() * 2;

        let wobble = Math.sin(portalRotation * 3 + i) * 6;

        ctx.ellipse(
            wobble,
            0,
            35 + i * 10,
            55 + i * 14,
            portalRotation * 0.5,
            0,
            Math.PI * 2
        );

        ctx.stroke();
    }

    let grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 100);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.2, "#d000ff");
    grad.addColorStop(1, "#100018");

    ctx.shadowBlur = 60;
    ctx.shadowColor = "#b400ff";

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 50, 80, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

/* ---------------- LOOP ---------------- */

function update() {

    ctx.fillStyle = "#0f2027";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    lavaY -= 0.4 + level * 0.08;

    player.update();

    cameraY += (player.y - canvas.height / 2 - cameraY) * 0.25;

    for (let p of platforms) {
        p.update();
        p.draw();
    }

    // ☄️ METEORS BALANCED
    if (level >= 3 && level <= 6) {
        if (Math.random() < (0.006 + level * 0.0015)) meteors.push(new Meteor());
    } 
    else if (level >= 7) {
        if (Math.random() < (0.18 + level * 0.03)) meteors.push(new Meteor());
    }

    for (let m of meteors) {
        m.update();
        m.draw();
    }

    for (let m of meteors) {
        if (Math.hypot(player.x - m.x, player.y - m.y) < m.size + player.radius) {
            player.spawn(canvas.width / 2, canvas.height - 200);
        }
    }

    meteors = meteors.filter(m => m.y - cameraY < canvas.height + 200);

    let lavaScreenY = lavaY - cameraY;

    let grad = ctx.createLinearGradient(0, lavaScreenY, 0, canvas.height);
    grad.addColorStop(0, "#ffcc00");
    grad.addColorStop(1, "#ff0000");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);

    for (let x = 0; x < canvas.width; x += 20) {
        let wave =
            Math.sin(x * 0.02 + lavaWave) * 12 +
            Math.sin(x * 0.01 + lavaWave * 1.5) * 6;

        ctx.lineTo(x, lavaScreenY + wave);
    }

    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();
    ctx.fill();

    drawKey();
    drawPortal();
    player.draw();

    requestAnimationFrame(update);
}

update();