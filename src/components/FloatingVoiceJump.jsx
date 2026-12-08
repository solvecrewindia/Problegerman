import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MODULES } from '../data/modules.js';
import { GERMAN_WORDS } from '../data/germanWords.js';
import {
  MODULE_TITLES_BY_LANG,
  WORD_MEANINGS_BY_LANG,
} from '../data/translations/index.js';
import { stopGermanSpeech } from './SpeechControls.jsx';

const LANG_TO_BCP47 = {
  en: 'en-US',
  ta: 'ta-IN',
  te: 'te-IN',
  ml: 'ml-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
  fr: 'fr-FR',
  es: 'es-ES',
  ur: 'ur-PK',
  ar: 'ar-SA',
  ja: 'ja-JP',
  zh: 'zh-CN',
};

const QUERY_SYNONYMS = {
  hi: ['hello'],
  hey: ['hello'],
  hii: ['hello'],
  hlo: ['hello'],
  gud: ['good', 'gut'],
  'gud morgen': ['guten morgen', 'good morning'],
  'good morgen': ['guten morgen', 'good morning'],
  'gud morning': ['good morning', 'guten morgen'],
  'guten morning': ['guten morgen', 'good morning'],
  'gud night': ['good night', 'gute nacht'],
  'gud evening': ['good evening', 'guten abend'],
  'gud day': ['good day', 'guten tag'],
  thanks: ['thank you'],
  'thank u': ['thank you'],
  thx: ['thank you'],
  ty: ['thank you'],
  goodbye: ['goodbye', 'bye'],
  'good bye': ['goodbye', 'bye'],
  'bye bye': ['bye', 'goodbye'],
  ok: ['okay'],
  okay: ['ok'],
  'how are u': ['how are you'],
  'im fine': ['i am fine'],
  "i'm fine": ['i am fine'],
  'you are welcome': ["you're welcome", 'please'],
  "you're welcome": ['please'],
  '1': ['one'],
  '2': ['two'],
  '3': ['three'],
  '4': ['four'],
  '5': ['five'],
  '6': ['six'],
  '7': ['seven'],
  '8': ['eight'],
  '9': ['nine'],
  '10': ['ten'],
  '11': ['eleven'],
  '12': ['twelve'],
  '13': ['thirteen'],
  '14': ['fourteen'],
  '15': ['fifteen'],
  '16': ['sixteen'],
  '17': ['seventeen'],
  '18': ['eighteen'],
  '19': ['nineteen'],
  '20': ['twenty'],
  one: ['1'],
  two: ['2'],
  three: ['3'],
  four: ['4'],
  five: ['5'],
  six: ['6'],
  seven: ['7'],
  eight: ['8'],
  nine: ['9'],
  ten: ['10'],
};

