(function () {
  'use strict';

  const { sin, cos, PI } = Math;
  function ease(t) {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  }

  // Outlines in the original 1182 × 657 paintings. Keep the engraved band
  // and the fingers together when the wrist turns into the candlelight.
  const hand = new Path2D(`M151 298 Q175 259 196 232 L237 157 Q252 123 301 132
    L419 119 Q442 115 465 149 Q500 173 510 191 L535 226 Q608 211 618 258
    Q628 282 593 300 Q561 313 530 310 C546 345 514 378 507 403
    Q499 425 469 433 C451 472 399 495 393 459 L347 471 Q325 470 318 456
    C289 429 368 407 402 406 Q417 398 432 364 C321 376 295 411 266 455
    Q217 501 159 485 Z`);
  const right = new Path2D(`M1182 243 Q1162 174 1098 162 Q1083 157 1064 165
    Q1039 158 1017 169 L983 174 Q959 184 943 210 Q935 218 925 266
    Q914 285 955 277 L964 263 L958 312 Q954 343 993 336 L1007 321
    Q1031 348 1047 320 L1087 248 L1078 296 Q1073 327 1118 295 L1157 264 Z`);
  const finger = new Path2D(`M539 347 Q539 303 586 294 Q598 289 658 307
    L928 388 Q1047 404 1078 441 Q1125 341 1182 335 L1182 657 L913 657
    Q873 607 794 562 L638 463 Q543 398 539 347 Z`);

  // Feather the wrist into the sleeve once. The plate behind it only needs
  // the narrow sliver of wall, tabletop and skin uncovered by the movement.
  function bitmap(width, height) {
    const canvas = new OffscreenCanvas(width, height);
    return canvas.getContext('2d');
  }

  function fade(c, g) {
    g.addColorStop(0, '#000');
    g.addColorStop(1, 'transparent');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = g;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.globalCompositeOperation = 'source-over';
  }

  let plate, palm;
  function prepare(image) {
    const base = bitmap(648, 530);
    base.drawImage(image, 0, 0);
    const wall = bitmap(180, 185);
    wall.drawImage(image, 546, 100, 117, 118, 0, 0, 180, 185);
    fade(wall, wall.createRadialGradient(90, 91, 75, 90, 91, 90));
    base.drawImage(wall.canvas, 479, 181);
    const shade = base.createRadialGradient(448, 360, 90, 448, 360, 152);
    shade.addColorStop(0, '#0e0a08');
    shade.addColorStop(.8, '#100c09');
    shade.addColorStop(1, 'rgba(17,13,9,0)');
    base.fillStyle = shade;
    base.fillRect(284, 197, 362, 315);
    const skin = bitmap(82, 142);
    skin.drawImage(image, 155, 356, 71, 124, 0, 0, 82, 142);
    fade(skin, skin.createRadialGradient(40, 74, 21, 40, 74, 41));
    base.drawImage(skin.canvas, 94, 353);
    plate = base.canvas;
    const grip = bitmap(648, 512);
    grip.save();
    grip.clip(hand);
    grip.drawImage(image, 0, 0);
    grip.restore();
    fade(grip, grip.createLinearGradient(246, 0, 155, 0));
    palm = grip.canvas;
  }

  function glow(ctx, x, y, r, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,230,171,' + alpha + ')');
    g.addColorStop(1, 'rgba(213,108,34,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function silver(ctx, image, t) {
    ctx.save();
    if (!plate) prepare(image);
    ctx.drawImage(plate, 0, 0);
    ctx.translate(146, 352);
    ctx.rotate(-.106 * (ease(t / 1.66) - .86 * ease((t - 2.72) / 2.1)) + .005 * sin(4 * t));
    ctx.translate(-146, -352);
    ctx.drawImage(palm, 0, 0);
    const sweep = ease((t - .63) / 1.08);
    const shine = sin(PI * sweep);
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(513 + sweep * 85, 228 + 23 * (sweep - .6) ** 2);
    glow(ctx, 0, 0, 31, .64 * shine);
    ctx.scale(1, .18);
    glow(ctx, 0, 0, 23, shine);
    ctx.restore();
  }

  function candle(ctx, image, t) {
    const flicker = sin(8 * t) + .57 * sin(19 * t + 3) + .24 * sin(30 * t);
    ctx.save();
    // Wick stays fixed as the draft bends and shortens the tip.
    ctx.translate(134, 510);
    ctx.transform(1, 0, .07 * flicker, 1 + .07 * sin(11 * t), 0, 0);
    ctx.clip(new Path2D('M-17 0 Q-29 -26 -1 -128 Q29 -30 16 0 Z'));
    ctx.drawImage(image, -134, -510);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 134, 457, 165, .15 + .042 * flicker);
    glow(ctx, 132 - flicker * 6, 432, 41, .29 + .13 * flicker);
    ctx.restore();
  }

  // Build both sides of a leaf from the existing ledger's ink and grain.
  let leaf;
  function parchment(image) {
    if (leaf) return leaf;
    const c = bitmap(300, 208);
    c.drawImage(image, 852, 342, 300, 107, 0, 0, 300, 125);
    fade(c, c.createLinearGradient(0, 83, 0, 124));
    c.globalCompositeOperation = 'destination-over';
    c.drawImage(image, 852, 345, 300, 104, 0, 82, 300, 126);
    c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(0, 0, 0, 208);
    g.addColorStop(0, 'rgba(30,16,9,.49)');
    g.addColorStop(.67, 'rgba(199,151,101,.19)');
    g.addColorStop(1, 'rgba(238,189,123,.26)');
    c.fillStyle = g;
    c.fillRect(0, 0, 300, 208);
    leaf = c.canvas.transferToImageBitmap();
    return leaf;
  }

  function drawLeaf(ctx, image, p) {
    // Each strip is tangent to a paper arc. The spine stays put while
    // the free edge curls, casts a travelling shadow and settles first.
    const lift = sin(p * PI);
    const texture = parchment(image);
    const strips = 18;
    let x = 848, y = 274;
    const axisX = -144 + 27 * p, axisY = 297 - 87 * p;
    const surface = [];
    const outline = new Path2D();
    outline.moveTo(x, y);
    for (let i = 0; i < strips; i++) {
      const u = (i + .5) / strips;
      const a = PI * p + .92 * (u - .5) * lift;
      const dx = -(209 + p * 111) * cos(a) / strips;
      const dy = (-14 + 13 * p - 171 * sin(a) - 59 * sin(1.8 * PI * u)) / strips;
      surface.push({x, y, dx, dy, a, u});
      x += dx;
      y += dy;
      outline.lineTo(x, y + 1.8 * sin(i * 31.1) + .9 * sin(8 * i));
    }
    for (let i = 0; i < 42; i++) {
      const v = i / 42;
      outline.lineTo(x + axisX * v + 1.3 * sin(i * 8.4) + 3 * sin(8 * v) + .95 * sin(i * 4.8), y + axisY * v);
    }
    for (let i = strips - 1; i >= 0; i--) {
      const s = surface[i];
      outline.lineTo(s.x + axisX, s.y + axisY + 1.1 * sin(i * 7) + 2.1 * sin(i * 22));
    }
    outline.closePath();
    ctx.save();
    ctx.save();
    ctx.translate(759 + 209 * p, 397);
    ctx.scale(1, .71);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 264);
    shadow.addColorStop(0, 'rgba(21,9,1,' + (.6 - .15 * lift) + ')');
    shadow.addColorStop(1, 'rgba(21,9,1,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(-264, -264, 528, 528);
    ctx.restore();
    ctx.strokeStyle = '#573c23';
    ctx.lineWidth = 3;
    ctx.stroke(outline);
    ctx.clip(outline);
    for (const {x, y, dx, dy, a, u} of surface) {
      ctx.save();
      ctx.transform(dx, dy, axisX, axisY, x, y);
      const front = dx * axisY < dy * axisX;
      const sourceX = (front ? 1 - u : u) * texture.width;
      if (front) ctx.transform(-1, 0, 0, 1, 1, 0);
      const w = texture.width / strips;
      ctx.drawImage(texture, sourceX - .7 * w, 0, 1.4 * w, texture.height, -.2, -.02, 1.4, 1.04);
      const shade = .11 + .44 * sin(a) + .6 * (1 - u) ** 7 - .25 * u;
      ctx.fillStyle = shade < 0 ? 'rgba(255,185,102,' + -shade + ')' : 'rgba(33,15,5,' + shade + ')';
      ctx.fillRect(-.18, -.02, 1.36, 1.04);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(240,209,157,.39)';
    ctx.lineWidth = 2;
    ctx.stroke(outline);
    ctx.restore();
  }

  let page;
  function turn(ctx, image, t) {
    const p = ease((t - 3.76) / 2.24);
    if (p === 1) return;
    if (p === 0) {
      if (!page) {
        const c = bitmap(532, 386);
        c.translate(-471, -211);
        drawLeaf(c, image, p);
        page = c.canvas.transferToImageBitmap();
      }
      ctx.drawImage(page, 471, 211);
      return;
    }
    ctx.save();
    ctx.globalAlpha *= 1 - ease((p - .81) / .19);
    drawLeaf(ctx, image, p);
    ctx.restore();
    if (p > .4) {
      ctx.save();
      ctx.clip(right);
      ctx.drawImage(image, 0, 0);
      ctx.restore();
    }
  }

  function ring(ctx, image, age) {
    ctx.drawImage(image, 0, 0);
    silver(ctx, image, age);
    turn(ctx, image, age);
    candle(ctx, image, age);
  }

  let tip;
  function omen(ctx, image, age) {
    if (!tip) {
      const layer = bitmap(715, 436);
      layer.translate(-467, -221);
      layer.shadowColor = 'rgba(19,9,4,.98)';
      layer.shadowBlur = 20;
      layer.shadowOffsetX = -7;
      layer.shadowOffsetY = 16;
      layer.fillStyle = '#3c2418';
      layer.fill(finger);
      layer.shadowColor = 'transparent';
      layer.clip(finger);
      layer.drawImage(image, 0, 0);
      tip = layer.canvas;
    }
    ctx.save();
    ctx.drawImage(image, 0, 0);
    const trace = .9 * ease(age / 1.39) + .1 * ease((age - 1.48) / .41);
    ctx.translate(375 + 137 * trace, 297 + 42 * trace - 5 * sin(trace * PI));
    ctx.rotate(.035 - .046 * trace);
    ctx.scale(1.32, 1.32);
    ctx.drawImage(tip, 467 - 539, 221 - 347);
    ctx.restore();
  }

  window.IntroBook = { ring, omen };
})();
