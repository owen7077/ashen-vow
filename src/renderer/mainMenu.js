(function () {
  'use strict';

  // =========================================================================
  // THE ASHEN VOW — Gothic Abbey Nave Night Vista WebGL Shader
  // Stained-Glass Rose Window, Pointed Lancet Colonnade, Wet Stone Candelabra
  // Reflections, Volumetric Pale Moonbeams, Drifting Ash Fog & Golden Embers
  // =========================================================================
  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;
    varying vec2 v_uv;
    uniform vec2 u_res;
    uniform float u_time;
    uniform vec2 u_mouse;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.03 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    vec3 acesFilm(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    // Pointed Gothic Lancet Arch SDF helper (0 inside opening, 1 outside)
    float lancetMask(vec2 q, float halfW, float baseH, float archK) {
      if (q.y < -baseH) return 0.0;
      float ay = max(q.y, 0.0);
      float curveW = halfW * (1.0 - pow(ay / max(archK, 0.001), 1.45));
      float w = q.y < 0.0 ? halfW : max(curveW, 0.0);
      return smoothstep(w + 0.006, w - 0.006, abs(q.x)) * smoothstep(-baseH - 0.006, -baseH + 0.006, q.y);
    }

    // Stained-Glass Gothic Rose Window procedural radiance
    vec3 roseWindow(vec2 q, float radius) {
      float r = length(q);
      if (r > radius + 0.015) return vec3(0.0);
      float ang = atan(q.y, q.x);

      // Radial 12-petal covenant tracery (XII names / XIII bell motif)
      float petals12 = abs(sin(ang * 6.0));
      float petals24 = abs(sin(ang * 12.0));
      float ring1 = abs(r - radius * 0.34);
      float ring2 = abs(r - radius * 0.68);
      float ringOuter = abs(r - radius * 0.95);

      float lead = 1.0;
      lead *= smoothstep(0.0035, 0.009, petals12 * r * 0.85);
      lead *= smoothstep(0.003, 0.007, ring1);
      lead *= smoothstep(0.004, 0.009, ring2);
      lead *= smoothstep(0.006, 0.013, ringOuter);
      if (r > radius * 0.68) {
        lead *= smoothstep(0.003, 0.0075, petals24 * r * 0.55);
      }

      // Stained glass palette: Vareth royal wine-crimson, sapphire-slate, tarnished gold, pale moon ash
      float sector = floor((ang + 3.14159265) / (6.2831853 / 12.0));
      float sHash = fract(sin(sector * 37.17) * 437.5);
      vec3 glassA = mix(vec3(0.58, 0.14, 0.24), vec3(0.24, 0.36, 0.58), step(0.45, sHash));
      glassA = mix(glassA, vec3(0.76, 0.56, 0.26), step(0.80, sHash));
      vec3 innerGlass = mix(vec3(0.72, 0.78, 0.90), vec3(0.68, 0.18, 0.28), smoothstep(0.06, radius * 0.34, r));
      vec3 glass = r < radius * 0.34 ? innerGlass : mix(glassA, vec3(0.46, 0.54, 0.74), smoothstep(radius * 0.34, radius * 0.95, r) * 0.45);

      // Subtle grime & moonlight transmission behind glass
      float mottling = 0.78 + 0.22 * noise(q * 48.0);
      float disc = smoothstep(radius + 0.005, radius - 0.005, r);
      return glass * lead * mottling * disc;
    }

    void main() {
      vec2 uv = v_uv;
      float aspect = u_res.x / max(u_res.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      vec2 par = (u_mouse - 0.5) * vec2(0.055, 0.032);

      // 1. Deep Ashen Night Sky behind the Cathedral Nave
      vec3 sky = mix(vec3(0.022, 0.028, 0.044), vec3(0.078, 0.092, 0.135), smoothstep(-0.25, 0.55, p.y));
      vec2 moonPos = vec2(0.16 * aspect, 0.22) + par * 0.55;
      float moonDist = length(p - moonPos);
      sky += vec3(0.32, 0.38, 0.52) * exp(-moonDist * 3.6) * 0.75;
      sky += vec3(0.46, 0.12, 0.20) * exp(-moonDist * 2.1) * (0.18 + 0.06 * sin(u_time * 0.45));
      float moonDisc = smoothstep(0.095, 0.088, moonDist);
      vec3 moonSurf = mix(vec3(0.86, 0.89, 0.95), vec3(0.56, 0.60, 0.68), fbm((p - moonPos) * 20.0));
      sky = mix(sky, moonSurf, moonDisc * 0.92);

      // 2. Far Sanctuary Wall, Grand Rose Window & Flanking Pointed Lancet Windows
      vec2 wallP = p - par * 0.85;
      vec3 wallStone = vec3(0.038, 0.042, 0.056) * (0.85 + 0.30 * noise(wallP * 28.0));

      // Central Gothic Rose Window at sanctuary focal point (shifted slightly right of left-aligned menu UI!)
      vec2 roseCenter = vec2(0.14 * aspect, 0.20);
      float roseR = 0.175;
      vec3 roseCol = roseWindow(wallP - roseCenter, roseR);
      float roseOpen = smoothstep(roseR + 0.008, roseR - 0.004, length(wallP - roseCenter));

      // 3 Tall Pointed Lancet Windows beneath & flanking the Rose Window
      float lancetC = lancetMask(wallP - vec2(0.14 * aspect, -0.09), 0.062, 0.12, 0.13);
      float lancetL = lancetMask(wallP - vec2(0.14 * aspect - 0.18, -0.05), 0.052, 0.15, 0.16);
      float lancetR = lancetMask(wallP - vec2(0.14 * aspect + 0.18, -0.05), 0.052, 0.15, 0.16);
      float farLancetLL = lancetMask(wallP - vec2(0.14 * aspect - 0.38, -0.03), 0.048, 0.16, 0.17);
      float farLancetRR = lancetMask(wallP - vec2(0.14 * aspect + 0.38, -0.03), 0.048, 0.16, 0.17);

      float anyLancet = clamp(lancetC + lancetL + lancetR + farLancetLL + farLancetRR, 0.0, 1.0);
      // Diamond leaded glass mullions inside lancets
      vec2 leadGrid = abs(fract(wallP * vec2(26.0, 18.0) + vec2(wallP.y * 12.0, -wallP.x * 12.0)) - 0.5);
      float mullion = smoothstep(0.03, 0.07, min(leadGrid.x, leadGrid.y));
      float barH = smoothstep(0.004, 0.009, abs(fract(wallP.y * 11.0) - 0.5) * 0.1);
      vec3 lancetGlass = mix(sky * vec3(0.75, 0.85, 1.10), vec3(0.42, 0.16, 0.26), 0.24 * sin(wallP.y * 14.0 + 1.0));
      lancetGlass *= (0.45 + 0.55 * mullion) * barH;

      // Stone arch bevel rims around Rose & Lancet windows
      float roseRim = smoothstep(roseR + 0.024, roseR + 0.008, length(wallP - roseCenter)) * (1.0 - roseOpen);
      vec3 col = wallStone + vec3(0.07, 0.075, 0.095) * roseRim;
      col = mix(col, lancetGlass, anyLancet);
      col = mix(col, roseCol * (1.15 + 0.35 * exp(-moonDist * 3.0)), roseOpen);

      // 3. Perspective Gothic Ribbed Vaults & Towering Stone Colonnade Pillars
      vec2 colP = p - par * 1.25;
      float aisleX = abs(colP.x - 0.14 * aspect);
      // Foreground & mid-ground paired stone pillars with vaulted arches overhead
      float p1 = smoothstep(0.058, 0.044, abs(aisleX - 0.30));
      float p2 = smoothstep(0.082, 0.064, abs(aisleX - 0.56));
      float vaultRib1 = smoothstep(0.030, 0.012, abs((colP.y - 0.14) - (0.32 - pow(aisleX * 1.05, 1.6))));
      float vaultRib2 = smoothstep(0.038, 0.015, abs((colP.y - 0.22) - (0.38 - pow(aisleX * 0.78, 1.55))));

      float pillarMask = clamp(p1 * step(colP.y, 0.36) + p2 * step(colP.y, 0.46), 0.0, 1.0);
      vec3 pillarCol = vec3(0.030, 0.033, 0.045);
      // Warm rim-light on inner edges of stone pillars from floor candelabras!
      float innerRim1 = smoothstep(0.025, 0.0, abs(aisleX - 0.255)) * smoothstep(0.22, -0.24, colP.y);
      float innerRim2 = smoothstep(0.030, 0.0, abs(aisleX - 0.495)) * smoothstep(0.24, -0.28, colP.y);
      pillarCol += vec3(0.55, 0.36, 0.16) * (innerRim1 * 0.32 + innerRim2 * 0.24);

      col = mix(col, pillarCol, pillarMask);
      col += vec3(0.035, 0.040, 0.055) * (vaultRib1 + vaultRib2) * (1.0 - pillarMask) * step(0.05, colP.y);

      // 4. Wet Checkered Abbey Stone Floor, Burgundy Carpet & Shimmering Candelabra Reflections
      float horizon = -0.205;
      if (p.y < horizon) {
        float fy = horizon - p.y;
        float perspZ = 0.24 / max(fy + 0.028, 0.028);
        float floorX = (p.x - 0.14 * aspect - par.x * 1.45) * perspZ;
        vec2 floorUv = vec2(floorX, perspZ);

        // Bevelled Gothic stone slabs + wet surface ripple perturbation
        vec2 tile = fract(floorUv * 0.95);
        float grout = smoothstep(0.035, 0.075, tile.x) * smoothstep(0.035, 0.075, tile.y)
                    * smoothstep(0.965, 0.925, tile.x) * smoothstep(0.965, 0.925, tile.y);
        float checker = mod(floor(floorUv.x * 0.95) + floor(floorUv.y * 0.95), 2.0);
        vec3 stoneBase = mix(vec3(0.038, 0.042, 0.056), vec3(0.056, 0.062, 0.080), checker);
        stoneBase *= (0.55 + 0.45 * grout);

        // Central Royal Burgundy & Gold Nave Runner Carpet
        float carpetMask = smoothstep(0.44, 0.40, abs(floorX));
        float goldTrim = smoothstep(0.035, 0.01, abs(abs(floorX) - 0.36));
        vec3 carpetCol = mix(vec3(0.16, 0.042, 0.070), vec3(0.42, 0.30, 0.14), goldTrim);
        stoneBase = mix(stoneBase, carpetCol * (0.7 + 0.3 * noise(floorUv * 12.0)), carpetMask * 0.88);

        // Wet stone mirror reflection of Rose Window & Stained-Glass Lancets!
        float ripple = (noise(floorUv * vec2(5.0, 14.0) + vec2(0.0, u_time * 0.25)) - 0.5) * 0.028;
        vec2 reflP = vec2(wallP.x + ripple, horizon + (horizon - wallP.y) * 0.82);
        vec3 reflRose = roseWindow(reflP - roseCenter, roseR);
        float reflLancet = lancetMask(reflP - vec2(0.14 * aspect, -0.09), 0.062, 0.12, 0.13)
                         + lancetMask(reflP - vec2(0.14 * aspect - 0.18, -0.05), 0.052, 0.15, 0.16)
                         + lancetMask(reflP - vec2(0.14 * aspect + 0.18, -0.05), 0.052, 0.15, 0.16);
        float fresnel = mix(0.18, 0.52, smoothstep(0.0, 0.28, fy)) * (1.0 - carpetMask * 0.72);
        stoneBase += (reflRose * 0.85 + vec3(0.22, 0.28, 0.44) * clamp(reflLancet, 0.0, 1.0) * 0.35) * fresnel;

        // Warm flickering reflections from 4 Nave Floor Candelabras
        float f1 = 0.90 + 0.10 * sin(u_time * 6.4 + 0.5);
        float f2 = 0.90 + 0.10 * cos(u_time * 5.7 + 2.1);
        vec2 cPos1 = vec2(0.14 * aspect - 0.24, -0.24);
        vec2 cPos2 = vec2(0.14 * aspect + 0.24, -0.24);
        vec2 cPos3 = vec2(0.14 * aspect - 0.44, -0.31);
        vec2 cPos4 = vec2(0.14 * aspect + 0.44, -0.31);

        float streak1 = exp(-abs(colP.x - cPos1.x) * 16.0) * exp(-abs(p.y - cPos1.y + 0.06) * 9.0) * f1;
        float streak2 = exp(-abs(colP.x - cPos2.x) * 16.0) * exp(-abs(p.y - cPos2.y + 0.06) * 9.0) * f2;
        float streak3 = exp(-abs(colP.x - cPos3.x) * 13.0) * exp(-abs(p.y - cPos3.y + 0.07) * 8.0) * f2;
        float streak4 = exp(-abs(colP.x - cPos4.x) * 13.0) * exp(-abs(p.y - cPos4.y + 0.07) * 8.0) * f1;
        float poolGlow = exp(-length(colP - cPos1) * 4.5) * f1 + exp(-length(colP - cPos2) * 4.5) * f2
                       + exp(-length(colP - cPos3) * 3.8) * f2 + exp(-length(colP - cPos4) * 3.8) * f1;

        stoneBase += vec3(0.95, 0.62, 0.24) * (poolGlow * 0.26 + (streak1 + streak2 + streak3 + streak4) * 0.48);
        col = mix(col, stoneBase, smoothstep(horizon, horizon - 0.025, p.y));
      }

      // 5. Standing Wrought-Iron Floor Candelabras & Living Procedural Candle Flames
      for (int i = 0; i < 4; i++) {
        float side = (i == 0 || i == 2) ? -1.0 : 1.0;
        float tier = (i < 2) ? 0.0 : 1.0;
        vec2 basePos = vec2(0.14 * aspect + side * mix(0.24, 0.44, tier), mix(-0.23, -0.30, tier));
        float sc = mix(0.85, 1.18, tier);
        vec2 q = (colP - basePos) / sc;

        // Iron stand silhouette
        float stand = smoothstep(0.005, 0.002, abs(q.x)) * step(-0.02, q.y) * step(q.y, 0.11);
        stand += smoothstep(0.004, 0.0015, abs(q.y - 0.095)) * step(abs(q.x), 0.028);
        col = mix(col, vec3(0.05, 0.05, 0.07), clamp(stand, 0.0, 1.0));

        // 3 flickering candle flames per candelabra
        for (int k = -1; k <= 1; k++) {
          float fk = float(k);
          float sway = sin(u_time * 7.2 + float(i) * 2.1 + fk * 1.7) * 0.0022;
          vec2 fp = q - vec2(fk * 0.024 + sway, 0.118 + (k == 0 ? 0.008 : 0.0));
          // Wax taper
          float wax = smoothstep(0.0035, 0.0015, abs(fp.x - sway)) * step(-0.022, fp.y) * step(fp.y, -0.002);
          col = mix(col, vec3(0.82, 0.76, 0.65), wax);
          // Teardrop flame + warm halo
          vec2 flameShape = vec2(fp.x * 2.4, fp.y * 1.25);
          float fd = length(flameShape);
          float core = smoothstep(0.011, 0.002, fd);
          float halo = exp(-length(fp) * 28.0);
          col += vec3(1.0, 0.88, 0.55) * core * 1.15 + vec3(0.96, 0.56, 0.18) * halo * 0.34;
        }
      }

      // 6. Volumetric Pale Moonbeams Cutting Diagonally Through Drifting Ash Fog
      vec2 rayOrigin = roseCenter + par * 0.6;
      vec2 toFrag = p - rayOrigin;
      vec2 beamDir = normalize(vec2(-0.52, -0.85));
      float along = dot(toFrag, beamDir);
      float across = dot(toFrag, vec2(-beamDir.y, beamDir.x));
      if (along > -0.05) {
        float spread = 0.18 + max(along, 0.0) * 0.42;
        float cone = smoothstep(spread, spread * 0.12, abs(across)) * smoothstep(-0.05, 0.14, along) * exp(-max(along, 0.0) * 1.15);
        // Fine individual stained-glass light shafts inside the main volumetric cone
        float shafts = 0.62 + 0.38 * sin(across * 28.0 + along * 4.0);
        float fogMod = 0.65 + 0.35 * fbm(p * 3.5 + vec2(u_time * 0.04, -u_time * 0.025));
        vec3 beamCol = mix(vec3(0.46, 0.56, 0.78), vec3(0.62, 0.34, 0.44), smoothstep(-0.12, 0.16, across));
        col += beamCol * cone * shafts * fogMod * 0.24;
      }

      // 7. Layered Drifting Ash Fog Across the Nave Floor
      float fog1 = fbm(p * vec2(2.1, 3.2) + vec2(u_time * 0.045, -u_time * 0.018));
      float fog2 = fbm(p * vec2(3.8, 5.0) - vec2(u_time * 0.032, u_time * 0.015));
      float fogDensity = smoothstep(0.26, 0.86, fog1 * 0.65 + fog2 * 0.35) * smoothstep(0.36, -0.38, p.y);
      col = mix(col, vec3(0.13, 0.15, 0.20), fogDensity * 0.36);

      // 8. Dual Particle Layers: Falling Silver Ash Motes & Rising Golden Candle Embers
      // Layer A: Drifting silver-white ash motes
      vec2 ashGrid = p * 15.0 + vec2(sin(u_time * 0.28 + p.y * 2.0) * 0.45, u_time * 0.42);
      vec2 aCell = floor(ashGrid);
      vec2 aLoc = fract(ashGrid) - 0.5;
      float aRnd = hash(aCell);
      if (aRnd > 0.76) {
        vec2 off = (vec2(hash(aCell + 1.3), hash(aCell + 5.1)) - 0.5) * 0.52;
        float d = length(aLoc - off);
        float mote = smoothstep(0.075, 0.012, d);
        col += vec3(0.76, 0.80, 0.88) * mote * (0.35 + 0.35 * sin(u_time * 1.8 + aRnd * 20.0));
      }

      // Layer B: Floating golden candle embers rising gently
      vec2 embGrid = p * 19.0 + vec2(cos(u_time * 0.36 + p.x * 3.0) * 0.4, -u_time * 0.55);
      vec2 eCell = floor(embGrid);
      vec2 eLoc = fract(embGrid) - 0.5;
      float eRnd = hash(eCell + 19.7);
      if (eRnd > 0.89) {
        vec2 off = (vec2(hash(eCell + 2.9), hash(eCell + 8.3)) - 0.5) * 0.48;
        float d = length(eLoc - off);
        float spark = smoothstep(0.068, 0.008, d);
        float twinkle = 0.55 + 0.45 * sin(u_time * 4.2 + eRnd * 31.0);
        col += vec3(1.0, 0.70, 0.28) * spark * twinkle * 0.85;
      }

      // 9. ACES Filmic Tone Curve & Left-Weighted Menu Readability Vignette
      col = acesFilm(col * 1.22);
      float vig = smoothstep(1.34, 0.26, length(p * vec2(0.80, 1.06)));
      // Keep left UI panel softly grounded while letting the right/center Nave vista shine
      float uiShade = mix(0.72, 1.0, smoothstep(-0.65 * aspect, 0.05 * aspect, p.x));
      col *= mix(0.24, 1.04, vig) * uiShade;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  let canvas = null;
  let gl = null;
  let ctx2d = null;
  let uRes = null, uTime = null, uMouse = null;
  let rafId = null;
  let running = false;
  let lowGraphics = false;
  let mx = 0.5, my = 0.45, tmx = 0.5, tmy = 0.45;
  let startMs = 0;

  function init(canvasEl) {
    canvas = canvasEl;
    if (!canvas) return;
    window.addEventListener('mousemove', (e) => {
      tmx = e.clientX / Math.max(window.innerWidth, 1);
      tmy = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    });
    window.addEventListener('resize', resize);
    setupContext();
    resize();
    start();
  }

  function setupContext() {
    gl = null;
    ctx2d = null;
    if (!canvas) return;
    if (!lowGraphics) {
      try {
        gl = canvas.getContext('webgl', { alpha: false, antialias: false });
      } catch (_) {
        gl = null;
      }
    }
    if (gl) {
      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (vs && fs) {
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog);
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
          const aPos = gl.getAttribLocation(prog, 'a_pos');
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
          uRes = gl.getUniformLocation(prog, 'u_res');
          uTime = gl.getUniformLocation(prog, 'u_time');
          uMouse = gl.getUniformLocation(prog, 'u_mouse');
          return;
        }
      }
      gl = null;
    }
    ctx2d = canvas.getContext('2d');
  }

  function resize() {
    if (!canvas) return;
    const dpr = lowGraphics ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(320, Math.round(window.innerWidth * dpr));
    canvas.height = Math.max(200, Math.round(window.innerHeight * dpr));
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function draw2DFallback(t) {
    const w = canvas.width, h = canvas.height;
    const g = ctx2d.createRadialGradient(w * 0.64, h * 0.30, 16, w * 0.52, h * 0.55, Math.max(w, h) * 0.82);
    g.addColorStop(0, '#2e2230');
    g.addColorStop(0.42, '#141824');
    g.addColorStop(1, '#07080d');
    ctx2d.fillStyle = g;
    ctx2d.fillRect(0, 0, w, h);

    // Subtle Gothic rose window & candelabra glow silhouette in 2D low-graphics mode
    const rx = w * 0.64, ry = h * 0.30, rr = Math.min(w, h) * 0.16;
    ctx2d.strokeStyle = 'rgba(200, 157, 84, 0.22)';
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx2d.stroke();

    const pulse = 0.14 + 0.04 * Math.sin(t * 3.0);
    const cg = ctx2d.createRadialGradient(w * 0.64, h * 0.78, 4, w * 0.64, h * 0.78, w * 0.28);
    cg.addColorStop(0, `rgba(235, 160, 68, ${pulse.toFixed(3)})`);
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx2d.fillStyle = cg;
    ctx2d.fillRect(0, 0, w, h);
  }

  function tick(now) {
    if (!running) return;
    if (!startMs) startMs = now;
    const t = (now - startMs) * 0.001;
    mx += (tmx - mx) * 0.05;
    my += (tmy - my) * 0.05;

    if (gl) {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    } else if (ctx2d) {
      draw2DFallback(t);
    }
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function setLowGraphics(enabled) {
    const next = Boolean(enabled);
    if (next === lowGraphics) return;
    lowGraphics = next;
    setupContext();
    resize();
  }

  window.AshenMenuBg = { init, start, stop, setLowGraphics };
})();
