// The settings strip in SillyTavern's Extensions drawer.

import { OPTIONS, getModuleRecord, saveSettings, setModuleOption } from './core/settings.js';
import { getModuleState, notifyOptionChange, onState, syncModules } from './core/loader.js';
import { formatEntries } from './core/log.js';
import { CHANGES, VERSION } from './core/changes.js';

const TEXT = {
    off: '꺼져 있어요.',
    loading: '켜는 중이에요…',
    on: '켜져 있어요.',
    paused: 'MST의 상태창이 켜져 있어서 쉬고 있어요. MST 설정에서 상태창 모듈을 끄면 바로 이 확장이 이어받아요.',
    error: '켜지 못했어요. 아래 기록을 확인해 주세요.',
};

function field(o) {
    if (o.type === 'bool') return `<label class="checkbox_label"><input type="checkbox" data-o="${o.key}"><span>${o.label}</span></label>`;
    const input = o.type === 'select'
        ? `<select class="text_pole" data-o="${o.key}">${o.choices.map((c) => `<option value="${c.value}">${c.label}</option>`).join('')}</select>`
        : `<input type="number" class="text_pole" data-o="${o.key}" min="${o.min}" max="${o.max}" step="${o.step}">`;
    return `<label class="myst-st-f"><span>${o.label}</span>${input}</label>`;
}

function showChanges() {
    const c = SillyTavern.getContext();
    const box = document.createElement('div');
    box.className = 'myst-st-log';
    box.innerHTML = `<h3>STATUS.exe 업데이트 내역</h3>${CHANGES.map((v) => `<section>
        <h4>v${v.version}${v.version === VERSION ? ' <span>지금 버전</span>' : ''}<small>${v.date}</small></h4>
        <ul>${v.items.map((t) => `<li>${t}</li>`).join('')}</ul></section>`).join('')}`;
    c.callGenericPopup(box, c.POPUP_TYPE.TEXT, '', { okButton: '닫기', allowVerticalScrolling: true });
}

export function mountPanel() {
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host || document.getElementById('myst-status-settings')) return;
    const el = document.createElement('div');
    el.id = 'myst-status-settings';
    el.innerHTML = `<div class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header"><b>STATUS.exe<button type="button" class="myst-st-ver" data-a="changes" title="업데이트 내역 보기" aria-label="${VERSION} · 업데이트 내역 보기"><span>${VERSION}</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
        <div class="inline-drawer-content"><div class="myst-st-in">
            <label class="checkbox_label"><input type="checkbox" data-a="on"><span>상태창 켜기</span></label>
            <p class="myst-st-state" role="status"></p>
            <button type="button" class="menu_button" data-a="open"><i class="fa-solid fa-gear"></i> 항목·연결 프로필·모양 정하기</button>
            ${OPTIONS.map(field).join('')}
            <div class="myst-st-row">
                <button type="button" class="menu_button" data-a="log">기록 보기</button>
            </div>
        </div></div></div>`;
    host.append(el);

    const q = (a) => el.querySelector(`[data-a="${a}"]`);
    const paint = () => {
        const rec = getModuleRecord();
        const { status } = getModuleState();
        q('on').checked = rec.enabled;
        el.querySelector('.myst-st-state').textContent = TEXT[status];
        q('open').disabled = status !== 'on';
        q('open').classList.toggle('disabled', status !== 'on');
        for (const o of OPTIONS) {
            const f = el.querySelector(`[data-o="${o.key}"]`);
            if (o.type === 'bool') f.checked = rec.options[o.key];
            else f.value = rec.options[o.key];
        }
    };

    el.addEventListener('change', (e) => {
        const { a, o } = e.target.dataset;
        if (a === 'on') {
            getModuleRecord().enabled = e.target.checked;
            saveSettings();
            syncModules();
        } else if (o) {
            const kept = setModuleOption('', o, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
            if (e.target.type === 'number') e.target.value = kept;
            notifyOptionChange('', o);
        }
    });
    el.addEventListener('click', (e) => {
        const a = e.target.closest('button[data-a]')?.dataset.a;
        if (a === 'changes') {
            e.stopPropagation(); // it sits in the header: the strip must not open or close
            showChanges();
            return;
        }
        const c = SillyTavern.getContext();
        if (a === 'open') {
            getModuleState().mod?._test.openSettings();
        } else if (a === 'log') {
            const box = document.createElement('textarea');
            box.className = 'text_pole';
            box.rows = 14;
            box.readOnly = true;
            box.value = formatEntries() || '기록이 없어요.';
            c.callGenericPopup(box, c.POPUP_TYPE.TEXT, '', { okButton: '닫기' });
        }
    });
    // Enter or space on the version must not open or close the strip either
    q('changes').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
    onState(paint);
    paint();
}
