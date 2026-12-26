const PHRASES = {
  start: {
    en: ["Start with one small stride.", "One task. That is the whole plan right now.", "Begin before you feel ready.", "Your first step today is the hardest — take it."],
    ar: ["ابدأ بخطوة صغيرة واحدة.", "مهمة واحدة، دي الخطة كلها دلوقتي.", "ابدأ قبل ما تحس إنك جاهز.", "أول خطوة النهاردة هي الأصعب، خدها."],
  },
  mid: {
    en: ["You are moving. Keep the pace calm.", "Halfway is proof, not pressure.", "Momentum is yours now — protect it.", "Steady beats fast. Keep going."],
    ar: ["إنت ماشي، كمّل بهدوء.", "النص دليل إنك تقدر، مش ضغط.", "الزخم بقى بتاعك، حافظ عليه.", "الثبات يكسب السرعة، كمّل."],
  },
  done: {
    en: ["Today is done. Let it count.", "You kept your promise today.", "Finished. Rest is part of the work.", "A complete day, quietly earned."],
    ar: ["اليوم خلص، خليه يتحسب.", "وفيت بوعدك لنفسك النهاردة.", "خلصت، والراحة جزء من الشغل.", "يوم كامل، اتكسب بهدوء."],
  },
};

export function progressBucket(done, total) {
  if (!total || total <= 0) return "start";
  if (done >= total) return "done";
  if (done <= 0) return "start";
  return "mid";
}

export function progressQuote(done, total, lang, dateKey) {
  const bucket = progressBucket(done, total);
  const list = PHRASES[bucket][lang === "ar" ? "ar" : "en"];
  const seed = String(dateKey || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const idx = seed % list.length;
  return { id: `prog_${bucket}_${lang === "ar" ? "ar" : "en"}_${idx}`, text: list[idx], author: "Stride", lang: lang === "ar" ? "ar" : "en", category: "motivational", bucket };
}

export function autoQuoteFontSize(text, base = 15) {
  const len = String(text || "").length;
  const size = len <= 55 ? base : len <= 90 ? base - 2 : len <= 140 ? base - 4 : base - 6;
  return Math.max(11, Math.min(24, size));
}

export function toggleSavedQuote(savedIds, id) {
  const list = Array.isArray(savedIds) ? savedIds.map(String) : [];
  return list.includes(String(id)) ? list.filter((x) => x !== String(id)) : [...list, String(id)];
}
