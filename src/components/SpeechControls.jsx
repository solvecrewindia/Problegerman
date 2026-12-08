import React, { useEffect, useRef, useState, useCallback } from 'react';
import { getUIText } from '../data/translations/index.js';
import { playCorrectSound, playWrongSound } from '../utils/soundEffects.js';
import { AIVoiceVisualizer } from './ui/interactive-ai-voice-assistant-audio-visualizer.jsx';

/**
 * Normalizes German text for comparison against Web Speech API transcripts,
 * preserving German special characters (ä, ö, ü, ß) while stripping punctuation.
 */
function normalizeGermanText(text) {
  return (text || '')
    .normalize('NFC')
    .toLocaleLowerCase('de-DE')
    .replace(/[.,!?;:"'„“‚‘()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collapseSpaces(text) {
  return text.replace(/\s+/g, '');
}

const GERMAN_STT_ALIASES = {
  '0': ['null'],
  null: ['0'],
  '1': ['eins', 'ein', 'eine'],
  eins: ['1', 'ein'],
  '2': ['zwei', 'zwo'],
  zwei: ['2', 'zwo'],
  '3': ['drei'],
  drei: ['3'],
  '4': ['vier'],
  vier: ['4'],
  '5': ['fünf', 'fuenf'],
  fünf: ['5'],
  '6': ['sechs'],
  sechs: ['6'],
  '7': ['sieben'],
  sieben: ['7'],
  '8': ['acht'],
  acht: ['8'],
  '9': ['neun'],
  neun: ['9'],
  '10': ['zehn'],
  zehn: ['10'],
  '11': ['elf'],
  elf: ['11'],
  '12': ['zwölf', 'zwoelf'],
  zwölf: ['12'],
  '13': ['dreizehn'],
  dreizehn: ['13'],
  '14': ['vierzehn'],
  vierzehn: ['14'],
  '15': ['fünfzehn'],
  fünfzehn: ['15'],
  '16': ['sechzehn'],
  sechzehn: ['16'],
  '17': ['siebzehn'],
  siebzehn: ['17'],
  '18': ['achtzehn'],
  achtzehn: ['18'],
  '19': ['neunzehn'],
  neunzehn: ['19'],
  '20': ['zwanzig'],
  zwanzig: ['20'],
  '30': ['dreißig', 'dreissig'],
  dreißig: ['30'],
  '40': ['vierzig'],
  vierzig: ['40'],
  '50': ['fünfzig'],
  fünfzig: ['50'],
  '100': ['hundert', 'einhundert'],
  hundert: ['100', 'einhundert'],
  '1000': ['tausend', 'eintausend'],
  tausend: ['1000', 'eintausend'],
  seid: ['seit'],
  seit: ['seid'],
  das: ['dass'],
  dass: ['das'],
  wieder: ['wider'],
  wider: ['wieder'],
  viel: ['fiel'],
  fiel: ['viel'],
  mehr: ['meer'],
  meer: ['mehr'],
  war: ['wahr'],
  wahr: ['war'],
  ist: ['isst'],
  isst: ['ist'],
  bis: ['biss'],
  biss: ['bis'],
  man: ['mann'],
  mann: ['man'],
  den: ['denn'],
  denn: ['den'],
  wen: ['wenn'],
  wenn: ['wen'],
  in: ['ihn'],
  ihn: ['in'],
  im: ['ihm'],
  ihm: ['im'],
  uhr: ['ur'],
  ur: ['uhr'],
  mal: ['mahl'],
  mahl: ['mal'],
  herr: ['her'],
  her: ['herr'],
  weiß: ['weiss', 'weis'],
  weiss: ['weiß', 'weis'],
  weise: ['waise', 'weiße'],
  waise: ['weise'],
  seite: ['saite'],
  saite: ['seite'],
  rad: ['rat'],
  rat: ['rad'],
  bad: ['bat'],
  bat: ['bad'],
  gans: ['ganz'],
  ganz: ['gans'],
  tschüss: ['tschüß', 'tschüs', 'tschüssi'],
  kaffee: ['cafe', 'café'],
  café: ['kaffee', 'cafe'],
  euro: ['€'],
  // German alphabet letter names
  a: ['ah'],
  b: ['be', 'beh'],
  c: ['ce', 'ze', 'zeh'],
  d: ['de', 'deh'],
  e: ['eh'],
  f: ['ef', 'eff'],
  g: ['ge', 'geh'],
  h: ['ha', 'hah'],
  i: ['ih'],
  j: ['jot', 'jott'],
  k: ['ka', 'kah'],
  l: ['el', 'ell'],
  m: ['em', 'emm'],
  n: ['en', 'enn'],
  o: ['oh'],
  p: ['pe', 'peh'],
  q: ['ku', 'kuh', 'qu'],
  r: ['er', 'err'],
  s: ['es', 'ess'],
  t: ['te', 'teh'],
  u: ['uh'],
  v: ['vau', 'fau'],
  w: ['we', 'weh'],
  x: ['iks', 'ix'],
  y: ['ypsilon', 'üpsilon'],
  z: ['zet', 'zett'],
  ä: ['ae', 'äh'],
  ö: ['oe', 'öh'],
  ü: ['ue', 'üh'],
  ß: ['eszett', 'scharfes s'],
};

/**
 * Generates a German phonetic key so common STT spelling variations and
 * homophones (ä/ae, ö/oe, ü/ue, ß/ss, ph/f, v/f, ck/k, tz/z, silent h,
 * final devoicing) map to the same representation.
 */
function germanPhoneticKey(text) {
  const norm = normalizeGermanText(text);
  if (!norm) return '';

  return norm
    .split(' ')
    .map((token) =>
      token
        .replace(/äu|eu/g, 'oi')
        .replace(/ae|ä/g, 'e')
        .replace(/oe|ö/g, 'o')
        .replace(/ue|ü/g, 'u')
        .replace(/ß/g, 'ss')
        .replace(/sch/g, 'sh')
        .replace(/chs/g, 'ks')
        .replace(/ph/g, 'f')
        .replace(/qu/g, 'kw')
        .replace(/ck/g, 'k')
        .replace(/tz|ts/g, 'z')
        .replace(/dt|th/g, 't')
        .replace(/ai|ay|ey/g, 'ei')
        .replace(/ie/g, 'i')
        .replace(/v/g, 'f')
        .replace(/x/g, 'ks')
        .replace(/([aeiou])h/g, '$1')
        .replace(/b$/g, 'p')
        .replace(/d$/g, 't')
        .replace(/g$/g, 'k')
        .replace(/(.)\1+/g, '$1')
    )
    .join(' ');
}

function expandSlashTargets(rawTarget) {
  const clean = (rawTarget || '').trim();
  if (!clean) return [];
  const parts = clean
    .split(/[\/|]/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 1 ? [clean, ...parts] : [clean];
}

function expandTokenAliases(normText) {
  const tokens = normText.split(' ').filter(Boolean);
  if (tokens.length === 0) return [normText];

  let variants = [''];
  for (const token of tokens) {
    const aliasList = GERMAN_STT_ALIASES[token] || [];
    const options = [token, ...aliasList];
    const next = [];
    for (const prefix of variants) {
      for (const opt of options) {
        next.push(prefix ? `${prefix} ${opt}` : opt);
        if (next.length >= 24) break;
      }
      if (next.length >= 24) break;
    }
    variants = next;
  }
  return variants;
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

function isSingleTranscriptMatch(spokenRaw, targets) {
  const spoken = normalizeGermanText(spokenRaw);
  if (!spoken) return false;

  const spokenVariants = expandTokenAliases(spoken);

  return targets.some((target) => {
    const targetEs = target.replace(/ß/g, 'ss');
    const targetCollapsed = collapseSpaces(targetEs);
    const targetPhonetic = germanPhoneticKey(target);
    const targetPhoneticCollapsed = collapseSpaces(targetPhonetic);

    return spokenVariants.some((variant) => {
      const spokenEs = variant.replace(/ß/g, 'ss');
      const spokenCollapsed = collapseSpaces(spokenEs);
      const spokenPhonetic = germanPhoneticKey(variant);
      const spokenPhoneticCollapsed = collapseSpaces(spokenPhonetic);

      // 1. Exact normalized match or ß<->ss equivalence
      if (variant === target || spokenEs === targetEs) return true;

      // 2. German phonetic / homophone match
      if (
        targetPhonetic &&
        (spokenPhonetic === targetPhonetic ||
          (targetPhoneticCollapsed.length >= 3 &&
            spokenPhoneticCollapsed === targetPhoneticCollapsed))
      ) {
        return true;
      }

      // 3. Compound-word spacing tolerance (e.g. "auf wiedersehen" vs "aufwiedersehen")
      if (targetCollapsed.length >= 4 && spokenCollapsed === targetCollapsed) {
        return true;
      }

      // 4. Gentle Levenshtein/phonetic tolerance for single words (>= 4 chars)
      if (!target.includes(' ') && targetEs.length >= 4) {
        const dist = levenshtein(spokenEs, targetEs);
        const maxLen = Math.max(spokenEs.length, targetEs.length);
        if (targetEs.length <= 6 && dist <= 1) return true;
        if (targetEs.length >= 7 && 1 - dist / maxLen >= 0.78) return true;

        if (targetPhoneticCollapsed.length >= 4) {
          const pDist = levenshtein(
            spokenPhoneticCollapsed,
            targetPhoneticCollapsed
          );
          if (pDist <= 1) return true;
        }
      }

      // 5. Mild acoustic/STT variance tolerance for multi-word phrases
      if (target.includes(' ') && targetEs.length >= 6) {
        const dist = levenshtein(spokenEs, targetEs);
        const similarity = 1 - dist / Math.max(spokenEs.length, targetEs.length);
        if (similarity >= 0.8) return true;

        if (targetPhonetic.length >= 5) {
          const pDist = levenshtein(spokenPhonetic, targetPhonetic);
          const pSim =
            1 - pDist / Math.max(spokenPhonetic.length, targetPhonetic.length);
          if (pSim >= 0.82) return true;
        }
      }

      return false;
    });
  });
}

function isGermanMatch(transcripts, expectedWord, aliases = []) {
  const expanded = [expectedWord, ...aliases].flatMap((t) =>
    expandSlashTargets(t)
  );
  const targets = expanded
    .map((t) => normalizeGermanText(t))
    .filter(Boolean);

  return transcripts.some((spoken) => isSingleTranscriptMatch(spoken, targets));
}

function pickBestGermanVoice(voices) {
  if (!voices || voices.length === 0) return null;
  const germanVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('de')
  );
  if (germanVoices.length === 0) return null;

  return (
    germanVoices.find(
      (v) =>
        v.lang.toLowerCase() === 'de-de' &&
        (v.name.includes('Google') ||
          v.name.includes('Katja') ||
          v.name.includes('Conrad') ||
          v.name.includes('Natural'))
    ) ||
    germanVoices.find((v) => v.lang.toLowerCase() === 'de-de') ||
    germanVoices[0]
  );
}

export function stopGermanSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export default function SpeechControls({
  word,
  feedback,
  onFeedbackChange,
  onTriggerPracticeAgainRef,
  onEvaluated,
  onMoodChange,
  sourceLang = 'en',
}) {
  const strings = getUIText(sourceLang);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [speechError, setSpeechError] = useState('');
  const [hasListened, setHasListened] = useState(false);
  const [listenCount, setListenCount] = useState(0);
  const [isSlowSpeaking, setIsSlowSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);

  const recognitionRef = useRef(null);
  const isMountedRef = useRef(true);
  const gotErrorRef = useRef(false);
  const hasEvaluatedRef = useRef(false);
  const latestTranscriptsRef = useRef([]);
  const initialTimeoutRef = useRef(null);
  const silenceTimeoutRef = useRef(null);

  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const sttSupported = Boolean(SpeechRecognitionAPI);

  // Load voices reactively so de-DE voice is available on first click
  useEffect(() => {
    if (!ttsSupported) return undefined;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0 && isMountedRef.current) {
        setVoices(available);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [ttsSupported]);

  const clearListeningTimers = useCallback(() => {
    if (initialTimeoutRef.current) {
      clearTimeout(initialTimeoutRef.current);
      initialTimeoutRef.current = null;
    }
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
  }, []);

  const stopAllAudioAndMic = useCallback(() => {
    clearListeningTimers();
    stopGermanSpeech();
    setIsSpeaking(false);
    setIsSlowSpeaking(false);
    setInterimText('');
    latestTranscriptsRef.current = [];
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors when recognition already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, [clearListeningTimers]);

  useEffect(() => {
    isMountedRef.current = true;
    stopAllAudioAndMic();
    setSpeechError('');
    setHasListened(false);
    setListenCount(0);
    setIsSlowSpeaking(false);

    return () => {
      isMountedRef.current = false;
      stopAllAudioAndMic();
    };
  }, [word.id, stopAllAudioAndMic]);

  const evaluateTranscripts = useCallback(
    (transcripts) => {
      if (hasEvaluatedRef.current) return;
      hasEvaluatedRef.current = true;
      clearListeningTimers();

      const primaryTranscript = transcripts[0] || '';
      const matched = isGermanMatch(transcripts, word.german, word.aliases);

      const result = {
        isCorrect: matched,
        recognizedText: primaryTranscript,
        message: matched
          ? 'Sehr gut! Correct pronunciation!'
          : 'Try again! Listen carefully.',
      };

      if (matched) {
        playCorrectSound();
      } else {
        playWrongSound();
      }

      onFeedbackChange(result);
      onEvaluated?.(result);
    },
    [clearListeningTimers, onEvaluated, onFeedbackChange, word.aliases, word.german]
  );

  const handleListen = useCallback(() => {
    if (!ttsSupported) {
      setSpeechError(
        'Audio pronunciation (SpeechSynthesis) is not supported in this browser.'
      );
      return;
    }

    setSpeechError('');
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume?.();

    const nextCount = listenCount + 1;
    const shouldSpeakSlow = nextCount % 2 === 0;
    setListenCount(nextCount);
    setHasListened(true);
    setIsSlowSpeaking(shouldSpeakSlow);

    const textToSpeak = word.speakText || word.german;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'de-DE';
    utterance.rate = shouldSpeakSlow ? 0.55 : 0.88;
    utterance.pitch = 1.0;

    const currentVoices =
      voices.length > 0 ? voices : window.speechSynthesis.getVoices();
    const germanVoice = pickBestGermanVoice(currentVoices);
    if (germanVoice) {
      utterance.voice = germanVoice;
    }

    utterance.onstart = () => {
      if (isMountedRef.current) {
        setIsSpeaking(true);
        setHasListened(true);
      }
    };

    utterance.onend = () => {
      if (isMountedRef.current) {
        setIsSpeaking(false);
        setIsSlowSpeaking(false);
      }
    };

    utterance.onerror = () => {
      if (isMountedRef.current) {
        setIsSpeaking(false);
        setIsSlowSpeaking(false);
      }
    };

    window.speechSynthesis.speak(utterance);
  }, [listenCount, ttsSupported, voices, word.german, word.speakText]);

  const handleSpeak = useCallback(() => {
    if (!sttSupported) {
      setSpeechError(
        'Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge for voice practice.'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      clearListeningTimers();
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      return;
    }

    clearListeningTimers();
    stopGermanSpeech();
    setIsSpeaking(false);
    setSpeechError('');
    setInterimText('');
    latestTranscriptsRef.current = [];
    hasEvaluatedRef.current = false;
    gotErrorRef.current = false;

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'de-DE';
      recognition.interimResults = true;
      recognition.maxAlternatives = 8;
      recognition.continuous = true;

      recognitionRef.current = recognition;

      const finishListening = () => {
        clearListeningTimers();
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {
            // Ignore stop error
          }
        }
      };

      recognition.onstart = () => {
        if (!isMountedRef.current) return;
        setIsListening(true);
        onFeedbackChange(null);

        // 7s initial listening window if user hasn't spoken yet
        initialTimeoutRef.current = setTimeout(() => {
          if (!isMountedRef.current || hasEvaluatedRef.current) return;
          if (latestTranscriptsRef.current.length > 0) {
            finishListening();
          } else {
            gotErrorRef.current = true;
            setSpeechError('No speech heard. Try again.');
            finishListening();
          }
        }, 7000);
      };

      recognition.onresult = (event) => {
        if (!isMountedRef.current || hasEvaluatedRef.current) return;

        // Speech detected: clear initial 7s timeout and reset 1.5s silence timer
        if (initialTimeoutRef.current) {
          clearTimeout(initialTimeoutRef.current);
          initialTimeoutRef.current = null;
        }
        if (silenceTimeoutRef.current) {
          clearTimeout(silenceTimeoutRef.current);
          silenceTimeoutRef.current = null;
        }

        const primaryParts = [];
        const altSets = [];
        const segmentCandidates = [];

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const primary = result[0]?.transcript?.trim();
          if (primary) primaryParts.push(primary);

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
        const combinedAlternatives = [];
        if (combinedPrimary) combinedAlternatives.push(combinedPrimary);

        // Combine top alternatives across segments for multi-word phrases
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
          if (phrase && !combinedAlternatives.includes(phrase)) {
            combinedAlternatives.push(phrase);
          }
        }
        for (const seg of segmentCandidates) {
          if (!combinedAlternatives.includes(seg)) {
            combinedAlternatives.push(seg);
          }
        }

        if (combinedPrimary) {
          setInterimText(combinedPrimary);
          latestTranscriptsRef.current = combinedAlternatives;
        }

        // Instant match: if live speech already matches target word/phrase, pass immediately
        if (
          combinedAlternatives.length > 0 &&
          isGermanMatch(combinedAlternatives, word.german, word.aliases)
        ) {
          setInterimText('');
          evaluateTranscripts(combinedAlternatives);
          finishListening();
          return;
        }

        // Otherwise wait 1.5s of silence after speech so multi-word phrases aren't cut off
        silenceTimeoutRef.current = setTimeout(() => {
          if (!isMountedRef.current || hasEvaluatedRef.current) return;
          finishListening();
        }, 1500);
      };

      recognition.onerror = (event) => {
        if (!isMountedRef.current) return;
        clearListeningTimers();
        gotErrorRef.current = true;
        setIsListening(false);
        setInterimText('');
        recognitionRef.current = null;

        switch (event.error) {
          case 'not-allowed':
          case 'service-not-allowed':
            setSpeechError('Allow microphone access and try again.');
            break;
          case 'no-speech':
            setSpeechError('No speech heard. Try again.');
            break;
          case 'audio-capture':
            setSpeechError('No microphone found.');
            break;
          case 'network':
            setSpeechError('Network error. Check connection and try again.');
            break;
          case 'aborted':
            break;
          default:
            setSpeechError('Could not recognize speech. Try again.');
        }
      };

      recognition.onend = () => {
        if (!isMountedRef.current) return;
        clearListeningTimers();
        setIsListening(false);
        recognitionRef.current = null;

        if (!hasEvaluatedRef.current && !gotErrorRef.current) {
          if (latestTranscriptsRef.current.length > 0) {
            const collected = latestTranscriptsRef.current;
            latestTranscriptsRef.current = [];
            setInterimText('');
            evaluateTranscripts(collected);
          } else {
            setSpeechError('Could not hear clearly. Try again.');
          }
        }
      };

      recognition.start();
    } catch {
      clearListeningTimers();
      setIsListening(false);
      setSpeechError('Could not start microphone.');
    }
  }, [
    SpeechRecognitionAPI,
    clearListeningTimers,
    evaluateTranscripts,
    isListening,
    onFeedbackChange,
    sttSupported,
    word.aliases,
    word.german,
  ]);

  // Notify parent of current mascot mood based on live speech state
  useEffect(() => {
    if (!onMoodChange) return;
    if (isListening) {
      onMoodChange('speak');
    } else if (isSpeaking) {
      onMoodChange('listen');
    } else if (feedback) {
      onMoodChange(feedback.isCorrect ? 'happy' : 'try');
    } else {
      onMoodChange('sleep');
    }
  }, [feedback, isListening, isSpeaking, onMoodChange]);

  useEffect(() => {
    if (onTriggerPracticeAgainRef) {
      onTriggerPracticeAgainRef.current = {
        listenAgain: handleListen,
        practiceAgain: () => {
          onFeedbackChange(null);
          setSpeechError('');
          handleSpeak();
        },
        stopAll: stopAllAudioAndMic,
      };
    }
  }, [
    handleListen,
    handleSpeak,
    onFeedbackChange,
    onTriggerPracticeAgainRef,
    stopAllAudioAndMic,
  ]);

  return (
    <div className="speech-controls">
      <div className="speech-buttons-row">
        <button
          type="button"
          className={`speech-btn speech-btn-listen ${isSpeaking ? 'is-speaking' : ''}`}
          onClick={handleListen}
          disabled={!ttsSupported}
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M11 5L6 9H3V15H6L11 19V5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M15.54 8.46C16.48 9.4 17 10.67 17 12C17 13.33 16.48 14.6 15.54 15.54"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M18.36 5.64C20.05 7.33 21 9.61 21 12C21 14.39 20.05 16.67 18.36 18.36"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span>
            {isSpeaking
              ? isSlowSpeaking
                ? `${strings.speaking} (Slow)`
                : strings.speaking
              : hasListened
                ? strings.listenAgain
                : strings.listen}
          </span>
        </button>

        <button
          type="button"
          className={`speech-btn speech-btn-speak ${isListening ? 'is-listening' : ''}`}
          onClick={handleSpeak}
        >
          {isListening ? (
            <AIVoiceVisualizer state="listening" size="xs" bars={5} />
          ) : (
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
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
                d="M5 11C5 14.87 8.13 18 12 18C15.87 18 19 14.87 19 11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M12 18V21M9 21H15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          )}
          <span>
            {isListening
              ? strings.listeningTapStop
              : feedback
                ? strings.practiceAgain
                : strings.speak}
          </span>
        </button>
      </div>

      {isListening && (
        <div className="listening-live-box" role="status" aria-live="polite">
          <span className="listening-dot" aria-hidden="true" />
          <span>{interimText ? `"${interimText}"` : 'Listening...'}</span>
        </div>
      )}

      {!sttSupported && (
        <div className="speech-notice" role="status">
          Mic practice works in Chrome or Edge. You can still use{' '}
          <strong>Listen</strong> here.
        </div>
      )}

      {speechError && (
        <div className="speech-error" role="alert">
          {speechError}
        </div>
      )}

      {feedback && (
        <div
          className={`practice-feedback ${
            feedback.isCorrect ? 'is-correct' : 'is-retry'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="feedback-headline">
            <span className="feedback-icon" aria-hidden="true">
              {feedback.isCorrect ? '✓' : '!'}
            </span>
            <span>{feedback.message}</span>
          </div>
          <p className="feedback-recognized">
            You said:{' '}
            <strong>
              {feedback.recognizedText ? `"${feedback.recognizedText}"` : '—'}
            </strong>
          </p>
          <p className="feedback-disclaimer">
            Word-match check (not phonetic scoring).
          </p>
        </div>
      )}
    </div>
  );
}
