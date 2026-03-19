// verifyProps.cjs
const fs = require('fs');
const app = fs.readFileSync('src/App.jsx', 'utf8');
const mc = fs.readFileSync('src/components/AppShell/MainContent.jsx', 'utf8');

const propsMatch = mc.match(/const\s*{\s*([^}]+)\s*}\s*=\s*P;/);
if (!propsMatch) process.exit(1);

const props = propsMatch[1].split(',').map(s => s.trim()).filter(Boolean).map(s => s.split(':')[0].split('=')[0].trim());

const appPropsMatch = app.match(/<MainContent\s([^>]+)\/>/s);

if (!appPropsMatch) {
  console.log("Could not find <MainContent />");
  process.exit(1);
}

const rawAppProps = appPropsMatch[1];
const missing = [];

props.forEach(p => {
  const r = new RegExp(`\\b${p}\\b`);
  if (!r.test(rawAppProps)) {
    missing.push(p);
  }
});

if (missing.length > 0) {
  console.log("Missing props:", missing);
} else {
  console.log("All props appear to be passed!");
}
