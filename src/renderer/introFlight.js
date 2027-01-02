(function () {
  'use strict';

  const { sin, cos, PI } = Math;
  const body = new Path2D(`M-24 0 Q-20 -5 -8 -6 L7 -7 Q13 -13 20 -11 L23 -9
    Q34 -8 35 -3 L24 -4 L19 -1 L20 0 L16 1 L17 2 L13 3 Q7 10 -6 7
    L-18 5 L-12 4 Z`);
  const tail = new Path2D(`M-11 -2 Q-26 -4 -37 -7 L-36 -5 L-40 -5 L-39 -4 L-44 -3
    L-41 -2 L-46 0 L-43 1 L-45 2 L-40 3 L-42 4 L-37 5 L-39 6 L-14 4 Z`);
  const crown = new Path2D(`M6 -6 Q15 -14 22 -9 L31 -7 L20 -8 L18 -9 L14 -8 L15 -9
    L10 -6 L11 -8 Z M22 -6 L30 -5 L24 -5 Z`);
  const tailLight = new Path2D('M-14 1 L-35 3 L-26 1 L-42 0 L-29 0 L-37 -4 Z');

  // Project both wings around the bird's forward axis. The elbow, wrist and
  // primary feathers follow the shoulder in sequence, folding on the upstroke.
  function wing(ctx, side, phase, bank, beat, detail) {
    const flex = Math.max(0, cos(phase)) * beat;
    const shoulder = .19 + sin(phase) * beat;
    const wrist = .05 + sin(phase - .41) * beat;
    const tip = -.19 + sin(phase - .86) * beat;
    const x = a => side * .42 * cos(a);
    const y = a => -sin(a + side * bank);
    const ex = -7 + 15 * x(shoulder), ey = 15 * y(shoulder);
    const wx = ex + 17 - 6 * flex + 17 * x(wrist), wy = ey + 17 * y(wrist);
    const dx = x(tip) - .35 * flex, dy = y(tip);
    let ink = side > 0 ? '#10141d' : '#191e28';
    if (detail) {
      const grad = ctx.createLinearGradient(0, 0, wx + dx * 33, wy + dy * 33);
      grad.addColorStop(0, '#090b12');
      grad.addColorStop(.45, side > 0 ? '#232d39' : '#2c3541');
      grad.addColorStop(.73, ink);
      grad.addColorStop(1, '#080910');
      ink = grad;
    }

    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.quadraticCurveTo(ex + 8, ey, wx, wy);
    ctx.lineTo(wx + dx * 11, wy + dy * 11);
    ctx.lineTo(wx - 25 + dx * 9, wy + dy * 9);
    ctx.quadraticCurveTo(ex - 18, ey, -13, 0);
    ctx.closePath();
    ctx.fill();

    if (detail) {
      // The inner fan pivots with the forearm, even when the hand folds.
      for (let i = 0; i < 8; i++) {
        const k = i / 8;
        const bx = (wx - 18) * (1 - k) - 8 * k;
        const by = wy * (1 - k);
        const fx = bx - 18 + 5 * k;
        const fy = by + (6 - k * 5) * dy;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx - 9, by + dy * 6, fx, fy);
        ctx.quadraticCurveTo(fx + 1, fy - dy * 6, bx, by - dy * 6);
        ctx.fill();
        ctx.lineWidth = .38;
        ctx.strokeStyle = '#06071066';
        ctx.stroke();
      }
    }
    // Long separated fingers at the leading edge, progressively shorter
    // overlapping flight feathers back towards the elbow.
    for (let i = 0; i < 10; i++) {
      const span = 34 - .43 * (i - 2) ** 2 - flex * 4 + 1.1 * sin(i * 4);
      const bx = wx - i * 2.55;
      const fx = wx + span * dx - i * (4.9 - flex) - 1;
      const fy = wy + span * dy;
      const width = 2.6 + .32 * i;
      ctx.beginPath();
      ctx.moveTo(bx + 1, wy);
      ctx.quadraticCurveTo((bx + fx) / 2 + width, (wy + fy) / 2, fx, fy);
      ctx.bezierCurveTo(fx - width, fy - 2 * dy, bx - 5 - width, wy + 8 * dy, bx - 5, wy);
      ctx.fillStyle = ink;
      ctx.fill();
      if (detail) {
        ctx.strokeStyle = '#080a104d';
        ctx.lineWidth = .5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 2, wy);
        ctx.quadraticCurveTo((bx + fx) / 2, (wy + fy) / 2, fx, fy);
        ctx.strokeStyle = '#687e942e';
        ctx.lineWidth = .28;
        ctx.stroke();
      }
    }
    if (detail) {
      // Short overlapping coverts hide the bases of the long primaries.
      for (let i = 0; i < 8; i++) {
        const k = i / 8;
        const bx = wx - k * 26;
        const by = wy * .93;
        const fx = bx + dx * 10 - k * 6;
        const fy = by + dy * (10 - k * 4);
        ctx.fillStyle = i % 2 ? '#1a212ba3' : '#1118218c';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.bezierCurveTo(fx + 1, fy, fx - 3, fy, bx - 5, by);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(9, -2);
      ctx.quadraticCurveTo(ex + 8, ey, wx, wy);
      ctx.quadraticCurveTo(ex + 6, ey, 6, -1);
      ctx.fillStyle = '#485362aa';
      ctx.fill();
    }
  }

  function raven(ctx, x, y, size, phase, bank, beat, pitch) {
    const detail = Math.abs(size) > .7;
    ctx.save();
    ctx.translate(x, y + 4 * Math.abs(size) * beat * sin(phase - .5));
    ctx.scale(size, Math.abs(size));
    ctx.rotate(pitch + .045 * beat * cos(phase));
    wing(ctx, -1, phase, bank, beat, detail);
    ctx.fillStyle = '#090b12';
    ctx.save();
    ctx.rotate(.12 * sin(phase - .4) - pitch * .35);
    ctx.fill(tail);
    if (detail) {
      ctx.fillStyle = '#1f2833';
      ctx.fill(tailLight);
    }
    ctx.restore();
    ctx.fill(body);
    if (detail) {
      ctx.fillStyle = '#3a4754';
      ctx.fill(crown);
      ctx.fillStyle = '#b69c6c';
      ctx.beginPath();
      ctx.arc(18, -7, .68, 0, PI * 2);
      ctx.fill();
    }
    wing(ctx, 1, phase, bank, beat, detail);
    ctx.restore();
  }

  function flock(ctx, t, start, end, height, spread, size) {
    for (let i = 0; i < 7; i++) {
      const s = size * (1 + .33 * sin(i * 11));
      const f = t - i * .043 - .054 * cos(i * 9);
      const x = start + (end - start) * f;
      const y = height + spread * (.52 * sin(5 * i) + .48 * sin(f * 4 + i));
      const beat = .56 + .48 * cos(13 * f + i);
      raven(ctx, x, y, s, 79 * f + i, .4 + .21 * sin(i + 5 * f), beat, -.2 * cos(f * 4 + i));
    }
  }

  const roofs = new Path2D(`M0 231 L108 262 L108 239 L104 238 L105 219 L125 215
    L125 181 L145 181 L146 211 L154 209 L154 174 L152 172 L152 165 L173 164
    L176 172 L173 175 L174 211 L191 215 L191 232 L185 237 L185 279
    L303 262 L308 209 L314 266 L352 387 L348 428 L349 509 L343 509 L345 537
    L526 584 L622 600 L819 629 L872 624 L871 590 L901 578 L903 547
    L905 469 L896 495 L928 367 L935 310 L941 367 L1008 382 L1182 357
    L1182 657 L0 657Z`);
  const bough = new Path2D(`M0 0 H516 L516 87 L420 98 L281 69 L222 95 L374 154
    L354 184 L207 126 L141 144 L101 185 L66 206 L28 226 L0 305Z`);
  const pine = new Path2D(`M49 0 H566 L548 60 L498 60 L478 105 L441 113 L425 145
    L357 126 L306 73 L224 53 L292 121 L245 177 L208 207 L137 142
    L106 189 L201 231 L220 290 L156 232 L108 224 L82 389 L4 389 L8 333
    L4 317 L9 279 L5 282 L11 206 L16 194 L17 166 L24 151 L22 146 L34 91
    L34 79 L39 74 L41 32 L44 30 Z`);

  // Isolate the fine branch tips against the bright sky only once. Keep
  // original paint texture on the trunk and antialiasing on the needles.
  const branches = new WeakMap();
  function branch(image, shape, cutoff) {
    if (branches.has(image)) return branches.get(image);
    const layer = document.createElement('canvas');
    layer.width = 566;
    layer.height = 657;
    const c = layer.getContext('2d');
    c.clip(shape);
    c.drawImage(image, 0, 0);
    let pixels;
    try {
      pixels = c.getImageData(0, 0, layer.width, layer.height);
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
      // Local file previews in browsers may prohibit canvas readback.
      c.clearRect(0, 0, layer.width, layer.height);
      branches.set(image, layer);
      return layer;
    }
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      data[i + 3] *= Math.min(1, (cutoff - data[i + 1]) / 30);
    }
    c.putImageData(pixels, 0, 0);
    branches.set(image, layer);
    return layer;
  }

  function glow(ctx, x, y, radius, intensity) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(255,185,85,' + intensity + ')');
    g.addColorStop(1, 'rgba(255,114,35,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function vareth(ctx, images, t) {
    const p = t / 8;
    ctx.save();
    ctx.drawImage(images.vareth, 0, 0);
    flock(ctx, (t - .4) / 6.3, -90, 1400, 246, 117, .24);
    ctx.save();
    ctx.translate(591 - p * 63, 126 + p * 223);
    ctx.scale(1.03 + .45 * p, 1.03 + .45 * p);
    ctx.translate(-591, -160);
    ctx.clip(roofs);
    ctx.drawImage(images.roofs, 0, 0);
    glow(ctx, 301, 427, 48, .44 + .07 * sin(11 * t));
    glow(ctx, 943, 524, 55, .52 + .06 * sin(8 * t));
    ctx.restore();
    ctx.drawImage(branch(images.roofs, bough, 133), -p * 850, -32, 884, 1026);
    for (let i = 0; i < 3; i++) {
      const f = (t - 4.3 - i * 1.18) / (2.6 - i * .75);
      if (f < 0 || f > 1) continue;
      const size = [.53, .94, 2.85][i] * (.64 + f);
      const y = 280 - 132 * i + 57 * i * i + 96 * sin(f * PI) - 116 * f;
      raven(ctx, -250 + 1750 * f, y, size, 11 * t + i * 1.95, .39 + .24 * cos(f * PI),
        .88 + .17 * sin(f * PI * 2), .16 * cos(PI * f) - .05);
    }
    ctx.restore();
  }

  function avelorn(ctx, images, t) {
    const p = t / 9;
    ctx.save();
    ctx.drawImage(images.avelorn, 0, 0);
    glow(ctx, 750, 236, 78, (.53 + .04 * sin(6 * t)) * (1 - p));
    flock(ctx, (t - 1.3) / 7, 1350, -170, 259, 130, -.44);
    ctx.drawImage(branch(images.avelorn, pine, 67), 464 - p * 1780, -102, 1160, 1347);
    ctx.restore();
  }

  window.IntroFlight = { vareth, avelorn };
})();
