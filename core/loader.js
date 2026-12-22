// Starts and stops the status board. It stays asleep while MyStTheme's own status board is on: both
// store and draw the same status, so running together would ask the AI twice for every reply.

import { createContext } from './context.js';
import { createLogger } from './log.js';
import { ID, getModuleRecord, mstRecord } from './settings.js';

const BASE = new URL('../', import.meta.url).href;
const MST_LINK = `link[data-mst-module="${ID}"]`;
const log = createLogger('loader');
const listeners = new Set();
/** status: off | loading | on | paused (MyStTheme's is on) | error */
let state = { status: 'off' };
let syncing = Promise.resolve();

function setState(next) {
    state = next;
    for (const fn of listeners) {
        try { fn(state); } catch { /* ignore */ }
    }
}

export const getModuleState = () => state;
export function onState(fn) { listeners.add(fn); }

/** Is MyStTheme's status board on, or about to start? Its settings alone do not tell: they stay after
 *  MyStTheme is removed. The device classes on <html> are only there while MyStTheme runs. */
export function mstOn() {
    if (document.head.querySelector(MST_LINK)) return true;
    const root = document.documentElement.classList;
    const kind = ['pc', 'tablet', 'phone'].find((k) => root.contains(`mst-device-${k}`));
    const rec = mstRecord();
    return !!(kind && !root.contains('mst-safe-mode') && rec?.enabled && rec.devices?.[kind] !== false);
}

function loadCss() {
    return new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `${BASE}modules/${ID}/style.css`;
        link.onload = () => resolve(link);
        link.onerror = () => { link.remove(); reject(new Error('style.css could not be loaded')); };
        document.head.append(link);
    });
}

async function start() {
    setState({ status: 'loading' });
    let ctx = null;
    let link = null;
    try {
        let mod;
        [mod, link] = await Promise.all([import(`${BASE}modules/${ID}/index.js`), loadCss()]);
        const phone = /iPhone|iPod|Android.*Mobile/.test(navigator.userAgent);
        ctx = createContext({ id: ID, name: '상태창' }, { baseUrl: BASE, device: { kind: phone ? 'phone' : 'pc' } });
        await mod.enable(ctx);
        setState({ status: 'on', mod, ctx, link });
    } catch (error) {
        log.error('status board failed to start', error);
        await ctx?.dispose();
        link?.remove();
        setState({ status: 'error', error: error?.message ?? String(error) });
        globalThis.toastr?.error('상태창을 켜지 못했어요.', 'STATUS.exe');
    }
}

async function stop() {
    const { mod, ctx, link } = state;
    try {
        await mod.disable(ctx);
    } catch (error) {
        log.error('disable() failed', error);
    }
    await ctx.dispose();
    link.remove();
}

async function runSync() {
    const rest = getModuleRecord().enabled ? (mstOn() ? 'paused' : '') : 'off';
    if (rest) {
        if (state.status === 'on') await stop();
        if (state.status !== rest) setState({ status: rest });
    } else if (state.status !== 'on') {
        await start();
    }
}

/** Bring the status board in line with the settings. Calls are queued. */
export function syncModules() {
    syncing = syncing.then(runSync, runSync);
    return syncing;
}

/** Stop and start again (after its settings were replaced). */
export function restart() {
    syncing = syncing.then(async () => {
        if (state.status === 'on') { await stop(); setState({ status: 'off' }); }
        await runSync();
    });
    return syncing;
}

export function notifyOptionChange(id, key) {
    if (state.status === 'on') state.mod.onOptionChange?.(state.ctx, key);
}

/** MyStTheme adds its module's stylesheet before the module starts and removes it after the module
 *  stopped, so watching for it hands the status board over in the right order both ways. */
export function watchMst() {
    const isLink = (n) => n instanceof HTMLLinkElement && n.matches(MST_LINK);
    new MutationObserver((records) => {
        if (records.some((r) => [...r.addedNodes, ...r.removedNodes].some(isLink))) syncModules();
    }).observe(document.head, { childList: true });
}
