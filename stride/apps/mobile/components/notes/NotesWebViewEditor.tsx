import React, { useRef, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { colors, lazySheet, useTheme } from "@/constants/theme";

const quillHtml = (ar = false): string => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://cdn.quilljs.com/1.3.7/quill.snow.css" rel="stylesheet">
  <style>
    body {
      background-color: ${colors.bg};
      color: ${colors.text};
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    #toolbar-container {
      border: none !important;
      border-bottom: 1px solid ${colors.border} !important;
      background-color: ${colors.surface};
      position: sticky;
      top: 0;
      z-index: 100;
      padding: 8px !important;
    }
    #editor-container {
      height: calc(100vh - 42px);
      border: none !important;
      font-size: 16px;
      padding: 8px;
    }
    .ql-toolbar .ql-stroke { stroke: ${colors.muted}; }
    .ql-toolbar .ql-fill { fill: ${colors.muted}; }
    .ql-toolbar .ql-picker { color: ${colors.muted}; }
    .ql-editor.ql-blank::before { color: ${colors.muted}; ${ar ? "right: 15px; left: auto; font-style: normal; text-align: right;" : ""} }
    .ql-editor { ${ar ? "direction: rtl; text-align: right;" : ""} }
    /* Desktop parity for RTL */
    .ql-align-right { text-align: right; direction: rtl; }
    .ql-align-center { text-align: center; }
    .ql-align-justify { text-align: justify; }
    .ql-direction-rtl { direction: rtl; text-align: right; }
    ${ar ? `.ql-snow .ql-picker.ql-header .ql-picker-label::before, .ql-snow .ql-picker.ql-header .ql-picker-item::before { content: 'عادي' !important; }
    .ql-snow .ql-picker.ql-header .ql-picker-label[data-value="1"]::before, .ql-snow .ql-picker.ql-header .ql-picker-item[data-value="1"]::before { content: 'عنوان 1' !important; }
    .ql-snow .ql-picker.ql-header .ql-picker-label[data-value="2"]::before, .ql-snow .ql-picker.ql-header .ql-picker-item[data-value="2"]::before { content: 'عنوان 2' !important; }
    .ql-snow .ql-picker.ql-header .ql-picker-label[data-value="3"]::before, .ql-snow .ql-picker.ql-header .ql-picker-item[data-value="3"]::before { content: 'عنوان 3' !important; }` : ""}
    /* Better list direction parity */
    .ql-editor ol, .ql-editor ul { padding-inline-start: 24px; }
    .ql-editor li { line-height: 1.75; }
  </style>
