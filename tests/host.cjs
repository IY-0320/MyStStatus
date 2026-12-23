// The parts around the status board: first start copies MyStTheme's settings, the status board sleeps while
// MyStTheme's own is on and takes over when it is switched off, the settings strip works, and it runs
// without MyStTheme.
// Usage: ST_URL=http://127.0.0.1:8000/ node tests/host.cjs   (both extensions installed)
const { chromium } = require('playwright');
const ST_URL = process.env.ST_URL || 'http://127.0.0.1:8000/';
const BASE = '/scripts/extensions/third-party/MyStStatus';
const MST = '/scripts/extensions/third-party/MyStTheme';
let failed = 0;
const check = (label, ok, extra = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext(require('./device.cjs').S22U);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const status = () => page.evaluate(async (B) => (await import(`${B}/core/loader.js`)).getModuleState().status, BASE);
    const until = async (want) => { for (let i = 0; i < 60; i++) { if (await status() === want) return true; await page.waitForTimeout(250); } return false; };
    const load = async () => { await page.goto(ST_URL); await page.waitForSelector('#myst-status-settings', { state: 'attached', timeout: 90000 }); await page.waitForTimeout(2500); };
    const save = () => page.evaluate(async () => { await (await import('/script.js')).saveSettings(); });
    const mst = (on) => page.evaluate(async ({ M, on }) => { SillyTavern.getContext().extensionSettings.MyStTheme.modules['status-board'].enabled = on; await (await import(`${M}/core/loader.js`)).syncModules(); }, { M: MST, on });
    const dom = () => page.evaluate(() => ({ wand: document.querySelectorAll('#mst_sb_wand').length, float: document.querySelectorAll('.mst-sb-float').length }));

    await load();
    await page.evaluate(() => {
        const e = SillyTavern.getContext().extensionSettings;
        delete e.MyStStatus;
        Object.assign(e.MyStTheme.modules['status-board'], { enabled: true, data: { profile: 'p-1', lang: 'ja', covers: { gojo: 'data:image/png;base64,AA' } } });
        e.MyStTheme.modules['status-board'].options.history = 9;
    });
    await save();
    await load();
    const got = await page.evaluate(() => SillyTavern.getContext().extensionSettings.MyStStatus.modules['status-board']);
    check('first start copies the settings', got.data.profile === 'p-1' && got.data.lang === 'ja' && got.data.covers?.gojo && got.options.history === 9 && got.enabled);
    check('sleeps while the other one is on', await until('paused') && (await dom()).wand === 1, JSON.stringify(await dom()));
    await mst(false);
    check('takes over when it is switched off', await until('on') && (await dom()).wand === 1, JSON.stringify(await dom()));
    await mst(true);
    check('gives way again', await until('paused') && (await dom()).wand === 1, JSON.stringify(await dom()));
    const kept = await page.evaluate(() => SillyTavern.getContext().extensionSettings.MyStTheme.modules['status-board'].data.profile);
    check('the other settings are untouched', kept === 'p-1');

    // settings strip
    await mst(false);
    await until('on');
    await page.evaluate(() => { document.querySelector('#extensions-settings-button .drawer-toggle').click(); });
    await page.waitForTimeout(700);
    check('strip starts closed', !(await page.locator('#myst-status-settings [data-a="open"]').isVisible()));
    // version next to the name, what changed on a tap
    const want = require('../manifest.json').version;
    await page.locator('#myst-status-settings').scrollIntoViewIfNeeded();
    const ver = page.locator('#myst-status-settings [data-a="changes"]');
    check('version next to the name is the one in the manifest', await ver.textContent() === want, await ver.textContent());
    // the pill is small, the area that takes the touch is larger
    const touch = await page.evaluate(() => { const v = document.querySelector('#myst-status-settings [data-a="changes"]'); const r = v.getBoundingClientRect(); const hit = (x, y) => v.contains(document.elementFromPoint(x, y)); const cx = r.left + r.width / 2; const cy = r.top + r.height / 2; return [hit(cx, r.top - 9), hit(cx, r.bottom + 9), hit(r.left - 6, cy), hit(r.right + 6, cy)]; });
    check('version is easy to touch', touch.every(Boolean), touch.join());
    const gap = await page.evaluate(() => { const h = document.querySelector('#myst-status-settings .inline-drawer-header'); h.style.gap = '20px'; const r = document.createRange(); r.selectNodeContents(h.querySelector('b').firstChild); const g = h.querySelector('.myst-st-ver').getBoundingClientRect().left - r.getBoundingClientRect().right; h.style.gap = ''; return Math.round(g); });
    check('version stays close to the name in any theme', gap >= 6 && gap <= 11, String(gap));
    if (process.env.SHOT_DIR) await page.locator('#myst-status-settings').screenshot({ path: `${process.env.SHOT_DIR}/host-version.png` });
    await ver.tap();
    await page.waitForSelector('dialog[open] .myst-st-log');
    await page.waitForTimeout(600);
    const list = await page.evaluate(() => { const e = document.querySelector('dialog[open] .myst-st-log'); return { first: e.querySelector('h4').textContent, n: e.querySelectorAll('section').length, over: e.scrollWidth - e.clientWidth }; });
    check('a tap shows what changed, newest first', list.first.startsWith(`v${want} `) && list.n >= 2 && list.over <= 0, JSON.stringify(list));
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/host-changes.png` });
    await page.locator('dialog[open] .popup-button-ok').tap();
    await page.waitForTimeout(500);
    check('and the strip stays closed', !(await page.locator('#myst-status-settings [data-a="open"]').isVisible()));
    await page.evaluate(() => { document.querySelector('#myst-status-settings .inline-drawer-toggle').click(); });
    await page.waitForTimeout(700);
    await page.locator('#myst-status-settings').scrollIntoViewIfNeeded();
    if (process.env.SHOT_DIR) await page.locator('#myst-status-settings').screenshot({ path: `${process.env.SHOT_DIR}/host-panel.png` });
    const over = await page.evaluate(() => { const e = document.querySelector('#myst-status-settings'); return e.scrollWidth - e.clientWidth; });
    check('strip fits the phone', over <= 0, String(over));
    await page.fill('#myst-status-settings [data-o="history"]', '99');
    await page.dispatchEvent('#myst-status-settings [data-o="history"]', 'change');
    check('number is kept in range', await page.inputValue('#myst-status-settings [data-o="history"]') === '30');
    const cutText = await page.evaluate(() => { const e = document.querySelector('#myst-status-settings [data-o="place"]'); e.value = 'hide'; const f = getComputedStyle(e); const g = document.createElement('canvas').getContext('2d'); g.font = f.font; return e.clientWidth - parseFloat(f.paddingLeft) - parseFloat(f.paddingRight) - g.measureText('본문에 안 보이기').width; });
    check('longest choice is not cut', cutText >= 0, String(Math.round(cutText)));
    if (process.env.SHOT_DIR) await page.locator('#myst-status-settings').screenshot({ path: `${process.env.SHOT_DIR}/host-panel.png` });
    await page.click('#myst-status-settings [data-a="open"]');
    check('settings dialog opens', await page.locator('.mst-sb-set').waitFor({ timeout: 5000 }).then(() => true, () => false));
    await page.locator('dialog[open] .popup-button-cancel').click();
    await page.waitForTimeout(500);
    await page.click('#myst-status-settings [data-a="on"]');
    check('switched off: nothing is left', await until('off') && (await dom()).wand === 0 && (await dom()).float === 0);
    await page.click('#myst-status-settings [data-a="on"]');
    await until('on');

    // without MyStTheme (its settings stay behind, still switched on)
    await page.evaluate(() => { const e = SillyTavern.getContext().extensionSettings; e.MyStTheme.modules['status-board'].enabled = true; e.disabledExtensions.push('third-party/MyStTheme'); });
    await save();
    await load();
    const cls = await page.evaluate(() => /mst-device/.test(document.documentElement.className));
    check('runs without MyStTheme', !cls && await until('on') && (await dom()).wand === 1, JSON.stringify(await dom()));

    await page.evaluate(() => { const e = SillyTavern.getContext().extensionSettings; e.disabledExtensions = e.disabledExtensions.filter((x) => x !== 'third-party/MyStTheme'); Object.assign(e.MyStTheme.modules['status-board'], { enabled: false, data: {} }); delete e.MyStStatus; });
    await save();
    check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await browser.close();
    console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
    process.exit(failed ? 1 : 0);
})();
