/** N1 support (pure): assemble the self-contained HTML shell the mobile WebView loads for the local
 *  Quill bundle, and describe the assets that must be vendored. The actual quill.js / quill.snow.css /
 *  LICENSE bytes are supplied by the bundler (metro asset or copied file); this module never fetches anything.
 *  The shell is also valid with empty asset strings, which is how it is tested without the real bundle.
 *  Target: Quill 2.0.3 (same major version as desktop). Quill is BSD-3-Clause; the LICENSE file ships
 *  inside the npm package and must be vendored alongside the bundle. */
import { FONT_FAMILIES, FONT_SIZES } from './editorToolbar';

export interface QuillBundleAsset { file: string; from: string }
/** Files the mobile bundle must vendor locally (zero network at runtime). `from` is the npm path.
 *  Quill 2.0.3 ships dist/quill.js (UMD, sets window.Quill); there is no dist/quill.min.js in 2.x.
 *  Quill is BSD-3-Clause; the LICENSE file ships in the package and is vendored as LICENSE.quill.txt. */
export const REQUIRED_QUILL_ASSETS: readonly QuillBundleAsset[] = [
  { file: 'quill.js', from: 'quill/dist/quill.js' },
  { file: 'quill.snow.css', from: 'quill/dist/quill.snow.css' },
  { file: 'LICENSE.quill.txt', from: 'quill/LICENSE' },
];

export interface EditorShellOptions {
  lang?: 'en' | 'ar';
  rtl?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  /** Inline CSS customizations appended after quill.snow.css. */
  extraCss?: string;
  fontIds?: readonly string[];   // font format whitelist; defaults to the offline-capable families
  sizeWhitelist?: readonly string[]; // e.g. ['8px',...]; defaults to FONT_SIZES in px
}
export interface EditorShellAssets { quillJs: string; quillCss: string }

/** Families that render without a network font (offline: true in Z14). */
export const offlineFontIds = (): string[] => FONT_FAMILIES.filter((f) => f.offline).map((f) => f.id);
export const defaultSizeWhitelist = (): string[] => FONT_SIZES.map((s) => `${s}px`);

/** Escape text that will sit inside an inline <script> block. */
const inlineJs = (js: string) => String(js).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
/** Escape a JSON string literal for use inside an inline script. */
const jsStr = (v: unknown) => JSON.stringify(String(v ?? '')).replace(/</g, '\\u003c');

/** Bridge contract between the WebView shell and React Native. The shell posts {type,...} JSON via
 *  window.ReactNativeWebView.postMessage; RN calls window.strideEditor(commandJsonString) to act. */
export const EDITOR_BRIDGE_GLOBAL = 'strideEditor';

/** Build the full HTML document for the editor WebView. Deterministic for the same inputs. */
export function buildEditorHtml(assets: EditorShellAssets, opts: EditorShellOptions = {}): string {
  const lang = opts.lang === 'ar' ? 'ar' : 'en';
  const dir = opts.rtl ? 'rtl' : 'ltr';
  const fonts = (opts.fontIds && opts.fontIds.length ? opts.fontIds : offlineFontIds()).map(jsStr).join(',');
  const sizes = (opts.sizeWhitelist && opts.sizeWhitelist.length ? opts.sizeWhitelist : defaultSizeWhitelist()).map(jsStr).join(',');
  const placeholder = jsStr(opts.placeholder ?? '');
  const readOnly = opts.readOnly ? 'true' : 'false';
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${String(assets.quillCss || '')}</style>
<style>${String(opts.extraCss || '')}</style>
</head>
<body>
<div id="editor"></div>
<script>${inlineJs(assets.quillJs || '')}</script>
<script>(function(){
var post=function(o){try{if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage){window.ReactNativeWebView.postMessage(JSON.stringify(o));}}catch(e){}};
if(typeof Quill==='undefined'){post({type:'error',reason:'quill-missing'});return;}
var Font=Quill.import('attributors/style/font');Font.whitelist=[${fonts}];Quill.register(Font,true);
var Size=Quill.import('attributors/style/size');Size.whitelist=[${sizes}];Quill.register(Size,true);
var q=new Quill('#editor',{theme:'snow',modules:{toolbar:false},placeholder:${placeholder},readOnly:${readOnly}});
q.on('text-change',function(delta,old,src){post({type:'change',html:q.root.innerHTML,source:src});});
q.on('selection-change',function(range){post({type:'selection',range:range||null,format:range?q.getFormat(range):{}});});
window.${EDITOR_BRIDGE_GLOBAL}=function(json){try{
var c=JSON.parse(json);
if(c.cmd==='setHtml'){q.root.innerHTML=String(c.html||'');}
else if(c.cmd==='format'){q.format(String(c.name),c.value,'user');}
else if(c.cmd==='focus'){q.focus();}
else if(c.cmd==='blur'){q.blur();}
}catch(e){post({type:'error',reason:'command'});}};
post({type:'ready'});
})();</script>
</body>
</html>`;
}
