// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Every figure is drawn from flat canvas shapes in one coherent autumn palette:
// the turkey, the farmer with his pitchfork, ovens, knives, corn and haystacks, plus the
// farmyard, barn and kitchen the turkey runs through. Canvas text for the HUD and panels.
import { ESCAPE_DISTANCE, FIELD, FONT, FONT_DISPLAY, LIVES, PALETTE, STAGES } from './config.js';
import { KIND_CORN, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 660, top: 150, line: 34, bottom: 78 };
const STAGE_SKY = [
  ['#3a1f3d', '#8a3b2e', '#e08a3c'],
  ['#241a12', '#4a2c14', '#8a5a2e'],
  ['#2e2118', '#6b3a1e', '#c97b2e'],
  ['#12261a', '#2e5230', '#7a9a4a'],
];

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const distLabel = cachedLabel('Distance ');
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, display) {
    const key = size + (display ? 'd' : '');
    if (!fonts.has(key)) fonts.set(key, `${display ? 'bold ' : ''}${size}px ${display ? FONT_DISPLAY : FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ---- scenery ----

  function drawSky(stage, camX) {
    const sky = STAGE_SKY[stage] || STAGE_SKY[0];
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, sky[0]);
    gradient.addColorStop(0.55, sky[1]);
    gradient.addColorStop(1, sky[2]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun and a few drifting clouds, parallaxed against the camera.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1050 - (camX * 0.1) % 200, 120, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(253, 243, 216, 0.16)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 - camX * 0.2) % 1500 + 1500) % 1500 - 100;
      context.beginPath();
      context.ellipse(cx, 90 + i * 46, 90, 18, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBackdrop(stage, camX) {
    if (stage === 0) {
      // Farmyard: fence posts, a red barn and pumpkins in the distance.
      context.fillStyle = PALETTE.barn;
      const barnX = 900 - (camX * 0.5) % 1600;
      context.fillRect(barnX, 420, 260, 220);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(barnX - 20, 420);
      context.lineTo(barnX + 130, 330);
      context.lineTo(barnX + 280, 420);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.fence;
      for (let x = -((camX * 0.7) % 90); x < FIELD.width; x += 90) {
        context.fillRect(x, 590, 10, 50);
      }
      context.fillRect(0, 606, FIELD.width, 8);
      context.fillStyle = '#d35400';
      for (let i = 0; i < 4; i += 1) {
        const px = ((i * 340 + 120 - camX * 0.8) % 1400 + 1400) % 1400 - 60;
        context.beginPath();
        context.ellipse(px, 632, 26, 18, 0, 0, Math.PI * 2);
        context.fill();
      }
    } else if (stage === 1) {
      // Barn: timber beams and hanging lanterns.
      context.fillStyle = '#3a2412';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.fillStyle = '#5a3a1e';
      for (let x = -((camX * 0.6) % 180); x < FIELD.width; x += 180) {
        context.fillRect(x, 0, 26, FIELD.groundY);
      }
      context.fillStyle = PALETTE.sun;
      for (let i = 0; i < 3; i += 1) {
        const lx = ((i * 460 + 200 - camX * 0.4) % 1400 + 1400) % 1400 - 60;
        context.beginPath();
        context.arc(lx, 150, 22, 0, Math.PI * 2);
        context.fill();
      }
    } else if (stage === 2) {
      // Kitchen: cream tiles, a window, hanging pots.
      context.fillStyle = PALETTE.tile;
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.strokeStyle = PALETTE.tileLine;
      context.lineWidth = 2;
      for (let y = 0; y < FIELD.groundY; y += 64) {
        context.beginPath(); context.moveTo(0, y); context.lineTo(FIELD.width, y); context.stroke();
      }
      for (let x = -((camX * 0.3) % 96); x < FIELD.width; x += 96) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x, FIELD.groundY); context.stroke();
      }
      context.fillStyle = '#2b2b30';
      for (let i = 0; i < 3; i += 1) {
        const px = ((i * 420 + 160 - camX * 0.4) % 1400 + 1400) % 1400 - 60;
        context.beginPath();
        context.arc(px, 120, 34, 0, Math.PI * 2);
        context.fill();
        context.fillRect(px - 3, 154, 6, 26);
      }
    } else {
      // Woods: pine silhouettes and fireflies.
      context.fillStyle = '#1d3a24';
      for (let i = 0; i < 8; i += 1) {
        const tx = ((i * 190 + 60 - camX * 0.5) % 1500 + 1500) % 1500 - 100;
        context.beginPath();
        context.moveTo(tx, 640);
        context.lineTo(tx + 55, 380);
        context.lineTo(tx + 110, 640);
        context.closePath();
        context.fill();
      }
      context.fillStyle = 'rgba(246, 196, 83, 0.8)';
      for (let i = 0; i < 6; i += 1) {
        const fx = ((i * 230 + 90 - camX * 0.7) % 1300 + 1300) % 1300;
        context.beginPath();
        context.arc(fx, 200 + (i % 3) * 90, 4, 0, Math.PI * 2);
        context.fill();
      }
    }
    // Ground.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    context.fillStyle = PALETTE.grass;
    for (let x = -((camX * 1) % 70); x < FIELD.width; x += 70) {
      context.fillRect(x, FIELD.groundY + 26, 26, 5);
    }
  }

  // ---- figures ----

  function drawTurkey(player, time) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const run = player.onGround ? Math.sin(time * 14) * 4 : 0;
    const flip = player.facing < 0 ? -1 : 1;
    context.save();
    context.translate(cx, base);
    context.scale(flip, 1);
    // Tail fan: five autumn feathers.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      context.fillStyle = PALETTE.tail[i];
      context.save();
      context.rotate(angle);
      context.beginPath();
      context.ellipse(0, -34, 11, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body, wing, legs.
    context.fillStyle = PALETTE.turkey;
    context.beginPath();
    context.ellipse(0, -20, 30, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(-6, -18, 16, 11, -0.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.turkeyDark;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(-8, -4);
    context.lineTo(-8 + run, 0);
    context.moveTo(8, -4);
    context.lineTo(8 - run, 0);
    context.stroke();
    // Head, beak, wattle, eye.
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(24, -46, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(33, -48);
    context.lineTo(44, -44);
    context.lineTo(33, -40);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(30, -38, 6, 11);
    context.fillStyle = '#241423';
    context.beginPath();
    context.arc(27, -49, 2.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawFarmer(farmer, time) {
    const cx = farmer.x + farmer.width / 2;
    const base = FIELD.groundY;
    const run = Math.sin(time * 12) * 5;
    context.save();
    context.translate(cx, base);
    // Legs.
    context.strokeStyle = PALETTE.farmerPants;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(-8, -52);
    context.lineTo(-8 + run, 0);
    context.moveTo(8, -52);
    context.lineTo(8 - run, 0);
    context.stroke();
    // Plaid shirt body.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(-20, -108, 40, 58);
    context.fillStyle = PALETTE.farmerPlaid;
    context.fillRect(-20, -96, 40, 8);
    context.fillRect(-20, -76, 40, 8);
    // Arms reaching forward, pitchfork in hand.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(14, -100);
    context.lineTo(44, -82);
    context.stroke();
    context.strokeStyle = '#8a6a3a';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(44, -60);
    context.lineTo(58, -128);
    context.stroke();
    context.strokeStyle = PALETTE.knife;
    context.lineWidth = 4;
    for (let p = -1; p <= 1; p += 1) {
      context.beginPath();
      context.moveTo(58 + p * 8, -128);
      context.lineTo(62 + p * 8, -148);
      context.stroke();
    }
    // Head with straw hat and angry brow.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(0, -122, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(-22, -136, 44, 7);
    context.beginPath();
    context.arc(0, -136, 13, Math.PI, 0);
    context.fill();
    context.strokeStyle = '#241423';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-9, -126);
    context.lineTo(-2, -123);
    context.moveTo(9, -126);
    context.lineTo(2, -123);
    context.stroke();
    context.restore();
  }

  function drawKnife(item, time) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.save();
    context.translate(cx, cy);
    context.rotate(Math.sin(time * 3 + item.x * 0.01) * 0.25);
    context.fillStyle = PALETTE.handle;
    context.fillRect(-5, -item.height / 2, 10, 16);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-11, -item.height / 2 + 16);
    context.lineTo(11, -item.height / 2 + 16);
    context.lineTo(0, item.height / 2);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.knifeEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-11, -item.height / 2 + 16);
    context.lineTo(0, item.height / 2);
    context.stroke();
    context.restore();
  }

  function drawOven(item, time) {
    const glow = 0.7 + Math.sin(time * 5) * 0.3;
    context.fillStyle = PALETTE.ovenBody;
    roundRect(item.x, item.y, item.width, item.height, 8);
    context.fill();
    context.fillStyle = `rgba(255, 122, 26, ${glow})`;
    roundRect(item.x + 14, item.y + 16, item.width - 28, 34, 6);
    context.fill();
    context.fillStyle = '#2b2b30';
    context.fillRect(item.x + 10, item.y - 12, 26, 14);
    context.fillStyle = 'rgba(253, 243, 216, 0.35)';
    context.beginPath();
    context.arc(item.x + 23, item.y - 22 - (time % 1) * 14, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.text;
    context.font = `bold 15px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('HOT OVEN', item.x + item.width / 2, item.y + item.height - 8);
  }

  function drawCorn(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = item.golden ? '#ffd700' : PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 11, 15, 0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c98a2e';
    context.lineWidth = 1;
    for (let r = -1; r <= 1; r += 1) {
      context.beginPath();
      context.moveTo(cx - 6, cy + r * 7);
      context.lineTo(cx + 6, cy + r * 7 - 4);
      context.stroke();
    }
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cx - 9, cy + 8);
    context.lineTo(cx - 16, cy + 20);
    context.lineTo(cx - 2, cy + 14);
    context.closePath();
    context.fill();
  }

  function drawHaystack(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.moveTo(item.x, item.y + item.height);
    context.quadraticCurveTo(item.x + item.width / 2, item.y - 26, item.x + item.width, item.y + item.height);
    context.closePath();
    context.fill();
    context.strokeStyle = '#b8860b';
    context.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(item.x + item.width / 2 + i * 16, item.y + 18);
      context.lineTo(item.x + item.width / 2 + i * 20, item.y + item.height - 6);
      context.stroke();
    }
  }

  // ---- HUD and panels ----

  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? PALETTE.wattle : 'rgba(253, 243, 216, 0.25)';
    context.beginPath();
    context.moveTo(x, y + 8);
    context.bezierCurveTo(x - 11, y - 2, x - 5, y - 11, x, y - 4);
    context.bezierCurveTo(x + 5, y - 11, x + 11, y - 2, x, y + 8);
    context.fill();
  }

  function drawHud(state, muted) {
    const gap = Math.max(0, Math.round(state.player.x - state.farmer.x));
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 30, PALETTE.text, 'left', true);
    text(distanceLabel(state.distance) + ' m', FIELD.width / 2, 18, 30, PALETTE.text, 'center', true);
    const stage = STAGES[state.stage];
    text(stage.name, FIELD.width / 2, 52, 18, PALETTE.muted, 'center');
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(FIELD.width - 40 - life * 34, 26, life < state.lives);
    }
    text('LIVES', FIELD.width - 40 - LIVES * 34 - 8, 20, 18, PALETTE.muted, 'right');
    // Farmer proximity: the closer he is, the redder the bar.
    const closeness = Math.max(0, Math.min(1, 1 - gap / 500));
    context.fillStyle = 'rgba(36, 20, 35, 0.75)';
    roundRect(24, 58, 220, 16, 8);
    context.fill();
    context.fillStyle = closeness > 0.66 ? PALETTE.danger : closeness > 0.33 ? '#ff9a1a' : PALETTE.good;
    roundRect(24, 58, 220 * closeness, 16, 8);
    context.fill();
    text('FARMER', 24, 78, 15, closeness > 0.66 ? PALETTE.danger : PALETTE.muted, 'left', true);
    if (closeness > 0.66) {
      text('RUN! HE IS RIGHT BEHIND YOU!', FIELD.width / 2, 96, 22, PALETTE.danger, 'center', true);
    }
    if (state.player.hidden) {
      text('HIDDEN IN THE HAY — HOLD STILL', FIELD.width / 2, 130, 20, PALETTE.good, 'center', true);
    }
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    context.fillStyle = 'rgba(36, 20, 35, 0.75)';
    context.fillRect(0, FIELD.height - 10, FIELD.width, 10);
    context.fillStyle = PALETTE.good;
    context.fillRect(0, FIELD.height - 10, FIELD.width * progress, 10);
    text(muted ? 'M: SOUND OFF' : 'M: SOUND ON', FIELD.width - 24, FIELD.height - 36, 14, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 10, 20, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, PANEL.width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 23, PALETTE.corn, 'center', true);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, time, muted) {
    const camX = Math.max(0, state.player.x - 420);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1a0f1c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // Sky, scenery and ground are screen space (parallaxed by camX); only the figures
    // and items live in world space and are translated by the camera.
    drawSky(state.stage, camX);
    drawBackdrop(state.stage, camX);
    context.save();
    context.translate(-camX, 0);
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active) continue;
      if (item.x + item.width < camX - 80 || item.x > camX + FIELD.width + 80) continue;
      if (item.kind === KIND_KNIFE) drawKnife(item, time);
      else if (item.kind === KIND_OVEN) drawOven(item, time);
      else if (item.kind === KIND_CORN) drawCorn(item);
      else if (item.kind === KIND_HAYSTACK) drawHaystack(item);
    }
    // The farmer runs behind; the turkey hides inside a haystack while hidden.
    drawFarmer(state.farmer, time);
    const player = state.player;
    if (!player.hidden && (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1)) {
      drawTurkey(player, time);
    }
    context.restore();

    if (screen === SCREEN_TITLE) {
      drawPanel('TURKEY ESCAPE', [
        'Thanksgiving dinner is tonight — and you are the main course.',
        'Outrun the farmer, dodge the carving knives, jump the hot ovens.',
        'Grab corn, hide in the haystacks, and reach the woods 1000 m away.',
        'Move: ← → or A D · Jump: ↑ / W / Space',
        'Hide: ↓ / S in the hay · Pause: P · Mute: M',
        bestLabel(best),
      ], 'Press Space or click to start', PALETTE.panelEdge);
      return;
    }
    drawHud(state, muted);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits for no turkey. Except now.'], 'Press P to keep running', PALETTE.panelEdge);
    } else if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT FOR DINNER', [
        finalLabel(state.score),
        distLabel(state.distance) + ' m of 1000 m to the woods',
        bestLabel(best),
        'The farmer is already sharpening the carving knife.',
      ], 'Press Space or click to run again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel('ESCAPED TO THE WOODS!', [
        finalLabel(state.score),
        distLabel(state.distance) + ' m — past the farm, the barn and the kitchen.',
        bestLabel(best),
        'No turkey dinner tonight. Gobble gobble!',
      ], 'Press Space or click to run again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
