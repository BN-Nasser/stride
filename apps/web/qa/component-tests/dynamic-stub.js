// Stand-in for next/dynamic. The real react-quill-new editor is NOT loaded: it becomes a <textarea>.
const React = require("react");
module.exports = function dynamic() {
  return function QuillStub(props) {
    return React.createElement("textarea", { "data-testid": "q", value: props.value, onChange: (e) => props.onChange(e.target.value) });
  };
};
module.exports.default = module.exports;
