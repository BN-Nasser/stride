import React, { useRef, useEffect } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { WebView } from "react-native-webview";

interface RichTextEditorProps {
  initialHtml: string;
  onChange: (html: string) => void;
  theme: any;
  accent: string;
  placeholder?: string;
}

export function RichTextEditor({ initialHtml, onChange, theme, accent, placeholder }: RichTextEditorProps) {
  const webViewRef = useRef<WebView>(null);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
        <style>
          body { 
            background-color: ${theme.bg || "#121212"}; 
            color: ${theme.text || "#fff"}; 
            margin: 0; 
            padding: 0;
            font-family: -apple-system, system-ui;
          }
          #editor { 
            height: 100vh;
            border: none;
          }
          .ql-toolbar {
            background-color: ${theme.card || "#1e1e1e"} !important;
            border: none !important;
            border-bottom: 1px solid ${theme.border || "#333"} !important;
            position: sticky;
            top: 0;
            z-index: 100;
          }
          .ql-container {
            border: none !important;
            font-size: 16px;
          }
          .ql-editor {
            padding: 16px;
            min-height: 200px;
          }
          .ql-editor.ql-blank::before {
            color: ${theme.muted || "#888"} !important;
          }
          /* Custom Image Resizing Handles Simulation */
          img {
            max-width: 100%;
            height: auto;
            border-radius: 8px;
            cursor: pointer;
          }
          img.selected {
            outline: 2px solid ${accent};
          }
        </style>
      </head>
      <body>
        <div id="editor"></div>
        <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>
        <script>
          var quill = new Quill('#editor', {
            theme: 'snow',
            placeholder: '${placeholder || "Write something..."}',
            modules: {
              toolbar: [
                ['bold', 'italic', 'underline'],
                [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                ['image', 'link']
              ]
            }
          });

          quill.root.innerHTML = \`${initialHtml.replace(/`/g, "\\`")}\`;

          quill.on('text-change', function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'change',
              html: quill.root.innerHTML
            }));
          });

          // Handle Image Clicks for potential resizing UI transition
          document.addEventListener('click', function(e) {
            if (e.target.tagName === 'IMG') {
              var imgs = document.querySelectorAll('img');
              imgs.forEach(i => i.classList.remove('selected'));
              e.target.classList.add('selected');
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'imageSelected',
                id: e.target.id,
                src: e.target.src
              }));
            }
          });
        </script>
      </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html: htmlContent }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === "change") {
              onChange(data.html);
            }
          } catch (e) {
            console.error("WebView message error:", e);
          }
        }}
        scrollEnabled={false}
        style={{ backgroundColor: "transparent" }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 400,
  },
});
