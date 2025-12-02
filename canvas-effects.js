var canvas = document.getElementById('game-canvas');
var ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

var particles = [];
var stars = [];

for (var i = 0; i < 50; i++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2
    });
}

function drawStars() {
    for (var i = 0; i < stars.length; i++) {
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(stars[i].x, stars[i].y, stars[i].size, 0, Math.PI * 2);
        ctx.fill();
        
        stars[i].y += 0.2;
        if (stars[i].y > canvas.height) {
            stars[i].y = 0;
        }
    }
}

function makeExplosion(x, y) {
    for (var i = 0; i < 20; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            life: 50
        });
    }
}

function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        
        if (p.life <= 0) {
            particles.splice(i, 1);
            i--;
        }
    }
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStars();
    drawParticles();
    requestAnimationFrame(gameLoop);
}

gameLoop();

document.addEventListener('click', function(e) {
    makeExplosion(e.clientX, e.clientY);
});
