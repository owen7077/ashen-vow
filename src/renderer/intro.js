(function () {
  'use strict';

  const root = 'assets/intro/';
  // Ten scenes. Extra cuts within a scene share its sound and subtitle timeline.
  // Start time, painting, initial and final magnification, camera travel in percent.
  const shots = [
    [0, 'vareth', 1, 1.07, -2, 2],
    [8, 'cradle', 1, 1.22, 1, -4],
    [17, 'descent', 1, 1.22, -3, -3],
    [26, 'spring', 1, 1.13, 0, -4],
    [30.5, 'crypt', 1, 1.14, 0, 2],
    [36, 'avelorn', 1, 1.07, -3, 3],
    [45, 'ledger', 1.32, 1.34, -27, 24],
    [54, 'silver', 1, 1.18, -1, -4],
    [59, 'awake', 1.86, 1.04, 0, 0],
    [63, 'ring', 1.3, 1.22, -21, -4],
    [72, 'window', 1, 1.24, -8, 6],
    [76, 'omen', 1.18, 1.23, -5, -2],
    [78, 'window', 1.26, 1.26, 0, 0],
    [81, 'nave', 1, 1.68, 0, -13],
    [84, 'bronze', 1, 1.24, 0, -10],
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
  const ctx2d = camera.getContext('2d', {alpha: false});
  const title = document.getElementById('introTitle');
  const caption = document.getElementById('introCaption');
  const mute = document.getElementById('introSound');
  const skip = document.getElementById('introSkip');
  title.prepend(document.querySelector('.menu-ornament').cloneNode(true));

  async function loadArt(still) {
    const images = {};
    const names = new Set(shots.slice(0, -1).map(shot => shot[1]));
    if (!still) for (const layer of IntroMotion.layers) names.add(layer);
    await Promise.all(Array.from(names, async name => {
      const img = new Image();
      img.src = root + name + '.webp';
      try {
        await img.decode();
        images[name] = img;
      } catch (error) {
        console.warn('Lỗi hình mở đầu', name, error);
      }
    }));
    return images;
  }

  const clamp = n => Math.max(0, Math.min(1, n));

  function paint(t, settings, muted, images) {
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
    title.style.opacity = clamp((t - 87) / .65) * clamp((90 - t) / .35);
    if (name === 'title') {
      art.style.opacity = 0;
      return;
    }
    if (art.dataset.shot !== name) art.dataset.shot = name;
    const scale = still ? 1 : from + (to - from) * p;
    const x = still ? 0 : dx * p + (name === 'ledger' ? 13 : name === 'ring' ? 12 : start === 78 ? -8 : 0);
    const y = still ? 0 : dy * p + (name === 'ledger' ? -10 : name === 'awake' ? 21 * (scale - 1) : start === 78 ? 6 : 0);
    ctx2d.save();
    ctx2d.scale(camera.width / 1182, camera.height / 657);
    ctx2d.translate(1182 * ((1 - scale) / 2 + x / 100), 657 * ((1 - scale) / 2 + y / 100));
    ctx2d.scale(scale, scale);
    if (!images[name]) ctx2d.fillRect(0, 0, 1182, 657);
    else if (still) ctx2d.drawImage(images[name], 0, 0);
    else IntroMotion.draw(ctx2d, images, name, age, t, settings.lowGraphics);
    ctx2d.restore();
    camera.style.filter = name === 'avelorn' ? 'grayscale(' + p + ')' : '';
    // The earth passes in front of the cut from spring to the underground crypt.
    const crossing = !still && (name === 'spring' || name === 'crypt');
    soil.hidden = !crossing;
    if (crossing) soil.style.transform = 'translateY(' + (30.5 - t) * 55 + '%)';
    const fade = still || [8, 17, 26, 45, 54, 81].includes(start);
    const incoming = start === 0 ? clamp(age / 1.2) : fade ? clamp(age / .32) : 1;
    const outgoing = still || [8, 17, 26, 45, 54, 81].includes(end) ? clamp((end - t) / .28) : 1;
    art.style.opacity = Math.min(incoming, outgoing);
  }

  function loadTrack(ctx, file, pending) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      pending.add(request);
      request.open('GET', root + file + '.ogg');
      request.responseType = 'arraybuffer';
      request.timeout = 8000;
      request.onload = async () => {
        try { resolve(await ctx.decodeAudioData(request.response)); }
        catch (error) { reject(error); }
      };
      request.onerror = request.ontimeout = reject;
      request.onabort = () => resolve(null);
      request.onloadend = () => pending.delete(request);
      request.send();
    });
  }

  window.playIntro = async function (settings, done) {
    if (screen.classList.contains('active')) return;
    screen.classList.add('active');
    camera.width = settings.lowGraphics ? 864 : 1182;
    camera.height = settings.lowGraphics ? 480 : 657;
    const paintings = loadArt(settings.reduceFlashing);
    const { ctx, masterGain, ambientGain, sfxGain } = window.AshenAudio;
    let closed = false;
    let muted = false;
    let frame;
    const sources = [];
    const pending = new Set();

    function finish() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      for (const request of pending) request.abort();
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
      loadTrack(ctx, file, pending).catch(error => console.warn('Lỗi âm thanh mở đầu', file, error))));
    const images = await paintings;
    if (closed) return;

    // Use one clock for the whole film. A device suspension pauses the
    // picture with the audio. If audio never started, play silently instead.
    const audible = ctx?.state === 'running' && buffers.some(Boolean);
    const start = audible ? ctx.currentTime : 0;
    const wallStart = performance.now();
    if (audible) buffers.forEach((buffer, i) => {
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = muted ? 0 : 1;
      source.connect(gain).connect(tracks[i][1]);
      source.start(start);
      sources.push({source, gain});
    });

    const fps = settings.lowGraphics ? 24 : 48;
    let lastFrame = -1;
    function tick() {
      const t = audible ? ctx.currentTime - start : (performance.now() - wallStart) / 1000;
      if (t >= 90) return finish();
      const currentFrame = Math.floor(t * fps);
      if (currentFrame !== lastFrame) {
        paint(t, settings, !audible || muted || !buffers?.[2] || !settings.masterVolume, images);
        lastFrame = currentFrame;
      }
      frame = requestAnimationFrame(tick);
    }
    tick();
  };
})();