</head>
<body>
  <div id="toolbar-container">
    <span class="ql-formats">
      <select class="ql-header">
        <option value="1"></option>
        <option value="2"></option>
        <option selected></option>
      </select>
    </span>
    <span class="ql-formats">
      <button class="ql-bold"></button>
      <button class="ql-italic"></button>
      <button class="ql-underline"></button>
      <button class="ql-strike"></button>
    </span>
    <span class="ql-formats">
      <select class="ql-color"></select>
      <select class="ql-background"></select>
    </span>
    <span class="ql-formats">
      <button class="ql-list" value="ordered"></button>
      <button class="ql-list" value="bullet"></button>
    </span>
    <span class="ql-formats">
      <select class="ql-align"></select>
      <button class="ql-direction" value="rtl"></button>
    </span>
    <span class="ql-formats">
      <button class="ql-link"></button>
      <button class="ql-image"></button>
    </span>
  </div>
  <div id="editor-container"></div>

  <script src="https://cdn.quilljs.com/1.3.7/quill.min.js"></script>
  <script>
    var HOST_ORIGIN = "__HOST_ORIGIN__";
    var quill = new Quill('#editor-container', {
      modules: {
        toolbar: {
          container: '#toolbar-container',
          handlers: {
            align: function(value) {
              // Whole-note alignment (Gemini/Word behavior)
              var len = Math.max(1, quill.getLength() - 1);
              var lines = quill.getLines(0, len);
              for (var i = 0; i < lines.length; i++) {
                var idx = quill.getIndex(lines[i]);
                if (value === 'right') quill.formatLine(idx, 1, { align: 'right', direction: 'rtl' }, 'user');
                else if (value === 'center') quill.formatLine(idx, 1, { align: 'center', direction: null }, 'user');
                else if (value === 'justify') quill.formatLine(idx, 1, { align: 'justify', direction: null }, 'user');
                else quill.formatLine(idx, 1, { align: null, direction: 'ltr' }, 'user');
              }
              // Force CSS direction on blocks for list markers, headings, etc.
              requestAnimationFrame(function() {
                var root = quill.root;
                var blocks = root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, blockquote, li');
                for (var j = 0; j < blocks.length; j++) {
                  var el = blocks[j];
                  if (value === 'right') {
                    el.setAttribute('dir', 'rtl');
                    el.classList.add('ql-direction-rtl');
                    el.classList.add('ql-align-right');
                    el.style.direction = 'rtl';
                    el.style.textAlign = 'right';
                    el.style.unicodeBidi = 'embed';
                  } else if (value === 'center') {
                    el.removeAttribute('dir');
                    el.classList.remove('ql-direction-rtl');
                    el.classList.remove('ql-align-right');
                    el.classList.add('ql-align-center');
                    el.style.direction = '';
                    el.style.textAlign = 'center';
                    el.style.unicodeBidi = '';
                  } else if (value === 'justify') {
                    el.removeAttribute('dir');
                    el.classList.remove('ql-direction-rtl');
                    el.classList.remove('ql-align-right');
                    el.classList.remove('ql-align-center');
                    el.classList.add('ql-align-justify');
                    el.style.direction = '';
                    el.style.textAlign = 'justify';
                    el.style.unicodeBidi = '';
                  } else {
                    el.setAttribute('dir', 'ltr');
                    el.classList.remove('ql-direction-rtl');
                    el.classList.remove('ql-align-right');
                    el.classList.remove('ql-align-center');
                    el.classList.remove('ql-align-justify');
                    el.style.direction = 'ltr';
                    el.style.textAlign = 'left';
                    el.style.unicodeBidi = '';
                  }
                }
                var lists = root.querySelectorAll('ol, ul');
                for (var k = 0; k < lists.length; k++) {
                  lists[k].style.direction = value === 'right' ? 'rtl' : (value ? '' : 'ltr');
                }
              });
            },
            direction: function(value) {
              // Treat RTL direction button like "align right whole note"
              this.quill.getModule('toolbar').handlers.align('right');
            }
          }
        }
      },
      placeholder: ${ar ? "'اكتب بحرية...'" : "'Write freely...'"},
      theme: 'snow'
    });

    function containsArabic(text) {
      return /[\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\ufb50-\\ufdff\\ufe70-\\ufefc]/.test(text || "");
    }

    function normalizeHtmlToRtl(html) {
      try {
        var doc = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html');
        var root = doc.body.firstChild;
        var blocks = root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li');
        for (var i = 0; i < blocks.length; i++) {
          var el = blocks[i];
          if (el.closest('pre')) continue;
          el.setAttribute('dir', 'rtl');
          el.classList.add('ql-direction-rtl');
          el.classList.add('ql-align-right');
          el.style.direction = 'rtl';
          el.style.textAlign = 'right';
          el.style.unicodeBidi = 'embed';
        }
        var lists = root.querySelectorAll('ol, ul');
        for (var j = 0; j < lists.length; j++) {
          if (lists[j].closest('pre')) continue;
          lists[j].setAttribute('dir', 'rtl');
        }
        return root.innerHTML;
      } catch (e) {
        return html;
      }
    }

    // Receive data from React Native
    function onHostMessage(event) {
      try {
        // On web (iframe host) only accept messages from our direct parent with the same origin.
        if (!window.ReactNativeWebView) {
          if (event.source !== window.parent || event.origin !== HOST_ORIGIN) return;
        }
        if (typeof event.data !== "string" || event.data.length > 8000000) return;
        var msg = JSON.parse(event.data);
        if (msg && msg.type === "theme" && msg.vars && typeof msg.vars === "object") {
          var ok = function(v) { return typeof v === "string" && /^[#a-zA-Z0-9(),.\s%]+$/.test(v) ? v : null; };
          var v = msg.vars, bg = ok(v.bg), tx = ok(v.text), bd = ok(v.border), sf = ok(v.surface), mu = ok(v.muted), md = ok(v.mutedDark);
          if (bg && tx && bd && sf && mu && md) {
            var st = document.getElementById("theme-override");
            if (!st) { st = document.createElement("style"); st.id = "theme-override"; document.head.appendChild(st); }
            st.textContent = "body{background-color:" + bg + ";color:" + tx + "}#toolbar-container{border-bottom:1px solid " + bd + " !important;background-color:" + sf + "}.ql-toolbar .ql-stroke{stroke:" + mu + "}.ql-toolbar .ql-fill{fill:" + mu + "}.ql-toolbar .ql-picker{color:" + mu + "}.ql-editor.ql-blank::before{color:" + mu + "}";
          }
          return;
        }
        if (!msg || msg.type !== "setContent" || (msg.html != null && typeof msg.html !== "string")) return;
        if (msg.type === "setContent") {
          var currentHtml = quill.root.innerHTML;
          if (currentHtml !== msg.html) {
             quill.clipboard.dangerouslyPasteHTML(msg.html || "");
             // Clean history so undo doesn't empty the document
             quill.history.clear();
          }
          window.__RTL_UI__ = !!msg.rtlUi;
        }
      } catch (e) {}
    }
    document.addEventListener("message", onHostMessage);
    // Web (iframe host) delivers messages on window
    window.addEventListener("message", onHostMessage);

    quill.root.addEventListener('paste', function(e) {
      try {
        var cd = e.clipboardData;
        if (!cd) return;
        var html = cd.getData('text/html') || '';
        var plain = cd.getData('text/plain') || '';
        if (!html || html.length < 10) return;
        if (!window.__RTL_UI__ && !containsArabic(html) && !containsArabic(plain)) return;
        if (/<table[\\s>]/i.test(html)) return;
        e.preventDefault();
        e.stopPropagation();
        var out = normalizeHtmlToRtl(html);
        var range = quill.getSelection(true);
        if (!range) range = { index: quill.getLength() - 1, length: 0 };
        quill.clipboard.dangerouslyPasteHTML(range.index, out, 'user');
      } catch (e) {}
    }, true);

    // Send data to React Native
    // Per-block direction follows the first strong character of the block (Arabic -> rtl/right,
    // Latin -> ltr/left), matching the desktop editor. Explicit alignment and list lines are left alone.
    var AR_CHAR = /[\u0600-\u06FF]/;
    var STRONG_CHAR = /[\u0600-\u06FFa-zA-Z]/;
    quill.on('text-change', function(delta, oldDelta, source) {
      if (source === 'user') {
        setTimeout(function() {
          try {
            var range = quill.getSelection();
            if (!range) return;
            var line = quill.getLine(range.index);
            var node = line && line[0] && line[0].domNode;
            if (!node) return;
            var text = node.innerText || "";
            if (text.length === 0) return;
            var fmt = quill.getFormat(range.index, 1);
            if (fmt.align === 'right' || fmt.align === 'center' || fmt.align === 'justify') return;
            if (fmt.list) return;
            var m = text.match(STRONG_CHAR);
            if (!m) return;
            var targetDir = AR_CHAR.test(m[0]) ? 'rtl' : 'ltr';
            if (fmt.direction === targetDir) return;
            if (targetDir === 'rtl') {
              node.style.direction = '';
              node.style.textAlign = '';
              quill.formatLine(range.index, 1, { direction: 'rtl', align: 'right' }, 'silent');
            } else {
              // The Arabic UI sets direction:rtl on .ql-editor as a whole; Quill's direction
              // attributor only carries an rtl class, so an ltr block inside that container
              // needs explicit inline overrides (desktop does the same when normalizing blocks).
              quill.formatLine(range.index, 1, { direction: false, align: false }, 'silent');
              node.style.direction = 'ltr';
              node.style.textAlign = 'left';
            }
          } catch (e) {}
        }, 0);
      }
      var html = quill.root.innerHTML;
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: "textChange",
          html: html
        }));
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(JSON.stringify({ type: "textChange", html: html }), HOST_ORIGIN);
      }
    });
    if (window.parent && window.parent !== window && !window.ReactNativeWebView) {
      window.parent.postMessage(JSON.stringify({ type: "ready" }), HOST_ORIGIN);
    }
  </script>
