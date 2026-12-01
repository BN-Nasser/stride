/** H03: habit gallery presets, Arabic and English. Bundled local list, no network. */

export interface HabitPreset { id: string; en: string; ar: string; category: 'health' | 'mind' | 'work' | 'home'; unit: 'check' | 'count' | 'minutes' }

export const HABIT_PRESETS: HabitPreset[] = [
  { id: 'water', en: 'Drink water', ar: 'شرب ماء', category: 'health', unit: 'count' },
  { id: 'walk', en: 'Walk', ar: 'مشي', category: 'health', unit: 'minutes' },
  { id: 'exercise', en: 'Exercise', ar: 'تمارين', category: 'health', unit: 'minutes' },
  { id: 'sleep-early', en: 'Sleep early', ar: 'النوم مبكراً', category: 'health', unit: 'check' },
  { id: 'read', en: 'Read', ar: 'قراءة', category: 'mind', unit: 'minutes' },
  { id: 'quran', en: 'Quran', ar: 'ورد القرآن', category: 'mind', unit: 'minutes' },
  { id: 'adhkar', en: 'Morning and evening adhkar', ar: 'أذكار الصباح والمساء', category: 'mind', unit: 'check' },
  { id: 'meditate', en: 'Meditate', ar: 'تأمل', category: 'mind', unit: 'minutes' },
  { id: 'plan-day', en: 'Plan the day', ar: 'تخطيط اليوم', category: 'work', unit: 'check' },
  { id: 'no-distractions', en: 'Focus block', ar: 'جلسة تركيز', category: 'work', unit: 'minutes' },
  { id: 'learn', en: 'Learn something new', ar: 'تعلم شيئاً جديداً', category: 'work', unit: 'minutes' },
  { id: 'tidy', en: 'Tidy up', ar: 'ترتيب', category: 'home', unit: 'check' },
  { id: 'cook', en: 'Cook at home', ar: 'طبخ في البيت', category: 'home', unit: 'check' },
  { id: 'budget', en: 'Track spending', ar: 'تسجيل المصاريف', category: 'home', unit: 'check' },
];
export const habitPresetsByCategory = (c: HabitPreset['category']): HabitPreset[] => HABIT_PRESETS.filter((p) => p.category === c);
export const habitPresetLabel = (p: HabitPreset, lang: 'ar' | 'en'): string => (lang === 'ar' ? p.ar : p.en);
