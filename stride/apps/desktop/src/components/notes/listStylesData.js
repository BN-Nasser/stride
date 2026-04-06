export const BULLET_STYLES = [
  {
    group: "FILLED SHAPES",
    items: [
      { id: "circle", name: "Circle", symbol: "●", preview: "● text" },
      { id: "square", name: "Square", symbol: "■", preview: "■ text" },
      { id: "triangle", name: "Triangle", symbol: "▲", preview: "▲ text" },
      { id: "diamond", name: "Diamond", symbol: "◆", preview: "◆ text" },
      { id: "star", name: "Star", symbol: "★", preview: "★ text" },
      { id: "diamond-star", name: "Diamond Star", symbol: "❖", preview: "❖ text" },
      { id: "pentagon", name: "Pentagon", symbol: "⬟", preview: "⬟ text" },
      { id: "hexagon", name: "Hexagon", symbol: "⬡", preview: "⬡ text" },
    ]
  },
  {
    group: "OUTLINE SHAPES",
    items: [
      { id: "empty-circle", name: "Empty Circle", symbol: "○", preview: "○ text" },
      { id: "empty-square", name: "Empty Square", symbol: "□", preview: "□ text" },
      { id: "empty-triangle", name: "Empty Triangle", symbol: "△", preview: "△ text" },
      { id: "empty-diamond", name: "Empty Diamond", symbol: "◇", preview: "◇ text" },
      { id: "empty-star", name: "Empty Star", symbol: "☆", preview: "☆ text" },
      { id: "empty-pentagon", name: "Empty Pentagon", symbol: "⬠", preview: "⬠ text" },
    ]
  },
  {
    group: "ARROWS & POINTERS",
    items: [
      { id: "arabic-triangle", name: "Arabic Triangle (RTL)", symbol: "◂", preview: "نص ◂", rtl: true },
      { id: "solid-arrow", name: "Solid Arrow", symbol: "➤", preview: "➤ text" },
      { id: "simple-arrow", name: "Simple Arrow", symbol: "→", preview: "→ text" },
      { id: "small-triangle-arrow", name: "Small Triangle Arrow", symbol: "▸", preview: "▸ text" },
      { id: "double-angle", name: "Double Angle", symbol: "»", preview: "» text" },
      { id: "triangular-bullet", name: "Triangular Bullet", symbol: "‣", preview: "‣ text" },
      { id: "double-arrow", name: "Double Arrow", symbol: "⟹", preview: "⟹ text" },
      { id: "curved-arrow", name: "Curved Arrow", symbol: "↳", preview: "↳ text" },
      { id: "double-line-arrow", name: "Double Line Arrow", symbol: "⇒", preview: "⇒ text" },
    ]
  },
  {
    group: "DECORATIVE",
    items: [
      { id: "4-point-star", name: "4-Point Star", symbol: "✦", preview: "✦ text" },
      { id: "4-point-outline-star", name: "4-Point Outline Star", symbol: "✧", preview: "✧ text" },
      { id: "flower", name: "Flower", symbol: "❋", preview: "❋ text" },
      { id: "decorative-flower", name: "Decorative Flower", symbol: "✿", preview: "✿ text" },
      { id: "outlined-flower", name: "Outlined Flower", symbol: "❀", preview: "❀ text" },
      { id: "reference-mark", name: "Reference Mark", symbol: "※", preview: "※ text" },
      { id: "asterism", name: "Asterism", symbol: "⁕", preview: "⁕ text" },
      { id: "circled-star", name: "Circled Star", symbol: "✺", preview: "✺ text" },
    ]
  },
  {
    group: "LINES & DASHES",
    items: [
      { id: "dash", name: "Dash", symbol: "−", preview: "− text" },
      { id: "en-dash", name: "En Dash", symbol: "–", preview: "– text" },
      { id: "middle-dot", name: "Middle Dot", symbol: "·", preview: "· text" },
      { id: "bullet-dot", name: "Bullet Dot", symbol: "∙", preview: "∙ text" },
      { id: "hyphen-bullet", name: "Hyphen Bullet", symbol: "⁃", preview: "⁃ text" },
      { id: "ring-operator", name: "Ring Operator", symbol: "∘", preview: "∘ text" },
      { id: "white-bullet", name: "White Bullet", symbol: "◦", preview: "◦ text" },
    ]
  },
  {
    group: "COLORED",
    items: [
      { id: "blue-diamond", name: "Blue Diamond", symbol: "🔹", preview: "🔹 text" },
      { id: "orange-diamond", name: "Orange Diamond", symbol: "🔸", preview: "🔸 text" },
      { id: "small-black-square", name: "Small Black Square", symbol: "▪", preview: "▪ text" },
      { id: "small-white-square", name: "Small White Square", symbol: "▫", preview: "▫ text" },
    ]
  }
];

export const NUMBER_STYLES = [
  {
    group: "NUMERIC",
    items: [
      { id: "arabic-indic-numbers", name: "Arabic-Indic (١٢٣)", symbol: "١٢٣", preview: "١. ٢. ٣.", rtl: true },
      { id: "english-numbers", name: "English (123)", symbol: "123", preview: "1. 2. 3.", rtl: false },
      { id: "circled-numbers", name: "Circled Numbers", symbol: "① ② ③", preview: "① ② ③", rtl: false },
      { id: "parenthesized-numbers", name: "Parenthesized", symbol: "⑴ ⑵ ⑶", preview: "⑴ ⑵ ⑶", rtl: false },
      { id: "parenthesis-style-numbers", name: "Parenthesis Style", symbol: "1) 2) 3)", preview: "1) 2) 3)", rtl: false },
      { id: "bracketed-numbers", name: "Bracketed", symbol: "[1] [2] [3]", preview: "[1] [2] [3]", rtl: false },
    ]
  },
  {
    group: "ALPHABETIC",
    items: [
      { id: "uppercase-english", name: "Uppercase English", symbol: "A. B. C.", preview: "A. B. C.", rtl: false },
      { id: "lowercase-english", name: "Lowercase English", symbol: "a. b. c.", preview: "a. b. c.", rtl: false },
      { id: "arabic-letters", name: "Arabic Letters", symbol: "أ. ب. ج.", preview: "أ. ب. ج.", rtl: true },
      // Note: "Arabic Letters" in CSS counters often uses "arabic-indic" or a custom list.
    ]
  },
  {
    group: "ROMAN",
    items: [
      { id: "uppercase-roman", name: "Uppercase Roman", symbol: "I. II. III.", preview: "I. II. III.", rtl: false },
      { id: "lowercase-roman", name: "Lowercase Roman", symbol: "i. ii. iii.", preview: "i. ii. iii.", rtl: false },
    ]
  },
  {
    group: "SPECIAL",
    items: [
      { id: "greek-letters", name: "Greek Letters", symbol: "α. β. γ.", preview: "α. β. γ.", rtl: false },
    ]
  }
];
