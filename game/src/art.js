// All art is drawn in code: card icons, the gardener, and the pests of
// the deep rings. No image files anywhere in the game.

export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function leaf(c, x, y, s, ang, color) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -s);
  c.quadraticCurveTo(s * 0.8, -s * 0.2, 0, s);
  c.quadraticCurveTo(-s * 0.8, -s * 0.2, 0, -s);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = Math.max(1, s * 0.07);
  c.beginPath(); c.moveTo(0, -s * 0.85); c.lineTo(0, s * 0.85); c.stroke();
  c.restore();
}

export function drawIcon(c, icon, x, y, s, color) {
  c.save(); c.translate(x, y);
  c.fillStyle = color; c.strokeStyle = color; c.lineCap = 'round';
  const u = s / 20;
  switch (icon) {
    case 'thorn': case 'wrath': case 'storm':
      for (let i = -1; i <= 1; i++) {
        c.beginPath();
        c.moveTo(i * 7 * u - 3 * u, 9 * u);
        c.quadraticCurveTo(i * 7 * u, -4 * u, i * 9 * u, -11 * u);
        c.quadraticCurveTo(i * 7 * u + 3.4 * u, -2 * u, i * 7 * u + 3 * u, 9 * u);
        c.fill();
      } break;
    case 'bark': case 'ancient': case 'bramble': case 'canopy':
      rr(c, -8 * u, -11 * u, 16 * u, 22 * u, 5 * u); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.6 * u;
      for (const dx of [-4, 0, 4]) { c.beginPath(); c.moveTo(dx * u, -9 * u); c.quadraticCurveTo((dx + 1.5) * u, 0, dx * u, 9 * u); c.stroke(); }
      leaf(c, 7 * u, -11 * u, 5 * u, 0.7, '#7fae4c');
      break;
    case 'seed': case 'acorn':
      c.beginPath(); c.ellipse(0, 3 * u, 7 * u, 9 * u, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.beginPath(); c.ellipse(0, -4 * u, 7.6 * u, 4 * u, 0, Math.PI, 0); c.fill();
      c.strokeStyle = color; c.lineWidth = 2 * u;
      c.beginPath(); c.moveTo(0, -7 * u); c.quadraticCurveTo(2 * u, -11 * u, 5 * u, -12 * u); c.stroke();
      break;
    case 'vine': case 'root': case 'worldroot': case 'leech':
      c.lineWidth = 3.4 * u;
      c.beginPath(); c.moveTo(-9 * u, 10 * u);
      c.bezierCurveTo(-9 * u, -2 * u, 9 * u, 2 * u, 7 * u, -10 * u); c.stroke();
      leaf(c, -6 * u, 0, 6 * u, -0.9, color); leaf(c, 6 * u, -6 * u, 6 * u, 0.9, color);
      break;
    case 'spore': case 'fungus': case 'rot':
      c.beginPath(); c.arc(0, -2 * u, 11 * u, Math.PI, 0); c.fill();
      c.fillRect(-3.4 * u, -2 * u, 6.8 * u, 11 * u);
      c.fillStyle = 'rgba(255,255,255,0.55)';
      for (const [dx, dy, r] of [[-5, -7, 2.2], [3, -10, 2.8], [6, -4, 1.8]]) {
        c.beginPath(); c.arc(dx * u, dy * u, r * u, 0, 7); c.fill();
      } break;
    case 'moss': case 'sprout': case 'leaf':
      leaf(c, -4 * u, 2 * u, 10 * u, -0.55, color);
      leaf(c, 5 * u, 0, 11 * u, 0.55, color);
      c.lineWidth = 2.4 * u; c.beginPath(); c.moveTo(0, 12 * u); c.lineTo(0, 0); c.stroke();
      break;
    case 'dew': case 'sap': case 'rain': case 'pact':
      c.beginPath();
      c.moveTo(0, -12 * u);
      c.bezierCurveTo(7 * u, -2 * u, 9 * u, 3 * u, 9 * u, 6 * u);
      c.arc(0, 6 * u, 9 * u, 0, Math.PI, false);
      c.bezierCurveTo(-9 * u, 3 * u, -7 * u, -2 * u, 0, -12 * u);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.beginPath(); c.ellipse(-3.4 * u, 5 * u, 2.2 * u, 3.6 * u, 0.4, 0, 7); c.fill();
      break;
    case 'petal': case 'pollen':
      for (let i = 0; i < 5; i++) leaf(c, Math.cos(i / 5 * 6.283 - 1.57) * 6 * u, Math.sin(i / 5 * 6.283 - 1.57) * 6 * u, 7 * u, i / 5 * 6.283, color);
      c.fillStyle = '#e8c85a'; c.beginPath(); c.arc(0, 0, 4 * u, 0, 7); c.fill();
      break;
    case 'sun':
      c.beginPath(); c.arc(0, 0, 7 * u, 0, 7); c.fill();
      c.lineWidth = 2.6 * u;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.283;
        c.beginPath();
        c.moveTo(Math.cos(a) * 9.5 * u, Math.sin(a) * 9.5 * u);
        c.lineTo(Math.cos(a) * 13 * u, Math.sin(a) * 13 * u);
        c.stroke();
      } break;
    case 'heart':
      c.beginPath();
      c.moveTo(0, 11 * u);
      c.bezierCurveTo(-13 * u, 0, -10 * u, -11 * u, -4.5 * u, -11 * u);
      c.bezierCurveTo(-1.5 * u, -11 * u, 0, -8 * u, 0, -6 * u);
      c.bezierCurveTo(0, -8 * u, 1.5 * u, -11 * u, 4.5 * u, -11 * u);
      c.bezierCurveTo(10 * u, -11 * u, 13 * u, 0, 0, 11 * u);
      c.fill();
      break;
    case 'crown':
      c.beginPath();
      c.moveTo(-11 * u, 8 * u); c.lineTo(-11 * u, -6 * u); c.lineTo(-5.5 * u, 1 * u);
      c.lineTo(0, -10 * u); c.lineTo(5.5 * u, 1 * u); c.lineTo(11 * u, -6 * u);
      c.lineTo(11 * u, 8 * u); c.closePath(); c.fill();
      break;
    default:
      leaf(c, 0, 0, 11 * u, 0.3, color);
  }
  c.restore();
}

