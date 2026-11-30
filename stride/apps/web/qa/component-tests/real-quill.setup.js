// Loaded with `node -r` BEFORE the bundle, because quill touches `document` at import time.
// jsdom shims (every global copied from a jsdom 31 window; nothing is faked or reimplemented):
//   window, document, navigator (Node 22 navigator is read-only, so defined via defineProperty),
//   Node, Element, HTMLElement, Text, Range, Event, KeyboardEvent, MutationObserver, getSelection,
//   getComputedStyle, requestAnimationFrame, cancelAnimationFrame, DOMParser,
//   every window.HTML*Element class (HTMLParagraphElement, HTMLElement subclasses etc.; added because Quill's clipboard paste matchers use instanceof HTMLParagraphElement).
// jsdom has no layout: scrolling, selection geometry, bounds and real keyboard/IME/paste input do not exist here.
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost", pretendToBeVisual: true });
const w = dom.window;
global.window = w;
global.document = w.document;
Object.defineProperty(global, "navigator", { value: w.navigator, configurable: true });
for (const k of ["Node", "Element", "HTMLElement", "Text", "Range", "Event", "KeyboardEvent", "MutationObserver", "getSelection", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "DOMParser"]) {
  Object.defineProperty(global, k, { value: w[k], configurable: true, writable: true });
}
for (const k of Object.getOwnPropertyNames(w)) {
  if (/^HTML\w*Element$/.test(k)) Object.defineProperty(global, k, { value: w[k], configurable: true, writable: true });
}
global.IS_REACT_ACT_ENVIRONMENT = true;
