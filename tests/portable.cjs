// Run with Node 22 and playwright-core against the built app, in a disposable profile.
const { chromium } = require('playwright-core');
const { spawn } = require('node:child_process');
const { mkdtempSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const assert = require('node:assert/strict');

async function run() {
  const profile = mkdtempSync(path.join(tmpdir(), 'ashen-test-'));
  const app = spawn(path.resolve(process.argv[2]), [
    '--user-data-dir=' + profile, '--remote-debugging-port=0', ...process.argv.slice(3)
  ], { stdio: 'ignore' });
  let browser;
  try {
    let port;
    for (let i = 0; i < 180 && !port; i++) {
      assert.equal(app.exitCode, null, 'App quit during startup');
      await delay(500);
      try { port = parseInt(readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8')); }
      catch (err) { if (err.code !== 'ENOENT') throw err; }
    }
    assert(port, 'No debugging port from portable app');
    browser = await chromium.connectOverCDP('http://127.0.0.1:' + port);
    const context = browser.contexts()[0];
    const page = context.pages()[0] || await context.waitForEvent('page');
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.setDefaultTimeout(45000);
    await page.waitForSelector('#menuScreen.active');
    await page.evaluate(async () => {
      const state = new StoryEngine(CHAPTER_1_DATA);
      state.applyEffects(state.resolveDialogue('intro_wake').effects);
      await ashenApi.saveSlot('slot1', state.getSnapshot());
      window.original = await ashenApi.loadSlot('slot1');
      window.tracks = [];
      window.paints = 0;
      const draw = IntroMotion.draw;
      IntroMotion.draw = (...args) => {
        draw(...args);
        window.paints++;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (!this.loop && this.buffer?.duration > 80) {
          tracks.push(this);
          this.onended = () => this.stopped = true;
        }
        return start.apply(this, args);
      };
    });
    const play = () => page.click('#btnNewGame');
    const back = async () => {
      for (let i = 0; i < 4 && await page.isVisible('#dialogueOverlay'); i++) await page.keyboard.press('e');
      await page.keyboard.press('Escape');
      await page.click('#btnReturnMenu');
      await page.waitForSelector('#btnContinue:visible');
    };
    const entered = async () => {
      await page.waitForSelector('#gameScreen.active #dialogueOverlay:not(.hidden)');
      await page.waitForFunction(() => tracks.every(track => track.stopped));
      assert.deepEqual(await page.evaluate(() => ashenApi.loadSlot('slot1')), await page.evaluate(() => original));
      await back();
    };
    await page.evaluate(() => {
      document.getElementById('btnNewGame').click();
      document.getElementById('introSkip').click();
    });
    await entered();
    for (const target of ['#btnContinue', '[data-save-load="slot1"]']) {
      if (target !== '#btnContinue') await page.click('#btnOpenLoad');
      await page.click(target);
      await page.waitForSelector('#gameScreen.active');
      assert(!await page.isVisible('#introScreen'));
      assert(!await page.isVisible('#dialogueOverlay'));
      await back();
    }
    console.log('Early skip and both load paths passed');
    await play();
    await page.waitForFunction(() => tracks.length === 3 && paints > 1);
    await page.evaluate(() => AshenAudio.ctx.suspend());
    await delay(150);
    const paused = await page.evaluate(() => paints);
    await delay(1100);
    assert.equal(await page.evaluate(() => paints), paused, 'Picture advanced without the soundtrack');
    await page.evaluate(() => AshenAudio.ctx.resume());
    await page.waitForFunction(n => paints > n, paused);
    await page.keyboard.press('Escape');
    await entered();
    console.log('Audio suspension, resume and Escape passed');
    // Advance the intro clock only, retaining the actual audio buffers and UI.
    for (const time of [46, 88]) {
      await page.evaluate(() => {
        const ctx = AshenAudio.ctx;
        window.fakeTime = ctx.currentTime;
        Object.defineProperty(ctx, 'currentTime', { configurable: true, get: () => fakeTime });
        tracks.length = 0;
      });
      await play();
      await page.waitForFunction(() => tracks.length === 3);
      await page.evaluate(t => window.fakeTime += t, time);
      if (time === 46) await page.waitForSelector('#introCaption:not(:empty)');
      else {
        await page.waitForFunction(() => Number(document.getElementById('introTitle').style.opacity) > .7);
        assert.equal(await page.innerText('#introTitle .intro-credit'), 'Le Quoc Tuan');
      }
      await page.click('#introSkip');
      await page.evaluate(() => delete AshenAudio.ctx.currentTime);
      await entered();
      console.log('Skip at', time, 'passed');
    }
    await page.evaluate(() => { tracks.length = 0; window.paints = 0; });
    await play();
    await page.waitForFunction(() => tracks.length === 3);
    await page.evaluate(() => {
      const start = performance.now();
      window.sample = { start, frames: 0, shots: [], lines: [] };
      const observer = new MutationObserver(() => {
        sample.elapsed = (performance.now() - start) / 1000;
        sample.paints = paints;
        observer.disconnect();
      });
      observer.observe(document.getElementById('introScreen'), { attributes: true, attributeFilter: ['class'] });
      function frame() {
        const {dataset} = document.getElementById('introArt');
        if (!document.getElementById('introScreen').classList.contains('active')) return;
        sample.frames++;
        const line = document.getElementById('introCaption').innerText;
        if (line && sample.lines.at(-1) !== line) sample.lines.push(line);
        if (dataset.shot && dataset.shot !== sample.shots.at(-1)) sample.shots.push(dataset.shot);
        requestAnimationFrame(frame);
      }
      frame();
    });
    await page.click('#introSound');
    await page.waitForSelector('#introSound:text("Bật tiếng")');
    await page.click('#introSound');
    await page.waitForSelector('#gameScreen.active', {timeout: 105000});
    const result = await page.evaluate(() => sample);
    console.log(result, 'mean RAF/s', result.frames / result.elapsed, 'scene paints/s', result.paints / 87);
    assert(result.elapsed >= 88 && result.elapsed < 95);
    assert.deepEqual(result.shots, ['vareth', 'cradle', 'descent', 'spring', 'crypt', 'avelorn', 'ledger',
      'silver', 'awake', 'ring', 'window', 'omen', 'window', 'nave', 'bronze']);
    assert.equal(result.lines.length, 19);
    assert(result.paints > result.shots.length);
    await entered();
    assert.deepEqual(errors, []);
    console.log('Natural ending and save integrity passed');
    await page.evaluate(() => { ashenApi.quitGame(); }).catch(() => {});
  } finally {
    await browser?.close();
    if (app.exitCode == null) app.kill();
  }
}

run().catch(err => { console.error(err); process.exitCode = 1; });
