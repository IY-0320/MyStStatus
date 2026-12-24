// The settings strip must open wherever its header is touched, also under themes that restyle header icons and
// buttons (position, display, size). Only the version pill itself shows the update history.
// Usage: ST_URL=http://127.0.0.1:8000/ node tests/header1.cjs
const { chromium } = require('playwright');
const ST_URL = process.env.ST_URL || 'http://127.0.0.1:8000/';
let failed = 0;
const check = (label, ok, extra = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };
const H = '.inline-drawer-header';
const THEMES = {
    'like the user theme': `${H} { position: relative; } ${H} * { position: static; } ${H} button { position: static !important; } ${H} b i, ${H} b [class*="fa-"] { position: absolute !important; left: 22px !important; font-size: 13px !important; } ${H}:has(b i) b { padding-left: 34px; }`,
    'no theme': '',
    'icons moved to the left edge, nothing positioned': `${H} { position: relative; } ${H} *, ${H} *::before { position: static !important; } ${H} b i { position: absolute !important; left: 14px !important; font-size: 13px !important; } ${H} b { padding-left: 34px; }`,
    'the same, arrow without its own layer': `${H} { position: relative; } ${H} *, ${H} *::before { position: static !important; filter: none !important; opacity: 1 !important; transform: none !important; } ${H} b i { position: absolute !important; left: 14px !important; }`,
    'everything in the header unpositioned': `${H} { position: relative; } ${H} *, ${H} *::after { position: static !important; }`,
    'buttons shown as contents': `${H} { position: relative; } ${H} button { display: contents !important; }`,
    'text in the button stretched': `${H} { position: relative; } ${H} b, ${H} button, ${H} button span { flex: 1 !important; }`,
    'buttons stretched': `${H} { position: relative; } ${H} b { flex: 1; } ${H} button { flex: 1 !important; }`,
};
(async () => {
    const browser = await chromium.launch();
    for (const [device, opt] of [['phone', require('./device.cjs').S22U], ['desktop', { viewport: { width: 1280, height: 800 } }]]) {
        const ctx = await browser.newContext(opt);
        const page = await ctx.newPage();
        await page.goto(ST_URL);
        await page.waitForSelector('#myst-status-settings', { state: 'attached', timeout: 90000 });
        await page.waitForTimeout(2500);
        await page.evaluate(() => document.querySelector('#extensions-settings-button .drawer-toggle').click());
        await page.waitForTimeout(700);
        const head = page.locator('#myst-status-settings .inline-drawer-header');
        const open = () => page.evaluate(() => getComputedStyle(document.querySelector('#myst-status-settings .inline-drawer-content')).display !== 'none');
        // Everything is measured again before each press: opening, closing and a popup move the page.
        const spots = async () => {
            if (await open()) { await page.evaluate(() => document.querySelector('#myst-status-settings .inline-drawer-header').click()); await page.waitForTimeout(450); }
            await head.scrollIntoViewIfNeeded();
            await page.waitForTimeout(120);
            return page.evaluate(() => {
                const h = document.querySelector('#myst-status-settings .inline-drawer-header');
                const box = (node) => { const t = document.createRange(); t.selectNodeContents(node); return t.getBoundingClientRect(); };
                const b = h.getBoundingClientRect(); const v = box(h.querySelector('.myst-st-ver span')); const n = box(h.querySelector('b').firstChild);
                const x = (v.left + v.right) / 2; const y = (v.top + v.bottom) / 2; const mid = b.top + b.height / 2;
                return { version: [x, y], above: [x, v.top - 4], below: [x, v.bottom + 4], left: [v.left - 12, y], right: [v.right + 22, y], name: [n.left + 20, mid], middle: [(v.right + 30 + b.right - 40) / 2, mid], arrow: [b.right - 18, mid] };
            });
        };
        // -> 'open' (the strip opened), 'history' (the popup, strip still closed) or 'nothing'
        const press = async (spot) => {
            const [x, y] = (await spots())[spot];
            if (opt.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
            return result();
        };
        const result = async () => {
            await page.waitForTimeout(500);
            const list = await page.locator('dialog[open] .myst-st-log').count();
            if (list) { await page.locator('dialog[open] .popup-button-ok').click(); await page.waitForTimeout(400); }
            const opened = await open();
            return list && opened ? 'both' : list ? 'history' : opened ? 'open' : 'nothing';
        };
        const all = async (names, want, label) => {
            const bad = [];
            for (const n of names) { const got = await press(n); if (got !== want) bad.push(`${n}: ${got}`); }
            check(`${device}, ${label}`, !bad.length, bad.join(', '));
        };
        let plain = null;
        for (const [name, css] of Object.entries(THEMES).sort((a, b) => !!a[1] - !!b[1])) {
            await page.evaluate((css) => { let s = document.getElementById('t-css'); if (!s) { s = document.createElement('style'); s.id = 't-css'; document.head.append(s); } s.textContent = css; }, css);
            await all(['name', 'middle', 'arrow'], 'open', `${name}: a press on the header opens the strip`);
            await all(['version'], 'history', `${name}: the version shows the history`);
            await spots();
            const look = await page.evaluate(() => { const h = document.querySelector('#myst-status-settings .inline-drawer-header'); const v = h.querySelector('.myst-st-ver'); const t = document.createRange(); t.selectNodeContents(h.querySelector('b').firstChild); return { icons: v.querySelectorAll('i, [class*="fa-"]').length, width: Math.round(v.getBoundingClientRect().width), name: Math.round(t.getBoundingClientRect().left - h.getBoundingClientRect().left) }; });
            if (process.env.SHOT_DIR && name.startsWith('like')) await page.locator('#myst-status-settings').screenshot({ path: `${process.env.SHOT_DIR}/header1-${device}-theme.png` });
            if (!css) plain = look;
            else if (name.startsWith('like')) check(`${device}, ${name}: the arrow stays in the button and the name in its place`, !look.icons && look.width === plain.width && look.name === plain.name, JSON.stringify([look, plain]));
            if (css) continue;
            await all(['above', 'below', 'left', 'right'], 'history', 'a press just beside the version counts too');
            for (const key of ['Enter', 'Space']) {
                await spots();
                await page.locator('#myst-status-settings .myst-st-ver').focus();
                await page.keyboard.press(key);
                const got = await result();
                check(`${device}, ${key} on the version shows the history`, got === 'history', got);
            }
            if (process.env.SHOT_DIR) await page.locator('#myst-status-settings').screenshot({ path: `${process.env.SHOT_DIR}/header1-${device}.png` });
        }
        await ctx.close();
    }
    await browser.close();
    console.log(failed ? `${failed} failed` : 'all passed');
    process.exit(failed ? 1 : 0);
})();
