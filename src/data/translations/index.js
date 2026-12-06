import {
  MODULE_TAMIL_TITLES,
  WORD_TAMIL,
  UI_TEXT as TAMIL_UI_TEXT,
} from '../tamilTranslations.js';
import {
  MODULE_TITLES_TE,
  WORD_MEANINGS_TE,
  UI_TEXT_TE,
  MODULE_TITLES_ML,
  WORD_MEANINGS_ML,
  UI_TEXT_ML,
} from './te_ml.js';
import {
  MODULE_TITLES_KN,
  WORD_MEANINGS_KN,
  UI_TEXT_KN,
  MODULE_TITLES_JA,
  WORD_MEANINGS_JA,
  UI_TEXT_JA,
} from './kn_ja.js';
import {
  MODULE_TITLES_HI,
  WORD_MEANINGS_HI,
  UI_TEXT_HI,
  MODULE_TITLES_UR,
  WORD_MEANINGS_UR,
  UI_TEXT_UR,
} from './hi_ur.js';
import {
  MODULE_TITLES_FR,
  WORD_MEANINGS_FR,
  UI_TEXT_FR,
  MODULE_TITLES_ES,
  WORD_MEANINGS_ES,
  UI_TEXT_ES,
} from './fr_es.js';
import {
  MODULE_TITLES_AR,
  WORD_MEANINGS_AR,
  UI_TEXT_AR,
  MODULE_TITLES_ZH,
  WORD_MEANINGS_ZH,
  UI_TEXT_ZH,
} from './ar_zh.js';
import { PRONUNCIATION_TA } from '../pronunciations/ta_pron.js';
import { PRONUNCIATION_FR, PRONUNCIATION_ES } from '../pronunciations/fr_es_pron.js';
import { PRONUNCIATION_HI, PRONUNCIATION_UR } from '../pronunciations/hi_ur_pron.js';
import { PRONUNCIATION_AR, PRONUNCIATION_ZH } from '../pronunciations/ar_zh_pron.js';
import { PRONUNCIATION_TE, PRONUNCIATION_ML } from '../pronunciations/te_ml_pron.js';
import { PRONUNCIATION_KN, PRONUNCIATION_JA } from '../pronunciations/kn_ja_pron.js';

export const SOURCE_LANGUAGES = [
  { id: 'en', label: 'English', shortLabel: 'EN', rtl: false },
  { id: 'ta', label: 'தமிழ் (Tamil)', shortLabel: 'தமிழ்', rtl: false },
  { id: 'te', label: 'తెలుగు (Telugu)', shortLabel: 'తెలుగు', rtl: false },
  { id: 'ml', label: 'മലയാളം (Malayalam)', shortLabel: 'മലയാളം', rtl: false },
  { id: 'kn', label: 'ಕನ್ನಡ (Kannada)', shortLabel: 'ಕನ್ನಡ', rtl: false },
  { id: 'hi', label: 'हिन्दी (Hindi)', shortLabel: 'हिन्दी', rtl: false },
  { id: 'fr', label: 'Français (French)', shortLabel: 'FR', rtl: false },
  { id: 'es', label: 'Español (Spanish)', shortLabel: 'ES', rtl: false },
  { id: 'ur', label: 'اردو (Urdu)', shortLabel: 'اردو', rtl: true },
  { id: 'ar', label: 'العربية (Arabic)', shortLabel: 'العربية', rtl: true },
  { id: 'ja', label: '日本語 (Japanese)', shortLabel: '日本語', rtl: false },
  { id: 'zh', label: '中文 (Chinese)', shortLabel: '中文', rtl: false },
];

export const MODULE_TITLES_BY_LANG = {
  ta: MODULE_TAMIL_TITLES,
  te: MODULE_TITLES_TE,
  ml: MODULE_TITLES_ML,
  kn: MODULE_TITLES_KN,
  hi: MODULE_TITLES_HI,
  fr: MODULE_TITLES_FR,
  es: MODULE_TITLES_ES,
  ur: MODULE_TITLES_UR,
  ar: MODULE_TITLES_AR,
  ja: MODULE_TITLES_JA,
  zh: MODULE_TITLES_ZH,
};

export const WORD_MEANINGS_BY_LANG = {
  ta: WORD_TAMIL,
  te: WORD_MEANINGS_TE,
  ml: WORD_MEANINGS_ML,
  kn: WORD_MEANINGS_KN,
  hi: WORD_MEANINGS_HI,
  fr: WORD_MEANINGS_FR,
  es: WORD_MEANINGS_ES,
  ur: WORD_MEANINGS_UR,
  ar: WORD_MEANINGS_AR,
  ja: WORD_MEANINGS_JA,
  zh: WORD_MEANINGS_ZH,
};

export const PRONUNCIATIONS_BY_LANG = {
  ta: PRONUNCIATION_TA,
  te: PRONUNCIATION_TE,
  ml: PRONUNCIATION_ML,
  kn: PRONUNCIATION_KN,
  hi: PRONUNCIATION_HI,
  fr: PRONUNCIATION_FR,
  es: PRONUNCIATION_ES,
  ur: PRONUNCIATION_UR,
  ar: PRONUNCIATION_AR,
  ja: PRONUNCIATION_JA,
  zh: PRONUNCIATION_ZH,
};

export const UI_TEXT_BY_LANG = {
  en: TAMIL_UI_TEXT.en,
  ta: TAMIL_UI_TEXT.ta,
  te: UI_TEXT_TE,
  ml: UI_TEXT_ML,
  kn: UI_TEXT_KN,
  hi: UI_TEXT_HI,
  fr: UI_TEXT_FR,
  es: UI_TEXT_ES,
  ur: UI_TEXT_UR,
  ar: UI_TEXT_AR,
  ja: UI_TEXT_JA,
  zh: UI_TEXT_ZH,
};

export function isRtlLanguage(sourceLang) {
  return sourceLang === 'ar' || sourceLang === 'ur';
}

export function getUIText(sourceLang) {
  return UI_TEXT_BY_LANG[sourceLang] || UI_TEXT_BY_LANG.en;
}

export function getModuleTitle(module, sourceLang) {
  const map = MODULE_TITLES_BY_LANG[sourceLang];
  if (map && map[module.id]) {
    return map[module.id];
  }
  return module.title;
}

export function getWordMeaning(word, sourceLang) {
  const map = WORD_MEANINGS_BY_LANG[sourceLang];
  if (map && map[word.id]) {
    return map[word.id];
  }
  return word.english;
}

export function getWordPronunciation(word, sourceLang) {
  if (!sourceLang || sourceLang === 'en') return null;
  const map = PRONUNCIATIONS_BY_LANG[sourceLang];
  return map && map[word.id] ? map[word.id] : null;
}
