// Perspective layers in the original 1182 × 657 paintings. All cues use the
// playback clock, so skipping a frame cannot put the movement behind the score.
(function () {
  'use strict';

  const { sin, cos, PI, exp } = Math;
  function ease(t) {
    const p = Math.max(0, Math.min(1, t));
    return p * p * (3 - 2 * p);
  }

  function piece(c, image, path, x = 0, y = 0) {
    c.save();
    c.translate(x, y);
    c.clip(path);
    c.drawImage(image, -x, -y);
    c.restore();
  }

  function glow(c, x, y, rx, ry, color, alpha) {
    if (alpha <= 0) return;
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const halo = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    halo.addColorStop(0, color);
    halo.addColorStop(1, color + '00');
    c.globalAlpha *= Math.min(1, alpha);
    c.fillStyle = halo;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  function flame(c, x, y, size, phase, wind = 0) {
    const sway = .14 * sin(phase) + .08 * sin(phase * .47) + wind;
    const length = size * (.98 + .2 * sin(phase * 1.54) + .16 * cos(phase * .83));
    glow(c, x, y - size * .4, size * 1.85, size * 2.2, '#ff7d13', .28 + .06 * sin(phase));
    c.save();
    c.translate(x, y);
    c.transform(size, 0, -sway * length, length, 0, 0);
    c.fillStyle = '#ffaf37c9';
    c.fill(new Path2D('M0 0Q-.35 -.06 -.08 -.65L0 -1.1C.02 -.78 .46 -.17 0 0'));
    c.fillStyle = '#fff8c7';
    c.fill(new Path2D('M0 0Q-.18 -.06 0 -.73Q.2 -.09 0 0'));
    c.restore();
  }

  // The rockers roll on the floor. Each half cycle loses energy until
  // the empty crib stops moving on the last word of the sentence.
  const cot = new Path2D('M42 201Q48 195 76 223L65 54Q57 50 67 41C47 5 96 10 76 41L87 48Q142 -4 198 40L201 32Q195 12 207 14Q223 16 212 32L217 86L317 99Q311 79 328 79Q346 79 336 107L341 115Q381 91 405 103L409 82Q400 63 420 62Q434 64 424 83L413 247Q451 218 452 240Q444 261 363 292Q313 334 239 325L162 324L102 331L85 318L37 319L63 286L119 275Q40 236 42 201Z M100 218L103 239L143 255L152 231Z M350 258L391 240L389 257L351 271Z');
  function cradle(c, art, t) {
    // The room is the area between the two door frames.
    c.drawImage(art.nursery, 244, 0, 723, 657, 129, 0, 927, 657);
    const a = .125 * cos(3.1 * t) * (1 - ease(t / 7.9));
    glow(c, 610 - a * 80, 505, 280, 64, '#020307', .96);
    c.save();
    c.translate(584 + a * 135, 532);
    c.rotate(a);
    c.translate(-584, -532);
    piece(c, art.cradle, cot, 320, 210);
    c.restore();
    // Hold the jambs on a closer plane as the lens passes through them.
    const slide = 94 * ease(t / 8);
    c.drawImage(art.cradle, 0, 0, 243, 657, -slide, 0, 243, 657);
    c.drawImage(art.cradle, 958, 0, 224, 657, 958 + slide, 0, 224, 657);
    glow(c, 375 + 26 * sin(t), 168, 225, 300, '#aecdec', .15 + .04 * cos(t * 2));
  }

  // Matte contours relative to the stairwell crop. The parapet is drawn
  // last, occluding the procession as it rounds the bend.
  const kings = [
    ['M0 496L58 451L105 324L110 292L122 248L132 213Q110 172 192 165L222 126L218 75L232 107L243 63L256 108L274 66L280 114L299 87L289 131L286 161L309 185L327 211L341 194L353 203L344 217Q366 265 324 291L351 444L308 506L247 540L196 620H0Z', 259, 123, 347, 116, 1],
    ['M329 337L350 295L394 198L422 181L425 137L432 155L443 139L447 156L456 140L445 185L470 201L482 268L478 328L407 388L336 373Z', 435, 165, 482, 171, .53],
    ['M481 309L503 223L520 209L519 184L528 195L539 181L535 209L550 220L562 289Z', 529, 204, 562, 216, .35],
    ['M568 286L582 254L595 245L595 226L603 237L609 226L609 246L623 262L625 303Z', 602, 243, 627, 250, .24],
    ['M633 303L644 279L650 273L650 260L658 269L661 263L661 276L670 285L672 320Z', 654, 274, 674, 278, .17]
  ].map(([path, ...coords]) => [new Path2D(path), ...coords]);
  const parapet = new Path2D('M405 657L419 425C430 325 542 301 625 333C722 368 791 428 840 508L1182 657Z');
  const basket = new Path2D('M-15 -3L14 0L9 22L3 29H-6L-10 19Z');
  // Feather the painted edges once. The matte is local to this crop.
  function softPatch(image, x, y, w, h) {
    const patch = document.createElement('canvas');
    patch.width = w;
    patch.height = h;
    const ctx = patch.getContext('2d');
    ctx.drawImage(image, -x, -y);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.scale(w, h);
    const fade = ctx.createRadialGradient(.5, .5, .29, .5, .5, .5);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, '#0000');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 1, 1);
    return patch;
  }
  let fire;
  function torch(c, image, x, y, depth, t) {
    c.save();
    c.translate(x, y);
    c.scale(depth, depth);
    glow(c, 0, -33, 127, 139, '#ff7913', .32 + .06 * sin(t * 14));
    c.save();
    c.clip(basket);
    c.drawImage(image, -347, -151);
    c.restore();
    // Separate the luminous paint from the dark wall. Rising pockets of
    // hot gas follow different trajectories through the flame.
    c.globalCompositeOperation = 'screen';
    c.transform(1, 0, .14 * sin(7 * t) + .09 * sin(13 * t), .85 + .14 * sin(12 * t), 0, 0);
    fire ??= softPatch(image, 303, 12, 106, 163);
    c.drawImage(fire, -44, -139);
    for (let i = 0; i < 12; i++) {
      const f = (t * 1.52 + i * .617) % 1;
      const dx = (9 + 16 * f) * sin(i * 55 + f * 5);
      glow(c, dx + f * 16, -8 - 114 * f, 12 - f * 9, 24, '#ff8717', .7 * (1 - f));
    }
    c.restore();
  }
  function descent(c, art, t) {
    c.drawImage(art.stairs, 0, 0);
    // Far torches turn away and vanish down the shaft.
    for (let j = 0; j < 7; j++) {
      const d = (j + t * .55) % 7;
      const x = 680 + d * 26, y = 325 + d * 17 + d * d * 1.5;
      torch(c, art.descent, x, y + sin(t * 5 + j), .16 - .021 * d, t + j);
    }
    for (let i = kings.length - 1; i >= 0; i--) {
      const [path, x, y, fx, fy, depth] = kings[i];
      const step = t * 4.95 + i * 2.7;
      const travel = (t - 4.5) * 15 * depth;
      const scale = 1 - (t - 4.5) * .043;
      c.save();
      c.translate(x + travel + 6 * depth * sin(step / 2),
        y + 37 + (i ? .67 : .84) * travel + 5 * depth * cos(step));
      c.rotate(.026 * sin(step / 2));
      c.scale(scale, scale);
      c.translate(-x, -y - 37);
      piece(c, art.descent, path, 0, 37);
      const tip = fx + depth * 7 * sin(step / 2);
      c.strokeStyle = '#281711';
      c.lineWidth = 6 * depth;
      c.beginPath();
      c.moveTo(fx - depth * 8, fy + 37 + depth * 86);
      c.lineTo(tip, fy + 37);
      c.stroke();
      torch(c, art.descent, tip, fy + 37, depth, t + i);
      for (let j = 0; j < 14; j++) {
        const p = (t * .87 + j * .618) % 1;
        c.fillStyle = 'rgba(255,175,53,' + (1 - p) + ')';
        c.fillRect(tip + depth * p * (44 * sin(j * 3 + p * 4) + 19),
          fy + 38 - depth * (35 + p * 128), 2 * depth, 5 * depth);
      }
      c.restore();
    }
    piece(c, art.descent, parapet);
    glow(c, 818 + 60 * sin(t * .57), 540 - 12 * t, 300, 127, '#95adbc', .13);
  }

  const wing = new Path2D('M0 0C-8 -8 3 -37 25 -39Q37 -36 19 -18C32 -17 23 6 0 0');
  function spring(c, art, t) {
    c.drawImage(art.spring, 0, 0);
    // Blossom frees itself from the tree and falls past the lens.
    c.save();
    for (let i = 0; i < 62; i++) {
      const d = .4 + (i % 11) / 7;
      const x = (i * 127 + 79 * d * t + 42 * sin(i + t)) % 1280;
      const y = (i * 71 + 60 * d * t + 19 * sin(i * 7 + t * 2)) % 740;
      c.fillStyle = i % 5 ? '#fffbe1dc' : '#f4cc82c9';
      c.beginPath();
      c.ellipse(x, y, 5 * d, (1.5 + 1.3 * cos(t * 5 + i)) * d, t * d + i, 0, PI * 2);
      c.fill();
    }
    c.translate(174 + 220 * t, 427 - 83 * t + 48 * sin(t * 4) + 4 * cos(t * 36));
    c.rotate(-.42 + .45 * cos(4 * t));
    const distance = 1.32 - t * .2;
    c.scale(distance, distance);
    for (let side of [-1, 1]) {
      c.save();
      const a = 1.25 * sin(35 * t + side * .1);
      c.transform(.85, -.11, side * .6 * cos(a), .78 * sin(a) + side * .21, 0, 0);
      c.fillStyle = side === 1 ? '#ffe2a2' : '#d9ac62';
      c.fill(wing);
      c.strokeStyle = '#6b3d1f';
      c.lineWidth = 2.1;
      c.stroke(wing);
      c.lineWidth = .64;
      c.stroke(new Path2D('M0 0L19 -18M1 -2Q4 -20 25 -39M8 -7L22 -7'));
      c.restore();
    }
    c.fillStyle = '#352015';
    c.fillRect(-9, -2, 22, 3);
    c.restore();
  }

  const smallClapper = new Path2D('M599 337H622V400C641 418 646 447 624 463L625 473Q610 482 599 474V464C571 442 584 411 599 400Z');
  function crypt(c, art, t) {
    c.drawImage(art.crypt, 0, 0);
    c.save();
    c.clip(smallClapper);
    c.drawImage(art.crypt, 533, 336, 63, 146, 580, 336, 63, 146);
    c.restore();
    c.save();
    c.translate(610, 334);
    c.rotate(.41 * sin(t * 2.38) * exp(-t * .3));
    c.translate(-610, -334);
    piece(c, art.crypt, smallClapper);
    c.restore();
    glow(c, 457 + 90 * t, 145, 185, 230, '#f8e1a4', .21 * sin(t * .68));
    for (let i = 0; i < 4; i++) {
      glow(c, 120 + i * 285 + 98 * sin(t * .85 + i), 598 + 53 * cos(t + i),
        290, 77, '#aec6be', .15);
    }
  }

  function ledger(c, art, t) {
    c.drawImage(art.ledger, 0, 0);
    // A ragged edge consumes the ink, then climbs up the painted canvas.
    const ink = ease((t - 1.5) / 2.8);
    const face = ease((t - 4.9) / 3.3);
    c.save();
    c.beginPath();
    c.moveTo(665, 0);
    for (let y = 0; y <= 657; y += 3) {
      c.lineTo(652 - 470 * ink + 18 * sin(y * 21) + 24 * cos(y * .056), y);
    }
    c.lineTo(665, 657);
    c.closePath();
    c.moveTo(665, 657);
    for (let x = 665; x <= 1185; x += 3) {
      c.lineTo(x, 468 - 559 * face + sin(x * 15) * 13 + 28 * cos(x * .049) + sin(x * .13) * 21);
    }
    c.lineTo(1185, 657);
    c.closePath();
    c.clip();
    c.drawImage(art.erased, 0, 0);
    c.restore();
    flame(c, 98, 208, 40, 13 * t, .21);
    for (let i = 0; i < 390; i++) {
      const portrait = i > 140;
      const f = (i * .618034) % 1;
      const life = (t - (portrait ? 5.05 + f * 2.96 : 1.3 + f * 2.24)) / (1.1 + i % 8 * .15);
      if (life < 0 || life > 1) continue;
      const x = (portrait ? 910 + 166 * sin(i * 8) : 461 - 185 * f) + life * (110 + 75 * sin(9 * life + i));
      const y = (portrait ? 412 - 484 * f : 490 + 9 * sin(i)) - life * (180 + i % 13 * 11);
      c.fillStyle = i % 7 ? '#160d09' : '#f5bb64';
      c.globalAlpha = sin(life * PI);
      c.beginPath();
      c.ellipse(x, y, 2 + i % 5, .9 + i % 2, i + 9 * life, 0, 2 * PI);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  const handbell = new Path2D('M147 68L160 65L180 9Q210 12 179 76L184 91Q202 103 185 117L201 140Q241 157 248 207C254 302 300 355 307 389C303 451 28 454 25 394C34 360 76 330 84 211Q83 163 136 133L144 118Q120 103 144 92Z');
  function silver(c, art, t) {
    // Wrist lift and follow-through, with the first strike at 56.3 seconds.
    const strike = t - 2.3;
    const lift = ease((t - .7) / 1.38) - ease((t - 2.09) / .29);
    const angle = strike < 0 ? -.27 * ease((t - .85) / 1.16) + .69 * ease((t - 2.01) / .29)
      : .42 * cos(7.8 * strike) * exp(-1.29 * strike);
    c.save();
    c.translate(0, -49 * lift);
    c.drawImage(art.hand, 0, 0, 1182, 657 + 53 * lift);
    c.translate(641, 189 + 15 * lift);
    c.rotate(angle);
    c.translate(-641, -189);
    piece(c, art.silver, handbell, 475, 140);
    glow(c, 723, 467, 152, 80, '#e7f9ff', .64 * exp(-Math.abs(strike) * 6));
    c.restore();
  }

  let lips;
  function awake(c, art, t) {
    c.drawImage(art.asleep, 0, 0);
    const gasp = ease((t - .22) / .31);
    c.globalAlpha = gasp;
    c.drawImage(art.awake, 0, 0);
    c.globalAlpha = 1;
    const blink = 1 - ease((t - .25) / .13) + ease((t - 1.71) / .08) - ease((t - 1.8) / .15);
    if (blink > 0) {
      // Reveal the eyes from the lower rim upwards, then blink once.
      for (const [x, y] of [[534, 183], [683, 173]]) {
        c.save();
        c.beginPath();
        c.ellipse(x, y - 24 + 28 * blink, 45, 19, -.07, 0, 2 * PI);
        c.clip();
        c.drawImage(art.asleep, 0, 0);
        c.restore();
      }
    }
    // Let the first gasp subside, then part the lips on “Liora” (60.64 s).
    lips ??= softPatch(art.asleep, 513, 218, 236, 154);
    c.globalAlpha = .84 * ease((t - .91) / .57)
      - .7 * ease((t - 1.64) / .23) + .28 * ease((t - 1.9) / .09)
      - .38 * ease((t - 2.01) / .16) + .7 * ease((t - 2.27) / .58);
    c.drawImage(lips, 513, 218);
    c.globalAlpha = 1;
    const breath = ease((t - .94) / 1.72);
    for (let j = 0; j < 5; j++) {
      glow(c, 634 + (12 * j + 13) * breath, 302 - (52 + j * 22) * breath,
        18 + 78 * breath, 9 + 49 * breath, '#d6e8f7', .096 * sin(PI * breath));
    }
  }

  const pane = new Path2D('M708 622L704 182Q707 64 834 -5H928Q1054 61 1060 175L1076 622Z');
  function reflection(c, art, t) {
    c.drawImage(art.window, 0, 0);
    c.save();
    c.clip(pane);
    c.drawImage(art.glass, 0, 0);
    // The reflection slips out of sync and is gone after the omen.
    c.globalAlpha = ease((t - .08) / 1.77) * (1 - ease((t - 3.7) / 3.45));
    const drift = 16 * (1 - ease(t / 3)) - 9 * ease((t - 3) / 4);
    c.drawImage(art.window, drift, 0);
    c.restore();
    c.save();
    c.clip(new Path2D('M490 314V130L579 0H615L662 75V599H618L550 422Z M725 595V126L799 20H963L1034 112V595Z'));
    for (let i = 0; i < 85; i++) {
      const speed = 24 + 41 * (sin(i * 43) + 1);
      const x = 494 + (i * 157) % 564;
      const y = (i * 77 + speed * t + 15 * sin(i + t * 3)) % 661;
      c.fillStyle = '#c2dbe639';
      c.fillRect(x, y - speed / 4, .9, speed / 4);
      c.fillStyle = '#ecf7ff87';
      c.fillRect(x, y, 1.3, 2.4);
    }
    c.restore();
    glow(c, 552, 269, 176, 72, '#ffe7c6', .23 * (1 - ease(t / 5)));
  }

  function nave(c, art, t) {
    c.drawImage(art.nave, 0, 0);
    const pull = ease((t - .69) / 2.3);
    for (let side of [-1, 1]) {
      for (let [offset, y, size] of [[118, 265, 13], [185, 366, 19], [225, 482, 24]]) {
        flame(c, 591 + side * offset, y, size, 13 * t + offset, -side * pull * .85);
      }
    }
    // Falling fire is drawn through the grate, towards the bronze bell.
    for (let i = 0; i < 100; i++) {
      const q = ((t * .6 + i * .618) % 1) ** 1.6;
      const x = 591 + (505 * cos(17 * i) + 78 * sin(i + t * 4)) * (1 - q);
      const y = 403 + (260 * sin(i * 13) - 130) * (1 - q);
      c.fillStyle = 'rgba(255,196,98,' + sin(q * PI) * .9 + ')';
      c.fillRect(x, y, 2, 5);
    }
    glow(c, 591, 401, 265, 162, '#ffbb54', .15 + .64 * pull);
  }

  const clapper = new Path2D('M110 31H143L144 142Q154 145 150 164C231 196 202 304 127 304C50 304 31 200 104 164Q97 152 109 142Z');
  function bronze(c, art, t) {
    c.drawImage(art.hollow, 0, 0);
    const swing = .09 * sin(2.5 * t) + .33 * ease(t / 1.78) - 1.25 * ease((t - 1.88) / 1.24);
    c.save();
    c.beginPath();
    c.ellipse(591, 454, 391, 151, 0, 0, 2 * PI);
    c.clip();
    c.translate(596, 237);
    c.rotate(swing);
    c.translate(-596, -237);
    piece(c, art.bronze, clapper, 470, 270);
    c.restore();
    glow(c, 571 - 223 * sin(swing), 534, 101, 26, '#ffb03c', .29);
  }

  const extra = {
    cradle: 'nursery', descent: 'stairs', ledger: 'erased', silver: 'hand',
    awake: 'asleep', window: 'glass', bronze: 'hollow', vareth: 'roofs'
  };
  const scenes = {
    ...IntroFlight, cradle, descent, spring, crypt, ledger, silver, awake, nave, bronze,
    window: (c, art, age, t) => reflection(c, art, t - 72),
    ring: (c, art, age) => IntroBook.ring(c, art.ring, age),
    omen: (c, art, age) => IntroBook.omen(c, art.omen, age)
  };

  function draw(c, art, name, age, t, low) {
    if (extra[name] && !art[extra[name]]) c.drawImage(art[name], 0, 0);
    else scenes[name](c, art, age, t);
    if (name === 'spring' || name === 'omen' || name === 'window') return;
    const snow = name === 'vareth', ash = name === 'avelorn';
    const count = snow ? 285 : ash ? 167 : 40;
    c.fillStyle = ['descent', 'nave', 'ledger', 'bronze', 'ring'].includes(name) ? '#ffd687' : '#e0edf3';
    for (let i = 0; i < (low ? count / 3 : count); i++) {
      const depth = .34 + (i % 17) / 11;
      const x = (i * 433 + t * depth * (snow ? 124 : 17) + 14 * sin(t + i)) % 1232;
      const y = (i * 113 + 6510 + t * depth * (snow ? 89 : ash ? 36 : -17)) % 697;
      c.globalAlpha = (.36 + .23 * sin(t * 1.8 + i)) * (ash ? ease(age / 4) : 1);
      c.beginPath();
      c.ellipse(x - 25, y - 20, depth * (snow ? 3.1 : ash ? 2.1 : 1.2), depth, snow ? .65 : i + t, 0, 2 * PI);
      c.fill();
    }
  }

  window.IntroMotion = { draw, layers: Object.values(extra) };
})();
