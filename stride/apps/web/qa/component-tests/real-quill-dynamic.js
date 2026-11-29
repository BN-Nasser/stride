// next/dynamic stand-in that loads the REAL react-quill-new synchronously and applies the same direction-attributor registration as note-editor.tsx.
module.exports = function dynamic() {
  const m = require("react-quill-new");
  const D = m.Quill.import("attributors/style/direction");
  D.whitelist = ["rtl", "ltr"];
  m.Quill.register(D, true);
  return m.default;
};
module.exports.default = module.exports;
