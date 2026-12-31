(function () {
  'use strict';

  const root = 'assets/intro/';
  const goldLight = new Set(['nave', 'bronze', 'descent', 'ring']);
  // Ten scenes. Extra cuts within a scene share its sound and subtitle timeline.
  // Start time, painting, initial and final magnification, camera travel in percent.
  const shots = [
    [0, 'vareth', 1, 1.065, 0, 0],
    [8, 'cradle', 1, 1.26, 5, -1],
    [17, 'descent', 1, 1.2, -6, -7],
    [26, 'spring', 1, 1.13, 0, -4],
    [30.5, 'crypt', 1, 1.14, 0, 2],
    [36, 'avelorn', 1, 1.14, -5, 4],
    [45, 'ledger', 1.24, 1.27, -19, 19],
    [54, 'silver', 1, 1.25, -1, -4],
    [59, 'awake', 2.05, 1, 0, 0],
    [63, 'ring', 1.3, 1.22, -21, -4],
    [72, 'window', 1, 1.24, -8, 6],
    [76, 'omen', 1.18, 1.23, -5, -2],
    [78, 'window', 1.26, 1.26, 0, 0],
    [81, 'nave', 1, 1.55, 0, -12],
    [84, 'bronze', 1, 1.3, 0, -13],
    [87, 'title']
  ];
  const captions = [
    [1, 3.5, 'Có một mùa đông…'],
    [3.5, 7.4, 'mà Vareth không bao giờ muốn nhắc lại.'],
    [8.5, 11.9, 'Ruộng hóa đá. Lửa tắt dần.'],
    [11.9, 16.6, 'Và những chiếc nôi… không còn tiếng khóc.'],
    [17.6, 20.1, 'Để đổi lấy hơi ấm,'],
    [20.1, 25.6, 'những kẻ đội vương miện đã bước xuống lòng đất.'],
    [26.6, 29.8, 'Mùa xuân trở lại.'],
    [29.8, 33, 'Nhưng không ai được phép hỏi…'],
    [33, 35.8, 'cái giá là gì.'],
    [36.8, 39.7, 'Nhiều mùa xuân sau…'],
    [39.7, 44, 'tro bắt đầu rơi xuống Avelorn.'],
    [45.4, 49.4, 'Trước tiên, người ta quên một cái tên.'],
    [49.4, 53.8, 'Rồi sau đó… quên cả một gương mặt.'],
    [60, 62.8, 'Liora…'],
    [63.1, 66.35, 'Chiếc nhẫn này… là của mình sao?'],
    [66.35, 68.9, 'Mình ghi tên người đã khuất…'],
    [68.9, 71.95, 'vậy ai đã xé những trang này?'],
    [72.45, 76, 'Chuyện gì đã xảy ra ngoài kia…'],
    [76.6, 80.85, 'Sao mình cứ thấy nơi này quen đến thế?']
  ];

  const screen = document.getElementById('introScreen');
  const art = document.getElementById('introArt');
  const camera = document.getElementById('introCamera');
  const soil = document.getElementById('introSoil');
  const effect = document.getElementById('introEffect');
  const far = document.getElementById('introFar');
  const near = document.getElementById('introNear');
  const dust = document.getElementById('introDust').getContext('2d');
  const title = document.getElementById('introTitle');
  const caption = document.getElementById('introCaption');
  const mute = document.getElementById('introSound');
  const skip = document.getElementById('introSkip');
  title.prepend(document.querySelector('.menu-ornament').cloneNode(true));

  function drawDust(name, t, light) {
    const snow = name === 'vareth';
    const gold = goldLight.has(name);
    const ash = name === 'avelorn' || name === 'window';
    dust.clearRect(0, 0, 960, 540);
    dust.fillStyle = gold ? '#ffd08e' : '#edf6ff';
    const count = snow ? 220 : ash || name === 'silver' ? 114 : 43;
    for (let i = 0; i < (light ? count / 3 : count); i++) {
      const depth = 0.3 + (i % 13) / 9;
      const x = (i * 433 + t * depth * (snow ? 84 : 11) + 8 * Math.sin(t + i)) % 1000;
      const y = (i * 113 + 5600 + t * depth * (snow ? 62 : ash ? 18 : -17)) % 560;
      dust.globalAlpha = (0.36 + 0.23 * Math.sin(t * 1.8 + i)) * (snow ? 1 : .78);
      dust.beginPath();
      dust.ellipse(x - 20, y - 10, depth * (snow ? 2.8 : 1.3), depth, snow ? .65 : i, 0, Math.PI * 2);
      dust.fill();
    }
  }

  const clamp = n => Math.max(0, Math.min(1, n));

  function paint(t, settings, muted) {
    const index = shots.findLastIndex(([start]) => start <= t);
    const [start, name, from, to, dx, dy] = shots[index];
    const end = shots[index + 1]?.[0] ?? 90;
    const age = t - start;
    const still = settings.reduceFlashing;
    const progress = age / (end - start);
    const p = still ? 0 : progress * progress * (3 - 2 * progress);
    const line = captions.find(([a, b]) => a <= t && t < b);
    const text = line && (settings.subtitlesEnabled || muted) ? line[2] : '';
    if (caption.textContent !== text) caption.textContent = text;
    title.style.opacity = clamp((t - 87) / 1.1) * clamp((90 - t) / .35);
    if (name === 'title') {
      art.style.opacity = 0;
      return;
    }
    if (art.dataset.shot !== name) {
      art.dataset.shot = name;
      far.src = root + name + '.webp';
      near.src = root + (name === 'vareth' ? 'roofs' : name) + '.webp';
      const next = shots[index + 1][1];
      if (next !== 'title') new Image().src = root + next + '.webp';
    }
    const scale = still ? 1 : from + (to - from) * p;
    const x = still ? 0 : dx * p + (name === 'ledger' ? 9 : name === 'ring' ? 12 : start === 78 ? -8 : 0);
    const y = still ? 0 : dy * p + (name === 'ledger' ? -9 : name === 'awake' ? 21 * (scale - 1) : start === 78 ? 6 : 0);
    camera.style.transform = 'translate(' + x + '%, ' + y + '%) scale(' + scale + ')';
    near.style.transform = 'scale(' + (1 + (name === 'vareth' ? .15 : .042) * p) + ')';
    if (name === 'avelorn') camera.style.filter = 'grayscale(' + p + ')';
    else camera.style.filter = '';
    if (name === 'ledger') {
      effect.style.opacity = clamp((age - 4) / 2.6);
    } else if (goldLight.has(name) && name !== 'bronze' && !still) {
      effect.style.opacity = .55 + .12 * Math.sin(t * 8) + .08 * Math.sin(t * 17);
    } else {
      effect.style.opacity = '';
    }
    if (name === 'bronze') near.style.transform = 'rotate(' + (p * -55) + 'deg)';
    // The earth passes in front of the cut from spring to the underground crypt.
    const crossing = !still && (name === 'spring' || name === 'crypt');
    soil.hidden = !crossing;
    if (crossing) soil.style.transform = 'translateY(' + (30.5 - t) * 55 + '%)';
    const cut = !still && [30.5, 59, 76, 78, 87].includes(end);
    const fadeIn = start === 0 ? 1.4 : name === 'awake' ? .55 : .32;
    const incoming = !still && [30.5, 76, 78].includes(start) ? 1 : clamp(age / fadeIn);
    art.style.opacity = Math.min(incoming, cut ? 1 : clamp((end - t) / .38));
    drawDust(name, still ? 0 : t, settings.lowGraphics);
  }

  function loadTrack(ctx, file) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('GET', root + file + '.ogg');
      request.responseType = 'arraybuffer';
      request.timeout = 8000;
      request.onload = async () => {
        try { resolve(await ctx.decodeAudioData(request.response)); }
        catch (error) { reject(error); }
      };
      request.onerror = request.ontimeout = reject;
      request.send();
    });
  }

  window.playIntro = async function (settings, done) {
    if (screen.classList.contains('active')) return;
    screen.classList.add('active');
    const first = new Image();
    first.src = root + 'vareth.webp';
    const { ctx, masterGain, ambientGain, sfxGain } = window.AshenAudio;
    let closed = false;
    let muted = false;
    let frame;
    const sources = [];

    function finish() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      for (const {source, gain} of sources) {
        source.stop();
        source.disconnect();
        gain.disconnect();
      }
      window.removeEventListener('keydown', onKey);
      skip.onclick = mute.onclick = null;
      screen.classList.remove('active');
      art.style.opacity = title.style.opacity = 0;
      caption.textContent = '';
      done();
    }

    function onKey(event) {
      if (event.code === 'Escape' && !event.repeat) finish();
    }
    skip.onclick = finish;
    mute.textContent = 'Tắt tiếng';
    mute.onclick = () => {
      muted = !muted;
      mute.textContent = muted ? 'Bật tiếng' : 'Tắt tiếng';
      for (const {gain} of sources) gain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .008);
    };
    window.addEventListener('keydown', onKey);
    const tracks = [['score', ambientGain], ['effects', sfxGain], ['voices', masterGain]];
    const buffers = ctx && await Promise.all(tracks.map(([file]) =>
      loadTrack(ctx, file).catch(error => console.warn('Lỗi âm thanh mở đầu', file, error))));
    if (closed) return;

    const start = ctx?.currentTime ?? 0;
    const wallStart = performance.now();
    buffers?.forEach((buffer, i) => {
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = muted ? 0 : 1;
      source.connect(gain).connect(tracks[i][1]);
      source.start(start);
      sources.push({source, gain});
    });

    let last = -1;
    function tick() {
      const wall = (performance.now() - wallStart) / 1000;
      const elapsed = ctx ? ctx.currentTime - start : 0;
      const silent = !ctx || ctx.state !== 'running' || wall - elapsed > .75;
      const t = silent ? wall : elapsed;
      if (t >= 90) return finish();
      if (t - last >= 1 / (settings.lowGraphics ? 24 : 48)) {
        paint(t, settings, silent || muted || !buffers?.[2] || !settings.masterVolume);
        last = t;
      }
      frame = requestAnimationFrame(tick);
    }
    tick();
  };
})();
