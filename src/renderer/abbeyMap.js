(function () {
  'use strict';

  const LOGICAL_W = 640;
  const LOGICAL_H = 440;
  const PIXEL_SCALE = 3;
  const BUF_W = LOGICAL_W * PIXEL_SCALE; // 1920
  const BUF_H = LOGICAL_H * PIXEL_SCALE; // 1320
  const PLAYER_RADIUS = 6;
  const INTERACT_RANGE = 34;

  const UI_FONT = "'Segoe UI', Tahoma, -apple-system, BlinkMacSystemFont, sans-serif";
  const OUTLINE_DARK = '#0b0d13';

  // =========================================================================
  // COLLISION & ROOM GEOMETRY (Pure functions — also testable in Node!)
  // =========================================================================
  function findRoomAt(rooms, x, y) {
    for (const r of Object.values(rooms)) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  function isPointInDoorway(rooms, x, y) {
    const pad = 7;
    for (const r of Object.values(rooms)) {
      const d = r.doors || {};
      if (d.north) {
        for (const [x1, x2] of d.north) {
          if (x >= x1 + 3 && x <= x2 - 3 && Math.abs(y - r.y) <= pad) return true;
        }
      }
      if (d.south) {
        for (const [x1, x2] of d.south) {
          if (x >= x1 + 3 && x <= x2 - 3 && Math.abs(y - (r.y + r.h)) <= pad) return true;
        }
      }
      if (d.west) {
        for (const [y1, y2] of d.west) {
          if (y >= y1 + 3 && y <= y2 - 3 && Math.abs(x - r.x) <= pad) return true;
        }
      }
      if (d.east) {
        for (const [y1, y2] of d.east) {
          if (y >= y1 + 3 && y <= y2 - 3 && Math.abs(x - (r.x + r.w)) <= pad) return true;
        }
      }
    }
    return false;
  }

  function canMoveTo(rooms, x, y) {
    if (x < 16 || x > LOGICAL_W - 16 || y < 20 || y > LOGICAL_H - 16) return false;
    if (isPointInDoorway(rooms, x, y)) return true;

    const r = findRoomAt(rooms, x, y);
    if (!r) return false;

    const wallPad = PLAYER_RADIUS + 2;
    const wallTopPad = 14; // 2.5D north wall height
    if (x < r.x + wallPad || x > r.x + r.w - wallPad) return false;
    if (y < r.y + wallTopPad || y > r.y + r.h - wallPad) return false;
    return true;
  }

  function findNearestTarget(chapterData, px, py) {
    let best = null;
    let bestDist = INTERACT_RANGE;

    for (const npc of chapterData.npcs) {
      const dist = Math.hypot(npc.x - px, npc.y - py);
      if (dist < bestDist) {
        bestDist = dist;
        best = { type: 'npc', target: npc, dist };
      }
    }
    for (const obj of chapterData.interactables) {
      const dist = Math.hypot(obj.x - px, obj.y - py);
      if (dist < bestDist) {
        bestDist = dist;
        best = { type: 'object', target: obj, dist };
      }
    }
    return best;
  }

  // =========================================================================
  // DETERMINISTIC PIXEL-ART HELPERS (3x Supersampled Buffer = 1920x1320)
  // =========================================================================
  function L(v) {
    return Math.round(v * PIXEL_SCALE);
  }

  function ihash(x, y) {
    let n = (x * 374761393 + y * 668265263) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function fillPx(c, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    c.fillStyle = col;
    c.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function outlinedBox(c, x, y, w, h, fillCol, hiCol, shCol, outCol) {
    const ox = x | 0, oy = y | 0, ow = w | 0, oh = h | 0;
    fillPx(c, ox, oy, ow, oh, outCol || OUTLINE_DARK);
    if (ow > 2 && oh > 2) {
      fillPx(c, ox + 1, oy + 1, ow - 2, oh - 2, fillCol);
      if (hiCol) {
        fillPx(c, ox + 1, oy + 1, ow - 2, 1, hiCol);
        fillPx(c, ox + 1, oy + 1, 1, oh - 2, hiCol);
      }
      if (shCol) {
        fillPx(c, ox + 1, oy + oh - 2, ow - 2, 1, shCol);
        fillPx(c, ox + ow - 2, oy + 1, 1, oh - 2, shCol);
      }
    }
  }

  function roundPill(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // =========================================================================
  // HD-2D WEBGL DYNAMIC LIGHTING, VOLUMETRIC SHAFTS & FILMIC POST-PROCESS
  // =========================================================================
  const MAP_VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const MAP_FRAG_SRC = `
    precision highp float;
    varying vec2 v_uv;
    uniform sampler2D u_worldTex;
    uniform vec2 u_screenSize;
    uniform vec2 u_worldSize;
    uniform vec2 u_texelSize;
    uniform vec2 u_camCenter;
    uniform float u_scale;
    uniform float u_time;
    uniform vec3 u_ambient;
    uniform float u_bellFactor;
    uniform int u_lightCount;
    uniform vec4 u_lightsPosRad[16];
    uniform vec4 u_lightsColInt[16];

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    vec3 acesFilm(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    float beamMask(vec2 wp, vec2 origin, vec2 dir, float halfW, float maxLen) {
      vec2 rel = wp - origin;
      float along = dot(rel, dir);
      if (along < 0.0 || along > maxLen) return 0.0;
      vec2 perp = vec2(-dir.y, dir.x);
      float across = abs(dot(rel, perp));
      float spread = halfW + along * 0.16;
      float edge = smoothstep(spread, spread * 0.25, across);
      float fade = smoothstep(0.0, 8.0, along) * (1.0 - smoothstep(maxLen * 0.45, maxLen, along));
      float dust = 0.82 + 0.18 * sin(along * 0.22 - u_time * 1.1 + across * 0.35);
      return edge * fade * dust;
    }

    void main() {
      vec2 screenPx = vec2(v_uv.x * u_screenSize.x, (1.0 - v_uv.y) * u_screenSize.y);
      vec2 worldPx = (screenPx - u_screenSize * 0.5) / max(u_scale, 0.001) + u_camCenter;
      vec2 texUv = worldPx / u_worldSize;

      if (texUv.x < 0.0 || texUv.x > 1.0 || texUv.y < 0.0 || texUv.y > 1.0) {
        float extVig = smoothstep(1.2, 0.1, length(v_uv - 0.5));
        gl_FragColor = vec4(vec3(0.028, 0.034, 0.048) * extVig, 1.0);
        return;
      }

      vec3 base = texture2D(u_worldTex, texUv).rgb;

      // Micro-relief normal approximation from supersampled pixel edges + soft warm bloom tap
      vec3 cR = texture2D(u_worldTex, clamp(texUv + vec2(u_texelSize.x, 0.0), 0.0, 1.0)).rgb;
      vec3 cL = texture2D(u_worldTex, clamp(texUv - vec2(u_texelSize.x, 0.0), 0.0, 1.0)).rgb;
      vec3 cD = texture2D(u_worldTex, clamp(texUv + vec2(0.0, u_texelSize.y), 0.0, 1.0)).rgb;
      vec3 cU = texture2D(u_worldTex, clamp(texUv - vec2(0.0, u_texelSize.y), 0.0, 1.0)).rgb;

      vec2 grad = vec2(luma(cL) - luma(cR), luma(cU) - luma(cD));
      vec3 nrm = normalize(vec3(grad * 1.65, 1.0));

      // Soft 5-tap highlight bloom around bright candle flames & embers
      vec3 b1 = texture2D(u_worldTex, clamp(texUv + u_texelSize * vec2(3.0, 3.0), 0.0, 1.0)).rgb;
      vec3 b2 = texture2D(u_worldTex, clamp(texUv + u_texelSize * vec2(-3.0, 3.0), 0.0, 1.0)).rgb;
      vec3 b3 = texture2D(u_worldTex, clamp(texUv + u_texelSize * vec2(3.0, -3.0), 0.0, 1.0)).rgb;
      vec3 b4 = texture2D(u_worldTex, clamp(texUv + u_texelSize * vec2(-3.0, -3.0), 0.0, 1.0)).rgb;
      vec3 glowAvg = (base + b1 + b2 + b3 + b4) * 0.2;
      float glowMask = smoothstep(0.58, 0.92, luma(glowAvg));
      vec3 warmBloom = glowAvg * glowMask * 0.36;

      // Ambient occlusion boost in dark crevices
      float baseLum = luma(base);
      float aoTint = mix(0.84, 1.04, smoothstep(0.04, 0.28, baseLum));
      vec3 lightSum = u_ambient * aoTint;
      vec3 specGlow = vec3(0.0);

      for (int i = 0; i < 16; i++) {
        if (i >= u_lightCount) break;
        vec4 pr = u_lightsPosRad[i];
        vec4 ci = u_lightsColInt[i];
        vec2 toLight = pr.xy - worldPx;
        float d = length(toLight);
        float normD = clamp(1.0 - d / max(pr.z, 1.0), 0.0, 1.0);
        // Smooth inverse-quadratic HD-2D falloff with soft core
        float att = normD * normD * (0.65 + 0.35 * normD);
        vec3 lDir = normalize(vec3(toLight, 26.0));
        float bump = clamp(dot(nrm, lDir), 0.45, 1.28);
        lightSum += ci.rgb * (ci.a * att * bump);
        specGlow += ci.rgb * (ci.a * pow(normD, 5.0) * 0.075);
      }

      // Volumetric Gothic window moonbeam shafts (Cell window, Chapel stained glass, Nave clerestory)
      vec2 rayDirW = normalize(vec2(0.84, 0.54));
      vec2 rayDirE = normalize(vec2(-0.84, 0.54));
      float rays = 0.0;
      rays += beamMask(worldPx, vec2(32.0, 194.0), rayDirW, 8.0, 62.0) * 0.95;
      rays += beamMask(worldPx, vec2(608.0, 238.0), rayDirE, 10.0, 78.0) * 1.05;
      rays += beamMask(worldPx, vec2(608.0, 286.0), rayDirE, 9.0, 70.0) * 0.85;
      rays += beamMask(worldPx, vec2(464.0, 212.0), normalize(vec2(0.35, 0.94)), 8.0, 56.0) * 0.65;
      rays += beamMask(worldPx, vec2(514.0, 212.0), normalize(vec2(0.35, 0.94)), 8.0, 56.0) * 0.65;

      vec3 rayCol = mix(vec3(0.56, 0.66, 0.86), vec3(0.48, 0.54, 0.78), u_bellFactor);
      vec3 col = base * lightSum + specGlow + warmBloom + rayCol * (rays * 0.095);

      // Post-Bell 1 uncanny silver-crimson dread grading
      vec3 dreadCol = col * vec3(0.84, 0.90, 1.06) + vec3(0.022, 0.006, 0.013);
      col = mix(col, dreadCol, u_bellFactor * 0.48);

      // ACES filmic contrast curve (lifted slightly so dark pixel linework stays legible)
      col = acesFilm(col * 1.18);

      // Cinematic HD-2D vignette
      float vig = smoothstep(1.26, 0.28, length((v_uv - 0.5) * vec2(1.12, 1.24)));
      col *= mix(0.44, 1.04, vig);

      float grain = (hash(screenPx + fract(u_time) * 60.0) - 0.5) * 0.014;
      gl_FragColor = vec4(clamp(col + grain, 0.0, 1.0), 1.0);
    }
  `;

  // =========================================================================
  // 2.5D HD-2D CUTAWAY PIXEL-ART ABBEY RENDERER
  // =========================================================================
  class AbbeyRenderer {
    constructor(canvasEl, chapterData) {
      this.canvas = canvasEl;
      this.ctx = canvasEl.getContext('2d');
      this.data = chapterData;
      this.lowGraphics = false;
      this.reduceFlashing = false;
      this.zoom = 1.65;

      this.cam = { x: chapterData.start.x, y: chapterData.start.y };
      this.shakeUntilMs = 0;
      this.shakeAmp = 0;

      // 3x Supersampled static abbey architecture + dynamic world buffer (1920 x 1320)
      this.staticCanvas = document.createElement('canvas');
      this.staticCanvas.width = BUF_W;
      this.staticCanvas.height = BUF_H;
      this.staticCtx = this.staticCanvas.getContext('2d');
      this.staticCtx.imageSmoothingEnabled = false;

      this.worldCanvas = document.createElement('canvas');
      this.worldCanvas.width = BUF_W;
      this.worldCanvas.height = BUF_H;
      this.worldCtx = this.worldCanvas.getContext('2d');
      this.worldCtx.imageSmoothingEnabled = false;

      this.glState = null;
      this.ashMotes = this._createAshMotes(72);

      this._buildStaticAbbey();
      this.resize();
    }

    _createAshMotes(count) {
      const motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          x: (i * 97.3) % LOGICAL_W,
          y: (i * 61.7) % LOGICAL_H,
          vx: -2.0 - (i % 4) * 0.65,
          vy: 4.2 + (i % 5) * 1.05,
          size: i % 5 === 0 ? 3 : (i % 2 === 0 ? 2 : 1),
          alpha: 0.20 + (i % 4) * 0.09,
          ember: i % 11 === 0
        });
      }
      return motes;
    }

    triggerBellShake(durationMs = 1800) {
      if (this.reduceFlashing) return;
      this.shakeUntilMs = performance.now() + durationMs;
      this.shakeAmp = 3.2;
    }

    setOptions(opts = {}) {
      if (opts.lowGraphics !== undefined) this.lowGraphics = Boolean(opts.lowGraphics);
      if (opts.reduceFlashing !== undefined) this.reduceFlashing = Boolean(opts.reduceFlashing);
      if (opts.zoom !== undefined) this.zoom = Math.max(1.05, Math.min(2.4, Number(opts.zoom)));
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = this.lowGraphics ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(640, Math.round((rect.width || window.innerWidth) * dpr));
      const h = Math.max(400, Math.round((rect.height || window.innerHeight) * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.dpr = dpr;
      this.ctx.imageSmoothingEnabled = false;
    }

    _ensureWebGL() {
      if (this.lowGraphics) return null;
      if (this.glState && this.glState.canvas.width === this.canvas.width && this.glState.canvas.height === this.canvas.height) {
        return this.glState;
      }
      const glCanvas = document.createElement('canvas');
      glCanvas.width = this.canvas.width;
      glCanvas.height = this.canvas.height;
      const gl = glCanvas.getContext('webgl', { alpha: false, antialias: false });
      if (!gl) return null;

      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      };
      const vs = compile(gl.VERTEX_SHADER, MAP_VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, MAP_FRAG_SRC);
      if (!vs || !fs) return null;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      this.glState = {
        canvas: glCanvas,
        gl,
        program: prog,
        tex,
        u: {
          worldTex: gl.getUniformLocation(prog, 'u_worldTex'),
          screenSize: gl.getUniformLocation(prog, 'u_screenSize'),
          worldSize: gl.getUniformLocation(prog, 'u_worldSize'),
          texelSize: gl.getUniformLocation(prog, 'u_texelSize'),
          camCenter: gl.getUniformLocation(prog, 'u_camCenter'),
          scale: gl.getUniformLocation(prog, 'u_scale'),
          time: gl.getUniformLocation(prog, 'u_time'),
          ambient: gl.getUniformLocation(prog, 'u_ambient'),
          bellFactor: gl.getUniformLocation(prog, 'u_bellFactor'),
          lightCount: gl.getUniformLocation(prog, 'u_lightCount'),
          lightsPosRad: gl.getUniformLocation(prog, 'u_lightsPosRad'),
          lightsColInt: gl.getUniformLocation(prog, 'u_lightsColInt')
        }
      };
      return this.glState;
    }

    // =======================================================================
    // MASTER STATIC ABBEY BUILDER (Sword of Convallaria 2.5D Cutaway Style)
    // =======================================================================
    _buildStaticAbbey() {
      const c = this.staticCtx;

      // 1. Exterior gray ash forest, cloister ruins, gravestones & mist
      this._drawExteriorGrounds(c);

      // 2. Solid exterior abbey foundation drop-shadow + inter-room cutaway masonry wedges
      this._drawAbbeyFoundationAndWedges(c);

      // 3. Rich handcrafted room floors
      for (const r of Object.values(this.data.rooms)) {
        this._drawRoomFloor(c, r);
      }

      // 4. 2.5D North Wall elevations (half-timber & Gothic ashlar + dark oak wainscot)
      for (const r of Object.values(this.data.rooms)) {
        this._drawNorthWallElevation(c, r);
      }

      // 5. Cutaway wall cross-section tops, side/south walls & corner timber/stone pilasters
      for (const r of Object.values(this.data.rooms)) {
        this._drawCutawayPerimeterAndPillars(c, r);
      }

      // 6. Arched Gothic doorways, stone threshold steps & cutaway jamb pillars
      for (const r of Object.values(this.data.rooms)) {
        this._drawRoomDoorways(c, r);
      }

      // 7. Ambient occlusion (AO) drop shadows inside every room
      for (const r of Object.values(this.data.rooms)) {
        this._drawRoomAmbientOcclusion(c, r);
      }

      // 8. All 16 bespoke 2.5D furniture pieces, Nave colonnade pillars & Gothic decor
      this._drawAbbeyFurniture(c);
    }

    _isExteriorLogical(lx, ly) {
      for (const r of Object.values(this.data.rooms)) {
        if (lx >= r.x - 4 && lx <= r.x + r.w + 4 && ly >= r.y - 4 && ly <= r.y + r.h + 6) {
          return false;
        }
      }
      return true;
    }

    _drawExteriorGrounds(c) {
      // Base slate-ash forest night terrain
      fillPx(c, 0, 0, BUF_W, BUF_H, '#0d1018');

      // Textured ash drifts, dead moss & forest floor patches
      for (let gy = 0; gy < BUF_H; gy += 6) {
        for (let gx = 0; gx < BUF_W; gx += 6) {
          const h = ihash(gx, gy);
          if (h > 0.68) {
            fillPx(c, gx, gy, 6, 6, h > 0.88 ? '#181e2b' : '#121622');
          } else if (h < 0.14) {
            fillPx(c, gx, gy, 6, 6, '#090c12');
          }
          if (h > 0.94) {
            fillPx(c, gx + 1, gy + 2, 3, 2, '#272f40'); // Pale ash drift speckle
          }
        }
      }

      // South Abbey Forecourt paved stone road (outside Nave Sealed Gate x:278..362, y:374..440)
      const fx = L(278), fy = L(374), fw = L(84), fh = L(66);
      fillPx(c, fx, fy, fw, fh, '#171b25');
      for (let sy = fy; sy < fy + fh; sy += 14) {
        const shift = ((sy / 14) | 0) % 2 === 0 ? 0 : 10;
        for (let sx = fx; sx < fx + fw - 8; sx += 20) {
          const tx = sx + shift;
          if (tx + 18 > fx + fw) continue;
          const v = ihash(tx, sy);
          outlinedBox(c, tx, sy, 19, 13, v > 0.5 ? '#232836' : '#1e2330', '#2f3647', '#131620', '#0e1118');
          if (v > 0.72) fillPx(c, tx + 3, sy + 2, 8, 2, '#3d475c'); // Frost/ash crust near gate
        }
      }
      // Ruined courtyard stone balustrades flanking forecourt
      outlinedBox(c, L(270), L(376), 18, L(60), '#2d3240', '#444b5e', '#1a1d26', OUTLINE_DARK);
      outlinedBox(c, L(364), L(376), 18, L(60), '#2d3240', '#444b5e', '#1a1d26', OUTLINE_DARK);
      // Ruined stone bollards
      outlinedBox(c, L(269), L(386), 22, 20, '#3b4152', '#555d73', '#202430', OUTLINE_DARK);
      outlinedBox(c, L(363), L(386), 22, 20, '#3b4152', '#555d73', '#202430', OUTLINE_DARK);
      outlinedBox(c, L(269), L(416), 22, 20, '#3b4152', '#555d73', '#202430', OUTLINE_DARK);
      outlinedBox(c, L(363), L(416), 22, 20, '#3b4152', '#555d73', '#202430', OUTLINE_DARK);

      // North Cloister Courtyard pocket (above Nave x:226..414, y:6..54)
      outlinedBox(c, L(228), L(8), L(184), L(46), '#141822', '#232938', '#0c0e15', '#0a0c12');
      // Cloister gravel paths & central weathered stone cross monument
      fillPx(c, L(312), L(12), L(16), L(40), '#1d2230');
      fillPx(c, L(240), L(26), L(160), L(12), '#1d2230');
      this._drawCourtyardCross(c, L(320), L(28));

      // Ruined stone perimeter fence & Gothic gravestones around abbey grounds
      const graves = [
        [248, 22], [264, 38], [374, 20], [392, 38],
        [44, 412], [68, 420], [116, 414], [190, 416],
        [456, 414], [486, 422], [548, 412], [576, 420]
      ];
      for (const [gx, gy] of graves) {
        this._drawGravestone(c, L(gx), L(gy), ihash(gx, gy) > 0.5);
      }

      // Wrought-iron graveyard fence segments along south & north borders
      this._drawIronFence(c, L(32), L(404), L(196));
      this._drawIronFence(c, L(426), L(404), L(180));
      this._drawIronFence(c, L(236), L(8), L(168));

      // Layered 2.5D Dead Ash-Frosted Pine Trees around exterior perimeter
      const treeCoords = [
        [12, 26], [14, 72], [11, 124], [13, 174], [10, 226], [14, 278], [11, 330], [14, 382], [16, 426],
        [44, 18], [92, 16], [144, 18], [196, 16],
        [242, 18], [288, 18], [354, 18], [398, 18],
        [446, 16], [498, 18], [552, 16], [602, 18],
        [626, 36], [628, 86], [625, 138], [628, 190], [626, 244], [628, 298], [625, 352], [627, 404],
        [88, 428], [154, 428], [228, 424], [412, 424], [516, 428], [598, 428]
      ];
      treeCoords.sort((a, b) => a[1] - b[1]);
      for (const [tx, ty] of treeCoords) {
        if (this._isExteriorLogical(tx, ty)) {
          this._drawAshPineTree(c, L(tx), L(ty), 0.88 + ihash(tx, ty) * 0.32);
        }
      }

      // Soft drifting exterior ground mist bands
      c.fillStyle = 'rgba(148, 163, 184, 0.05)';
      for (let i = 0; i < 18; i++) {
        const mx = ((i * 173) % (BUF_W - 240));
        const my = ((i * 97) % (BUF_H - 40));
        const lx = mx / PIXEL_SCALE, ly = my / PIXEL_SCALE;
        if (this._isExteriorLogical(lx + 30, ly + 4)) {
          c.fillRect(mx, my, 180 + (i % 4) * 45, 10 + (i % 3) * 4);
          c.fillRect(mx + 24, my - 4, 120, 6);
        }
      }
    }

    _drawCourtyardCross(c, cx, cy) {
      fillPx(c, cx - 14, cy + 12, 28, 8, 'rgba(0,0,0,0.45)');
      outlinedBox(c, cx - 11, cy + 6, 22, 10, '#323847', '#4a5266', '#1d212b', OUTLINE_DARK);
      outlinedBox(c, cx - 7, cy + 1, 14, 7, '#3c4354', '#565f75', '#232733', OUTLINE_DARK);
      outlinedBox(c, cx - 3, cy - 20, 6, 23, '#444c5e', '#636e87', '#262b38', OUTLINE_DARK);
      outlinedBox(c, cx - 10, cy - 13, 20, 6, '#444c5e', '#636e87', '#262b38', OUTLINE_DARK);
      fillPx(c, cx - 9, cy - 13, 18, 2, '#7d8ba3'); // Ash snow cap
    }

    _drawGravestone(c, x, y, tall) {
      const h = tall ? 22 : 16;
      const w = tall ? 13 : 11;
      fillPx(c, x - 2, y + 2, w + 6, 5, 'rgba(5, 7, 12, 0.5)');
      outlinedBox(c, x - (w >> 1), y - h, w, h + 4, '#303645', '#495266', '#1c202b', OUTLINE_DARK);
      fillPx(c, x - (w >> 1) + 2, y - h - 2, w - 4, 3, '#495266');
      fillPx(c, x - (w >> 1) + 2, y - h - 2, w - 4, 1, '#7c889e'); // Ash on top
      fillPx(c, x - 2, y - h + 6, 5, 1, '#1c202b');
      fillPx(c, x - 2, y - h + 9, 4, 1, '#1c202b');
    }

    _drawIronFence(c, x, y, w) {
      fillPx(c, x, y + 4, w, 2, '#1c202b');
      fillPx(c, x, y + 10, w, 2, '#141720');
      for (let px = x; px <= x + w; px += 9) {
        fillPx(c, px, y, 2, 14, '#11141c');
        fillPx(c, px, y - 1, 2, 2, '#3a4254');
      }
    }

    _drawAshPineTree(c, cx, cy, scale) {
      const s = scale;
      const tw = Math.round(8 * s);
      const th = Math.round(18 * s);
      // Ground shadow
      fillPx(c, cx - Math.round(18 * s), cy - 2, Math.round(36 * s), Math.round(9 * s), 'rgba(5, 7, 11, 0.52)');
      // Gnarled dead trunk
      outlinedBox(c, cx - (tw >> 1), cy - th, tw, th + 3, '#231e24', '#362f38', '#141116', OUTLINE_DARK);

      // 4 layered tiers of ash-laden dead pine boughs
      const tiers = [
        { yOff: 12, w: 34, h: 12 },
        { yOff: 21, w: 28, h: 11 },
        { yOff: 29, w: 20, h: 10 },
        { yOff: 36, w: 12, h: 9 }
      ];
      for (const t of tiers) {
        const bw = Math.round(t.w * s);
        const bh = Math.round(t.h * s);
        const by = cy - Math.round(t.yOff * s) - bh;
        const bx = cx - (bw >> 1);
        fillPx(c, bx - 1, by, bw + 2, bh + 1, OUTLINE_DARK);
        fillPx(c, bx, by + 1, bw, bh - 1, '#212734');
        fillPx(c, bx + 2, by, bw - 4, Math.max(2, bh >> 1), '#333c4f');
        // Pale gray ash-snow accumulation along upper boughs
        fillPx(c, bx + 3, by, bw - 6, 3, '#535f78');
        fillPx(c, bx + 5, by, Math.max(2, bw - 12), 1, '#75839e');
      }
    }

    _drawAbbeyFoundationAndWedges(c) {
      // Drop shadow beneath entire abbey building footprint
      c.fillStyle = 'rgba(4, 5, 9, 0.68)';
      for (const r of Object.values(this.data.rooms)) {
        c.fillRect(L(r.x) - 10, L(r.y) - 6, L(r.w) + 24, L(r.h) + 22);
      }

      // Solid cutaway structural wall mass inside inter-room architectural wedges:
      // 1) Between INFIRMARY (y2=158) and CELL (y1=170) at x:28..152
      // 2) Between CELL (y2=272) and ROOM_IV (y1=288) at x:28..152
      // 3) Between LIBRARY (y2=192) and CHAPEL (y1=208) at x:420..612
      const wedges = [
        [28, 156, 124, 16],
        [28, 270, 124, 20],
        [420, 190, 192, 20]
      ];
      for (const [wx, wy, ww, wh] of wedges) {
        const bx = L(wx), by = L(wy), bw = L(ww), bh = L(wh);
        outlinedBox(c, bx, by, bw, bh, '#231e21', '#4a3f3c', '#151215', OUTLINE_DARK);
        // Diagonal cutaway masonry hatching texture inside thick partition walls
        for (let hx = bx + 6; hx < bx + bw - 8; hx += 12) {
          fillPx(c, hx, by + 4, 6, bh - 8, '#2d2629');
          fillPx(c, hx + 2, by + 6, 3, 3, '#3b3235');
        }
      }
    }

    // =======================================================================
    // HANDCRAFTED 2.5D ROOM FLOORS
    // =======================================================================
    _drawRoomFloor(c, r) {
      const rx = L(r.x);
      const ry = L(r.y + 13); // Start just behind North Wall base
      const rw = L(r.w);
      const rh = L(r.h - 13);

      if (r.floorStyle === 'abbey_marble') {
        this._drawMarbleFloor(c, rx, ry, rw, rh);
        this._drawNaveRunnerCarpet(c, r);
      } else if (r.floorStyle.startsWith('wood')) {
        this._drawWoodPlankFloor(c, rx, ry, rw, rh, r.floorStyle);
        if (r.id === 'LIBRARY') this._drawLibraryCarpet(c, r);
        if (r.id === 'CELL') this._drawCellRug(c);
      } else {
        this._drawFlagstoneFloor(c, rx, ry, rw, rh, r.floorStyle);
        if (r.id === 'WEST_HALL') this._drawWestHallRunner(c, r);
        if (r.id === 'INFIRMARY') this._drawInfirmaryMat(c);
        if (r.id === 'CHAPEL') this._drawChapelDaisAndRunner(c, r);
      }
    }

    _drawWoodPlankFloor(c, rx, ry, rw, rh, style) {
      const themes = {
        wood_worn: { base: '#342723', alt: '#2e221f', hi: '#42322d', seam: '#171110', grain: '#261c19' },
        wood_cold: { base: '#252834', alt: '#20232e', hi: '#303444', seam: '#12141c', grain: '#1a1d26' },
        wood_archive: { base: '#382521', alt: '#301f1c', hi: '#47302b', seam: '#180f0e', grain: '#261816' }
      };
      const t = themes[style] || themes.wood_worn;
      fillPx(c, rx, ry, rw, rh, t.base);

      const plankH = 10;
      for (let py = ry; py < ry + rh; py += plankH) {
        const row = ((py - ry) / plankH) | 0;
        const h = Math.min(plankH, ry + rh - py);
        const shift = (row * 23) % 46;

        for (let px = rx - shift; px < rx + rw; px += 46) {
          const sx = Math.max(rx, px);
          const ex = Math.min(rx + rw, px + 46);
          if (ex <= sx) continue;
          const v = ihash(px, py);
          fillPx(c, sx, py, ex - sx, h, v > 0.48 ? t.base : t.alt);
          fillPx(c, sx, py + 1, ex - sx, 1, t.hi);

          // Subtle horizontal woodgrain lines
          if (h > 5) {
            fillPx(c, sx + 4, py + 4, Math.max(2, (ex - sx) - 10), 1, t.grain);
            if (v > 0.65 && h > 7) fillPx(c, sx + 8, py + 7, Math.max(2, (ex - sx) - 18), 1, t.grain);
          }

          // Vertical plank seam + iron nails
          if (px > rx && px < rx + rw - 3) {
            fillPx(c, px, py, 1, h, t.seam);
            fillPx(c, px + 1, py, 1, h, t.hi);
            if (h >= 7) {
              fillPx(c, px - 3, py + 2, 2, 2, t.seam);
              fillPx(c, px - 3, py + 6, 2, 2, t.seam);
              fillPx(c, px + 2, py + 2, 1, 1, '#58525c');
            }
          }
        }
        fillPx(c, rx, py, rw, 1, t.seam);
      }
    }

    _drawFlagstoneFloor(c, rx, ry, rw, rh, style) {
      const themes = {
        stone_cracked: { a: '#292d38', b: '#232731', c: '#2f3442', hi: '#393f4f', mortar: '#14171f', accent: '#363c4a' },
        stone_herb: { a: '#2b3037', b: '#252a30', c: '#30373e', hi: '#3c444d', mortar: '#15191e', accent: '#35403d' },
        stone_chapel: { a: '#232734', b: '#1e212d', c: '#292e3d', hi: '#343a4d', mortar: '#12141c', accent: '#2f3447' }
      };
      const t = themes[style] || themes.stone_cracked;
      fillPx(c, rx, ry, rw, rh, t.mortar);

      const th = 15, tw = 22;
      for (let py = ry; py < ry + rh; py += th) {
        const row = ((py - ry) / th) | 0;
        const shift = (row % 2) * 11;
        const ch = Math.min(th - 1, ry + rh - py - 1);
        if (ch <= 1) continue;

        for (let px = rx - shift; px < rx + rw; px += tw) {
          const sx = Math.max(rx, px);
          const ex = Math.min(rx + rw, px + tw - 1);
          const cw = ex - sx;
          if (cw <= 2) continue;

          const v = ihash(px, py);
          const col = v > 0.66 ? t.c : (v > 0.33 ? t.a : t.b);
          fillPx(c, sx, py + 1, cw, ch, col);
          fillPx(c, sx, py + 1, cw, 1, t.hi);
          fillPx(c, sx, py + 1, 1, ch, t.hi);

          // Herb dust or stone cracks
          if (v > 0.84 && cw > 10 && ch > 8) {
            fillPx(c, sx + 4, py + 5, 4, 1, t.mortar);
            fillPx(c, sx + 7, py + 6, 3, 1, t.mortar);
            fillPx(c, sx + 9, py + 7, 2, 2, t.mortar);
          } else if (v < 0.14 && cw > 8) {
            fillPx(c, sx + 2, py + ch - 2, 5, 2, t.accent);
          }
        }
      }
    }

    _drawMarbleFloor(c, rx, ry, rw, rh) {
      fillPx(c, rx, ry, rw, rh, '#151821');
      const tile = 18; // 6x6 logical units crisp abbey marble tiles
      for (let py = ry; py < ry + rh; py += tile) {
        const ch = Math.min(tile - 1, ry + rh - py - 1);
        if (ch <= 1) continue;
        const row = ((py - ry) / tile) | 0;
        for (let px = rx; px < rx + rw; px += tile) {
          const cw = Math.min(tile - 1, rx + rw - px - 1);
          if (cw <= 1) continue;
          const colIdx = ((px - rx) / tile) | 0;
          const isLight = (row + colIdx) % 2 === 0;
          const v = ihash(px, py);

          if (isLight) {
            fillPx(c, px, py + 1, cw, ch, v > 0.5 ? '#323646' : '#2e3241');
            fillPx(c, px, py + 1, cw, 1, '#43485c');
            fillPx(c, px, py + 1, 1, ch, '#3e4356');
            // Subtle diagonal marble veining
            if (v > 0.6 && cw > 10) {
              fillPx(c, px + 4, py + 5, 5, 1, '#3e4357');
              fillPx(c, px + 8, py + 6, 4, 1, '#3e4357');
            }
          } else {
            fillPx(c, px, py + 1, cw, ch, v > 0.5 ? '#20232e' : '#1d202a');
            fillPx(c, px, py + 1, cw, 1, '#2b2f3d');
            if (v < 0.35 && cw > 10) {
              fillPx(c, px + 3, py + 7, 6, 1, '#282c3a');
            }
          }
        }
      }
    }

    _drawNaveRunnerCarpet(c, r) {
      const cx = L(r.x + 74); // logical x = 294..346 (width 52)
      const cy = L(r.y + 18);
      const cw = L(52);
      const ch = L(r.h - 28);

      // Carpet drop-edge & gold fringe
      fillPx(c, cx - 2, cy, cw + 4, ch, '#180c11');
      fillPx(c, cx, cy, cw, ch, '#4d1522');
      // Double antique-gold woven borders
      fillPx(c, cx + 3, cy + 3, cw - 6, ch - 6, '#ad8440');
      fillPx(c, cx + 5, cy + 5, cw - 10, ch - 10, '#3d101b');
      fillPx(c, cx + 8, cy + 8, cw - 16, ch - 16, '#691d2e');
      fillPx(c, cx + 10, cy + 10, 2, ch - 20, '#8f6932');
      fillPx(c, cx + cw - 12, cy + 10, 2, ch - 20, '#8f6932');

      // Repeating Gothic gold diamond medallions down the Nave carpet
      for (let my = cy + 22; my < cy + ch - 24; my += 28) {
        const mx = cx + (cw >> 1);
        fillPx(c, mx - 6, my - 2, 12, 4, '#87293d');
        fillPx(c, mx - 3, my - 5, 6, 10, '#87293d');
        fillPx(c, mx - 4, my - 1, 8, 2, '#c79b50');
        fillPx(c, mx - 1, my - 4, 2, 8, '#c79b50');
      }
      // Top & bottom gold carpet tassels
      for (let tx = cx + 2; tx < cx + cw - 2; tx += 4) {
        fillPx(c, tx, cy - 3, 2, 3, '#9e793c');
        fillPx(c, tx, cy + ch, 2, 3, '#9e793c');
      }
    }

    _drawLibraryCarpet(c, r) {
      const cx = L(440), cy = L(88), cw = L(150), ch = L(88);
      outlinedBox(c, cx, cy, cw, ch, '#4a1824', '#8f6b38', '#2b0d15', '#1a0a0f');
      fillPx(c, cx + 4, cy + 4, cw - 8, ch - 8, '#9e773e');
      fillPx(c, cx + 6, cy + 6, cw - 12, ch - 12, '#5c1e2c');
      // Corner gold flourishes
      fillPx(c, cx + 9, cy + 9, 8, 2, '#c49952');
      fillPx(c, cx + 9, cy + 9, 2, 8, '#c49952');
      fillPx(c, cx + cw - 17, cy + 9, 8, 2, '#c49952');
      fillPx(c, cx + cw - 11, cy + 9, 2, 8, '#c49952');
    }

    _drawCellRug(c) {
      const rx = L(74), ry = L(214), rw = L(38), rh = L(32);
      outlinedBox(c, rx, ry, rw, rh, '#3f353b', '#574952', '#262024', '#171316');
      fillPx(c, rx + 4, ry + 4, rw - 8, rh - 8, '#5c2c35');
      fillPx(c, rx + 7, ry + 7, rw - 14, rh - 14, '#473a40');
    }

    _drawWestHallRunner(c, r) {
      const rx = L(174), ry = L(r.y + 16), rw = L(24), rh = L(r.h - 24);
      fillPx(c, rx - 1, ry, rw + 2, rh, '#160d12');
      fillPx(c, rx, ry, rw, rh, '#4a1a26');
      fillPx(c, rx + 3, ry, 2, rh, '#8c6936');
      fillPx(c, rx + rw - 5, ry, 2, rh, '#8c6936');
      // Worn tattered patches along the runner
      for (let py = ry + 30; py < ry + rh - 20; py += 58) {
        fillPx(c, rx + 7, py, 10, 5, '#38141d');
      }
    }

    _drawInfirmaryMat(c) {
      const mx = L(86), my = L(80), mw = L(44), mh = L(30);
      outlinedBox(c, mx, my, mw, mh, '#473e35', '#5e5347', '#2e2822', '#1a1714');
      for (let y = my + 4; y < my + mh - 3; y += 3) {
        fillPx(c, mx + 3, y, mw - 6, 1, '#574c41');
      }
    }

    _drawChapelDaisAndRunner(c, r) {
      // Processional burgundy aisle runner from West Nave doorway to Sanctuary Dais
      const ax = L(r.x + 4), ay = L(239), aw = L(106), ah = L(20);
      fillPx(c, ax, ay, aw, ah, '#4f1724');
      fillPx(c, ax, ay + 2, aw, 2, '#9e773e');
      fillPx(c, ax, ay + ah - 4, aw, 2, '#9e773e');

      // 3-Step Raised Stone Sanctuary Dais on East side of Chapel (x:526..608, y:221..282)
      outlinedBox(c, L(524), L(221), L(84), L(64), '#2c3140', '#444b61', '#181b24', OUTLINE_DARK);
      outlinedBox(c, L(529), L(223), L(79), L(58), '#32384a', '#4d556e', '#1c202b', OUTLINE_DARK);
      outlinedBox(c, L(534), L(225), L(74), L(52), '#383f52', '#555e78', '#202430', OUTLINE_DARK);
      // Gold-trimmed crimson sanctuary carpet under Altar
      outlinedBox(c, L(536), L(232), L(54), L(32), '#591926', '#ad8440', '#330d15', '#1a090e');
    }

    // =======================================================================
    // 2.5D CUTAWAY WALLS, HALF-TIMBER MASONRY & GOTHIC DOORWAYS
    // =======================================================================
    _drawNorthWallElevation(c, r) {
      const rx = L(r.x);
      const ry = L(r.y);
      const rw = L(r.w);
      const wh = L(14); // 42 buffer pixels of rich 2.5D vertical architecture!

      // 1. Top Cutaway Cross-Section Cap (0..9 px) — warm Sword-of-Convallaria bevelled trim
      outlinedBox(c, rx, ry, rw, 9, '#3d3331', '#6b5b53', '#241e1d', OUTLINE_DARK);
      fillPx(c, rx + 2, ry + 2, rw - 4, 2, '#574943');

      // 2. Main Vertical Wall Face (9..30 px)
      const isCathedral = (r.id === 'NAVE' || r.id === 'CHAPEL' || r.id === 'WEST_HALL');
      fillPx(c, rx + 1, ry + 9, rw - 2, 21, '#212530');

      // Ashlar stone blocks across wall elevation
      for (let row = 0; row < 3; row++) {
        const by = ry + 10 + row * 7;
        const shift = (row % 2) * 11;
        for (let bx = rx + 2 - shift; bx < rx + rw - 2; bx += 22) {
          const sx = Math.max(rx + 2, bx);
          const ex = Math.min(rx + rw - 2, bx + 21);
          if (ex - sx <= 2) continue;
          const v = ihash(bx, by);
          const bCol = v > 0.55 ? '#3b4052' : (v > 0.25 ? '#34394a' : '#2e3342');
          fillPx(c, sx, by, ex - sx, 6, bCol);
          fillPx(c, sx, by, ex - sx, 1, '#4a5166');
        }
      }

      if (!isCathedral) {
        // Half-timber dark oak horizontal & vertical framing beams (CELL, ROOM_IV, INFIRMARY, LIBRARY)
        outlinedBox(c, rx + 2, ry + 9, rw - 4, 4, '#38261e', '#52382d', '#1f1510', OUTLINE_DARK);
        for (let tx = rx + 24; tx < rx + rw - 20; tx += 48) {
          outlinedBox(c, tx, ry + 9, 7, 22, '#38261e', '#52382d', '#1f1510', OUTLINE_DARK);
        }
      } else {
        // Cathedral carved stone cornice & blind pointed Gothic arches
        outlinedBox(c, rx + 2, ry + 9, rw - 4, 4, '#454b5e', '#606880', '#272b36', OUTLINE_DARK);
        for (let ax = rx + 28; ax < rx + rw - 28; ax += 44) {
          outlinedBox(c, ax, ry + 12, 8, 28, '#3f4557', '#586078', '#252936', OUTLINE_DARK);
        }
      }

      // 3. Lower Dark-Oak Wainscot Paneling / Cathedral Plinth (30..42 px)
      if (!isCathedral) {
        outlinedBox(c, rx + 1, ry + 29, rw - 2, 13, '#2e1f19', '#4a3329', '#1a110e', OUTLINE_DARK);
        for (let wx = rx + 8; wx < rx + rw - 8; wx += 12) {
          fillPx(c, wx, ry + 32, 8, 7, '#241813');
          fillPx(c, wx + 1, ry + 33, 6, 5, '#36241d');
        }
      } else {
        outlinedBox(c, rx + 1, ry + 30, rw - 2, 12, '#2d313f', '#464c61', '#1b1e27', OUTLINE_DARK);
        for (let wx = rx + 10; wx < rx + rw - 12; wx += 22) {
          fillPx(c, wx, ry + 33, 16, 6, '#232733');
          fillPx(c, wx + 1, ry + 33, 14, 1, '#3b4154');
        }
      }
      // Crisp dark floor junction line
      fillPx(c, rx, ry + wh - 1, rw, 2, OUTLINE_DARK);
    }

    _drawCutawayPerimeterAndPillars(c, r) {
      const rx = L(r.x), ry = L(r.y), rw = L(r.w), rh = L(r.h);
      const t = 7; // Cutaway wall cap thickness in buffer pixels

      // West & East cutaway wall caps
      outlinedBox(c, rx, ry, t, rh, '#3d3331', '#695951', '#221c1b', OUTLINE_DARK);
      outlinedBox(c, rx + rw - t, ry, t, rh, '#3d3331', '#695951', '#221c1b', OUTLINE_DARK);

      // South cutaway low wall cross-section with outer bevel
      outlinedBox(c, rx, ry + rh - t, rw, t + 2, '#382f2d', '#66574f', '#1d1817', OUTLINE_DARK);

      // Chunky 2.5D Corner Timber / Stone Pilaster Posts
      const corners = [
        [rx - 2, ry - 2],
        [rx + rw - 10, ry - 2],
        [rx - 2, ry + rh - 10],
        [rx + rw - 10, ry + rh - 10]
      ];
      for (const [px, py] of corners) {
        outlinedBox(c, px, py, 12, 12, '#4f433f', '#7a6962', '#292220', OUTLINE_DARK);
        fillPx(c, px + 3, py + 3, 6, 6, '#3b322f');
      }

      // Intermediate side-wall structural pilasters along long walls
      for (let sy = ry + 66; sy < ry + rh - 42; sy += 72) {
        if (!isPointInDoorway(this.data.rooms, r.x, sy / PIXEL_SCALE)) {
          outlinedBox(c, rx - 1, sy, 9, 10, '#4a3f3b', '#706059', '#26201e', OUTLINE_DARK);
        }
        if (!isPointInDoorway(this.data.rooms, r.x + r.w, sy / PIXEL_SCALE)) {
          outlinedBox(c, rx + rw - 8, sy, 9, 10, '#4a3f3b', '#706059', '#26201e', OUTLINE_DARK);
        }
      }
    }

    _drawRoomDoorways(c, r) {
      const d = r.doors || {};
      const rx = L(r.x), ry = L(r.y), rw = L(r.w), rh = L(r.h);

      // North Doorways (carve through full 42px North Wall + stone threshold & arched jamb pilasters)
      if (d.north) {
        for (const [lx1, lx2] of d.north) {
          const x1 = L(lx1), x2 = L(lx2), dw = x2 - x1;
          outlinedBox(c, x1, ry - 4, dw, L(14) + 8, '#2b303d', '#3e4557', '#1a1d26', '#12151c');
          // Threshold step grooves
          for (let gx = x1 + 6; gx < x2 - 4; gx += 12) {
            fillPx(c, gx, ry + 2, 1, L(14), '#1c202a');
          }
          // Left & right 2.5D Gothic doorway jamb pillars
          outlinedBox(c, x1 - 9, ry - 2, 10, L(14) + 4, '#4a3f3c', '#73635d', '#241e1d', OUTLINE_DARK);
          outlinedBox(c, x2 - 1, ry - 2, 10, L(14) + 4, '#4a3f3c', '#73635d', '#241e1d', OUTLINE_DARK);
        }
      }

      // South Doorways
      if (d.south) {
        for (const [lx1, lx2] of d.south) {
          const x1 = L(lx1), x2 = L(lx2), dw = x2 - x1;
          outlinedBox(c, x1, ry + rh - 10, dw, 14, '#2d3240', '#41485c', '#1b1e27', '#12151c');
          outlinedBox(c, x1 - 9, ry + rh - 10, 10, 12, '#4a3f3c', '#73635d', '#241e1d', OUTLINE_DARK);
          outlinedBox(c, x2 - 1, ry + rh - 10, 10, 12, '#4a3f3c', '#73635d', '#241e1d', OUTLINE_DARK);
        }
      }

      // West Doorways
      if (d.west) {
        for (const [ly1, ly2] of d.west) {
          const y1 = L(ly1), y2 = L(ly2), dh = y2 - y1;
          outlinedBox(c, rx - 9, y1, 18, dh, '#302b30', '#4a434a', '#1c191c', '#12131a');
          fillPx(c, rx - 2, y1 + 2, 4, dh - 4, '#453e45'); // Threshold sill
          // Upper & lower cutaway arch jamb posts
          outlinedBox(c, rx - 3, y1 - 9, 11, 10, '#4f433f', '#786760', '#26201e', OUTLINE_DARK);
          outlinedBox(c, rx - 3, y2 - 1, 11, 10, '#4f433f', '#786760', '#26201e', OUTLINE_DARK);
        }
      }

      // East Doorways
      if (d.east) {
        for (const [ly1, ly2] of d.east) {
          const y1 = L(ly1), y2 = L(ly2), dh = y2 - y1;
          outlinedBox(c, rx + rw - 9, y1, 18, dh, '#302b30', '#4a434a', '#1c191c', '#12131a');
          fillPx(c, rx + rw - 2, y1 + 2, 4, dh - 4, '#453e45');
          outlinedBox(c, rx + rw - 8, y1 - 9, 11, 10, '#4f433f', '#786760', '#26201e', OUTLINE_DARK);
          outlinedBox(c, rx + rw - 8, y2 - 1, 11, 10, '#4f433f', '#786760', '#26201e', OUTLINE_DARK);
        }
      }
    }

    _drawRoomAmbientOcclusion(c, r) {
      const rx = L(r.x) + 7;
      const ry = L(r.y + 14);
      const rw = L(r.w) - 14;
      const rh = L(r.h - 14) - 7;

      // Multi-band soft pixel AO below North Wall
      fillPx(c, rx, ry, rw, 5, 'rgba(6, 8, 13, 0.44)');
      fillPx(c, rx, ry + 5, rw, 5, 'rgba(6, 8, 13, 0.25)');
      fillPx(c, rx, ry + 10, rw, 5, 'rgba(6, 8, 13, 0.12)');

      // AO along West Wall interior
      fillPx(c, rx, ry, 5, rh, 'rgba(6, 8, 13, 0.30)');
      fillPx(c, rx + 5, ry, 5, rh, 'rgba(6, 8, 13, 0.14)');

      // Subtle AO along East & South interior edges
      fillPx(c, rx + rw - 5, ry, 5, rh, 'rgba(6, 8, 13, 0.18)');
      fillPx(c, rx, ry + rh - 4, rw, 4, 'rgba(6, 8, 13, 0.20)');
    }

    // =======================================================================
    // BESPOKE 2.5D PIXEL FURNITURE & ALL 16 INTERACTABLE LANDMARKS
    // =======================================================================
    _drawAbbeyFurniture(c) {
      this._drawCellFurniture(c);
      this._drawRoomIVFurniture(c);
      this._drawWestHallFurniture(c);
      this._drawInfirmaryFurniture(c);
      this._drawNaveFurniture(c);
      this._drawLibraryFurniture(c);
      this._drawChapelFurniture(c);
    }

    _drawBed25D(c, lx, ly, lw, lh, quiltMain, quiltHi, quiltSh, warmThread) {
      const x = L(lx), y = L(ly), w = L(lw), h = L(lh);
      // Ground shadow
      fillPx(c, x - 3, y + 6, w + 9, h + 2, 'rgba(5, 7, 12, 0.48)');
      // Carved oak headboard (west end) & bedframe
      outlinedBox(c, x, y - 8, 11, h + 8, '#3b261e', '#593b30', '#211510', OUTLINE_DARK);
      outlinedBox(c, x + 2, y - 12, 7, 6, '#4a3026', '#6b4739', '#261813', OUTLINE_DARK);
      outlinedBox(c, x + 9, y, w - 9, h, '#38241d', '#54372d', '#1f130f', OUTLINE_DARK);

      // Mattress sheet edge
      fillPx(c, x + 10, y + 3, w - 14, h - 6, '#cfc3b6');

      // Indented pillow
      outlinedBox(c, x + 12, y + 6, 22, h - 12, '#dfd4c7', '#f2e8dc', '#b3a596', '#241e1c');
      fillPx(c, x + 17, y + 11, 11, h - 22, '#bfb1a2'); // Head indentation hollow!

      // Wool blanket / quilt with rumpled 2.5D folds
      const qx = x + 31, qw = w - 36;
      outlinedBox(c, qx, y + 2, qw, h - 4, quiltMain, quiltHi, quiltSh, OUTLINE_DARK);
      // Fold creases
      fillPx(c, qx + 8, y + 4, 4, h - 8, quiltHi);
      fillPx(c, qx + 12, y + 5, 3, h - 10, quiltSh);
      fillPx(c, qx + 24, y + 4, 5, h - 8, quiltHi);
      fillPx(c, qx + 29, y + 6, 3, h - 12, quiltSh);
      // Turned-back blanket corner
      outlinedBox(c, qx - 3, y + 3, 10, 14, quiltHi, '#d9c7ba', quiltMain, OUTLINE_DARK);

      // Footboard posts
      outlinedBox(c, x + w - 6, y - 3, 6, h + 4, '#3b261e', '#593b30', '#211510', OUTLINE_DARK);

      // Room IV stray wine-red wool thread peeking under the pillow!
      if (warmThread) {
        fillPx(c, x + 26, y + h - 7, 7, 2, '#d93856');
        fillPx(c, x + 31, y + h - 5, 5, 2, '#b0253f');
      }
    }

    _drawCellFurniture(c) {
      // 1. Eiren's Bed (logical 38..72, 226..248) — ash-gray wool blanket
      this._drawBed25D(c, 38, 226, 34, 21, '#555261', '#6d6a7d', '#383642', false);

      // Bedside wooden stool & candle (logical 40..49, 213..221)
      fillPx(c, L(40) - 2, L(214) + 4, 30, 22, 'rgba(0,0,0,0.4)');
      outlinedBox(c, L(40), L(213), 24, 20, '#452e24', '#634335', '#261913', OUTLINE_DARK);
      fillPx(c, L(43), L(215), 5, 9, '#e8dec8'); // Candle wax

      // Scattered torn funeral ledger pages on floor
      outlinedBox(c, L(95), L(246), 14, 10, '#dfd5c3', '#f5ebd9', '#b0a592', '#211d1a');
      fillPx(c, L(97), L(249), 8, 1, '#574c44');
      fillPx(c, L(97), L(251), 6, 1, '#574c44');
      outlinedBox(c, L(104), L(251), 12, 9, '#d6ccb8', '#ebe1cd', '#a39886', '#211d1a');

      // 2. INTERACTABLE: cell_mirror (124, 192) — Tarnished Bronze Mirror on North Wall + Washstand
      const mx = L(117), my = L(172);
      outlinedBox(c, mx, my, 42, 34, '#8c7043', '#bd9b60', '#4f3e23', OUTLINE_DARK);
      // Oxidized verdigris bronze patches at corners
      fillPx(c, mx + 2, my + 2, 7, 5, '#47786e');
      fillPx(c, mx + 33, my + 26, 7, 6, '#47786e');
      // Bevelled tarnished mirror glass
      outlinedBox(c, mx + 5, my + 5, 32, 24, '#4d5d70', '#798fa8', '#2d3745', OUTLINE_DARK);
      // Diagonal reflection glints
      fillPx(c, mx + 9, my + 8, 4, 14, '#6d8299');
      fillPx(c, mx + 14, my + 7, 3, 18, '#93a8bf');
      // Small carved oak washstand right below mirror (y: 184..192)
      fillPx(c, mx - 4, L(186), 50, 22, 'rgba(0,0,0,0.42)');
      outlinedBox(c, mx - 3, L(184), 48, 18, '#3d2920', '#593d30', '#241712', OUTLINE_DARK);
      outlinedBox(c, mx + 13, L(185), 16, 10, '#b8b2a6', '#ded8cc', '#7d786f', OUTLINE_DARK);

      // 3. INTERACTABLE: cell_window (48, 196) — Iron-Barred Gothic Window into Gray Forest
      const wx = L(28), wy = L(184);
      outlinedBox(c, wx + 1, wy, 14, 62, '#1d222e', '#495266', '#10131a', OUTLINE_DARK);
      fillPx(c, wx + 3, wy + 4, 8, 54, '#55647a'); // Cold gray forest sky slit
      // Iron window bars
      fillPx(c, wx + 6, wy + 3, 2, 56, '#141720');
      fillPx(c, wx + 2, wy + 20, 10, 2, '#141720');
      fillPx(c, wx + 2, wy + 40, 10, 2, '#141720');
      // Stone window sill with ash drift inside wall
      outlinedBox(c, wx + 7, wy + 4, 12, 56, '#394052', '#566078', '#222630', OUTLINE_DARK);
      fillPx(c, wx + 10, wy + 12, 6, 40, '#6e7d94');
    }

    _drawRoomIVFurniture(c) {
      // 1. INTERACTABLE: warm_bed (70, 332) — Rumpled Wine-Red Burgundy Quilt + Indented Pillow + Crimson Thread!
      this._drawBed25D(c, 42, 320, 36, 22, '#6b1d2e', '#912940', '#42101b', true);

      // Cold unlit brass candlestick on nightstand (44, 307)
      outlinedBox(c, L(43), L(307), 24, 20, '#2e2528', '#47393e', '#1a1417', OUTLINE_DARK);
      outlinedBox(c, L(50), L(308), 8, 10, '#9e7c44', '#c9a360', '#5e4825', OUTLINE_DARK);
      fillPx(c, L(51) + 1, L(305), 4, 6, '#cfc7b8'); // Unlit cold taper

      // Open empty wooden travel trunk at (44, 364) — proving no luggage!
      fillPx(c, L(44) - 2, L(365), 64, 34, 'rgba(0,0,0,0.45)');
      outlinedBox(c, L(44), L(358), 58, 14, '#362621', '#523a32', '#1f1512', OUTLINE_DARK); // Open lid
      outlinedBox(c, L(44), L(368), 58, 24, '#2b1e1a', '#45302a', '#17100e', OUTLINE_DARK); // Empty interior
      fillPx(c, L(47), L(371), 52, 18, '#1a1210');

      // 2. INTERACTABLE: room4_plaque (132, 306) — Pried-off Brass Nameplate Scar by doorway
      const px = L(127), py = L(293);
      outlinedBox(c, px, py, 30, 18, '#1c1514', '#382a27', '#120d0c', OUTLINE_DARK);
      // Exposed shiny brass rivet holes & fresh diagonal pry-bar scratches
      fillPx(c, px + 4, py + 4, 3, 3, '#cfa357');
      fillPx(c, px + 23, py + 4, 3, 3, '#cfa357');
      fillPx(c, px + 4, py + 11, 3, 3, '#cfa357');
      fillPx(c, px + 23, py + 11, 3, 3, '#cfa357');
      fillPx(c, px + 9, py + 6, 12, 2, '#5c463d');
      fillPx(c, px + 14, py + 16, 10, 3, '#634d43');
    }

    _drawWestHallFurniture(c) {
      // Tattered Gothic Abbey Wall Tapestries on North Wall
      for (const bx of [157, 204]) {
        const tx = L(bx), ty = L(161);
        outlinedBox(c, tx, ty, 22, 30, '#591b28', '#9e783e', '#330f17', OUTLINE_DARK);
        fillPx(c, tx + 4, ty + 26, 4, 6, '#591b28');
        fillPx(c, tx + 14, ty + 26, 4, 6, '#591b28');
        fillPx(c, tx + 9, ty + 8, 4, 12, '#ad8444');
      }

      // INTERACTABLE: hall_memorial (174, 274) — Carved Stone Memorial Stele with Chiseled-Out Bottom Line
      const sx = L(155), sy = L(260);
      fillPx(c, sx, sy + 44, 42, 16, 'rgba(0,0,0,0.45)');
      outlinedBox(c, sx, sy + 6, 34, 46, '#3e4454', '#5d657a', '#242833', OUTLINE_DARK);
      outlinedBox(c, sx + 4, sy, 26, 10, '#474e61', '#68718a', '#282c38', OUTLINE_DARK);
      // 4 intact engraved lines of former Abbots
      for (let i = 0; i < 4; i++) {
        fillPx(c, sx + 6, sy + 13 + i * 6, 22, 2, '#20242e');
        fillPx(c, sx + 6, sy + 15 + i * 6, 18, 1, '#586075');
      }
      // Violently gouged-out final line!
      outlinedBox(c, sx + 4, sy + 38, 26, 8, '#6e768a', '#949db3', '#434957', '#232730');
      // White stone dust & chiseled chips scattered on floor right at (170..178, 276..282)
      fillPx(c, sx + 22, sy + 49, 22, 7, '#8e97ab');
      fillPx(c, sx + 30, sy + 46, 18, 5, '#b6bfcf');
      fillPx(c, sx + 44, sy + 52, 5, 3, '#cbd5e1');
    }

    _drawInfirmaryFurniture(c) {
      // Hanging bundles of dried green-gray mugwort & herbs + apothecary wall shelves across North Wall
      for (let hx = 46; hx <= 122; hx += 19) {
        const bx = L(hx), by = L(37);
        fillPx(c, bx + 4, by, 3, 5, '#8c6d46'); // Twine knot
        outlinedBox(c, bx, by + 4, 11, 18, '#3b4f44', '#587364', '#233029', OUTLINE_DARK);
        fillPx(c, bx + 2, by + 19, 3, 5, '#4c6356');
        fillPx(c, bx + 6, by + 20, 3, 4, '#5d4a66'); // Lavender sprig
      }
      // North wall medicine shelf above workbench
      outlinedBox(c, L(136), L(38), L(58), 22, '#3b271e', '#593d30', '#211510', OUTLINE_DARK);
      for (let jx = L(139); jx < L(190); jx += 14) {
        outlinedBox(c, jx, L(39), 8, 13, '#708799', '#a3bfd4', '#3f4e59', OUTLINE_DARK);
        fillPx(c, jx + 2, L(38), 4, 3, '#a67b4b');
      }

      // 1. INTERACTABLE: infirmary_reliquary (56, 74) — Oak Table + Mara's Carved Reliquary Coffer
      const rx = L(42), ry = L(56);
      fillPx(c, rx - 3, ry + 18, L(28) + 8, 34, 'rgba(0,0,0,0.45)');
      outlinedBox(c, rx, ry, L(28), 38, '#4a3226', '#694938', '#291b14', OUTLINE_DARK);
      // Mara's brass-bound wooden reliquary coffer
      outlinedBox(c, rx + 18, ry + 5, 36, 22, '#784e2d', '#a87246', '#472d19', OUTLINE_DARK);
      fillPx(c, rx + 19, ry + 13, 34, 3, '#cfa355');
      fillPx(c, rx + 33, ry + 11, 6, 7, '#ebd08d'); // Gold clasp
      // Faded silver-blue child's ribbon & small wooden rattle beside box
      fillPx(c, rx + 24, ry + 26, 10, 4, '#94a3b8');
      outlinedBox(c, rx + 6, ry + 14, 9, 9, '#9c7853', '#c29a70', '#5e462f', OUTLINE_DARK);

      // 2. INTERACTABLE: infirmary_doses (162, 68) — Long Apothecary Workbench with 13 Glass Vials!
      const wx = L(132), wy = L(52), ww = L(64), wh = 44;
      fillPx(c, wx - 3, wy + 22, ww + 8, 30, 'rgba(0,0,0,0.46)');
      outlinedBox(c, wx, wy, ww, wh, '#473125', '#664838', '#291c15', OUTLINE_DARK);
      // Dark wooden dosing tray holding 12 neat vials + 1 eerie 13th vial!
      outlinedBox(c, wx + 46, wy + 7, 94, 28, '#261a15', '#3d2a22', '#170f0c', OUTLINE_DARK);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 6; col++) {
          const vx = wx + 51 + col * 11;
          const vy = wy + 10 + row * 11;
          outlinedBox(c, vx, vy, 8, 9, '#558c7c', '#9be0cc', '#2e5247', OUTLINE_DARK);
          fillPx(c, vx + 2, vy - 2, 4, 3, '#b58450'); // Cork stopper
        }
      }
      // THE 13TH VIAL (set slightly apart on right of tray with bright emerald-gold glint!)
      const v13x = wx + 124, v13y = wy + 15;
      outlinedBox(c, v13x, v13y, 9, 11, '#68b096', '#c8ffea', '#346352', OUTLINE_DARK);
      fillPx(c, v13x + 2, v13y - 2, 5, 3, '#cfa063');

      // Stone mortar & pestle + brass balance scale + "XII" wooden ration tag on left of bench
      outlinedBox(c, wx + 10, wy + 12, 16, 14, '#596070', '#7f889e', '#333842', OUTLINE_DARK);
      fillPx(c, wx + 19, wy + 7, 4, 9, '#949db0'); // Pestle
      fillPx(c, wx + 32, wy + 8, 3, 20, '#c99f52'); // Brass scale pillar
      fillPx(c, wx + 26, wy + 10, 15, 2, '#e3be74'); // Scale beam
      outlinedBox(c, wx + 142, wy + 14, 24, 14, '#cfc2ad', '#ebe0cc', '#9c8f7b', '#26201b'); // "XII" tag
      fillPx(c, wx + 147, wy + 18, 12, 2, '#40332b');

      // 3. INTERACTABLE: infirmary_drawer (56, 128) — Heavy Dark-Wood Incense Apothecary Chest
      const dx = L(40), dy = L(116);
      fillPx(c, dx - 3, dy + 22, L(30) + 8, 28, 'rgba(0,0,0,0.48)');
      outlinedBox(c, dx, dy, L(30), 42, '#36221b', '#52352b', '#1f130f', OUTLINE_DARK);
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        for (let cIdx = 0; cIdx < 3; cIdx++) {
          const cellX = dx + 6 + cIdx * 27;
          const cellY = dy + 8 + rIdx * 15;
          outlinedBox(c, cellX, cellY, 23, 12, '#2b1b15', '#422a22', '#170e0b', OUTLINE_DARK);
          fillPx(c, cellX + 9, cellY + 5, 5, 3, '#a88446');
        }
      }

      // Patient cot on lower-right of Infirmary (logical 148..198, 124..144)
      this._drawBed25D(c, 148, 124, 46, 20, '#c8beb2', '#e3d9cd', '#998f82', false);
    }

    _drawNaveFurniture(c) {
      // 1. Six Monumental 2.5D Cutaway Cathedral Colonnade Pillars
      const pillars = [
        [256, 114], [256, 206], [256, 296],
        [384, 114], [384, 206], [384, 296]
      ];
      for (const [px, py] of pillars) {
        this._drawCathedralPillar(c, L(px), L(py));
      }

      // Crimson & Gold Cathedral Drapes flanking North Abbot Portrait
      for (const bx of [282, 348]) {
        outlinedBox(c, L(bx), L(60), 28, 38, '#5e1928', '#ad8440', '#330c15', OUTLINE_DARK);
        fillPx(c, L(bx) + 6, L(60) + 4, 4, 30, '#7a2235');
        fillPx(c, L(bx) + 18, L(60) + 4, 4, 30, '#42101b');
      }

      // 2. INTERACTABLE: nave_grate (320, 230) — Monumental Octagonal Sunken Bronze Bell Crypt Grate
      const gx = L(294), gy = L(205), gw = L(52), gh = L(50);
      // Bevelled carved stone curb breaking the carpet
      outlinedBox(c, gx - 6, gy - 6, gw + 12, gh + 12, '#3d4354', '#5d657d', '#20242e', OUTLINE_DARK);
      // Deep pitch-black bell crypt abyss
      outlinedBox(c, gx, gy, gw, gh, '#07080d', '#1c202b', '#040508', OUTLINE_DARK);
      // Recessed stone inner ledge + descending iron chain in center
      fillPx(c, gx + 3, gy + 3, gw - 6, 6, '#1a1e29');
      fillPx(c, gx + (gw >> 1) - 3, gy + 10, 6, gh - 16, '#262b38');

      // Heavy crisscrossing antique-bronze lattice bars & intersection rivets
      for (let bx = gx + 14; bx < gx + gw - 8; bx += 18) {
        outlinedBox(c, bx, gy + 2, 7, gh - 4, '#7a5c37', '#ab8554', '#42301b', OUTLINE_DARK);
      }
      for (let by = gy + 14; by < gy + gh - 8; by += 18) {
        outlinedBox(c, gx + 2, by, gw - 4, 7, '#7a5c37', '#ab8554', '#42301b', OUTLINE_DARK);
      }
      for (let bx = gx + 14; bx < gx + gw - 8; bx += 18) {
        for (let by = gy + 14; by < gy + gh - 8; by += 18) {
          fillPx(c, bx + 2, by + 2, 3, 3, '#d9b273'); // Gleaming bronze rivet
        }
      }

      // 3. INTERACTABLE: nave_hearth (242, 158) — Towering Gothic Stone Fireplace on West Wall
      const hx = L(221), hy = L(138), hw = L(21), hh = L(38);
      fillPx(c, hx, hy + 8, hw + 12, hh, 'rgba(0,0,0,0.46)');
      outlinedBox(c, hx, hy, hw, hh, '#3c4252', '#5b637a', '#232733', OUTLINE_DARK);
      outlinedBox(c, hx + 4, hy - 5, hw - 2, 12, '#495063', '#6b748f', '#292d38', OUTLINE_DARK); // Mantel
      // Soot-blackened firebox opening & charred oak logs
      outlinedBox(c, hx + 10, hy + 18, hw - 12, hh - 32, '#100f14', '#26242e', '#08070a', OUTLINE_DARK);
      outlinedBox(c, hx + 14, hy + 48, 28, 10, '#2b201d', '#45332e', '#17110f', OUTLINE_DARK);
      outlinedBox(c, hx + 18, hy + 42, 22, 9, '#241b19', '#3b2c28', '#140f0e', OUTLINE_DARK);

      // 4. INTERACTABLE: nave_gate (320, 356) — Rune-Carved Eternal Frost-Sealed Main Double Gate
      const dx = L(288), dy = L(358), dw = L(64), dh = L(16);
      // Carved stone portal arch with Roman "VII" Vareth covenant plaque
      outlinedBox(c, dx - 8, dy - 6, dw + 16, dh + 10, '#3a4152', '#59637a', '#1f232e', OUTLINE_DARK);
      // Heavy iron-bound double oak doors
      outlinedBox(c, dx, dy, (dw >> 1), dh, '#252b38', '#3e475c', '#141821', OUTLINE_DARK);
      outlinedBox(c, dx + (dw >> 1), dy, (dw >> 1), dh, '#252b38', '#3e475c', '#141821', OUTLINE_DARK);
      // Heavy frozen iron crossbar
      outlinedBox(c, dx + 6, dy + 16, dw - 12, 9, '#394659', '#6c84a3', '#1e2633', OUTLINE_DARK);
      // Jagged silver-cyan eternal frost crystals sealing the gate & creeping onto marble
      const frostPatches = [
        [dx + 14, dy + 6, 36, 10],
        [dx + 44, dy + 10, 48, 14],
        [dx + 88, dy + 4, 42, 12],
        [dx + 60, dy - 10, 68, 10],
        [dx + 32, dy - 6, 26, 7]
      ];
      for (const [fx, fy, fw, fh] of frostPatches) {
        fillPx(c, fx, fy, fw, fh, 'rgba(138, 174, 209, 0.55)');
        fillPx(c, fx + 4, fy + 2, fw - 8, Math.max(2, fh - 4), 'rgba(203, 228, 247, 0.72)');
      }

      // 4 Wrought-Iron Standing Cathedral Candelabras
      const stands = [[276, 92], [364, 92], [276, 340], [364, 340]];
      for (const [sx, sy] of stands) {
        this._drawStandingCandelabra(c, L(sx), L(sy));
      }
    }

    _drawCathedralPillar(c, cx, cy) {
      fillPx(c, cx - 18, cy + 4, 42, 16, 'rgba(5, 7, 12, 0.50)');
      // Octagonal carved stone plinth base
      outlinedBox(c, cx - 15, cy - 8, 30, 20, '#363c4d', '#505870', '#202430', OUTLINE_DARK);
      // Fluted vertical pillar shaft
      outlinedBox(c, cx - 12, cy - 42, 24, 38, '#41485c', '#5e6782', '#262b38', OUTLINE_DARK);
      fillPx(c, cx - 6, cy - 38, 3, 30, '#2f3445');
      fillPx(c, cx + 3, cy - 38, 3, 30, '#2f3445');
      // Cutaway cross-section top cap (Sword of Convallaria style!)
      outlinedBox(c, cx - 14, cy - 50, 28, 12, '#4d4340', '#786964', '#2b2523', OUTLINE_DARK);
      fillPx(c, cx - 10, cy - 47, 20, 6, '#38302e');
    }

    _drawStandingCandelabra(c, cx, cy) {
      fillPx(c, cx - 9, cy + 2, 20, 8, 'rgba(0,0,0,0.45)');
      outlinedBox(c, cx - 7, cy - 2, 14, 7, '#2a2e3b', '#495066', '#15171f', OUTLINE_DARK);
      outlinedBox(c, cx - 2, cy - 28, 5, 27, '#2a2e3b', '#4e566e', '#15171f', OUTLINE_DARK);
      outlinedBox(c, cx - 10, cy - 26, 21, 4, '#8f6f3e', '#c79e5c', '#4d3b1f', OUTLINE_DARK);
      // 3 white beeswax candles
      fillPx(c, cx - 9, cy - 33, 4, 8, '#e8dec8');
      fillPx(c, cx - 1, cy - 36, 4, 10, '#e8dec8');
      fillPx(c, cx + 7, cy - 33, 4, 8, '#e8dec8');
    }

    _drawLibraryFurniture(c) {
      // 1. Towering Multi-Tier Gothic Oak Bookshelves along North Wall (x: 428..548, y: 36..55)
      for (let bx = 428; bx <= 528; bx += 25) {
        const sx = L(bx), sy = L(36), sw = L(23), sh = 54;
        fillPx(c, sx - 2, sy + 44, sw + 6, 16, 'rgba(0,0,0,0.48)');
        outlinedBox(c, sx, sy, sw, sh, '#2e1d17', '#4f3329', '#1a100c', OUTLINE_DARK);
        // 3 shelves packed with colorful leather-bound tomes
        const bookColors = ['#6e202e', '#8c6835', '#2d4a5e', '#43543b', '#59344f', '#a89678', '#4f3529'];
        for (let tier = 0; tier < 3; tier++) {
          const ty = sy + 6 + tier * 15;
          fillPx(c, sx + 3, ty, sw - 6, 12, '#170e0b');
          let curX = sx + 4;
          let bIdx = 0;
          while (curX < sx + sw - 7) {
            const bw = 4 + ((ihash(curX, ty) * 3) | 0);
            const bh = 9 + ((ihash(ty, curX) * 3) | 0);
            const col = bookColors[(bIdx + tier * 2 + (bx % 5)) % bookColors.length];
            fillPx(c, curX, ty + (11 - bh), bw, bh, col);
            fillPx(c, curX, ty + (11 - bh) + 2, bw, 1, '#c9a359'); // Gold spine band
            curX += bw + 1;
            bIdx++;
          }
          fillPx(c, sx + 2, ty + 12, sw - 4, 3, '#472e24');
        }
      }

      // Rolling Wooden Library Ladder leaning against shelves at x = 472
      const lx = L(472), ly = L(38);
      fillPx(c, lx, ly, 3, 58, '#634333');
      fillPx(c, lx + 14, ly, 3, 58, '#634333');
      for (let ry = ly + 8; ry < ly + 54; ry += 10) {
        fillPx(c, lx + 2, ry, 13, 3, '#7d5642');
      }

      // Ilyas's Archivist Study Desk behind Ilyas (logical 478..532, 68..83)
      const tx = L(478), ty = L(68);
      fillPx(c, tx - 3, ty + 20, L(54) + 8, 28, 'rgba(0,0,0,0.45)');
      outlinedBox(c, tx, ty, L(54), 40, '#3d281f', '#5c3e31', '#241611', OUTLINE_DARK);
      // Unrolled parchment scrolls, open ledger & brass inkwell on desk
      outlinedBox(c, tx + 16, ty + 8, 42, 22, '#dfd4be', '#f2e8d3', '#ab9f89', '#26201a');
      fillPx(c, tx + 22, ty + 13, 28, 2, '#594a3e');
      fillPx(c, tx + 22, ty + 18, 24, 2, '#594a3e');
      outlinedBox(c, tx + 76, ty + 10, 32, 14, '#d4c6ad', '#ebe0c8', '#9e9078', '#26201a');
      outlinedBox(c, tx + 124, ty + 12, 10, 10, '#ad8644', '#deb366', '#614922', OUTLINE_DARK);

      // 2. INTERACTABLE: library_registry (454, 138) — Carved Oak Eagle Lectern & Open 12-Name Ledger
      const rx = L(443), ry = L(124);
      fillPx(c, rx - 4, ry + 34, 72, 24, 'rgba(0,0,0,0.48)');
      // Pedestal & carved slanted book-rest
      outlinedBox(c, rx + 14, ry + 26, 36, 26, '#38231b', '#57382c', '#1f130e', OUTLINE_DARK);
      outlinedBox(c, rx + 4, ry + 2, 56, 32, '#4a2f24', '#6b4637', '#291913', OUTLINE_DARK);
      // Open Double-Page Abbey Registry Ledger (I - XII)
      outlinedBox(c, rx + 9, ry + 5, 46, 25, '#e6dcc8', '#faf2e1', '#b3a792', '#261e18');
      fillPx(c, rx + 31, ry + 6, 2, 23, '#9c8e79'); // Center book spine crease
      // Crimson rubricated header & 6 lines per page (= 12 Registered Names!)
      fillPx(c, rx + 13, ry + 9, 15, 2, '#8a2435');
      fillPx(c, rx + 35, ry + 9, 15, 2, '#8a2435');
      for (let ln = 0; ln < 6; ln++) {
        fillPx(c, rx + 13, ry + 13 + ln * 2, 14, 1, '#453a32');
        fillPx(c, rx + 35, ry + 13 + ln * 2, 14, 1, '#453a32');
      }
      // Trailing crimson-gold ribbon bookmark
      fillPx(c, rx + 30, ry + 28, 4, 12, '#9e2638');
      fillPx(c, rx + 30, ry + 38, 4, 3, '#d4a857');

      // 3. INTERACTABLE: ritual_chest (574, 76) — Stone Plinth + Ebony Covenant Chest (dynamic lid/locks)
      const cx = L(557), cy = L(58);
      fillPx(c, cx - 4, cy + 28, 108, 30, 'rgba(0,0,0,0.50)');
      outlinedBox(c, cx - 2, cy + 12, 102, 42, '#323745', '#4c5366', '#1c1f29', OUTLINE_DARK);

      // Aldric's stonemason rubbing table on East wall (logical 582..604, 134..156)
      outlinedBox(c, L(582), L(134), L(22), L(22), '#3b332e', '#574c45', '#211c19', OUTLINE_DARK);
      outlinedBox(c, L(585), L(138), 38, 42, '#555c6e', '#788199', '#323742', OUTLINE_DARK);
    }

    _drawChapelFurniture(c) {
      // Cracked Stained-Glass Lancet Windows along North & East Chapel Walls
      for (const wx of [458, 506, 560]) {
        const bx = L(wx), by = L(210);
        outlinedBox(c, bx, by, 26, 28, '#171a24', '#3e4559', '#0d0f14', OUTLINE_DARK);
        fillPx(c, bx + 4, by + 4, 8, 9, '#4c3b6e');  // Violet shard
        fillPx(c, bx + 14, by + 4, 8, 9, '#395573'); // Slate-sapphire shard
        fillPx(c, bx + 4, by + 15, 8, 9, '#7a2b3f'); // Wine glass shard
        fillPx(c, bx + 14, by + 15, 8, 9, '#191c26'); // Missing broken pane!
      }
      // East Sanctuary Tall Lancet Window Slits
      for (const wy of [232, 274]) {
        outlinedBox(c, L(605), L(wy), 16, 52, '#171a24', '#3e4559', '#0d0f14', OUTLINE_DARK);
        fillPx(c, L(605) + 4, L(wy) + 6, 8, 18, '#534578');
        fillPx(c, L(605) + 4, L(wy) + 28, 8, 18, '#3d5e7d');
      }

      // 1. INTERACTABLE: chapel_altar (556, 246) — Carved Stone Ashen Altar + Ash Chalice + 12 Tapers + 1 Broken 13th!
      const ax = L(539), ay = L(229), aw = L(36), ah = L(19);
      fillPx(c, ax - 4, ay + 30, aw + 12, 32, 'rgba(0,0,0,0.48)');
      outlinedBox(c, ax, ay, aw, ah, '#4b5163', '#6e768f', '#2a2e38', OUTLINE_DARK);
      // Burgundy & silver embroidered altar frontal cloth
      outlinedBox(c, ax + 24, ay + 6, aw - 48, ah - 8, '#5e1a28', '#ad8442', '#330d15', OUTLINE_DARK);
      // Wide carved stone basin brimming with pale white sacrifice ash
      outlinedBox(c, ax + 36, ay + 10, 36, 22, '#7c8599', '#adb7cc', '#464c59', OUTLINE_DARK);
      fillPx(c, ax + 41, ay + 14, 26, 13, '#dce3ed');
      fillPx(c, ax + 46, ay + 16, 16, 8, '#f1f5f9');

      // 12 wax tapers on the Altar (6 left, 6 right)
      for (let i = 0; i < 6; i++) {
        fillPx(c, ax + 6 + i * 5, ay + 8, 3, 10, '#e3d9c3');
        fillPx(c, ax + aw - 33 + i * 5, ay + 8, 3, 10, '#e3d9c3');
      }
      // THE BROKEN 13TH CANDLE snapped in two pieces on the lower stone dais step!
      outlinedBox(c, ax + 16, ay + ah + 8, 12, 5, '#dfd5bf', '#f5ebd6', '#9e9582', OUTLINE_DARK);
      outlinedBox(c, ax + 30, ay + ah + 11, 10, 5, '#dfd5bf', '#f5ebd6', '#9e9582', OUTLINE_DARK);
      fillPx(c, ax + 27, ay + ah + 10, 4, 2, '#2b2623'); // Charred wick connecting broken halves

      // 3 Rows of Carved Dark-Oak Gothic Chapel Pews (x: 452..512, y: 282, 304, 326)
      for (const py of [282, 304, 326]) {
        const bx = L(452), by = L(py), bw = L(60), bh = 26;
        fillPx(c, bx - 3, by + 16, bw + 8, 16, 'rgba(0,0,0,0.44)');
        // Pew backrest & seat bench + carved Gothic side finials
        outlinedBox(c, bx, by, bw, 11, '#3d2820', '#5c3f33', '#211510', OUTLINE_DARK);
        outlinedBox(c, bx + 2, by + 10, bw - 4, 12, '#33211a', '#4d3329', '#1c110e', OUTLINE_DARK);
        outlinedBox(c, bx - 2, by - 3, 8, 26, '#4a3127', '#6b483a', '#261813', OUTLINE_DARK);
        outlinedBox(c, bx + bw - 6, by - 3, 8, 26, '#4a3127', '#6b483a', '#261813', OUTLINE_DARK);
      }

      // 2. INTERACTABLE: chapel_sealed_wing (590, 332) — Wax-Sealed East Dormitory Iron Door & 5 Nameplates
      const sx = L(598), sy = L(312);
      outlinedBox(c, sx - 3, sy - 4, 42, 124, '#363c4d', '#545d75', '#1d202b', OUTLINE_DARK);
      outlinedBox(c, sx + 2, sy + 2, 32, 112, '#3d1c24', '#5e2c38', '#210e13', OUTLINE_DARK);
      // Heavy diagonal iron chains & 3 crimson wax covenant seals
      for (let step = 0; step < 26; step++) {
        fillPx(c, sx + 4 + step, sy + 22 + step * 2, 5, 4, '#596378');
        fillPx(c, sx + 28 - step, sy + 26 + step * 2, 5, 4, '#475063');
      }
      outlinedBox(c, sx + 12, sy + 42, 12, 12, '#9e1f32', '#cf384f', '#590f1b', OUTLINE_DARK);
      outlinedBox(c, sx + 8, sy + 68, 11, 11, '#9e1f32', '#cf384f', '#590f1b', OUTLINE_DARK);
      // 5 Tarnished Brass Nameplates (VIII - XII) mounted beside the sealed door frame
      outlinedBox(c, sx - 16, sy + 18, 14, 56, '#241c1a', '#3d302c', '#140f0e', OUTLINE_DARK);
      for (let np = 0; np < 5; np++) {
        fillPx(c, sx - 13, sy + 22 + np * 10, 8, 6, '#b89049');
        fillPx(c, sx - 12, sy + 24 + np * 10, 6, 1, '#4a3619');
      }
    }

    // =======================================================================
    // DYNAMIC WORLD DETAILS (Portrait Transformation, Hearth, Chests, Candles)
    // =======================================================================
    _drawDynamicDetails(c, state, nowMs) {
      const bell = state.bellCount > 0;
      const unlocked = Array.isArray(state.unlockedIds) ? state.unlockedIds : [];
      const flickPhase = this.reduceFlashing ? 0 : Math.sin(nowMs * 0.014);

      // 1. GRAND NORTH NAVE OIL PORTRAIT OF THE ABBOT (320, 78)
      // Transforms into an eerie hollow ash-smeared faceless canvas after Bell 1!
      const px = L(302), py = L(59), pw = L(36), ph = 48;
      outlinedBox(c, px, py, pw, ph, '#9e783c', '#deb368', '#523d1b', OUTLINE_DARK);
      outlinedBox(c, px + 4, py + 4, pw - 8, ph - 8, '#1b1417', '#382a30', '#0f0b0d', OUTLINE_DARK);

      // Abbot's crimson-and-gold liturgical shoulders inside painting
      outlinedBox(c, px + 26, py + 28, pw - 52, 14, '#4f1824', '#752536', '#2b0c13', OUTLINE_DARK);
      fillPx(c, px + (pw >> 1) - 5, py + 28, 10, 14, '#c79e54');

      const fx = px + (pw >> 1) - 13, fy = py + 9;
      if (state.portraitFaceless) {
        // Uncanny swirling ash-gray faceless void!
        fillPx(c, fx, fy, 26, 21, '#686d7a');
        fillPx(c, fx + 3, fy + 3, 20, 15, '#4b4f59');
        fillPx(c, fx + 6, fy + 6, 14, 10, '#32353d');
        fillPx(c, fx + 9, fy + 8, 8, 6, '#1f2127');
        // Dripping ash streaks & fallen gray ash pile on the floor below!
        fillPx(c, fx + 6, py + ph - 4, 3, 9, '#686d7a');
        fillPx(c, fx + 17, py + ph - 4, 2, 7, '#555963');
        fillPx(c, px + 22, py + ph + 3, pw - 44, 6, '#7a808f');
        fillPx(c, px + 32, py + ph + 1, pw - 64, 5, '#9ea5b5');
      } else {
        // Stern white-bearded Abbot watching over the Nave
        fillPx(c, fx + 2, fy, 22, 9, '#7a756c'); // Swept silver hair
        fillPx(c, fx + 4, fy + 4, 18, 14, '#d4c3b0'); // Face
        fillPx(c, fx + 4, fy + 14, 18, 7, '#8c867b'); // Stern elder beard
        fillPx(c, fx + 7, fy + 9, 4, 3, '#14151c');   // Left eye
        fillPx(c, fx + 15, fy + 9, 4, 3, '#14151c');  // Right eye
        fillPx(c, fx + 8, fy + 9, 2, 1, '#e2e8f0');   // Piercing glint
        fillPx(c, fx + 16, fy + 9, 2, 1, '#e2e8f0');
      }

      // 2. LIBRARY RITUAL CHEST (574, 76) — 3 Brass Roman Lock Rings (opens once solved!)
      const rcx = L(560), rcy = L(60);
      if (unlocked.includes('ritual_chest')) {
        // Open lid + broken red wax seal + parchment glint inside
        outlinedBox(c, rcx, rcy - 8, 84, 16, '#261b18', '#45322c', '#140e0c', OUTLINE_DARK);
        outlinedBox(c, rcx, rcy + 6, 84, 28, '#1f1613', '#382823', '#120c0b', OUTLINE_DARK);
        fillPx(c, rcx + 8, rcy + 9, 68, 10, '#120c0a');
        fillPx(c, rcx + 22, rcy + 11, 26, 7, '#dfd3bc'); // Torn page corner glint
        fillPx(c, rcx + 38, rcy + 34, 8, 5, '#9e2033');  // Broken wax crumbs
      } else {
        outlinedBox(c, rcx, rcy, 84, 34, '#261b18', '#45322c', '#140e0c', OUTLINE_DARK);
        // Iron & brass reinforcement straps
        fillPx(c, rcx + 10, rcy + 1, 6, 32, '#4c5363');
        fillPx(c, rcx + 68, rcy + 1, 6, 32, '#4c5363');
        fillPx(c, rcx + 2, rcy + 13, 80, 5, '#9e793e');
        // 3 gleaming Roman brass lock rings (VII - XII - XIII)
        for (let w = 0; w < 3; w++) {
          outlinedBox(c, rcx + 24 + w * 13, rcy + 10, 10, 12, '#cfa355', '#fae09e', '#785a28', OUTLINE_DARK);
        }
      }

      // 3. INFIRMARY LOCKED INCENSE DRAWER (56, 128) — brass padlock or open drawer + smoke wisp
      const idx = L(40) + 33, idy = L(116) + 23;
      if (unlocked.includes('infirmary_drawer')) {
        outlinedBox(c, idx, idy + 4, 24, 14, '#452c23', '#634134', '#211410', OUTLINE_DARK);
        fillPx(c, idx + 5, idy + 6, 13, 6, '#e6d7b8'); // Yellowed Liora note!
      } else {
        outlinedBox(c, idx + 8, idy + 4, 8, 9, '#d4a855', '#fae09e', '#785a28', OUTLINE_DARK);
      }
      // Subtle curling incense wisp
      const wispShift = Math.round(Math.sin(nowMs * 0.003) * 3);
      fillPx(c, idx + 10 + wispShift, idy - 10, 3, 6, 'rgba(203, 213, 225, 0.18)');
      fillPx(c, idx + 12 - wispShift, idy - 18, 4, 6, 'rgba(203, 213, 225, 0.12)');

      // 4. NAVE HEARTH FIRE (242, 158) — warm flickering flames before Bell 1, cold blue ash after
      const hfx = L(221) + 18, hfy = L(138) + 28;
      if (!bell) {
        const f1 = flickPhase > 0 ? 3 : 0;
        const f2 = flickPhase < 0 ? 3 : 0;
        fillPx(c, hfx, hfy + 14, 22, 7, '#b45309');
        fillPx(c, hfx + 2, hfy + 6 + f1, 18, 12 - f1, '#ea580c');
        fillPx(c, hfx + 5, hfy + 2 + f2, 12, 13 - f2, '#f59e0b');
        fillPx(c, hfx + 8, hfy + 6, 6, 8, '#fef08a');
      } else {
        // Extinguished cold blue-gray ash & thin smoke wisp
        fillPx(c, hfx, hfy + 15, 22, 6, '#475569');
        fillPx(c, hfx + 4, hfy + 13, 14, 5, '#64748b');
        fillPx(c, hfx + 9 + wispShift, hfy + 2, 4, 9, 'rgba(148, 163, 184, 0.22)');
      }

      // 5. NAVE CRYPT GRATE POST-BELL ASH INSCRIPTION & RESONANCE
      if (bell) {
        const pulseA = this.reduceFlashing ? 0.28 : (0.20 + 0.12 * Math.sin(nowMs * 0.005));
        c.fillStyle = `rgba(190, 58, 82, ${pulseA.toFixed(3)})`;
        c.fillRect(L(296), L(207), L(48), L(46));
        // Subtle ash-finger writing trace along bottom rim of grate
        fillPx(c, L(304), L(256), 44, 3, 'rgba(203, 213, 225, 0.55)');
        fillPx(c, L(310), L(258), 30, 2, 'rgba(226, 232, 240, 0.42)');
      }

      // 6. FLICKERING CANDLE FLAMES ACROSS ALL 7 ROOMS
      const candles = [
        [44.5, 214.5],                 // Cell bedside candle
        [156, 194], [216, 194],        // West Hall upper sconces
        [156, 296], [216, 296],        // West Hall lower sconces
        [88, 52], [190, 54],           // Infirmary candles
        [273, 80.5], [276, 79.5], [279, 80.5], // Nave NW candelabra
        [361, 80.5], [364, 79.5], [367, 80.5], // Nave NE candelabra
        [273, 328.5], [276, 327.5], [279, 328.5], // Nave SW candelabra
        [361, 328.5], [364, 327.5], [367, 328.5], // Nave SE candelabra
        [293, 204], [347, 204], [293, 255], [347, 255], // Grate corner votives (snuffed on Bell 1!)
        [482, 70], [526, 70],          // Library desk candles
        [542, 231], [547, 231], [565, 231], [570, 231]  // Chapel Altar tapers
      ];

      for (let i = 0; i < candles.length; i++) {
        const [lx, ly] = candles[i];
        const cx = L(lx), cy = L(ly);
        // Snuff out the 4 grate votive candles when Bell 1 tolls (matching narrative!)
        const isGrateVotive = (ly === 204 || ly === 255) && lx > 290 && lx < 350;
        if (isGrateVotive) {
          fillPx(c, cx - 2, cy, 4, 6, '#dfd5c0');
          if (bell) {
            fillPx(c, cx - 1, cy - 5, 2, 4, 'rgba(148, 163, 184, 0.35)');
            continue;
          }
        }
        // Wall sconce iron bracket for West Hall
        if (lx === 156 || lx === 216) {
          outlinedBox(c, cx - 3, cy + 2, 6, 9, '#2d3240', '#4d556b', '#171a22', OUTLINE_DARK);
          fillPx(c, cx - 2, cy - 4, 4, 7, '#e6dcc5');
        }
        const sway = this.reduceFlashing ? 0 : (((Math.sin(nowMs * 0.011 + i * 1.9) > 0.35) ? 1 : 0));
        fillPx(c, cx - 2 + sway, cy - 6, 4, 5, '#f59e0b');
        fillPx(c, cx - 1 + sway, cy - 5, 2, 3, '#fef9c3');
      }

      // 7. Subtle warm thermal aura on Room IV Warm Bed before Bell 1
      if (!bell) {
        c.fillStyle = 'rgba(217, 119, 6, 0.09)';
        c.fillRect(L(42), L(318), L(38), L(25));
      }
    }

    // =======================================================================
    // SWORD OF CONVALLARIA-STYLE 3-HEAD-TALL 2.5D PIXEL CHARACTERS (~36x54 px)
    // =======================================================================
    _getActorCostume(id) {
      const CAST_SPECS = {
        eiren: {
          skin: '#dfd0c2', skinSh: '#b8a290',
          hair: '#222631', hairHi: '#414a5e',
          coat: '#262933', coatHi: '#383d4d', coatSh: '#15171f',
          inner: '#6e2431', accent: '#d6a85c', scarf: '#505463',
          boots: '#1b1719', kind: 'eiren'
        },
        soren: {
          skin: '#d6c7ba', skinSh: '#ae9c8e',
          hair: '#1b1d24', hairHi: '#343845',
          coat: '#2b161d', coatHi: '#45222d', coatSh: '#170b0f',
          inner: '#8c2633', accent: '#cfa65c',
          boots: '#1a1416', kind: 'soren'
        },
        caelan: {
          skin: '#d8beab', skinSh: '#ae917c',
          hair: '#2d2624', hairHi: '#524642',
          coat: '#434957', coatHi: '#687185', coatSh: '#242833',
          inner: '#7d202e', accent: '#a82c3d',
          boots: '#241e1c', kind: 'caelan'
        },
        mara: {
          skin: '#e2cbb8', skinSh: '#ba9d88',
          hair: '#3b2621', hairHi: '#63433a',
          coat: '#4d403a', coatHi: '#66564e', coatSh: '#2e2522',
          inner: '#dfd2c3', accent: '#b97b62',
          boots: '#29201d', kind: 'mara'
        },
        ilyas: {
          skin: '#d7c3b2', skinSh: '#b09884',
          hair: '#757b8a', hairHi: '#aeb6c7',
          coat: '#2b212e', coatHi: '#413245', coatSh: '#18121a',
          inner: '#7a592d', accent: '#d4a859',
          boots: '#1c171c', kind: 'ilyas'
        },
        aldric: {
          skin: '#cfb49e', skinSh: '#a68b74',
          hair: '#52565e', hairHi: '#838894',
          coat: '#453e37', coatHi: '#5e554c', coatSh: '#292420',
          inner: '#6b655e', accent: '#9ca3b0',
          boots: '#36302b', kind: 'aldric'
        },
        vesper: {
          skin: '#dfd3ca', skinSh: '#b8a89c',
          hair: '#231f2b', hairHi: '#494159',
          coat: '#242030', coatHi: '#39334d', coatSh: '#14111c',
          inner: '#6e2537', accent: '#a899c4',
          boots: '#1a1721', kind: 'vesper'
        },
        orin: {
          skin: '#d9bea8', skinSh: '#b3957d',
          hair: '#4a3728', hairHi: '#735741',
          coat: '#3d352b', coatHi: '#574c3e', coatSh: '#241f19',
          inner: '#7d5c34', accent: '#e0a54c',
          boots: '#261e18', kind: 'orin'
        }
      };
      return CAST_SPECS[id] || CAST_SPECS.eiren;
    }

    _drawCharacterSprite(c, id, lx, ly, facing, isWalking, nowMs, bell) {
      const p = this._getActorCostume(id);
      const cx = L(lx);
      const cy = L(ly);

      // 4-phase walk animation + gentle idle breathing
      const walkAngle = nowMs * 0.013;
      const walkSin = isWalking ? Math.sin(walkAngle) : 0;
      const stride = isWalking ? Math.round(walkSin * 4) : 0;
      const armSwing = isWalking ? Math.round(walkSin * 3) : 0;
      const bob = isWalking
        ? -Math.abs(Math.round(Math.sin(walkAngle) * 2))
        : (Math.sin(nowMs * 0.0032 + lx * 0.5) > 0.35 ? -1 : 0);

      const dirX = facing === 'east' ? 1 : (facing === 'west' ? -1 : 0);
      const isNorth = facing === 'north';

      // 1. Grounded contact shadow + uncanny leaning secondary shadow
      const uncannyShift = bell ? -14 : (lx < 220 ? 10 : -7);
      c.fillStyle = 'rgba(8, 10, 18, 0.24)';
      c.beginPath();
      c.ellipse(cx + uncannyShift, cy + 4, 18, 6, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(4, 6, 11, 0.56)';
      c.beginPath();
      c.ellipse(cx, cy + 5, 14, 6, 0, 0, Math.PI * 2);
      c.fill();

      // 2. Back Cape / Long Hair Layer (drawn behind legs & torso when facing south/side)
      const hy = cy - 46 + bob; // Top of head region
      const ty = cy - 26 + bob; // Top of torso region

      if (p.kind === 'caelan') {
        // Ragged crimson knight cape
        const capeX = dirX === 1 ? cx - 13 : (dirX === -1 ? cx + 1 : cx - 11);
        outlinedBox(c, capeX - (stride >> 1), ty + 1, 14, 21, '#751f2b', '#9f2a3a', '#451018', OUTLINE_DARK);
      } else if (p.kind === 'eiren') {
        outlinedBox(c, cx - 11 - dirX * 2, ty + 2, 22, 19, p.coatSh, p.coat, OUTLINE_DARK, OUTLINE_DARK);
      } else if (p.kind === 'vesper') {
        outlinedBox(c, cx - 10 - dirX, hy + 10, 20, 24, p.hair, p.hairHi, OUTLINE_DARK, OUTLINE_DARK);
      }

      // 3. Alternating 2.5D Boots (4-phase walk lift & stride)
      const bootL_Y = cy - 7 + (stride > 0 ? -2 : 0);
      const bootR_Y = cy - 7 + (stride < 0 ? -2 : 0);
      const bootL_X = cx - 8 + (dirX !== 0 ? stride : (stride >> 1));
      const bootR_X = cx + 2 - (dirX !== 0 ? stride : (stride >> 1));
      outlinedBox(c, bootL_X, bootL_Y, 6, 10, p.boots, '#4a4240', '#0f0c0d', OUTLINE_DARK);
      outlinedBox(c, bootR_X, bootR_Y, 6, 10, p.boots, '#4a4240', '#0f0c0d', OUTLINE_DARK);
      if (p.kind === 'aldric') {
        // Stone-dust-stained boot toes
        fillPx(c, bootL_X + 1, bootL_Y + 6, 4, 2, '#7d828f');
        fillPx(c, bootR_X + 1, bootR_Y + 6, 4, 2, '#7d828f');
      }

      // 4. Lower Robe / Skirt / Split Coat Hem
      const isRobed = (p.kind === 'soren' || p.kind === 'ilyas' || p.kind === 'mara' || p.kind === 'vesper');
      if (isRobed) {
        outlinedBox(c, cx - 10, cy - 15 + bob, 20, 12, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        if (!isNorth && p.kind === 'mara') {
          // Cream healer's apron skirt front
          outlinedBox(c, cx - 6 + dirX * 2, cy - 15 + bob, 12, 11, p.inner, '#f2e6d8', '#b5a494', OUTLINE_DARK);
        } else if (!isNorth && p.kind === 'soren') {
          fillPx(c, cx - 2 + dirX * 2, cy - 15 + bob, 4, 11, p.accent); // Gold bell-monk stole
        } else if (!isNorth && p.kind === 'ilyas') {
          fillPx(c, cx - 2 + dirX * 2, cy - 15 + bob, 4, 10, p.accent);
        }
      } else {
        // Tactical trousers + split coat tails swaying
        outlinedBox(c, cx - 7, cy - 14 + bob, 14, 8, '#1f222b', '#313645', '#13151c', OUTLINE_DARK);
        outlinedBox(c, cx - 10 - (stride >> 1), cy - 15 + bob, 6, 9, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        outlinedBox(c, cx + 4 + (stride >> 1), cy - 15 + bob, 6, 9, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
      }

      // 5. Torso, Costume Vestments, Pauldrons & Belt
      const tw = (p.kind === 'caelan' || p.kind === 'aldric') ? 20 : 18;
      outlinedBox(c, cx - (tw >> 1), ty, tw, 14, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);

      if (!isNorth) {
        // Front inner tunic / tabard / shawl details shifted by facing profile
        const fx = cx + dirX * 2;
        fillPx(c, fx - 4, ty + 2, 8, 10, p.inner);

        if (p.kind === 'eiren') {
          // Wrapped gray scribe scarf + gold clasp
          outlinedBox(c, cx - 8, ty - 1, 16, 5, p.scarf, '#6d7387', '#323540', OUTLINE_DARK);
          fillPx(c, fx - 1, ty + 4, 3, 2, p.accent);
        } else if (p.kind === 'soren') {
          // Crimson trim + gold liturgical stole & bell cross
          fillPx(c, fx - 4, ty + 1, 8, 3, '#a3333d');
          fillPx(c, fx - 2, ty + 2, 4, 11, p.accent);
          fillPx(c, fx - 4, ty + 6, 8, 2, p.accent);
        } else if (p.kind === 'caelan') {
          // Tarnished steel breastplate + crimson sash
          outlinedBox(c, cx - 7, ty + 2, 14, 10, '#4e5566', '#7b859c', '#2b303b', OUTLINE_DARK);
          fillPx(c, fx - 5, ty + 3, 4, 8, '#8f2433');
        } else if (p.kind === 'mara') {
          // Healer apron bib + leather herb pouch & tiny green vial at hip
          fillPx(c, fx - 5, ty + 3, 10, 10, p.inner);
          outlinedBox(c, cx + 5, ty + 9, 6, 6, '#6e4730', '#966345', '#3d2619', OUTLINE_DARK);
          fillPx(c, cx - 8, ty + 10, 3, 4, '#68b096');
        } else if (p.kind === 'ilyas') {
          // Gold-trimmed archivist collar
          fillPx(c, fx - 5, ty + 1, 2, 11, p.accent);
          fillPx(c, fx + 3, ty + 1, 2, 11, p.accent);
        } else if (p.kind === 'aldric') {
          // Stonemason tool belt & steel chisel
          fillPx(c, cx - 9, ty + 10, 18, 3, '#2b211a');
          fillPx(c, fx - 2, ty + 10, 4, 3, '#ad8849');
          fillPx(c, cx + 6, ty + 9, 3, 7, '#a3abb8'); // Chisel
        } else if (p.kind === 'vesper') {
          // Draped burgundy mourning choir shawl & lavender brooch
          outlinedBox(c, cx - 9, ty + 1, 18, 8, '#6b2435', '#8f3449', '#3d121d', OUTLINE_DARK);
          fillPx(c, fx - 1, ty + 3, 3, 3, p.accent);
        } else if (p.kind === 'orin') {
          // Diagonal leather messenger strap & satchel
          fillPx(c, fx - 6, ty + 2, 4, 4, '#7d5736');
          fillPx(c, fx - 2, ty + 6, 4, 4, '#7d5736');
          outlinedBox(c, cx - 10, ty + 8, 7, 7, '#6e4b2c', '#946740', '#3d2816', OUTLINE_DARK);
        }
      } else {
        // Back view cloak folds & hoods
        fillPx(c, cx - 6, ty + 2, 12, 11, p.coat);
        fillPx(c, cx - 1, ty + 3, 2, 10, p.coatSh);
        if (p.kind === 'eiren') {
          outlinedBox(c, cx - 8, ty - 1, 16, 5, p.scarf, '#6d7387', '#323540', OUTLINE_DARK);
        } else if (p.kind === 'vesper') {
          outlinedBox(c, cx - 9, ty + 1, 18, 8, '#6b2435', '#8f3449', '#3d121d', OUTLINE_DARK);
        }
      }

      // 6. Arms, Shoulders & Held Character Props
      const armL_Y = ty + 2 + armSwing;
      const armR_Y = ty + 2 - armSwing;
      outlinedBox(c, cx - (tw >> 1) - 4, armL_Y, 6, 11, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
      outlinedBox(c, cx + (tw >> 1) - 2, armR_Y, 6, 11, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
      // Hands
      fillPx(c, cx - (tw >> 1) - 3, armL_Y + 9, 4, 3, p.skin);
      fillPx(c, cx + (tw >> 1) - 1, armR_Y + 9, 4, 3, p.skin);

      // Character-specific shoulder / hand props!
      if (p.kind === 'eiren') {
        // Glinting silver Vareth ring on left hand!
        fillPx(c, cx - (tw >> 1) - 2, armL_Y + 10, 2, 2, '#f1f5f9');
      } else if (p.kind === 'caelan') {
        // Steel shoulder pauldrons + sword pommel at hip
        outlinedBox(c, cx - 14, ty - 1, 8, 7, '#5d667a', '#94a0b8', '#2e3340', OUTLINE_DARK);
        outlinedBox(c, cx + 6, ty - 1, 8, 7, '#5d667a', '#94a0b8', '#2e3340', OUTLINE_DARK);
        outlinedBox(c, cx - 13, ty + 10, 5, 5, '#c99e52', '#f0cb84', '#6e5223', OUTLINE_DARK);
      } else if (p.kind === 'ilyas' && !isNorth) {
        // Held parchment scroll / folio in hand
        outlinedBox(c, cx + 7, armR_Y + 5, 7, 9, '#e6dac3', '#faf0dc', '#a89c84', OUTLINE_DARK);
      } else if (p.kind === 'orin') {
        // Held unlit brass lantern hanging at Orin's side!
        const lxOff = dirX === -1 ? cx - 16 : cx + 10;
        fillPx(c, lxOff + 2, armR_Y + 9, 3, 3, '#a87e3e');
        outlinedBox(c, lxOff, armR_Y + 11, 8, 11, '#4f5d73', '#8ca0bd', '#262e3b', OUTLINE_DARK);
        fillPx(c, lxOff + 1, armR_Y + 11, 6, 2, '#d99f4c');
        fillPx(c, lxOff + 1, armR_Y + 20, 6, 2, '#d99f4c');
      }

      // 7. 3-Head-Tall Expressive Chibi Head, Face & Layered Hair / Hood (20x20 px)
      const headX = cx - 9 + dirX;
      if (isNorth) {
        // Full back of head / hood / bun
        const backCol = (p.kind === 'soren' || p.kind === 'orin') ? p.coat : p.hair;
        const backHi = (p.kind === 'soren' || p.kind === 'orin') ? p.coatHi : p.hairHi;
        outlinedBox(c, cx - 10, hy, 20, 20, backCol, backHi, OUTLINE_DARK, OUTLINE_DARK);
        if (p.kind === 'mara') {
          // Tied low chestnut bun on back of head
          outlinedBox(c, cx - 5, hy + 12, 10, 7, p.hair, p.hairHi, OUTLINE_DARK, OUTLINE_DARK);
        }
        return;
      }

      // Face base with chin shadow
      outlinedBox(c, headX, hy + 2, 18, 18, p.skin, p.skin, p.skinSh, OUTLINE_DARK);

      // Coarse stonemason beard for Aldric / facial scar for Caelan
      if (p.kind === 'aldric') {
        outlinedBox(c, headX + 1, hy + 13, 16, 8, p.hair, p.hairHi, '#2b2d33', OUTLINE_DARK);
      } else if (p.kind === 'caelan') {
        fillPx(c, headX + 12 + dirX, hy + 9, 2, 6, '#943843');
      }

      // Expressive pixel eyes with iris + catchlight (shifted for east/west 3/4 profile!)
      const eyeShift = dirX * 2;
      const eyeY = hy + 10;
      const leftEyeX = headX + 4 + eyeShift;
      const rightEyeX = headX + 11 + eyeShift;

      if (p.kind === 'vesper') {
        // Dark mourning eyepatch over left eye + strap!
        fillPx(c, headX + 1, eyeY - 2, 16, 2, '#171421');
        fillPx(c, leftEyeX - 1, eyeY - 1, 5, 5, '#12101a');
        fillPx(c, rightEyeX, eyeY, 3, 4, '#11131a');
        fillPx(c, rightEyeX, eyeY, 2, 2, '#e2e8f0');
      } else {
        if (dirX !== 1) {
          fillPx(c, leftEyeX, eyeY, 3, 4, '#11131a');
          fillPx(c, leftEyeX, eyeY, 2, 1, '#f1f5f9');
        }
        if (dirX !== -1) {
          fillPx(c, rightEyeX, eyeY, 3, 4, '#11131a');
          fillPx(c, rightEyeX, eyeY, 2, 1, '#f1f5f9');
        }
        // Ilyas's glinting round brass spectacles!
        if (p.kind === 'ilyas') {
          fillPx(c, leftEyeX - 1, eyeY - 1, 5, 1, '#deb362');
          fillPx(c, rightEyeX - 1, eyeY - 1, 5, 1, '#deb362');
          fillPx(c, leftEyeX + 3, eyeY + 1, 3, 1, '#deb362');
          fillPx(c, leftEyeX - 1, eyeY + 4, 5, 1, '#c89d54');
          fillPx(c, rightEyeX - 1, eyeY + 4, 5, 1, '#c89d54');
        }
      }

      // Layered Hair / Monk Hood / Bangs & Specular Highlights
      if (p.kind === 'soren') {
        // Deep pointed crimson-lined monk hood casting solemn brow shadow
        outlinedBox(c, headX - 2, hy - 2, 22, 9, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        outlinedBox(c, headX - 2, hy + 5, 5, 14, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        outlinedBox(c, headX + 15, hy + 5, 5, 14, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        fillPx(c, headX + 3, hy + 7, 12, 2, 'rgba(10, 8, 12, 0.45)');
      } else if (p.kind === 'orin') {
        // Travel cloak hood pushed slightly back with messy chestnut bangs
        outlinedBox(c, headX - 2, hy - 1, 22, 8, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        fillPx(c, headX + 2, hy + 5, 6, 4, p.hair);
        fillPx(c, headX + 10, hy + 5, 5, 3, p.hairHi);
        outlinedBox(c, headX - 2, hy + 6, 4, 12, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
        outlinedBox(c, headX + 16, hy + 6, 4, 12, p.coat, p.coatHi, p.coatSh, OUTLINE_DARK);
      } else {
        // Rich sculpted hair crown + parted bangs + sidelocks
        outlinedBox(c, headX - 1, hy - 1, 20, 8, p.hair, p.hairHi, OUTLINE_DARK, OUTLINE_DARK);
        fillPx(c, headX + 4, hy + 1, 8, 2, p.hairHi);
        // Sidelocks & bangs per character
        fillPx(c, headX, hy + 6, 4, 6, p.hair);
        fillPx(c, headX + 14, hy + 6, 4, 6, p.hair);
        if (p.kind === 'eiren') {
          fillPx(c, headX + 3, hy + 6, 5, 3, p.hair);
          fillPx(c, headX + 11, hy + 6, 4, 3, p.hair);
        } else if (p.kind === 'mara') {
          // Side bun visible in profile/front
          outlinedBox(c, headX + (dirX === -1 ? 15 : -4), hy + 10, 6, 7, p.hair, p.hairHi, OUTLINE_DARK, OUTLINE_DARK);
        } else if (p.kind === 'vesper') {
          fillPx(c, headX - 1, hy + 6, 4, 13, p.hair);
          fillPx(c, headX + 15, hy + 6, 4, 13, p.hair);
        }
      }
    }

    _drawTargetReticle(c, nearestTarget, nowMs) {
      if (!nearestTarget) return;
      const t = nearestTarget.target;
      const isNpc = nearestTarget.type === 'npc';
      const cx = L(t.x);
      const cy = L(t.y);
      const pulse = this.reduceFlashing ? 0.82 : (0.65 + 0.30 * Math.sin(nowMs * 0.006));
      const floatOff = this.reduceFlashing ? 0 : Math.round(Math.sin(nowMs * 0.005) * 3);

      // 1. Warm golden ground aura ring
      c.save();
      c.fillStyle = `rgba(214, 168, 92, ${(0.14 * pulse).toFixed(3)})`;
      c.beginPath();
      c.ellipse(cx, cy + 4, isNpc ? 22 : 26, isNpc ? 10 : 13, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = `rgba(235, 192, 114, ${(0.62 * pulse).toFixed(3)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(cx, cy + 4, isNpc ? 20 : 24, isNpc ? 9 : 11, 0, 0, Math.PI * 2);
      c.stroke();

      // 2. Crisp 4-corner Gothic Gold Filigree Brackets
      const bx = cx - 24;
      const by = (isNpc ? cy - 52 : cy - 34) + floatOff;
      const bw = 48;
      const bh = isNpc ? 60 : 46;
      const arm = 9;
      const gold = `rgba(242, 203, 128, ${pulse.toFixed(2)})`;

      fillPx(c, bx - 1, by - 1, arm + 2, 4, OUTLINE_DARK);
      fillPx(c, bx - 1, by - 1, 4, arm + 2, OUTLINE_DARK);
      fillPx(c, bx, by, arm, 2, gold);
      fillPx(c, bx, by, 2, arm, gold);

      fillPx(c, bx + bw - arm - 1, by - 1, arm + 2, 4, OUTLINE_DARK);
      fillPx(c, bx + bw - 3, by - 1, 4, arm + 2, OUTLINE_DARK);
      fillPx(c, bx + bw - arm, by, arm, 2, gold);
      fillPx(c, bx + bw - 2, by, 2, arm, gold);

      fillPx(c, bx - 1, by + bh - 3, arm + 2, 4, OUTLINE_DARK);
      fillPx(c, bx - 1, by + bh - arm - 1, 4, arm + 2, OUTLINE_DARK);
      fillPx(c, bx, by + bh - 2, arm, 2, gold);
      fillPx(c, bx, by + bh - arm, 2, arm, gold);

      fillPx(c, bx + bw - arm - 1, by + bh - 3, arm + 2, 4, OUTLINE_DARK);
      fillPx(c, bx + bw - 3, by + bh - arm - 1, 4, arm + 2, OUTLINE_DARK);
      fillPx(c, bx + bw - arm, by + bh - 2, arm, 2, gold);
      fillPx(c, bx + bw - 2, by + bh - arm, 2, arm, gold);

      // 3. Floating Golden Gothic Diamond Crest above target
      const dy = by - 10;
      fillPx(c, cx - 4, dy - 1, 8, 8, OUTLINE_DARK);
      fillPx(c, cx - 1, dy - 4, 2, 14, OUTLINE_DARK);
      fillPx(c, cx - 3, dy + 1, 6, 4, '#e6b86a');
      fillPx(c, cx - 1, dy - 2, 2, 10, '#fae09e');
      c.restore();
    }

    _drawAshParticles(c, dtSec, bell) {
      for (const m of this.ashMotes) {
        m.x += m.vx * dtSec;
        m.y += (m.ember && !bell ? -m.vy * 0.45 : m.vy) * dtSec;
        if (m.x < 0) m.x += LOGICAL_W;
        if (m.y > LOGICAL_H) m.y -= LOGICAL_H;
        if (m.y < 0) m.y += LOGICAL_H;

        const px = L(m.x);
        const py = L(m.y);
        if (m.ember && !bell) {
          c.fillStyle = `rgba(245, 180, 78, ${(m.alpha + 0.22).toFixed(2)})`;
          c.fillRect(px, py, m.size + 1, m.size + 1);
        } else {
          c.fillStyle = `rgba(212, 220, 234, ${m.alpha.toFixed(2)})`;
          c.fillRect(px, py, m.size + 1, m.size + 1);
        }
      }
    }

    // =======================================================================
    // MAIN FRAME RENDER PIPELINE
    // =======================================================================
    render(state, nearestTarget, isWalking, nowMs, dtSec) {
      this.resize();
      const bell = state.bellCount > 0;

      // Smooth camera tracking Eiren
      const lerp = 1 - Math.exp(-8 * Math.min(dtSec, 0.05));
      this.cam.x += (state.player.x - this.cam.x) * lerp;
      this.cam.y += (state.player.y - this.cam.y) * lerp;

      let shakeX = 0, shakeY = 0;
      if (!this.reduceFlashing && nowMs < this.shakeUntilMs) {
        const t = (this.shakeUntilMs - nowMs) / 1800;
        shakeX = Math.sin(nowMs * 0.055) * this.shakeAmp * t;
        shakeY = Math.cos(nowMs * 0.047) * this.shakeAmp * t;
      }

      // 1. Compose 1920x1320 3x supersampled pixel-art world buffer
      const wc = this.worldCtx;
      wc.drawImage(this.staticCanvas, 0, 0);
      this._drawDynamicDetails(wc, state, nowMs);

      // Golden Gothic target aura & reticle (drawn around target)
      if (nearestTarget) {
        this._drawTargetReticle(wc, nearestTarget, nowMs);
      }

      // Y-sorted 2.5D actors (Eiren + 7 NPCs)
      const actors = [
        { id: 'eiren', x: state.player.x, y: state.player.y, facing: state.player.facing, walking: isWalking },
        ...this.data.npcs.map((n) => ({ id: n.id, x: n.x, y: n.y, facing: n.facing, walking: false }))
      ];
      actors.sort((a, b) => a.y - b.y);
      for (const a of actors) {
        this._drawCharacterSprite(wc, a.id, a.x, a.y, a.facing, a.walking, nowMs, bell);
      }

      this._drawAshParticles(wc, dtSec, bell);

      // 2. Present via HD-2D WebGL dynamic lighting shader OR crisp 2D fallback
      const baseScale = Math.min(this.canvas.width / LOGICAL_W, this.canvas.height / LOGICAL_H);
      const effScale = baseScale * this.zoom;
      // Keep the viewport inside the world so no black void shows beside the abbey
      const halfW = this.canvas.width / (2 * effScale);
      const halfH = this.canvas.height / (2 * effScale);
      const clampAxis = (v, half, size) => (half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, v)));
      const camX = clampAxis(this.cam.x, halfW, LOGICAL_W) + shakeX;
      const camY = clampAxis(this.cam.y, halfH, LOGICAL_H) + shakeY;

      let usedWebGL = false;
      const sh = this._ensureWebGL();
      if (sh && sh.gl) {
        const gl = sh.gl;
        const u = sh.u;
        gl.viewport(0, 0, sh.canvas.width, sh.canvas.height);
        gl.useProgram(sh.program);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sh.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.worldCanvas);
        gl.uniform1i(u.worldTex, 0);

        gl.uniform2f(u.screenSize, sh.canvas.width, sh.canvas.height);
        gl.uniform2f(u.worldSize, LOGICAL_W, LOGICAL_H);
        gl.uniform2f(u.texelSize, 1.0 / BUF_W, 1.0 / BUF_H);
        gl.uniform2f(u.camCenter, camX, camY);
        gl.uniform1f(u.scale, effScale);
        gl.uniform1f(u.time, nowMs * 0.001);
        gl.uniform3f(u.ambient, bell ? 0.36 : 0.45, bell ? 0.40 : 0.45, bell ? 0.52 : 0.52);
        gl.uniform1f(u.bellFactor, bell ? 1.0 : 0.0);

        const flickA = this.reduceFlashing ? 1.0 : (0.93 + 0.07 * Math.sin(nowMs * 0.0075));
        const flickB = this.reduceFlashing ? 1.0 : (0.94 + 0.06 * Math.cos(nowMs * 0.0092 + 1.4));

        const lights = [
          // 0: Eiren subtle warm exploration aura
          [state.player.x, state.player.y - 8, 96, 0.98, 0.82, 0.58, 0.78 * flickA],
          // 1: Nave Hearth (blazing warm orange before Bell 1, cold ash blue after)
          [238, 158, 128, bell ? 0.36 : 1.0, bell ? 0.46 : 0.60, bell ? 0.70 : 0.26, bell ? 0.32 : 1.08 * flickB],
          // 2: Nave Bell Crypt Grate eerie resonance
          [320, 230, 114, bell ? 0.78 : 0.46, bell ? 0.22 : 0.52, bell ? 0.34 : 0.70, bell ? 0.88 : 0.42],
          // 3: Nave North Portrait & Upper Candelabras
          [320, 88, 126, 0.98, 0.76, 0.44, (bell ? 0.58 : 0.86) * flickA],
          // 4: Nave South Candelabras & Frosted Gate contrast
          [320, 336, 120, 0.82, 0.74, 0.58, 0.72 * flickB],
          // 5: Infirmary Mara's Apothecary Workbench & Lamp
          [134, 82, 128, 0.98, 0.78, 0.48, 0.84 * flickA],
          // 6: Cell Bedside Candle & Window contrast
          [56, 212, 92, 0.88, 0.76, 0.56, 0.68 * flickB],
          // 7: Room IV Uncanny Lingering Bed Warmth
          [66, 330, 86, 0.84, 0.36, 0.40, bell ? 0.22 : 0.60],
          // 8: West Hall Wall Sconces
          [186, 248, 108, 0.95, 0.68, 0.38, 0.66 * flickA],
          // 9: Library Archivist Desk & Registry Lectern
          [488, 106, 134, 1.0, 0.76, 0.44, 0.90 * flickB],
          // 10: Library Ritual Chest Alcove
          [572, 80, 82, 0.92, 0.72, 0.42, 0.54],
          // 11: Chapel Ashen Altar 12 Tapers + Stained Glass Moonbeam
          [556, 248, 128, 0.74, 0.78, 0.96, 0.82 * flickA],
          // 12: Chapel Pews & Orin's Corner
          [486, 326, 104, 0.62, 0.70, 0.90, 0.56]
        ];

        const posRad = new Float32Array(16 * 4);
        const colInt = new Float32Array(16 * 4);
        for (let i = 0; i < lights.length; i++) {
          posRad[i * 4] = lights[i][0];
          posRad[i * 4 + 1] = lights[i][1];
          posRad[i * 4 + 2] = lights[i][2];
          posRad[i * 4 + 3] = 0;
          colInt[i * 4] = lights[i][3];
          colInt[i * 4 + 1] = lights[i][4];
          colInt[i * 4 + 2] = lights[i][5];
          colInt[i * 4 + 3] = lights[i][6];
        }
        gl.uniform1i(u.lightCount, lights.length);
        gl.uniform4fv(u.lightsPosRad, posRad);
        gl.uniform4fv(u.lightsColInt, colInt);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        this.ctx.drawImage(sh.canvas, 0, 0);
        usedWebGL = true;
      }

      if (!usedWebGL) {
        // High-detail 2D Fallback (Low Graphics mode) — draws crisp 1920x1320 buffer + subtle radial vignette
        const ctx = this.ctx;
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(0, 0, cw, ch);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(cw * 0.5, ch * 0.5);
        ctx.scale(effScale, effScale);
        ctx.translate(-camX, -camY);
        ctx.drawImage(this.worldCanvas, 0, 0, BUF_W, BUF_H, 0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();

        const vig = ctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.25, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(5, 7, 12, 0.58)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cw, ch);
      }

      // 3. Razor-sharp Vietnamese screen-space room plates, NPC badges & [E] prompt
      this._drawScreenOverlays(state, nearestTarget, camX, camY, effScale);
    }

    _worldToScreen(wx, wy, camX, camY, effScale) {
      return {
        x: (wx - camX) * effScale + this.canvas.width * 0.5,
        y: (wy - camY) * effScale + this.canvas.height * 0.5
      };
    }

    _drawScreenOverlays(state, nearestTarget, camX, camY, effScale) {
      const ctx = this.ctx;
      const dpr = this.dpr || 1;
      const activeRoomId = state.player && state.player.roomId;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 1. Clean Vietnamese Room Header Plates (Segoe UI / Tahoma — zero broken Georgia diacritics!)
      const roomFontPx = Math.max(10, Math.round(10.5 * dpr));
      ctx.font = `600 ${roomFontPx}px ${UI_FONT}`;
      for (const r of Object.values(this.data.rooms)) {
        const pt = this._worldToScreen(r.x + r.w * 0.5, r.y + 5.5, camX, camY, effScale);
        if (pt.x < -120 || pt.x > this.canvas.width + 120 || pt.y < -40 || pt.y > this.canvas.height + 40) continue;

        const isCurrent = r.id === activeRoomId;
        const text = r.shortLabel;
        const tw = ctx.measureText(text).width;
        const pw = tw + 16 * dpr;
        const ph = 17 * dpr;
        const px = pt.x - pw * 0.5;
        const py = pt.y - ph * 0.5;

        roundPill(ctx, px, py, pw, ph, 4 * dpr);
        ctx.fillStyle = isCurrent ? 'rgba(14, 16, 24, 0.84)' : 'rgba(10, 12, 18, 0.62)';
        ctx.fill();

        ctx.strokeStyle = isCurrent ? 'rgba(214, 168, 92, 0.65)' : 'rgba(148, 158, 178, 0.22)';
        ctx.lineWidth = Math.max(1, dpr * 0.9);
        ctx.stroke();

        ctx.fillStyle = isCurrent ? '#f0dfc0' : 'rgba(214, 204, 188, 0.68)';
        ctx.fillText(text, pt.x, pt.y + 0.5 * dpr);
      }

      // 2. Quiet Gothic NPC Name Pills
      const npcFontPx = Math.max(11, Math.round(11 * dpr));
      ctx.font = `600 ${npcFontPx}px ${UI_FONT}`;
      for (const npc of this.data.npcs) {
        if (nearestTarget && nearestTarget.type === 'npc' && nearestTarget.target.id === npc.id) {
          continue; // Upgraded to full [E] prompt below
        }
        const pt = this._worldToScreen(npc.x, npc.y - 22, camX, camY, effScale);
        if (pt.x < -80 || pt.x > this.canvas.width + 80 || pt.y < -40 || pt.y > this.canvas.height + 40) continue;

        const tw = ctx.measureText(npc.name).width;
        const pw = tw + 14 * dpr;
        const ph = 17 * dpr;
        const px = pt.x - pw * 0.5;
        const py = pt.y - ph * 0.5;

        roundPill(ctx, px, py, pw, ph, 4 * dpr);
        ctx.fillStyle = 'rgba(11, 13, 20, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 157, 84, 0.35)';
        ctx.lineWidth = Math.max(1, dpr * 0.8);
        ctx.stroke();

        ctx.fillStyle = '#e5d8c3';
        ctx.fillText(npc.name, pt.x, pt.y + 0.5 * dpr);
      }

      // 3. Interactive [E] Prompt Plaque above nearest target
      if (nearestTarget) {
        const t = nearestTarget.target;
        const yOff = nearestTarget.type === 'npc' ? -27 : -22;
        const pt = this._worldToScreen(t.x, t.y + yOff, camX, camY, effScale);

        const keyFontPx = Math.max(11, Math.round(11 * dpr));
        const labelFontPx = Math.max(12, Math.round(12.5 * dpr));

        ctx.font = `600 ${labelFontPx}px ${UI_FONT}`;
        const nameW = ctx.measureText(t.name).width;
        const badgeW = 20 * dpr;
        const padX = 10 * dpr;
        const gap = 8 * dpr;
        const pw = padX * 2 + badgeW + gap + nameW;
        const ph = 26 * dpr;
        const px = Math.max(8 * dpr, Math.min(this.canvas.width - pw - 8 * dpr, pt.x - pw * 0.5));
        const py = Math.max(8 * dpr, pt.y - ph * 0.5);

        // Outer shadow & obsidian-burgundy pill plate
        roundPill(ctx, px, py + 2 * dpr, pw, ph, 5 * dpr);
        ctx.fillStyle = 'rgba(4, 5, 9, 0.55)';
        ctx.fill();

        roundPill(ctx, px, py, pw, ph, 5 * dpr);
        ctx.fillStyle = 'rgba(15, 13, 20, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#d4a85c';
        ctx.lineWidth = Math.max(1.2, 1.3 * dpr);
        ctx.stroke();

        // Subtle gold underline accent
        ctx.fillStyle = 'rgba(212, 168, 92, 0.45)';
        ctx.fillRect(px + 8 * dpr, py + ph - 2 * dpr, pw - 16 * dpr, Math.max(1, dpr));

        // Golden [E] keycap badge
        const bx = px + padX;
        const by = py + (ph - 17 * dpr) * 0.5;
        roundPill(ctx, bx, by, badgeW, 17 * dpr, 3 * dpr);
        ctx.fillStyle = '#c89d54';
        ctx.fill();
        ctx.font = `700 ${keyFontPx}px ${UI_FONT}`;
        ctx.fillStyle = '#120f14';
        ctx.fillText('E', bx + badgeW * 0.5, by + 8.8 * dpr);

        // Crisp UTF-8 Vietnamese target name
        ctx.textAlign = 'left';
        ctx.font = `600 ${labelFontPx}px ${UI_FONT}`;
        ctx.fillStyle = '#f6ead3';
        ctx.fillText(t.name, bx + badgeW + gap, py + ph * 0.5 + 0.5 * dpr);
      }

      ctx.restore();
    }
  }

  const AbbeyMapAPI = {
    LOGICAL_W,
    LOGICAL_H,
    INTERACT_RANGE,
    findRoomAt,
    isPointInDoorway,
    canMoveTo,
    findNearestTarget,
    AbbeyRenderer
  };

  if (typeof window !== 'undefined') window.AbbeyMap = AbbeyMapAPI;
  if (typeof module !== 'undefined' && module.exports) module.exports = AbbeyMapAPI;
})();
