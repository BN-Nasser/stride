function normalizeSubtasks(items = []) {
  return (items || []).map((item) => {
    if (typeof item === "string") {
      return { title: item, children: [] };
    }
    const title = typeof item?.title === "string" ? item.title : "Untitled";
    const children = normalizeSubtasks(item?.children || []);
    return { title, children };
  });
}

// Flatten nested subtask tree to an ordered leaf list for auto-progress.
function flattenSubtasks(items = [], depth = 0, out = []) {
  const normalized = normalizeSubtasks(items);
  normalized.forEach((node) => {
    if (!node.children.length) {
      out.push({ title: node.title, depth });
      return;
    }
    flattenSubtasks(node.children, depth + 1, out);
  });
  return out;
}

export { normalizeSubtasks, flattenSubtasks };
