/**
 * Stride custom UI icon set (original artwork).
 * 24x24 grid, 1.8px round-cap stroke, currentColor. Distinct silhouette per concept.
 * Pure data: shape lists render to SVG on any host (web, desktop, mobile).
 */
export type IconShape =
  | { t: 'path'; d: string; fill?: string; sw?: number }
  | { t: 'circle'; x: number; y: number; r: number; fill?: string; sw?: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill?: string; sw?: number }
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; sw?: number }
  | { t: 'poly'; pts: string; fill?: string; sw?: number };

export interface IconDef { id: string; en: string; ar: string; keywords: string[]; shapes: IconShape[] }
const S = 1.8;

export const ICONS: IconDef[] = [
  { id: 'today', en: 'Today', ar: 'اليوم', keywords: ['sun', 'day'], shapes: [
    { t: 'circle', x: 12, y: 12, r: 4.2, sw: S },
    { t: 'line', x1: 12, y1: 3, x2: 12, y2: 5.4, sw: S }, { t: 'line', x1: 12, y1: 18.6, x2: 12, y2: 21, sw: S },
    { t: 'line', x1: 3, y1: 12, x2: 5.4, y2: 12, sw: S }, { t: 'line', x1: 18.6, y1: 12, x2: 21, y2: 12, sw: S },
    { t: 'line', x1: 5.6, y1: 5.6, x2: 7.3, y2: 7.3, sw: S }, { t: 'line', x1: 16.7, y1: 16.7, x2: 18.4, y2: 18.4, sw: S },
    { t: 'line', x1: 18.4, y1: 5.6, x2: 16.7, y2: 7.3, sw: S }, { t: 'line', x1: 7.3, y1: 16.7, x2: 5.6, y2: 18.4, sw: S } ] },
  { id: 'calendar', en: 'Calendar', ar: 'التقويم', keywords: ['month', 'date'], shapes: [
    { t: 'rect', x: 3.5, y: 5, w: 17, h: 15.5, rx: 2.5, sw: S },
    { t: 'line', x1: 3.5, y1: 9.5, x2: 20.5, y2: 9.5, sw: S },
    { t: 'line', x1: 8, y1: 3, x2: 8, y2: 6.5, sw: S }, { t: 'line', x1: 16, y1: 3, x2: 16, y2: 6.5, sw: S },
    { t: 'rect', x: 7, y: 12.5, w: 3, h: 3, rx: 0.8, fill: 'currentColor' },
    { t: 'rect', x: 14, y: 12.5, w: 3, h: 3, rx: 0.8, fill: 'currentColor' } ] },
  { id: 'next7', en: 'Next 7 Days', ar: 'الأيام السبعة', keywords: ['week', 'upcoming'], shapes: [
    { t: 'rect', x: 3.5, y: 5, w: 17, h: 15.5, rx: 2.5, sw: S },
    { t: 'line', x1: 3.5, y1: 9.5, x2: 20.5, y2: 9.5, sw: S },
    { t: 'line', x1: 8, y1: 3, x2: 8, y2: 6.5, sw: S }, { t: 'line', x1: 16, y1: 3, x2: 16, y2: 6.5, sw: S },
    { t: 'circle', x: 7, y: 13.5, r: 1.05, fill: 'currentColor' }, { t: 'circle', x: 12, y: 13.5, r: 1.05, fill: 'currentColor' },
    { t: 'circle', x: 17, y: 13.5, r: 1.05, fill: 'currentColor' }, { t: 'circle', x: 7, y: 17.5, r: 1.05, fill: 'currentColor' },
    { t: 'circle', x: 12, y: 17.5, r: 1.05, fill: 'currentColor' }, { t: 'circle', x: 17, y: 17.5, r: 1.05, fill: 'currentColor' },
    { t: 'circle', x: 7, y: 21.5, r: 1.05, fill: 'currentColor' } ] },
  { id: 'tasks', en: 'Tasks', ar: 'المهام', keywords: ['clipboard', 'check', 'todo'], shapes: [
    { t: 'rect', x: 5, y: 4.5, w: 14, h: 16.5, rx: 2.2, sw: S },
    { t: 'rect', x: 9, y: 2.8, w: 6, h: 3.4, rx: 1.4, sw: S },
    { t: 'path', d: 'M8.6 13.4l2.3 2.3 4.6-4.8', sw: S },
    { t: 'line', x1: 8.6, y1: 17.8, x2: 15.4, y2: 17.8, sw: S } ] },
  { id: 'habits', en: 'Habits', ar: 'العادات', keywords: ['streak', 'flame', 'repeat'], shapes: [
    { t: 'path', d: 'M12 3.2c1.4 2.6 4.7 4.6 4.7 8.5a4.7 4.7 0 0 1-9.4 0c0-1.7.8-2.9 1.7-4.1.5 1 1.1 1.6 1.9 1.9-.4-2.2.4-4.7 2.1-6.3z', sw: S },
    { t: 'path', d: 'M12 12.6c.9 1 1.9 1.9 1.9 3.3a1.9 1.9 0 0 1-3.8 0c0-.6.3-1.1.7-1.6.2.3.4.5.7.6-.2-.8.1-1.7.5-2.3z', fill: 'currentColor' } ] },
  { id: 'courses', en: 'Courses', ar: 'المواد', keywords: ['study', 'graduation', 'school'], shapes: [
    { t: 'path', d: 'M12 4.5L2.8 8.8 12 13.1l9.2-4.3z', sw: S },
    { t: 'path', d: 'M6.5 10.6v4.2c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9v-4.2', sw: S },
    { t: 'line', x1: 21, y1: 8.9, x2: 21, y2: 14.2, sw: S } ] },
  { id: 'notes', en: 'Notes', ar: 'الملاحظات', keywords: ['document', 'page', 'text'], shapes: [
    { t: 'path', d: 'M6 3.5h8.2L19 8.3V20a1.6 1.6 0 0 1-1.6 1.6H6A1.6 1.6 0 0 1 4.4 20V5.1A1.6 1.6 0 0 1 6 3.5z', sw: S },
    { t: 'path', d: 'M14 3.8v4.3h4.6', sw: S },
    { t: 'line', x1: 7.6, y1: 12.6, x2: 16.4, y2: 12.6, sw: S },
    { t: 'line', x1: 7.6, y1: 16.2, x2: 13.6, y2: 16.2, sw: S } ] },
  { id: 'notebook', en: 'Notebook', ar: 'الدفتر', keywords: ['book', 'journal', 'open'], shapes: [
    { t: 'path', d: 'M12 6.2C10.4 4.9 8 4.4 4.6 4.4c-.4 0-.7.3-.7.7v12.6c0 .4.3.7.7.7 3.4 0 5.8.5 7.4 1.8 1.6-1.3 4-1.8 7.4-1.8.4 0 .7-.3.7-.7V5.1c0-.4-.3-.7-.7-.7-3.4 0-5.8.5-7.4 1.8z', sw: S },
    { t: 'line', x1: 12, y1: 6.2, x2: 12, y2: 20.2, sw: S } ] },
  { id: 'stats', en: 'Summary', ar: 'الملخص', keywords: ['chart', 'bars', 'stats'], shapes: [
    { t: 'line', x1: 3.5, y1: 20.5, x2: 20.5, y2: 20.5, sw: S },
    { t: 'rect', x: 5.4, y: 12.5, w: 3.4, h: 8, rx: 1, sw: S },
    { t: 'rect', x: 10.8, y: 8, w: 3.4, h: 12.5, rx: 1, sw: S },
    { t: 'rect', x: 16.2, y: 4, w: 3.4, h: 16.5, rx: 1, fill: 'currentColor' } ] },
  { id: 'matrix', en: 'Matrix', ar: 'المصفوفة', keywords: ['eisenhower', 'quadrant', 'priority'], shapes: [
    { t: 'rect', x: 4, y: 4, w: 7.2, h: 7.2, rx: 1.4, sw: S },
    { t: 'rect', x: 12.8, y: 4, w: 7.2, h: 7.2, rx: 1.4, fill: 'currentColor' },
    { t: 'rect', x: 4, y: 12.8, w: 7.2, h: 7.2, rx: 1.4, sw: S },
    { t: 'rect', x: 12.8, y: 12.8, w: 7.2, h: 7.2, rx: 1.4, sw: S } ] },
  { id: 'countdown', en: 'Countdown', ar: 'العد التنازلي', keywords: ['hourglass', 'timer'], shapes: [
    { t: 'path', d: 'M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4.5 8 6 8 10.5M16 3.5c0 4.5-8 6-8 10.5', sw: S },
    { t: 'path', d: 'M8.6 20.5c0-2.4 1.7-3.6 3.4-3.6s3.4 1.2 3.4 3.6', fill: 'currentColor' } ] },
  { id: 'journal', en: 'Journal', ar: 'اليوميات', keywords: ['diary', 'pen', 'write'], shapes: [
    { t: 'rect', x: 4.5, y: 3.5, w: 15, h: 17, rx: 2.2, sw: S },
    { t: 'line', x1: 8.4, y1: 3.5, x2: 8.4, y2: 20.5, sw: S },
    { t: 'path', d: 'M12.2 13.8l4.3-4.3a1.35 1.35 0 0 1 1.9 1.9l-4.3 4.3-2.5.6z', sw: S } ] },
  { id: 'inbox', en: 'Inbox', ar: 'الوارد', keywords: ['tray', 'incoming'], shapes: [
    { t: 'path', d: 'M4 13.2V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3.8l-2.1-6.3A2 2 0 0 0 16 5.6H8a2 2 0 0 0-1.9 1.3z', sw: S },
    { t: 'path', d: 'M4 13.2h4.2a3.8 3.8 0 0 0 7.6 0H20', sw: S } ] },
  { id: 'all', en: 'All', ar: 'الكل', keywords: ['grid', 'everything'], shapes: [
    { t: 'rect', x: 4, y: 4, w: 7.4, h: 7.4, rx: 1.6, fill: 'currentColor' },
    { t: 'rect', x: 12.6, y: 4, w: 7.4, h: 7.4, rx: 1.6, sw: S },
    { t: 'rect', x: 4, y: 12.6, w: 7.4, h: 7.4, rx: 1.6, sw: S },
    { t: 'rect', x: 12.6, y: 12.6, w: 7.4, h: 7.4, rx: 1.6, fill: 'currentColor' } ] },
  { id: 'completed', en: 'Completed', ar: 'المكتملة', keywords: ['done', 'check', 'circle'], shapes: [
    { t: 'circle', x: 12, y: 12, r: 8.4, sw: S },
    { t: 'path', d: 'M8.2 12.4l2.6 2.6 5-5.4', sw: 2.2 } ] },
  { id: 'tag', en: 'Tag', ar: 'وسم', keywords: ['label'], shapes: [
    { t: 'path', d: 'M3.8 12.2V5.6c0-1 .8-1.8 1.8-1.8h6.6c.5 0 .9.2 1.3.5l6.6 6.6a1.8 1.8 0 0 1 0 2.6l-5.4 5.4a1.8 1.8 0 0 1-2.6 0l-6.6-6.6a1.8 1.8 0 0 1-.5-1.3z', sw: S },
    { t: 'circle', x: 8.4, y: 8.4, r: 1.5, fill: 'currentColor' } ] },
  { id: 'folder', en: 'Folder', ar: 'مجلد', keywords: ['list', 'group'], shapes: [
    { t: 'path', d: 'M3.5 6.2c0-1 .8-1.8 1.8-1.8h4.2c.5 0 1 .2 1.3.6l1.4 1.7h8.3c1 0 1.8.8 1.8 1.8v9.7c0 1-.8 1.8-1.8 1.8H5.3c-1 0-1.8-.8-1.8-1.8z', sw: S } ] },
  { id: 'list', en: 'List', ar: 'قائمة', keywords: ['lines', 'items'], shapes: [
    { t: 'circle', x: 5, y: 6.4, r: 1.2, fill: 'currentColor' }, { t: 'line', x1: 8.8, y1: 6.4, x2: 19.4, y2: 6.4, sw: S },
    { t: 'circle', x: 5, y: 12, r: 1.2, fill: 'currentColor' }, { t: 'line', x1: 8.8, y1: 12, x2: 19.4, y2: 12, sw: S },
    { t: 'circle', x: 5, y: 17.6, r: 1.2, fill: 'currentColor' }, { t: 'line', x1: 8.8, y1: 17.6, x2: 15.6, y2: 17.6, sw: S } ] },
  { id: 'plus', en: 'Add', ar: 'إضافة', keywords: ['new', 'create'], shapes: [
    { t: 'circle', x: 12, y: 12, r: 8.4, sw: S },
    { t: 'line', x1: 12, y1: 8.2, x2: 12, y2: 15.8, sw: 2.2 },
    { t: 'line', x1: 8.2, y1: 12, x2: 15.8, y2: 12, sw: 2.2 } ] },
  { id: 'more', en: 'More', ar: 'المزيد', keywords: ['dots', 'menu'], shapes: [
    { t: 'circle', x: 5.6, y: 12, r: 1.7, fill: 'currentColor' },
    { t: 'circle', x: 12, y: 12, r: 1.7, fill: 'currentColor' },
    { t: 'circle', x: 18.4, y: 12, r: 1.7, fill: 'currentColor' } ] },
  { id: 'star', en: 'Star', ar: 'نجمة', keywords: ['favorite', 'important'], shapes: [
    { t: 'path', d: 'M12 3.8l2.5 5.1 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z', sw: S } ] },
  { id: 'pin', en: 'Pin', ar: 'تثبيت', keywords: ['keep', 'top'], shapes: [
    { t: 'path', d: 'M9.2 3.6h5.6l-.7 5.4 2.4 2.6v2.2h-4.5v5.4l-.7 1.6-.7-1.6v-5.4H6.1v-2.2l2.4-2.6z', sw: S } ] },
  { id: 'archive', en: 'Archive', ar: 'الأرشيف', keywords: ['box', 'store'], shapes: [
    { t: 'rect', x: 3.5, y: 4.5, w: 17, h: 4.4, rx: 1.2, sw: S },
    { t: 'path', d: 'M5 8.9v9.4c0 1 .8 1.8 1.8 1.8h10.4c1 0 1.8-.8 1.8-1.8V8.9', sw: S },
    { t: 'line', x1: 9.8, y1: 12.6, x2: 14.2, y2: 12.6, sw: S } ] },
  { id: 'trash', en: 'Delete', ar: 'حذف', keywords: ['bin', 'remove'], shapes: [
    { t: 'path', d: 'M4.5 6.6h15M9.5 6.4V4.9c0-.8.7-1.5 1.5-1.5h2c.8 0 1.5.7 1.5 1.5v1.5M6.5 6.8l.8 12.2c.1 1 .9 1.7 1.9 1.7h5.6c1 0 1.8-.8 1.9-1.7l.8-12.2', sw: S },
    { t: 'line', x1: 10.2, y1: 10.6, x2: 10.2, y2: 16.8, sw: S }, { t: 'line', x1: 13.8, y1: 10.6, x2: 13.8, y2: 16.8, sw: S } ] },
  { id: 'edit', en: 'Edit', ar: 'تعديل', keywords: ['pencil', 'rename'], shapes: [
    { t: 'path', d: 'M14.6 4.7l4.7 4.7L8.4 20.3l-5.2 1.2 1.2-5.2z', sw: S },
    { t: 'line', x1: 12.6, y1: 6.7, x2: 17.3, y2: 11.4, sw: S } ] },
  { id: 'link', en: 'Link', ar: 'رابط', keywords: ['chain', 'url'], shapes: [
    { t: 'path', d: 'M9.8 14.2a4.2 4.2 0 0 0 6 0l2.4-2.4a4.24 4.24 0 0 0-6-6l-1.4 1.4', sw: S },
    { t: 'path', d: 'M14.2 9.8a4.2 4.2 0 0 0-6 0l-2.4 2.4a4.24 4.24 0 0 0 6 6l1.4-1.4', sw: S } ] },
  { id: 'filter', en: 'Filter', ar: 'تصفية', keywords: ['funnel'], shapes: [
    { t: 'path', d: 'M4 5.5h16l-6.2 7.2v5.1l-3.6 1.7v-6.8z', sw: S } ] },
  { id: 'search', en: 'Search', ar: 'بحث', keywords: ['find', 'magnifier'], shapes: [
    { t: 'circle', x: 10.6, y: 10.6, r: 6.2, sw: 2 },
    { t: 'line', x1: 15.4, y1: 15.4, x2: 20.2, y2: 20.2, sw: 2.2 } ] },
  { id: 'settings', en: 'Settings', ar: 'الإعدادات', keywords: ['gear', 'cog'], shapes: [
    { t: 'path', d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z', sw: S },
    { t: 'circle', x: 12, y: 12, r: 3, sw: S } ] },
  { id: 'bell', en: 'Notifications', ar: 'التنبيهات', keywords: ['reminder', 'alarm'], shapes: [
    { t: 'path', d: 'M6.3 16.5v-5.2a5.7 5.7 0 0 1 11.4 0v5.2l1.6 2.1c.3.5 0 1.1-.6 1.1H5.3c-.6 0-.9-.6-.6-1.1z', sw: S },
    { t: 'path', d: 'M10.2 19.6a1.9 1.9 0 0 0 3.6 0', sw: S } ] },
  { id: 'sync', en: 'Sync', ar: 'مزامنة', keywords: ['refresh', 'cloud'], shapes: [
    { t: 'path', d: 'M20 11.5a8 8 0 0 0-14.2-4M4 12.5a8 8 0 0 0 14.2 4', sw: S },
    { t: 'poly', pts: '5.6,3.4 5.8,7.6 9.6,6.6', fill: 'currentColor' },
    { t: 'poly', pts: '18.4,20.6 18.2,16.4 14.4,17.4', fill: 'currentColor' } ] },
  { id: 'info', en: 'About', ar: 'حول', keywords: ['about', 'info'], shapes: [
    { t: 'circle', x: 12, y: 12, r: 8.4, sw: S },
    { t: 'circle', x: 12, y: 8.1, r: 1.25, fill: 'currentColor' },
    { t: 'line', x1: 12, y1: 11.6, x2: 12, y2: 16.4, sw: 2.2 } ] },
  { id: 'clock', en: 'Time', ar: 'الوقت', keywords: ['clock', 'schedule'], shapes: [
    { t: 'circle', x: 12, y: 12, r: 8.4, sw: S },
    { t: 'path', d: 'M12 7.2V12l3.2 2.1', sw: S } ] },
  { id: 'focus', en: 'Focus', ar: 'التركيز', keywords: ['timer', 'target', 'pomodoro'], shapes: [
    { t: 'circle', x: 12, y: 13.2, r: 6.9, sw: S },
    { t: 'line', x1: 12, y1: 2.8, x2: 12, y2: 4.9, sw: S },
    { t: 'line', x1: 9.2, y1: 3.2, x2: 14.8, y2: 3.2, sw: S },
    { t: 'path', d: 'M12 13.2l3-3.4', sw: 2.1 } ] },
  { id: 'globe', en: 'Time zone', ar: 'المنطقة الزمنية', keywords: ['world', 'language'], shapes: [
    { t: 'circle', x: 12, y: 12, r: 8.4, sw: S },
    { t: 'path', d: 'M3.6 12h16.8M12 3.6c-5.5 5.2-5.5 11.6 0 16.8 5.5-5.2 5.5-11.6 0-16.8z', sw: S } ] },
  { id: 'palette', en: 'Appearance', ar: 'المظهر', keywords: ['theme', 'color'], shapes: [
    { t: 'path', d: 'M12 3.6a8.4 8.4 0 1 0 0 16.8c1.1 0 1.6-.8 1.2-1.7-.5-1.1.1-2.1 1.3-2.1h1.7a3.9 3.9 0 0 0 3.9-3.9c0-4.3-4.1-9.2-8.1-9.2z', sw: S },
    { t: 'circle', x: 8.3, y: 9.6, r: 1.25, fill: 'currentColor' }, { t: 'circle', x: 12.6, y: 7.6, r: 1.25, fill: 'currentColor' },
    { t: 'circle', x: 16.2, y: 10.4, r: 1.25, fill: 'currentColor' } ] },
  { id: 'user', en: 'Account', ar: 'الحساب', keywords: ['profile', 'person'], shapes: [
    { t: 'circle', x: 12, y: 8.2, r: 3.7, sw: S },
    { t: 'path', d: 'M4.8 19.8c1.2-3.2 4-4.8 7.2-4.8s6 1.6 7.2 4.8', sw: S } ] },
  { id: 'users', en: 'Collaborate', ar: 'مشاركة', keywords: ['share', 'team'], shapes: [
    { t: 'circle', x: 8.8, y: 8.6, r: 3.2, sw: S },
    { t: 'path', d: 'M3.4 19.2c1-2.7 3.1-4.1 5.4-4.1s4.4 1.4 5.4 4.1', sw: S },
    { t: 'path', d: 'M15.2 5.6a3.2 3.2 0 0 1 0 6M17.4 15.3c1.6.6 2.8 1.9 3.5 3.9', sw: S } ] },
  { id: 'cloud', en: 'Cloud', ar: 'السحابة', keywords: ['sync', 'backup'], shapes: [
    { t: 'path', d: 'M7 18.5a4.4 4.4 0 0 1-.6-8.8 5.9 5.9 0 0 1 11.5 1.6 3.9 3.9 0 0 1-.9 7.6z', sw: S } ] },
  { id: 'keyboard', en: 'Shortcuts', ar: 'الاختصارات', keywords: ['keys'], shapes: [
    { t: 'rect', x: 3, y: 6.5, w: 18, h: 11, rx: 2, sw: S },
    { t: 'line', x1: 6.4, y1: 10.2, x2: 7.9, y2: 10.2, sw: S }, { t: 'line', x1: 11.2, y1: 10.2, x2: 12.7, y2: 10.2, sw: S },
    { t: 'line', x1: 16.1, y1: 10.2, x2: 17.6, y2: 10.2, sw: S },
    { t: 'line', x1: 7.5, y1: 14, x2: 16.5, y2: 14, sw: S } ] },
  { id: 'moon', en: 'Dark mode', ar: 'الوضع الداكن', keywords: ['night', 'theme'], shapes: [
    { t: 'path', d: 'M19.6 14.2A7.9 7.9 0 0 1 9.8 4.4a7.9 7.9 0 1 0 9.8 9.8z', sw: S } ] },
  { id: 'quote', en: 'Daily quote', ar: 'اقتباس', keywords: ['quote', 'motivation'], shapes: [
    { t: 'path', d: 'M9.8 6.2c-2.8.6-4.6 2.6-4.6 5.4 0 2.1 1.4 3.5 3.1 3.5 1.6 0 2.8-1.2 2.8-2.8 0-1.5-1-2.6-2.5-2.7.3-1.2 1.2-2 2.4-2.5zM18.4 6.2c-2.8.6-4.6 2.6-4.6 5.4 0 2.1 1.4 3.5 3.1 3.5 1.6 0 2.8-1.2 2.8-2.8 0-1.5-1-2.6-2.5-2.7.3-1.2 1.2-2 2.4-2.5z', fill: 'currentColor' } ] },
  { id: 'flag', en: 'Priority', ar: 'الأولوية', keywords: ['flag', 'important'], shapes: [
    { t: 'line', x1: 6, y1: 3.5, x2: 6, y2: 20.5, sw: 2 },
    { t: 'path', d: 'M6 4.5h10.8l-2.6 3.6 2.6 3.6H6z', sw: S } ] },
];

export const ICON_COUNT = ICONS.length;
export const iconById = (id: string): IconDef | undefined => ICONS.find(i => i.id === id);

/** Render one icon to an SVG string (24 viewBox). Stroke = currentColor unless a shape sets fill. */
export function iconSvg(def: IconDef, opts: { size?: number; stroke?: string } = {}): string {
  const size = opts.size ?? 24, color = opts.stroke ?? 'currentColor';
  const parts = def.shapes.map(s => {
    const fill = 'fill' in s ? s.fill : undefined;
    const stroke = fill ? 'none' : color;
    const sw = s.sw ?? S;
    if (s.t === 'path') return `<path d="${s.d}" fill="${fill ?? 'none'}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (s.t === 'circle') return `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${fill ?? 'none'}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (s.t === 'rect') return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.rx ?? 0}" fill="${fill ?? 'none'}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (s.t === 'poly') return `<polygon points="${s.pts}" fill="${fill ?? 'none'}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    return `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">${parts}</svg>`;
}
