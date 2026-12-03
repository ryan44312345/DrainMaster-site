const { chromium } = require(process.env.TEMP + '/drainmaster-ui-check/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const out = path.join(process.env.TEMP, 'drainmaster-story-check');
const base = process.env.STORY_BASE_URL || 'http://localhost:5173';
fs.mkdirSync(out, { recursive: true });

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}/jogo`);
      await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
      await page.evaluate(() => document.fonts.ready);
      const span = await page.locator('.game-story').evaluate(element => element.offsetHeight - innerHeight);
      for (const progress of [0, .35, .63, .98, .2]) {
        await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), span * progress);
        await page.waitForTimeout(350);
        await page.waitForFunction(() => !document.querySelector('video').seeking);
        const state = await page.locator('video').evaluate(video => ({ time: video.currentTime, paused: video.paused, duration: video.duration }));
        assert.ok(state.paused);
        const expected = Math.round(progress * (Math.round(state.duration * 24) - 1)) / 24;
        assert.ok(Math.abs(state.time - expected) < 1 / 48, JSON.stringify({ progress, state }));
        await page.waitForTimeout(600);
        assert.equal(await page.locator('video').evaluate(video => video.currentTime), state.time);
        assert.equal(await page.locator('iframe').count(), 0, 'Game must not steal focus during the story');
        console.log(name, progress, state.time, 'paused and stable');
        if ([0, .35, .63, .98].includes(progress)) await page.screenshot({ path: path.join(out, `story-${name}-${Math.round(progress * 100)}.png`) });
      }
      assert.equal(await page.locator('.game-story-skip').count(), 0);
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), span * .98);
      await page.waitForTimeout(350);
      await page.locator('.game-story-play').click();
      await page.waitForFunction(() => document.querySelector('#partida').getBoundingClientRect().top < 200);
      await page.waitForTimeout(1100); // Let the intentional Lenis anchor animation settle.
      assert.ok((await page.locator('#partida').boundingBox()).y < 200);
      await page.waitForSelector('iframe');
      await page.screenshot({ path: path.join(out, `story-game-${name}.png`) });
      await page.locator('.game-fullscreen').click();
      assert.ok(await page.evaluate(() => Boolean(document.fullscreenElement)));
      await page.evaluate(() => document.exitFullscreen());
      await page.locator('.game-guide summary').click();
      assert.equal(await page.locator('.game-guide').getAttribute('open'), '');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.deepEqual(errors, []);
      await page.locator('.site-header a[href="/login"]').click();
      await page.waitForURL('**/login');
      await page.waitForSelector('.game-story-stage', { state: 'detached' });
      assert.equal(await page.locator('.game-story-stage').count(), 0);
      console.log(name, 'skip, game, fullscreen, guide, overflow and route cleanup OK');
      await page.close();
    }
    const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await reduced.goto(`${base}/jogo`);
    await reduced.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
    assert.equal(await reduced.locator('.game-story--static').count(), 1);
    assert.equal(await reduced.locator('video').evaluate(video => video.controls), true);
    await reduced.screenshot({ path: path.join(out, 'story-reduced-mobile.png') });
    await reduced.close();
    const failed = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await failed.route('**/story/game-history.mp4', route => route.abort());
    await failed.goto(`${base}/jogo`);
    await failed.waitForSelector('.game-story--static');
    assert.equal(await failed.locator('.game-story-error').isVisible(), true);
    console.log('reduced motion and video-error fallback OK');
    await failed.close();
  } finally {
    await browser.close();
    // Review artifacts are copied only after capture: Vite reloads on project file changes.
    for (const file of fs.readdirSync(out)) fs.copyFileSync(path.join(out, file), path.join(__dirname, file));
  }
}
run().catch(error => { console.error(error.stack); process.exitCode = 1; });
