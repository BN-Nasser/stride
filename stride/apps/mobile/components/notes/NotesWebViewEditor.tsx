import React, { useRef, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";
import { colors } from "@/constants/theme";

const QUILL_HTML = `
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
    .ql-editor.ql-blank::before { color: ${colors.mutedDark}; }
    /* Desktop parity for RTL */
    .ql-align-right { text-align: right; direction: rtl; }
    .ql-align-center { text-align: center; }
    .ql-align-justify { text-align: justify; }
    .ql-direction-rtl { direction: rtl; text-align: right; }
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
    var quill = new Quill('#editor-container', {
      modules: {
        toolbar: '#toolbar-container'
      },
      placeholder: 'Write freely...',
      theme: 'snow'
    });

    // Receive data from React Native
    document.addEventListener("message", function(event) {
      try {
        var msg = JSON.parse(event.data);
        if (msg.type === "setContent") {
          var currentHtml = quill.root.innerHTML;
          if (currentHtml !== msg.html) {
             quill.clipboard.dangerouslyPasteHTML(msg.html || "");
             // Clean history so undo doesn't empty the document
             quill.history.clear();
          }
        }
      } catch (e) {}
    });

    // Send data to React Native
    quill.on('text-change', function() {
      var html = quill.root.innerHTML;
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: "textChange",
          html: html
        }));
      }
    });
  </script>
</body>
</html>
`;

type NotesWebViewEditorProps = {
  initialHtml: string;
  onChange: (html: string) => void;
};

export default function NotesWebViewEditor({ initialHtml, onChange }: NotesWebViewEditorProps) {
  const webviewRef = useRef<WebView>(null);
  const isReadyRef = useRef(false);
  const lastHtmlRef = useRef(initialHtml);

  useEffect(() => {
    lastHtmlRef.current = initialHtml;
    if (isReadyRef.current && webviewRef.current) {
      webviewRef.current.postMessage(
        JSON.stringify({ type: "setContent", html: initialHtml })
      );
    }
  }, [initialHtml]);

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
      webviewRef.current.postMessage(
        JSON.stringify({ type: "setContent", html: lastHtmlRef.current })
      );
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webviewRef}
        source={{ html: QUILL_HTML }}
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

const styles = StyleSheet.create({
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
});