function eye(c, x, y, r, pupil = '#1c1408') {
  c.fillStyle = '#f5eedd'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = pupil; c.beginPath(); c.arc(x - r * 0.25, y, r * 0.5, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.45, y - r * 0.3, r * 0.18, 0, 7); c.fill();
}

// The gardener: hooded cloak, lantern staff, satchel of seeds.
export function drawHero(c, x, y, s, t, hurt = 0) {
  const bob = Math.sin(t * 2.1) * s * 0.02;
  c.save(); c.translate(x, y + bob);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(0, s * 0.52 - bob, s * 0.42, s * 0.1, 0, 0, 7); c.fill();
  // cloak
  const g = c.createLinearGradient(0, -s * 0.55, 0, s * 0.52);
  g.addColorStop(0, hurt > 0 ? '#a04a4a' : '#3f6e4e');
  g.addColorStop(1, hurt > 0 ? '#6e2f2f' : '#24402f');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -s * 0.58);
  c.bezierCurveTo(s * 0.34, -s * 0.5, s * 0.4, s * 0.1, s * 0.46, s * 0.5);
  c.quadraticCurveTo(0, s * 0.4, -s * 0.46, s * 0.5);
  c.bezierCurveTo(-s * 0.4, s * 0.1, -s * 0.34, -s * 0.5, 0, -s * 0.58);
  c.fill();
  // hood + face
  c.fillStyle = '#2c4f38';
  c.beginPath(); c.arc(0, -s * 0.42, s * 0.25, 0, 7); c.fill();
  c.fillStyle = '#1e3828';
  c.beginPath(); c.arc(s * 0.04, -s * 0.4, s * 0.17, 0, 7); c.fill();
  c.fillStyle = '#e8c39a';
  c.beginPath(); c.arc(s * 0.055, -s * 0.395, s * 0.125, 0, 7); c.fill();
  c.fillStyle = '#5a3d22';
  c.beginPath(); c.arc(s * 0.04, -s * 0.475, s * 0.115, Math.PI * 1.05, Math.PI * 1.95); c.fill();
  c.fillStyle = '#3a2a18';
  c.beginPath(); c.arc(s * 0.1, -s * 0.4, s * 0.026, 0, 7); c.fill();
  c.strokeStyle = '#a86a4a'; c.lineWidth = s * 0.016;
  c.beginPath(); c.arc(s * 0.09, -s * 0.345, s * 0.045, 0.3, 2.2); c.stroke();
  leaf(c, -s * 0.16, -s * 0.6, s * 0.11, -0.7, '#7fae4c');
  leaf(c, s * 0.02, -s * 0.66, s * 0.12, 0.15, '#8fce6e');
  // scarf
  c.fillStyle = '#d9a441';
  rr(c, -s * 0.17, -s * 0.27, s * 0.36, s * 0.11, s * 0.05); c.fill();
  // satchel
  c.fillStyle = '#8a6b46'; rr(c, -s * 0.34, s * 0.08, s * 0.24, s * 0.26, s * 0.05); c.fill();
  c.fillStyle = '#6e5436'; rr(c, -s * 0.34, s * 0.08, s * 0.24, s * 0.1, s * 0.05); c.fill();
  // staff with lantern
  c.strokeStyle = '#6e5436'; c.lineWidth = s * 0.045; c.lineCap = 'round';
  c.beginPath(); c.moveTo(s * 0.38, s * 0.5); c.lineTo(s * 0.3, -s * 0.62); c.stroke();
  const sway = Math.sin(t * 1.7) * s * 0.03;
  const lx = s * 0.3 + sway, ly = -s * 0.52;
  const glow = c.createRadialGradient(lx, ly, 0, lx, ly, s * 0.42);
  glow.addColorStop(0, 'rgba(255,214,120,0.55)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  c.fillStyle = glow; c.beginPath(); c.arc(lx, ly, s * 0.42, 0, 7); c.fill();
  c.fillStyle = '#3a2f22'; rr(c, lx - s * 0.09, ly - s * 0.13, s * 0.18, s * 0.26, s * 0.04); c.fill();
  c.fillStyle = '#ffd678'; rr(c, lx - s * 0.06, ly - s * 0.09, s * 0.12, s * 0.18, s * 0.03); c.fill();
  c.restore();
}

