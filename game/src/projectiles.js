// Ember Clash — projectiles and hit sparks.
// One clear job: fireballs that fly, sparks that burst, and their lifetimes.

// Kira's Ember Bolt: a fireball that travels until it hits or leaves the stage.
export class Projectile {
  constructor(x, y, dir, damage, color, owner) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.damage = damage;
    this.color = color;
    this.owner = owner;
    this.speed = 9;
    this.radius = 16;
    this.dead = false;
    this.age = 0;
  }

  update() {
    this.x += this.dir * this.speed;
    this.age++;
    if (this.x < 20 || this.x > 1260 || this.age > 120) this.dead = true;
  }
}

// A hit spark: a short-lived burst of lines and dots at the impact point.
export class Spark {
  constructor(x, y, color, big) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.life = big ? 14 : 9;
    this.maxLife = this.life;
    this.parts = [];
    const n = big ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 2 + Math.random() * (big ? 7 : 4);
      this.parts.push({ dx: Math.cos(a) * speed, dy: Math.sin(a) * speed, size: 2 + Math.random() * 3 });
    }
  }

  update() {
    this.life--;
    for (const p of this.parts) { p.dx *= 0.92; p.dy *= 0.92; }
  }

  get dead() { return this.life <= 0; }
}
