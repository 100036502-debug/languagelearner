import {mountApp,loadActiveCourse} from './application.js';
import {registerShell} from './lib/pwa.js';
await loadActiveCourse();
mountApp();
registerShell();