export function drawCreature(c, kind, x, y, s, t, color, flash = 0) {
  const bob = Math.sin(t * 2.4 + x * 0.01) * s * 0.025;
  c.save(); c.translate(x, y + bob);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(0, s * 0.5 - bob, s * 0.46, s * 0.1, 0, 0, 7); c.fill();
  const body = flash > 0 ? '#ffffff' : color;
  const dark = 'rgba(0,0,0,0.3)';
  c.lineCap = 'round';
  if (kind === 'grub' || kind === 'slug') {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? body : shade(color, -18);
      if (flash > 0) c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(-s * 0.3 + i * s * 0.19, s * 0.28 - Math.sin(i * 1.2 + t * 3) * s * 0.02,
        s * (0.2 - i * 0.012), s * (0.3 - i * 0.02), 0, 0, 7);
      c.fill();
    }
    if (kind === 'slug') {
      c.strokeStyle = body; c.lineWidth = s * 0.05;
      for (const dx of [-0.32, -0.16]) {
        c.beginPath(); c.moveTo(s * dx, -s * 0.05); c.lineTo(s * (dx - 0.06), -s * 0.34); c.stroke();
        eye(c, s * (dx - 0.07), -s * 0.38, s * 0.07);
      }
    } else {
      eye(c, -s * 0.36, s * 0.14, s * 0.075);
      c.strokeStyle = dark; c.lineWidth = s * 0.035;
      c.beginPath(); c.arc(-s * 0.42, s * 0.34, s * 0.09, 0.3, 2.4); c.stroke();
      leaf(c, s * 0.34, -s * 0.02, s * 0.14, 0.9, '#7fae4c');
    }
  } else if (kind === 'aphid' || kind === 'beetle' || kind === 'wasp') {
    // legs
    c.strokeStyle = dark; c.lineWidth = s * 0.045;
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * (-0.18 + i * 0.18), s * 0.3);
      c.lineTo(s * (-0.3 + i * 0.24), s * 0.5);
      c.stroke();
      void side;
    }
    if (kind === 'wasp') {
      const flap = Math.sin(t * 26) * 0.35;
      c.fillStyle = 'rgba(220,235,255,0.5)';
      for (const side of [-1, 1]) {
        c.save(); c.translate(s * 0.05, -s * 0.22); c.rotate(side * (0.7 + flap));
        c.beginPath(); c.ellipse(s * 0.3, 0, s * 0.32, s * 0.11, 0, 0, 7); c.fill();
        c.restore();
      }
    }
    c.fillStyle = body;
    c.beginPath(); c.ellipse(s * 0.08, s * 0.08, s * 0.42, s * 0.34, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(-s * 0.34, -s * 0.06, s * 0.2, 0, 7); c.fill();
    if (kind === 'beetle') {
      c.strokeStyle = dark; c.lineWidth = s * 0.04;
      c.beginPath(); c.moveTo(-s * 0.12, -s * 0.24); c.lineTo(s * 0.48, s * 0.1); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.22)';
      c.beginPath(); c.ellipse(s * 0.05, -s * 0.1, s * 0.26, s * 0.12, -0.4, 0, 7); c.fill();
      // horn
      c.strokeStyle = body; c.lineWidth = s * 0.07;
      c.beginPath(); c.moveTo(-s * 0.48, -s * 0.16);
      c.quadraticCurveTo(-s * 0.66, -s * 0.34, -s * 0.58, -s * 0.52); c.stroke();
    }
    if (kind === 'wasp') {
      c.fillStyle = dark;
      for (const dx of [0.02, 0.22, 0.4]) {
        c.beginPath(); c.ellipse(s * dx, s * 0.1, s * 0.055, s * 0.3, 0.15, 0, 7); c.fill();
      }
      c.fillStyle = body;
      c.beginPath(); c.moveTo(s * 0.48, s * 0.14); c.lineTo(s * 0.72, s * 0.24); c.lineTo(s * 0.46, s * 0.3); c.fill();
    }
    if (kind === 'aphid') {
      c.strokeStyle = body; c.lineWidth = s * 0.04;
      for (const a of [-0.5, -0.15]) {
        c.beginPath(); c.moveTo(-s * 0.42, -s * 0.2);
        c.quadraticCurveTo(-s * 0.6, -s * 0.44, -s * (0.62 + a * 0.2), -s * 0.56); c.stroke();
      }
      leaf(c, s * 0.2, -s * 0.3, s * 0.16, 0.8, '#7fae4c');
    }
    eye(c, -s * 0.4, -s * 0.1, s * 0.07);
  } else if (kind === 'moth') {
    const flap = Math.sin(t * 7) * 0.28;
    for (const side of [-1, 1]) {
      c.save(); c.translate(0, -s * 0.05); c.rotate(side * (0.25 + flap));
      c.fillStyle = flash > 0 ? '#fff' : shade(color, side > 0 ? -22 : 0);
      c.beginPath(); c.ellipse(side * s * 0.42, -s * 0.12, s * 0.44, s * 0.24, side * -0.5, 0, 7); c.fill();
      c.beginPath(); c.ellipse(side * s * 0.34, s * 0.24, s * 0.34, s * 0.18, side * 0.55, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,240,200,0.8)';
      c.beginPath(); c.arc(side * s * 0.52, -s * 0.2, s * 0.09, 0, 7); c.fill();
      c.restore();
    }
    c.fillStyle = body;
    c.beginPath(); c.ellipse(0, s * 0.12, s * 0.16, s * 0.38, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(0, -s * 0.3, s * 0.15, 0, 7); c.fill();
    c.strokeStyle = body; c.lineWidth = s * 0.035;
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(side * s * 0.06, -s * 0.42);
      c.quadraticCurveTo(side * s * 0.3, -s * 0.66, side * s * 0.44, -s * 0.6); c.stroke();
    }
    eye(c, -s * 0.06, -s * 0.32, s * 0.055); eye(c, s * 0.06, -s * 0.32, s * 0.055);
  } else if (kind === 'fungal') {
    c.fillStyle = flash > 0 ? '#fff' : '#e8dcc4';
    rr(c, -s * 0.17, -s * 0.08, s * 0.34, s * 0.56, s * 0.14); c.fill();
    c.fillStyle = body;
    c.beginPath(); c.arc(0, -s * 0.06, s * 0.52, Math.PI, 0);
    c.quadraticCurveTo(0, s * 0.1, -s * 0.52, -s * 0.06); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)';
    for (const [dx, dy, r] of [[-0.3, -0.32, 0.1], [0.05, -0.48, 0.13], [0.34, -0.28, 0.09], [-0.08, -0.2, 0.07]]) {
      c.beginPath(); c.arc(s * dx, s * dy, s * r, 0, 7); c.fill();
    }
    eye(c, -s * 0.08, s * 0.14, s * 0.06); eye(c, s * 0.1, s * 0.14, s * 0.06);
    c.strokeStyle = dark; c.lineWidth = s * 0.03;
    c.beginPath(); c.arc(0, s * 0.3, s * 0.08, 0.2, 2.9); c.stroke();
    // drifting spores
    c.fillStyle = 'rgba(217,139,176,0.7)';
    for (let i = 0; i < 5; i++) {
      const a = t * 0.9 + i * 1.26;
      c.beginPath(); c.arc(Math.cos(a) * s * 0.55, -s * 0.3 + Math.sin(a * 1.7) * s * 0.18, s * 0.035, 0, 7); c.fill();
    }
  } else if (kind === 'stag') {
    c.strokeStyle = flash > 0 ? '#fff' : shade(color, -30); c.lineWidth = s * 0.07;
    for (const dx of [-0.3, -0.12, 0.24, 0.4]) {
      c.beginPath(); c.moveTo(s * dx, s * 0.24); c.lineTo(s * dx, s * 0.5); c.stroke();
    }
    c.fillStyle = body;
    c.beginPath(); c.ellipse(s * 0.05, s * 0.02, s * 0.48, s * 0.3, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-s * 0.42, -s * 0.3, s * 0.17, s * 0.24, 0.5, 0, 7); c.fill();
    // antlers of branches
    c.strokeStyle = flash > 0 ? '#fff' : '#6e5436'; c.lineWidth = s * 0.05;
    for (const side of [-1, 1]) {
      const bx = -s * 0.46 + side * s * 0.07;
      c.beginPath(); c.moveTo(bx, -s * 0.48);
      c.quadraticCurveTo(bx + side * s * 0.16, -s * 0.78, bx + side * s * 0.3, -s * 0.92); c.stroke();
      c.lineWidth = s * 0.035;
      c.beginPath(); c.moveTo(bx + side * s * 0.1, -s * 0.68); c.lineTo(bx + side * s * 0.26, -s * 0.78); c.stroke();
      c.beginPath(); c.moveTo(bx + side * s * 0.2, -s * 0.82); c.lineTo(bx + side * s * 0.38, -s * 0.84); c.stroke();
      leaf(c, bx + side * s * 0.3, -s * 0.94, s * 0.09, side * 0.8, '#7fae4c');
      c.lineWidth = s * 0.05;
    }
    eye(c, -s * 0.5, -s * 0.34, s * 0.055);
    c.fillStyle = 'rgba(127,174,76,0.85)';
    c.beginPath(); c.ellipse(s * 0.12, -s * 0.24, s * 0.3, s * 0.12, -0.15, 0, 7); c.fill();
  } else if (kind === 'widow') {
    c.strokeStyle = flash > 0 ? '#fff' : shade(color, -34); c.lineWidth = s * 0.05;
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
      const hipX = s * (-0.22 + i * 0.15), kneeX = hipX + side * s * (0.34 - i * 0.05);
      c.beginPath(); c.moveTo(hipX, s * 0.08);
      c.lineTo(kneeX, -s * (0.22 - i * 0.06));
      c.lineTo(kneeX + side * s * 0.14, s * 0.5); c.stroke();
    }
    c.fillStyle = body;
    c.beginPath(); c.ellipse(s * 0.2, -s * 0.02, s * 0.4, s * 0.34, 0.25, 0, 7); c.fill();
    c.beginPath(); c.arc(-s * 0.24, s * 0.06, s * 0.2, 0, 7); c.fill();
    c.fillStyle = '#e8c85a';
    c.beginPath(); c.ellipse(s * 0.22, -s * 0.1, s * 0.13, s * 0.17, 0.25, 0, 7); c.fill();
    eye(c, -s * 0.32, 0, s * 0.06); eye(c, -s * 0.18, -s * 0.05, s * 0.045);
    c.fillStyle = '#f5eedd';
    for (const dx of [-0.38, -0.28]) {
      c.beginPath(); c.moveTo(s * dx, s * 0.18); c.lineTo(s * (dx + 0.04), s * 0.34); c.lineTo(s * (dx + 0.09), s * 0.18); c.fill();
    }
  } else if (kind === 'rotheart') {
    // a heart of knotted roots, pulsing
    const pulse = 1 + Math.sin(t * 2.6) * 0.035;
    c.scale(pulse, pulse);
    c.strokeStyle = flash > 0 ? '#fff' : shade(color, -26); c.lineWidth = s * 0.09;
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(side * s * 0.3, s * 0.3);
      c.quadraticCurveTo(side * s * 0.72, s * 0.44, side * s * 0.8, s * 0.52); c.stroke();
      c.beginPath(); c.moveTo(side * s * 0.42, -s * 0.24);
      c.quadraticCurveTo(side * s * 0.8, -s * 0.5, side * s * 0.86, -s * 0.78); c.stroke();
    }
    const g = c.createRadialGradient(-s * 0.15, -s * 0.25, s * 0.1, 0, 0, s * 0.75);
    g.addColorStop(0, flash > 0 ? '#ffffff' : '#a85a44');
    g.addColorStop(1, flash > 0 ? '#eeeeee' : shade(color, -30));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, s * 0.52);
    c.bezierCurveTo(-s * 0.72, s * 0.05, -s * 0.58, -s * 0.55, -s * 0.26, -s * 0.55);
    c.bezierCurveTo(-s * 0.08, -s * 0.55, 0, -s * 0.4, 0, -s * 0.3);
    c.bezierCurveTo(0, -s * 0.4, s * 0.08, -s * 0.55, s * 0.26, -s * 0.55);
    c.bezierCurveTo(s * 0.58, -s * 0.55, s * 0.72, s * 0.05, 0, s * 0.52);
    c.fill();
    // root veins + glowing cracks
    c.strokeStyle = 'rgba(60,30,20,0.55)'; c.lineWidth = s * 0.035;
    for (const [x1, y1, x2, y2] of [[-0.3, -0.4, -0.1, 0.2], [0.28, -0.42, 0.12, 0.24], [0, -0.3, 0, 0.4]]) {
      c.beginPath(); c.moveTo(s * x1, s * y1);
      c.quadraticCurveTo(s * (x1 + x2) / 2 + s * 0.08, s * (y1 + y2) / 2, s * x2, s * y2); c.stroke();
    }
    c.strokeStyle = 'rgba(255,170,80,0.85)'; c.lineWidth = s * 0.028;
    c.beginPath(); c.moveTo(-s * 0.12, -s * 0.18); c.lineTo(s * 0.02, s * 0.02); c.lineTo(-s * 0.06, s * 0.24); c.stroke();
    eye(c, -s * 0.2, -s * 0.22, s * 0.085, '#7a1f1f');
    eye(c, s * 0.2, -s * 0.22, s * 0.085, '#7a1f1f');
    // fungal crown
    for (const [dx, dy, r] of [[-0.4, -0.56, 0.13], [0.02, -0.66, 0.17], [0.42, -0.54, 0.12]]) {
      c.fillStyle = '#d98bb0';
      c.beginPath(); c.arc(s * dx, s * dy, s * r, Math.PI, 0); c.fill();
    }
  }
  c.restore();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
