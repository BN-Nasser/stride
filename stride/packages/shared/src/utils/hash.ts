export function stableStringify(obj: any): string {
  if (obj === undefined) return "";
  if (obj === null) return "null";
  if (typeof obj !== "object") return JSON.stringify(obj);
  if (Array.isArray(obj)) {
    return "[" + obj.map(item => stableStringify(item) || "null").join(",") + "]";
  }
  const keys = Object.keys(obj).sort();
  let result = "{";
  let first = true;
  for (const key of keys) {
    const val = stableStringify(obj[key]);
    if (val !== undefined && val !== "") {
      if (!first) result += ",";
      result += JSON.stringify(key) + ":" + val;
      first = false;
    }
  }
  result += "}";
  return result;
}