function normalizeText(text) {
  return (text || '')
    .normalize('NFC')
    .toLocaleLowerCase()
    .replace(/[.,!?;:"'„“‚‘()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitVariants(raw) {
  const clean = (raw || '').trim();
  if (!clean) return [];
  const parts = clean
    .split(/[\/|]/)
    .map((p) => normalizeText(p))
    .filter(Boolean);
  const full = normalizeText(clean);
  return full && !parts.includes(full) ? [full, ...parts] : parts;
}

function expandSpokenVariants(transcripts) {
  const seen = new Set();
  const out = [];
  const add = (val) => {
    const norm = normalizeText(val);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  };

  for (const t of transcripts) {
    const norm = normalizeText(t);
    if (!norm) continue;
    add(norm);

    const directSyns = QUERY_SYNONYMS[norm];
    if (directSyns) {
      directSyns.forEach(add);
    }

    // Strip common voice command prefixes like "go to ...", "open ...", "search ..."
    const stripped = norm.replace(
      /^(go to|open|show|find|search|learn|practice)\s+/i,
      ''
    );
    if (stripped !== norm) {
      add(stripped);
      if (QUERY_SYNONYMS[stripped]) {
        QUERY_SYNONYMS[stripped].forEach(add);
      }
    }
  }

  return out;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function hasWholePhrase(haystack, needle) {
  if (!haystack || !needle) return false;
  return ` ${haystack} `.includes(` ${needle} `);
}

function findBestWordMatch(transcripts, sourceLang) {
  const queries = expandSpokenVariants(transcripts);
  if (queries.length === 0) return null;

  const localizedWords = WORD_MEANINGS_BY_LANG[sourceLang] || {};
  const localizedTitles = MODULE_TITLES_BY_LANG[sourceLang] || {};

  let best = null;

  const consider = (candidate) => {
    if (
      !best ||
      candidate.score > best.score ||
      (candidate.score === best.score &&
        candidate.targetLen < best.targetLen)
    ) {
      best = candidate;
    }
  };

  for (const mod of MODULES) {
    const words = GERMAN_WORDS[mod.id] || [];

    for (let idx = 0; idx < words.length; idx += 1) {
      const w = words[idx];
      const meaningTargets = [
        ...splitVariants(w.english),
        ...splitVariants(localizedWords[w.id]),
      ];
      const germanTargets = [
        ...splitVariants(w.german),
        ...(w.aliases || []).flatMap((a) => splitVariants(a)),
      ];
      const labelTargets = w.label ? [normalizeText(w.label)] : [];

      for (const q of queries) {
        for (const t of meaningTargets) {
          if (q === t) {
            consider({
              score: 100,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: idx,
              word: w,
            });
          } else if (q.length >= 2 && hasWholePhrase(t, q)) {
            consider({
              score: 72,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: idx,
              word: w,
            });
          } else if (t.length >= 2 && hasWholePhrase(q, t)) {
            consider({
              score: 62,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: idx,
              word: w,
            });
          } else if (
            !q.includes(' ') &&
            !t.includes(' ') &&
            q.length >= 4 &&
            t.length >= 4
          ) {
            const dist = levenshtein(q, t);
            const sim = 1 - dist / Math.max(q.length, t.length);
            if (sim >= 0.8) {
              consider({
                score: 48 + sim * 10,
                targetLen: t.length,
                moduleId: mod.id,
                wordIndex: idx,
                word: w,
              });
            }
          } else if (q.includes(' ') && t.includes(' ') && t.length >= 6) {
            const dist = levenshtein(q, t);
            const sim = 1 - dist / Math.max(q.length, t.length);
            if (sim >= 0.72) {
              consider({
                score: 54 + sim * 20,
                targetLen: t.length,
                moduleId: mod.id,
                wordIndex: idx,
                word: w,
              });
            }
          }
        }

        for (const t of germanTargets) {
          if (q === t) {
            consider({
              score: 96,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: idx,
              word: w,
            });
          } else if (q.length >= 2 && hasWholePhrase(t, q)) {
            consider({
              score: 68,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: idx,
              word: w,
            });
          } else if (
            !q.includes(' ') &&
            !t.includes(' ') &&
            q.length >= 4 &&
            t.length >= 4
          ) {
            const dist = levenshtein(q, t);
            const sim = 1 - dist / Math.max(q.length, t.length);
            if (sim >= 0.8) {
              consider({
                score: 46 + sim * 10,
                targetLen: t.length,
                moduleId: mod.id,
                wordIndex: idx,
                word: w,
              });
            }
          } else if (q.includes(' ') && t.includes(' ') && t.length >= 6) {
            const dist = levenshtein(q, t);
            const sim = 1 - dist / Math.max(q.length, t.length);
            if (sim >= 0.72) {
              consider({
                score: 54 + sim * 20,
                targetLen: t.length,
                moduleId: mod.id,
                wordIndex: idx,
                word: w,
              });
            }
          }
        }

        for (const t of labelTargets) {
          if (q === t) {
            consider({
              score: 88,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: idx,
              word: w,
            });
          }
        }
      }
    }

    // Fallback: match module title itself (e.g. "greetings", "numbers", "colors")
    if (words.length > 0) {
      const moduleTargets = [
        ...splitVariants(mod.title),
        ...splitVariants(mod.germanTitle),
        ...splitVariants(localizedTitles[mod.id]),
      ];

      for (const q of queries) {
        for (const t of moduleTargets) {
          if (q === t) {
            consider({
              score: 80,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: 0,
              word: words[0],
            });
          } else if (q.length >= 3 && hasWholePhrase(t, q)) {
            consider({
              score: 52,
              targetLen: t.length,
              moduleId: mod.id,
              wordIndex: 0,
              word: words[0],
            });
          }
        }
      }
    }
  }

  return best;
}

function VoiceWaveBars() {
  return (
    <span className="voice-wave" aria-hidden="true">
      <span className="voice-wave-bar" />
      <span className="voice-wave-bar" />
      <span className="voice-wave-bar" />
      <span className="voice-wave-bar" />
      <span className="voice-wave-bar" />
    </span>
  );
}

function MicFabIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      className="floating-voice-mic-svg"
      aria-hidden="true"
    >
      <rect
        x="9"
        y="3"
        width="6"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M5 10.5C5 14.366 8.134 17.5 12 17.5C15.866 17.5 19 14.366 19 10.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 17.5V21M8.5 21H15.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function FloatingVoiceJump({ sourceLang = 'en', onNavigate }) {
  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const [isListening, setIsListening] = useState(false);
  const [noticeText, setNoticeText] = useState('');

  const recognitionRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const phraseEndTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (phraseEndTimerRef.current) {
      window.clearTimeout(phraseEndTimerRef.current);
      phraseEndTimerRef.current = null;
    }
  }, []);

  const showNotice = useCallback(
    (text, duration = 3500) => {
      clearNoticeTimer();
      setNoticeText(text);
      if (duration > 0) {
        noticeTimerRef.current = window.setTimeout(() => {
          if (isMountedRef.current) {
            setNoticeText('');
          }
        }, duration);
      }
    },
    [clearNoticeTimer]
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearNoticeTimer();
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort error
        }
        recognitionRef.current = null;
      }
    };
  }, [clearNoticeTimer, clearSilenceTimer]);

  const handleToggleListen = () => {
    if (!SpeechRecognitionAPI) {
      showNotice('Voice search is not supported in this browser.');
      return;
    }

    if (isListening && recognitionRef.current) {
      clearSilenceTimer();
      recognitionRef.current._userStopped = true;
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      return;
    }

    stopGermanSpeech();
    clearNoticeTimer();
    clearSilenceTimer();
    setNoticeText('');

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = LANG_TO_BCP47[sourceLang] || 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 6;
      recognition.continuous = true;
      recognitionRef.current = recognition;

      let handledFinal = false;
      let handledError = false;
      let sawSpeech = false;
      let latestTranscripts = [];
      let latestPrimary = '';

      const finalizeRecognition = () => {
        if (!isMountedRef.current || handledFinal) return;
        handledFinal = true;
        clearSilenceTimer();

        try {
          recognition.stop();
        } catch {
          // Ignore stop error
        }

        const match = findBestWordMatch(latestTranscripts, sourceLang);
        if (match) {
          setNoticeText('');
          onNavigate(match.moduleId, match.wordIndex);
        } else {
          showNotice(
            latestPrimary
              ? `No word found for "${latestPrimary}".`
              : "I couldn't hear anything. Please try again."
          );
        }
      };

      recognition.onstart = () => {
        if (!isMountedRef.current) return;
        setIsListening(true);
        silenceTimerRef.current = window.setTimeout(() => {
          if (!isMountedRef.current || handledFinal || sawSpeech) return;
          handledError = true;
          showNotice("I couldn't hear anything. Please try again.");
          try {
            recognition.stop();
          } catch {
            // Ignore stop error
          }
        }, 6500);
      };

      recognition.onresult = (event) => {
        if (!isMountedRef.current || handledFinal) return;
        sawSpeech = true;
        clearSilenceTimer();

        const primaryParts = [];
        const altSets = [];
        const segmentCandidates = [];

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const segPrimary = result[0]?.transcript?.trim();
          if (segPrimary) primaryParts.push(segPrimary);

          const alts = [];
          for (let k = 0; k < result.length; k += 1) {
            const t = result[k]?.transcript?.trim();
            if (t && !alts.includes(t)) {
              alts.push(t);
              segmentCandidates.push(t);
            }
          }
          if (alts.length > 0) altSets.push(alts);
        }

        const combinedPrimary = primaryParts.join(' ').trim();
        const combinedTranscripts = [];
        if (combinedPrimary) combinedTranscripts.push(combinedPrimary);

        const maxAltCount = altSets.reduce(
          (max, set) => Math.max(max, set.length),
          0
        );
        for (let k = 0; k < maxAltCount; k += 1) {
          const phrase = altSets
            .map((set) => set[k] || set[0])
            .filter(Boolean)
            .join(' ')
            .trim();
          if (phrase && !combinedTranscripts.includes(phrase)) {
            combinedTranscripts.push(phrase);
          }
        }
        for (const seg of segmentCandidates) {
          if (!combinedTranscripts.includes(seg)) {
            combinedTranscripts.push(seg);
          }
        }

        if (combinedPrimary) {
          latestPrimary = combinedPrimary;
          latestTranscripts = combinedTranscripts;
        }

        // Wait 1.25s of silence after the last spoken word so multi-word phrases aren't cut off
        phraseEndTimerRef.current = window.setTimeout(() => {
          finalizeRecognition();
        }, 1250);
      };

      recognition.onerror = (event) => {
        if (!isMountedRef.current) return;
        clearSilenceTimer();
        handledError = true;
        setIsListening(false);
        recognitionRef.current = null;

        if (
          event.error === 'aborted' ||
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          return;
        }

        if (event.error === 'no-speech') {
          showNotice("I couldn't hear anything. Please try again.");
        } else {
          showNotice("I couldn't hear anything. Check your mic and try again.");
        }
      };

      recognition.onend = () => {
        if (!isMountedRef.current) return;
        clearSilenceTimer();
        const userStopped = Boolean(recognition._userStopped);
        setIsListening(false);
        recognitionRef.current = null;

        if (!handledFinal && !handledError) {
          if (latestTranscripts.length > 0) {
            finalizeRecognition();
          } else if (!userStopped) {
            showNotice("I couldn't hear anything. Please try again.");
          }
        }
      };

      setIsListening(true);
      recognition.start();
    } catch {
      clearSilenceTimer();
      setIsListening(false);
      recognitionRef.current = null;
      showNotice("I couldn't hear anything. Please try again.");
    }
  };

  return (
    <div className="floating-voice-wrap">
      {noticeText && (
        <div className="floating-voice-toast" role="status" aria-live="polite">
          <span className="floating-voice-toast-dot" aria-hidden="true" />
          <span>{noticeText}</span>
        </div>
      )}

      <div
        className={`floating-voice-btn-shell ${
          isListening ? 'is-listening' : ''
        }`}
      >
        {isListening && (
          <>
            <span
              className="voice-ripple-ring voice-ripple-1"
              aria-hidden="true"
            />
            <span
              className="voice-ripple-ring voice-ripple-2"
              aria-hidden="true"
            />
            <span
              className="voice-ripple-ring voice-ripple-3"
              aria-hidden="true"
            />
          </>
        )}

        <button
          type="button"
          className={`floating-voice-btn ${isListening ? 'is-listening' : ''}`}
          onClick={handleToggleListen}
          aria-label={
            isListening
              ? 'Stop listening for word search'
              : 'Speak a word to jump to its study page'
          }
          title="Speak a word to jump directly to its study card"
        >
          {isListening ? <VoiceWaveBars /> : <MicFabIcon />}
        </button>
      </div>
    </div>
  );
}
