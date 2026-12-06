import React, { useEffect, useRef, useState, useCallback } from 'react';
import { getUIText } from '../data/translations/index.js';
import { playCorrectSound, playWrongSound } from '../utils/soundEffects.js';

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

  const spokenEs = spoken.replace(/ß/g, 'ss');
  const spokenCollapsed = collapseSpaces(spokenEs);

  return targets.some((target) => {
    const targetEs = target.replace(/ß/g, 'ss');
    const targetCollapsed = collapseSpaces(targetEs);

    // 1. Exact normalized match (preserving ä, ö, ü, ß) or ß<->ss equivalence
    if (spoken === target || spokenEs === targetEs) return true;

    // 2. Compound-word spacing tolerance (e.g. "auf wiedersehen" vs "aufwiedersehen")
    if (targetCollapsed.length >= 4 && spokenCollapsed === targetCollapsed) {
      return true;
    }

    // 3. Mild acoustic/STT variance tolerance for multi-word phrases
    if (target.includes(' ') && targetEs.length >= 8) {
      const dist = levenshtein(spokenEs, targetEs);
      const similarity = 1 - dist / Math.max(spokenEs.length, targetEs.length);
      if (similarity >= 0.84) return true;
    }

    return false;
  });
}

function isGermanMatch(transcripts, expectedWord, aliases = []) {
  const targets = [expectedWord, ...aliases]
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
  const [voices, setVoices] = useState([]);

  const recognitionRef = useRef(null);
  const isMountedRef = useRef(true);
  const gotFinalResultRef = useRef(false);
  const gotErrorRef = useRef(false);
  const latestInterimRef = useRef('');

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

  const stopAllAudioAndMic = useCallback(() => {
    stopGermanSpeech();
    setIsSpeaking(false);
    setInterimText('');
    latestInterimRef.current = '';
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors when recognition already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    stopAllAudioAndMic();
    setSpeechError('');
    setHasListened(false);

    return () => {
      isMountedRef.current = false;
      stopAllAudioAndMic();
    };
  }, [word.id, stopAllAudioAndMic]);

  const evaluateTranscripts = useCallback(
    (transcripts) => {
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
    [onEvaluated, onFeedbackChange, word.aliases, word.german]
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

    const textToSpeak = word.speakText || word.german;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'de-DE';
    utterance.rate = 0.88;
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
      }
    };

    utterance.onerror = () => {
      if (isMountedRef.current) {
        setIsSpeaking(false);
      }
    };

    window.speechSynthesis.speak(utterance);
  }, [ttsSupported, voices, word.german, word.speakText]);

  const handleSpeak = useCallback(() => {
    if (!sttSupported) {
      setSpeechError(
        'Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge for voice practice.'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      return;
    }

    stopGermanSpeech();
    setIsSpeaking(false);
    setSpeechError('');
    setInterimText('');
    latestInterimRef.current = '';
    gotFinalResultRef.current = false;
    gotErrorRef.current = false;

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'de-DE';
      recognition.interimResults = true;
      recognition.maxAlternatives = 5;
      recognition.continuous = false;

      recognitionRef.current = recognition;

      recognition.onstart = () => {
        if (isMountedRef.current) {
          setIsListening(true);
          onFeedbackChange(null);
        }
      };

      recognition.onresult = (event) => {
        if (!isMountedRef.current) return;

        let interimCombined = '';
        const finalTranscripts = [];

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) {
            gotFinalResultRef.current = true;
            for (let k = 0; k < result.length; k += 1) {
              const t = result[k]?.transcript?.trim();
              if (t) finalTranscripts.push(t);
            }
          } else {
            const t = result[0]?.transcript?.trim();
            if (t) interimCombined += (interimCombined ? ' ' : '') + t;
          }
        }

        if (interimCombined) {
          latestInterimRef.current = interimCombined;
          setInterimText(interimCombined);
        }

        if (finalTranscripts.length > 0) {
          setInterimText('');
          latestInterimRef.current = '';
          evaluateTranscripts(finalTranscripts);
          try {
            recognition.stop();
          } catch {
            // Ignore stop error
          }
        }
      };

      recognition.onerror = (event) => {
        if (!isMountedRef.current) return;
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
        setIsListening(false);
        recognitionRef.current = null;

        if (!gotFinalResultRef.current && !gotErrorRef.current) {
          if (latestInterimRef.current) {
            const fallback = latestInterimRef.current;
            latestInterimRef.current = '';
            setInterimText('');
            evaluateTranscripts([fallback]);
          } else {
            setSpeechError('Could not hear clearly. Try again.');
          }
        }
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechError('Could not start microphone.');
    }
  }, [
    SpeechRecognitionAPI,
    evaluateTranscripts,
    isListening,
    onFeedbackChange,
    sttSupported,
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
              ? strings.speaking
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
