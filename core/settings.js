// Settings, kept in SillyTavern's extensionSettings.MyStStatus. The record has the same shape as the
// status board's record in MyStTheme, so its settings can be copied over as they are.

export const SETTINGS_KEY = 'MyStStatus';
export const ID = 'status-board';
const MST_KEY = 'MyStTheme';

export const OPTIONS = [
    { key: 'auto', type: 'bool', label: '답이 끝나면 자동으로 만들기', default: true },
    { key: 'place', type: 'select', label: '답에 붙는 자리', default: 'below', choices: [{ value: 'below', label: '답 글 아래' }, { value: 'above', label: '답 글 위' }, { value: 'hide', label: '본문에 안 보이기' }] },
    { key: 'float', type: 'bool', label: '떠 있는 창에 최신 상태창 보이기', default: true },
    { key: 'history', type: 'number', label: 'AI에게 보여 줄 최근 메시지 수', default: 6, min: 1, max: 30, step: 1 },
    { key: 'charDesc', type: 'bool', label: '캐릭터 카드 설명을 기본으로 같이 보내기', default: false },
    { key: 'usePreset', type: 'bool', label: '연결 프로필의 프리셋도 같이 쓰기', default: false },
    { key: 'maxTokens', type: 'number', label: '상태창 답 최대 길이 (토큰)', default: 600, min: 100, max: 4000, step: 50 },
    { key: 'memoria', type: 'bool', label: 'Memoria가 읽게 날짜·시간·장소·날씨를 답 끝에 숨겨 두기 (화면·롤플레이 프롬프트엔 안 나옴)', default: false },
];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const all = () => SillyTavern.getContext().extensionSettings;

function sanitize(opt, value) {
    if (opt.type === 'bool') return typeof value === 'boolean' ? value : opt.default;
    if (opt.type === 'select') return opt.choices.some((c) => c.value === value) ? value : opt.default;
    const n = value === '' || value === null ? NaN : Number(value);
    return Number.isFinite(n) ? Math.min(opt.max, Math.max(opt.min, n)) : opt.default;
}

function normalize(raw) {
    const root = isObject(raw) ? raw : {};
    if (!isObject(root.modules)) root.modules = {};
    const rec = isObject(root.modules[ID]) ? root.modules[ID] : (root.modules[ID] = {});
    if (typeof rec.enabled !== 'boolean') rec.enabled = true;
    if (!isObject(rec.options)) rec.options = {};
    for (const o of OPTIONS) rec.options[o.key] = sanitize(o, rec.options[o.key]);
    if (!isObject(rec.data)) rec.data = {};
    return root;
}

/** MyStTheme's own status board record, if it was ever used. */
export function mstRecord() {
    const rec = all()[MST_KEY]?.modules?.[ID];
    return isObject(rec) ? rec : null;
}

export const mstHasSettings = () => Object.keys(mstRecord()?.data ?? {}).length > 0;

/** Copy MyStTheme's status board settings here (MyStTheme's stay as they are). */
export function copyFromMst() {
    const from = mstRecord();
    if (!from) return false;
    const rec = getModuleRecord();
    rec.options = structuredClone(from.options ?? {});
    rec.data = structuredClone(from.data ?? {});
    normalize(all()[SETTINGS_KEY]);
    saveSettings();
    return true;
}

export function loadSettings() {
    const fresh = !isObject(all()[SETTINGS_KEY]);
    all()[SETTINGS_KEY] = normalize(all()[SETTINGS_KEY]);
    if (!fresh) return;
    if (!mstHasSettings() || !copyFromMst()) saveSettings();
}

/** Always read through this; never keep the result across a settings reload. */
export function getModuleRecord() {
    if (!isObject(all()[SETTINGS_KEY]?.modules?.[ID])) all()[SETTINGS_KEY] = normalize(all()[SETTINGS_KEY]);
    return all()[SETTINGS_KEY].modules[ID];
}

export function saveSettings() {
    SillyTavern.getContext().saveSettingsDebounced();
}

export function setModuleOption(id, key, value) {
    const opt = OPTIONS.find((o) => o.key === key);
    const rec = getModuleRecord();
    rec.options[key] = opt ? sanitize(opt, value) : value;
    saveSettings();
    return rec.options[key];
}