</body>
</html>
`;

type NotesWebViewEditorProps = {
  initialHtml: string;
  onChange: (html: string) => void;
  rtlUi?: boolean;
};

const themeMsg = () =>
  JSON.stringify({ type: "theme", vars: { bg: colors.bg, text: colors.text, border: colors.border, surface: colors.surface, muted: colors.muted, mutedDark: colors.mutedDark } });

function NotesWebEditor({ initialHtml, onChange, rtlUi }: NotesWebViewEditorProps) {
  const themeVersion = useTheme();
  // The page is built once per mount so a palette switch never reloads the editor (text, caret and undo stay).
  const pageRef = useRef<string>("");
  if (!pageRef.current) pageRef.current = quillHtml(Boolean(rtlUi));
  // Web only: same Quill page inside an iframe (react-native-webview does not support web).
  const frameRef = useRef<any>(null);
  const readyRef = useRef(false);
  const lastHtmlRef = useRef(initialHtml);
  const post = () => {
    const w = frameRef.current?.contentWindow;
    if (w) w.postMessage(JSON.stringify({ type: "setContent", html: lastHtmlRef.current, rtlUi: Boolean(rtlUi) }), window.location.origin);
  };
  const postTheme = () => {
    const w = frameRef.current?.contentWindow;
    if (w) w.postMessage(themeMsg(), window.location.origin);
  };
  useEffect(() => {
    if (readyRef.current) postTheme();
  }, [themeVersion]);
  useEffect(() => {
    lastHtmlRef.current = initialHtml;
    if (readyRef.current) post();
  }, [initialHtml, rtlUi]);
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || event.origin !== window.location.origin) return;
      if (typeof event.data !== "string") return;
      try {
        const data = JSON.parse(event.data);
        if (!data || typeof data.type !== "string") return;
        if (data.type === "ready") {
          readyRef.current = true;
          postTheme();
          post();
        } else if (data.type === "textChange" && typeof data.html === "string" && lastHtmlRef.current !== data.html) {
          lastHtmlRef.current = data.html;
          onChange(data.html);
        }
      } catch (e) {}
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onChange, rtlUi]);
  return (
    <View style={styles.container}>
      {React.createElement("iframe", {
        ref: frameRef,
        srcDoc: pageRef.current.replace("__HOST_ORIGIN__", window.location.origin),
        style: { border: "none", width: "100%", height: "100%", background: "transparent" },
        title: "Note editor",
        onLoad: () => {
          readyRef.current = true;
          postTheme();
          post();
        },
      })}
    </View>
  );
}

export default function NotesWebViewEditor(props: NotesWebViewEditorProps) {
  if (Platform.OS === "web") return <NotesWebEditor {...props} />;
  return <NotesNativeEditor {...props} />;
}

function NotesNativeEditor({ initialHtml, onChange, rtlUi }: NotesWebViewEditorProps) {
  const themeVersion = useTheme();
  const pageRef = useRef<string>("");
  if (!pageRef.current) pageRef.current = quillHtml(Boolean(rtlUi));
  const webviewRef = useRef<WebView>(null);
  const isReadyRef = useRef(false);
  const lastHtmlRef = useRef(initialHtml);

  useEffect(() => {
    if (isReadyRef.current && webviewRef.current) webviewRef.current.postMessage(themeMsg());
  }, [themeVersion]);
  useEffect(() => {
    lastHtmlRef.current = initialHtml;
    if (isReadyRef.current && webviewRef.current) {
      webviewRef.current.postMessage(
        JSON.stringify({ type: "setContent", html: initialHtml, rtlUi: Boolean(rtlUi) })
      );
    }
  }, [initialHtml, rtlUi]);

  const onMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "textChange") {
        if (lastHtmlRef.current !== data.html) {
          lastHtmlRef.current = data.html;
          onChange(data.html);
        }
      }
    } catch (e) {}
  };

  const onLoadEnd = () => {
    isReadyRef.current = true;
    if (webviewRef.current) {
      webviewRef.current.postMessage(themeMsg());
      webviewRef.current.postMessage(
        JSON.stringify({ type: "setContent", html: lastHtmlRef.current, rtlUi: Boolean(rtlUi) })
      );
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webviewRef}
        source={{ html: pageRef.current }}
        style={styles.webview}
        onMessage={onMessage}
        onLoadEnd={onLoadEnd}
        hideKeyboardAccessoryView={true}
        keyboardDisplayRequiresUserAction={false}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loader}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        )}
      />
    </View>
  );
}

const styles = lazySheet(() => ({
  container: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    overflow: "hidden",
    marginTop: 10,
    backgroundColor: colors.bg,
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
}));

