// MyStStatus: the status board of MyStTheme as an extension of its own.

import { captureGlobalErrors, createLogger } from './core/log.js';
import { loadSettings } from './core/settings.js';
import { syncModules, watchMst } from './core/loader.js';

const log = createLogger('core');
captureGlobalErrors(new URL('./', import.meta.url).href);

try {
    loadSettings();
    const { eventSource, eventTypes } = SillyTavern.getContext();
    // after SillyTavern is ready, so its start is not slowed down
    const start = async () => {
        try {
            (await import('./panel.js')).mountPanel();
        } catch (error) {
            log.error('Settings panel failed to load', error);
        }
        watchMst();
        await syncModules();
    };
    // not returned: SillyTavern waits for each listener before it tells the next extension
    eventSource.on(eventTypes.APP_READY, () => { start().catch((error) => log.error('Start failed', error)); });
} catch (error) {
    log.error('Start failed', error);
}
