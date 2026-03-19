const fs = require('fs');
const app = fs.readFileSync('src/App.jsx', 'utf8');
const mc = fs.readFileSync('src/components/AppShell/MainContent.jsx', 'utf8');

const getMatches = (regex, str) => {
  const matches = [];
  let match;
  while ((match = regex.exec(str)) !== null) {
    matches.push(match[1]);
  }
  return matches;
};

// Extract props from MainContent
const propsMatch = mc.match(/const\s*{\s*([^}]+)\s*}\s*=\s*P;/);
if (!propsMatch) process.exit(1);

const props = propsMatch[1].split(',').map(s => s.trim()).filter(Boolean).map(s => s.split(':')[0].split('=')[0].trim());

// We just want to check if P is constructed with all these in App.jsx. 
// In App.jsx, there is likely an object literal for P, or they are just passed to <MainContent ... />
const mcElementMatch = app.match(/<MainContent([^>]+)\/>/s);
if (!mcElementMatch) {
    console.log("Could not find MainContent component in App.jsx");
} else {
    // If it's literally passing properties like <MainContent cs={cs} ... /> we can check that.
    const rawProps = mcElementMatch[1];
    const missing = [];
    props.forEach(p => {
        const regex = new RegExp(`\\b${p}\\b`);
        if (!regex.test(rawProps) && !rawProps.includes('{...P}')) {
            // Not explicitly passed. If it's destructured earlier, we must check if P contains it.
        }
    });
}
console.log("Script setup complete.");
