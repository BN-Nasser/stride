const COURSES_BASE = [
  {
    "id": "oop",
    "name": "OOP Python",
    "iconKey": "oop",
    "color": "#3b82f6",
    "locked": false,
    "sessions": [
      { "name": "Objects and Class in Python OOP", "subs": ["What is a class", "Creating objects", "__init__ method"] },
      { "name": "Class Attributes", "subs": ["Instance vs class attributes", "Class variables"] }
    ]
  },
  {
    "id": "mini-rag",
    "name": "Mini RAG",
    "iconKey": "minirag",
    "color": "#8b5cf6",
    "locked": false,
    "sessions": [
      { "name": "About the Course", "subs": ["Course overview", "What you will build"] },
      { "name": "Project Architecture", "subs": ["Folder structure", "Design patterns"] }
    ]
  },
  {
    "id": "gen-ai",
    "name": "Gen AI",
    "iconKey": "genai",
    "color": "#f59e0b",
    "locked": false,
    "sessions": [
      { "name": "Intro & Orientation", "subs": ["Course overview", "AI landscape"] },
      { "name": "ML Fundamentals", "subs": ["Supervised learning", "Unsupervised learning"] }
    ]
  },
  {
    "id": "ml",
    "name": "Machine Learning",
    "iconKey": "ml",
    "color": "#10b981",
    "locked": true,
    "sessions": [
      { "name": "Welcome", "subs": ["Course intro", "Tools needed"] }
    ]
  },
  {
    "id": "dl",
    "name": "Deep Learning",
    "iconKey": "dl",
    "color": "#ef4444",
    "locked": true,
    "sessions": [
      { "name": "Welcome", "subs": ["Course intro"] }
    ]
  },
  {
    "id": "langchain",
    "name": "LangChain",
    "iconKey": "langchain",
    "color": "#06b6d4",
    "locked": true,
    "sessions": [
      { "name": "Introduction", "subs": ["What is LangChain", "Setup"] }
    ]
  },
  {
    "id": "vlm",
    "name": "VLMs Arabic OCR",
    "iconKey": "vlm",
    "color": "#f97316",
    "locked": true,
    "sessions": [
      { "name": "Full Masterclass", "subs": ["VLM architecture", "Arabic OCR challenges"] }
    ]
  }
];

const HABITS_BASE = [
  { "id": "prayer", "nameEn": "5 Prayers", "nameAr": "الصلوات الخمس", "iconKey": "prayer", "color": "#10b981", "icon": "🕌" },
  { "id": "quran", "nameEn": "Quran", "nameAr": "القرآن", "iconKey": "quran", "color": "#f59e0b", "icon": "📖" },
  { "id": "english", "nameEn": "English", "nameAr": "إنجليزي", "iconKey": "english", "color": "#3b82f6", "icon": "🇬🇧" },
  { "id": "workout", "nameEn": "Workout", "nameAr": "رياضة", "iconKey": "workout", "color": "#8b5cf6", "icon": "💪" },
  { "id": "sleep", "nameEn": "Sleep", "nameAr": "نوم", "iconKey": "sleep", "color": "#06b6d4", "icon": "😴" }
];

const ACCENTS = [
  { id: "blue", color: "#3b82f6" },
  { id: "red", color: "#ef4444" },
  { id: "pink", color: "#ec4899" },
  { id: "amber", color: "#f59e0b" },
  { id: "emerald", color: "#10b981" },
  { id: "violet", color: "#a855f7" },
  { id: "orange", color: "#f97316" },
  { id: "cyan", color: "#06b6d4" },
];

const now = new Date();
const TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

export { COURSES_BASE, HABITS_BASE, TODAY, ACCENTS };
