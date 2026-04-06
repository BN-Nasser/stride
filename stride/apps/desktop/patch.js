const fs = require('fs');
let code = fs.readFileSync('src/components/AppShell/MainContent.jsx', 'utf8');
code = code.replace(
  '<div style={{ padding: "0 4px", marginTop: 0, flex: 1, height: "100%", overflowY: "auto", overflowX: "hidden", minWidth: 0, paddingBottom: 58 }}>',
  '<div style={{ padding: "0 4px", marginTop: 0, flex: "1 1 0px", height: "100%", overflowY: "auto", overflowX: "hidden", minWidth: 0, width: 0, paddingBottom: 58 }}>'
);
fs.writeFileSync('src/components/AppShell/MainContent.jsx', code);
