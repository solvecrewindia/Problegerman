import React, { useMemo, useState } from 'react';
import SpeechControls, { stopGermanSpeech } from './SpeechControls.jsx';
import MascotReaction from './MascotReaction.jsx';
import { playCorrectSound, playWrongSound } from '../utils/soundEffects.js';
import {
  getWordMeaning,
  getWordPronunciation,
  getUIText,
  isRtlLanguage,
} from '../data/translations/index.js';

const QUESTION_MOODS = ['sleep', 'listen', 'wave', 'speak', 'try', 'happy'];

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds an alternating MCQ -> Speak -> MCQ -> Speak quiz from the module's words.
 */
function buildClozePrompt(word) {
  const clean = (word.german || '').trim();
  const tokens = clean.split(/\s+/);
  if (tokens.length >= 2) {
    // Blank out the longest meaningful word in multi-word phrases
    let targetIdx = tokens.length - 1;
    let maxLen = 0;
    tokens.forEach((t, i) => {
      const stripped = t.replace(/[.,!?;:"'()]/g, '');
      if (stripped.length > maxLen) {
        maxLen = stripped.length;
        targetIdx = i;
      }
    });
    const rawTarget = tokens[targetIdx];
    const answer = rawTarget.replace(/[.,!?;:"'()]/g, '');
    const masked = tokens
      .map((t, i) => (i === targetIdx ? t.replace(answer, '_____') : t))
      .join(' ');
    return { promptText: masked, expectedAnswer: answer };
  }
  return { promptText: '_____', expectedAnswer: clean };
}

function buildQuizQuestions(words) {
  if (!words || words.length === 0) return [];

  const totalQuestions = Math.min(
    6,
    Math.max(3, words.length >= 4 ? 5 : words.length)
  );
  const picked = shuffleArray(words).slice(0, totalQuestions);

  return picked.map((targetWord, idx) => {
    const mod = idx % 3;
    const type = mod === 0 ? 'mcq' : mod === 1 ? 'cloze' : 'speak';

    if (type === 'mcq') {
      const distractorWords = shuffleArray(
        words.filter((w) => w.id !== targetWord.id)
      ).slice(0, 3);

      const optionWords = shuffleArray([targetWord, ...distractorWords]);

      return {
        id: `q-${targetWord.id}-${idx}`,
        type: 'mcq',
        word: targetWord,
        optionWords,
        correctWordId: targetWord.id,
      };
    }

    if (type === 'cloze') {
      const cloze = buildClozePrompt(targetWord);
      return {
        id: `q-${targetWord.id}-${idx}`,
        type: 'cloze',
        word: targetWord,
        promptText: cloze.promptText,
        expectedAnswer: cloze.expectedAnswer,
      };
    }

    return {
      id: `q-${targetWord.id}-${idx}`,
      type: 'speak',
      word: targetWord,
    };
  });
}

export default function ModuleQuiz({
  moduleTitle,
  words,
  sourceLang = 'en',
  onBackToPractice,
  onBackToModules,
}) {
  const [quizSeed, setQuizSeed] = useState(0);
  const questions = useMemo(
    () => buildQuizQuestions(words),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [words, quizSeed]
  );

  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedWordId, setSelectedWordId] = useState(null);
  const [clozeInput, setClozeInput] = useState('');
  const [clozeResult, setClozeResult] = useState(null);
  const [speakFeedback, setSpeakFeedback] = useState(null);
  const [speakMood, setSpeakMood] = useState('sleep');
  const [showGermanHint, setShowGermanHint] = useState(false);
  const [results, setResults] = useState([]);
  const [isFinished, setIsFinished] = useState(false);

  const strings = getUIText(sourceLang);
  const rtl = isRtlLanguage(sourceLang);
  const activeQuestion = questions[questionIndex];
  const activePronunciation = activeQuestion
    ? getWordPronunciation(activeQuestion.word, sourceLang)
    : null;

  if (!activeQuestion) {
    return null;
  }

  const recordResult = (question, isCorrect, detail) => {
    setResults((prev) => {
      const next = prev.filter((r) => r.questionId !== question.id);
      next.push({
        questionId: question.id,
        type: question.type,
        word: question.word,
        isCorrect,
        detail,
      });
      return next;
    });
  };

  const handleSelectOption = (optionWord) => {
    if (selectedWordId !== null) return;
    setSelectedWordId(optionWord.id);
    const isCorrect = optionWord.id === activeQuestion.correctWordId;
    if (isCorrect) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    recordResult(
      activeQuestion,
      isCorrect,
      getWordMeaning(optionWord, sourceLang)
    );
  };

  const handleSpeakEvaluated = (evalResult) => {
    recordResult(
      activeQuestion,
      evalResult.isCorrect,
      evalResult.recognizedText || '—'
    );
  };

  const handleNextQuestion = () => {
    stopGermanSpeech();
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
      setSelectedWordId(null);
      setClozeInput('');
      setClozeResult(null);
      setSpeakFeedback(null);
      setSpeakMood('sleep');
      setShowGermanHint(false);
    } else {
      setIsFinished(true);
    }
  };

  const handleRetake = () => {
    stopGermanSpeech();
    setQuizSeed((s) => s + 1);
    setQuestionIndex(0);
    setSelectedWordId(null);
    setClozeInput('');
    setClozeResult(null);
    setSpeakFeedback(null);
    setSpeakMood('sleep');
    setShowGermanHint(false);
    setResults([]);
    setIsFinished(false);
  };

  const handleSubmitCloze = (e) => {
    e.preventDefault();
    if (clozeResult !== null || !clozeInput.trim()) return;
    const norm = (s) =>
      s
        .normalize('NFC')
        .toLocaleLowerCase('de-DE')
        .replace(/[.,!?;:"'()]/g, '')
        .trim();
    const isCorrect =
      norm(clozeInput) === norm(activeQuestion.expectedAnswer);
    if (isCorrect) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    setClozeResult({
      isCorrect,
      expected: activeQuestion.expectedAnswer,
    });
    recordResult(activeQuestion, isCorrect, clozeInput.trim());
  };

  if (isFinished) {
    const score = results.filter((r) => r.isCorrect).length;
    const summaryMood =
      score >= Math.ceil(questions.length / 2) ? 'happy' : 'try';

    return (
      <div className="quiz-card">
        <div className="quiz-summary">
          <MascotReaction mood={summaryMood} />
          <span className="practice-counter-badge">{strings.quizComplete}</span>
          <h2 className="quiz-score-heading">
            {strings.youScored} {score} / {questions.length}
          </h2>
          <p className="quiz-summary-sub">
            {score === questions.length
              ? 'Sehr gut! You aced both MCQ and speaking checks.'
              : 'Good effort! Practice any tricky words and try again anytime.'}
          </p>

          <div className="quiz-review-list">
            {questions.map((q) => {
              const res = results.find((r) => r.questionId === q.id);
              const passed = Boolean(res?.isCorrect);
              return (
                <div
                  key={q.id}
                  className={`quiz-review-item ${passed ? 'is-pass' : 'is-miss'}`}
                >
                  <div className="quiz-review-left">
                    <span className="quiz-type-tag">
                      {q.type === 'mcq' ? 'MCQ' : 'SPEAK'}
                    </span>
                    <strong lang="de">{q.word.german}</strong>
                    <span
                      className="quiz-review-eng"
                      dir={rtl ? 'rtl' : 'ltr'}
                    >
                      ({getWordMeaning(q.word, sourceLang)})
                    </span>
                  </div>
                  <span className="quiz-review-status">
                    {passed
                      ? strings.correctStatus
                      : strings.needsPracticeStatus}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="quiz-summary-actions">
            <button
              type="button"
              className="nav-action-btn"
              onClick={onBackToPractice}
            >
              {strings.practiceWords}
            </button>
            <button
              type="button"
              className="nav-action-btn nav-action-primary"
              onClick={handleRetake}
            >
              {strings.retakeQuiz}
            </button>
            <button
              type="button"
              className="nav-action-btn"
              onClick={onBackToModules}
            >
              {strings.allModules}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(
    ((questionIndex + 1) / questions.length) * 100
  );
  const canAdvance =
    activeQuestion.type === 'mcq'
      ? selectedWordId !== null
      : activeQuestion.type === 'cloze'
        ? clozeResult !== null
        : speakFeedback !== null;

  const baseQuestionMood =
    QUESTION_MOODS[questionIndex % QUESTION_MOODS.length];

  let questionMood = baseQuestionMood;
  if (activeQuestion.type === 'mcq') {
    if (selectedWordId !== null) {
      questionMood =
        selectedWordId === activeQuestion.correctWordId ? 'happy' : 'try';
    }
  } else if (activeQuestion.type === 'cloze') {
    if (clozeResult !== null) {
      questionMood = clozeResult.isCorrect ? 'happy' : 'try';
    }
  } else if (speakMood !== 'sleep') {
    questionMood = speakMood;
  }

  return (
    <div className="quiz-card">
      <div
        className="practice-progress-bar"
        role="progressbar"
        aria-valuenow={questionIndex + 1}
        aria-valuemin={1}
        aria-valuemax={questions.length}
      >
        <div
          className="practice-progress-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="practice-card-body">
        <div className="quiz-meta-row">
          <span className="practice-counter-badge">
            Question {questionIndex + 1} / {questions.length}
          </span>
          <span className="quiz-type-tag">
            {activeQuestion.type === 'mcq'
              ? 'MCQ Check'
              : activeQuestion.type === 'cloze'
                ? 'Type / Cloze'
                : 'Speak Check'}
          </span>
        </div>

        <MascotReaction mood={questionMood} />

        {activeQuestion.type === 'mcq' ? (
          <div className="quiz-mcq-body">
            <p className="quiz-instruction" dir={rtl ? 'rtl' : 'ltr'}>
              {strings.mcqChoose} {moduleTitle}:
            </p>
            <div className="practice-word-row">
              <h2 className="practice-german-word" lang="de">
                {activeQuestion.word.german}
              </h2>
              {activePronunciation && (
                <span
                  className="practice-native-pron"
                  dir={rtl ? 'rtl' : 'ltr'}
                >
                  {activePronunciation}
                </span>
              )}
            </div>

            <div className="quiz-options-grid">
              {activeQuestion.optionWords.map((optionWord) => {
                const isSelected = selectedWordId === optionWord.id;
                const isAnswer = optionWord.id === activeQuestion.correctWordId;
                let stateClass = '';
                if (selectedWordId !== null) {
                  if (isAnswer) stateClass = 'is-correct';
                  else if (isSelected) stateClass = 'is-wrong';
                }

                return (
                  <button
                    key={optionWord.id}
                    type="button"
                    className={`quiz-option-btn ${stateClass}`}
                    dir={rtl ? 'rtl' : 'ltr'}
                    onClick={() => handleSelectOption(optionWord)}
                    disabled={selectedWordId !== null}
                  >
                    {getWordMeaning(optionWord, sourceLang)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : activeQuestion.type === 'cloze' ? (
          <div className="quiz-cloze-body">
            <p className="quiz-instruction" dir={rtl ? 'rtl' : 'ltr'}>
              Type the missing German word for:{' '}
              <strong>{getWordMeaning(activeQuestion.word, sourceLang)}</strong>
            </p>
            <h2 className="practice-german-word" lang="de">
              {activeQuestion.promptText}
            </h2>
            <form className="quiz-cloze-form" onSubmit={handleSubmitCloze}>
              <input
                type="text"
                className="quiz-cloze-input"
                placeholder="Type German word..."
                value={clozeInput}
                onChange={(e) => setClozeInput(e.target.value)}
                disabled={clozeResult !== null}
                lang="de"
                autoComplete="off"
              />
              {clozeResult === null && (
                <button
                  type="submit"
                  className="nav-action-btn nav-action-primary"
                  disabled={!clozeInput.trim()}
                >
                  Check
                </button>
              )}
            </form>
            {clozeResult && (
              <div
                className={`practice-feedback ${
                  clozeResult.isCorrect ? 'is-correct' : 'is-retry'
                }`}
              >
                <div className="feedback-headline">
                  {clozeResult.isCorrect
                    ? 'Sehr gut! Correct!'
                    : `Expected: ${clozeResult.expected}`}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="quiz-speak-body">
            <p className="quiz-instruction" dir={rtl ? 'rtl' : 'ltr'}>
              {strings.speakPrompt}
            </p>
            <h2 className="practice-german-word" dir={rtl ? 'rtl' : 'ltr'}>
              {getWordMeaning(activeQuestion.word, sourceLang)}
            </h2>

            <div className="quiz-hint-row">
              {showGermanHint ? (
                <span className="quiz-hint-word" lang="de">
                  {strings.germanHintPrefix}{' '}
                  <strong>{activeQuestion.word.german}</strong>
                  {activePronunciation && (
                    <span
                      className="quiz-hint-pron"
                      dir={rtl ? 'rtl' : 'ltr'}
                    >
                      ({activePronunciation})
                    </span>
                  )}
                </span>
              ) : (
                <button
                  type="button"
                  className="quiz-hint-btn"
                  onClick={() => setShowGermanHint(true)}
                >
                  {strings.showHint}
                </button>
              )}
            </div>

            <SpeechControls
              word={activeQuestion.word}
              feedback={speakFeedback}
              onFeedbackChange={setSpeakFeedback}
              onEvaluated={handleSpeakEvaluated}
              onMoodChange={setSpeakMood}
              sourceLang={sourceLang}
            />
          </div>
        )}

        <div className="practice-nav-bar">
          <button
            type="button"
            className="nav-action-btn"
            onClick={onBackToPractice}
          >
            {strings.backToCards}
          </button>

          <button
            type="button"
            className="nav-action-btn nav-action-primary"
            onClick={handleNextQuestion}
            disabled={!canAdvance}
          >
            {questionIndex === questions.length - 1
              ? strings.finishQuiz
              : strings.next}
          </button>
        </div>
      </div>
    </div>
  );
}
