import React, { useRef } from 'react';
import SpeechControls from './SpeechControls.jsx';
import {
  getWordMeaning,
  getWordPronunciation,
  getUIText,
  isRtlLanguage,
} from '../data/translations/index.js';

export default function PracticeCard({
  word,
  currentIndex,
  totalCount,
  feedback,
  onFeedbackChange,
  onPrev,
  onNext,
  onStartQuiz,
  isSaved = false,
  onToggleSave,
  sourceLang = 'en',
}) {
  const controlsRef = useRef(null);

  const progressPercent = Math.round(((currentIndex + 1) / totalCount) * 100);
  const isLastWord = currentIndex === totalCount - 1;
  const strings = getUIText(sourceLang);
  const meaningText = getWordMeaning(word, sourceLang);
  const pronunciation = getWordPronunciation(word, sourceLang);
  const rtl = isRtlLanguage(sourceLang);

  return (
    <div className="practice-card">
      <div
        className="practice-progress-bar"
        role="progressbar"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={totalCount}
      >
        <div
          className="practice-progress-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="practice-card-body">
        <div className="practice-card-meta">
          <span className="practice-counter-badge">
            {currentIndex + 1} / {totalCount}
          </span>
          {onToggleSave && (
            <button
              type="button"
              className={`save-word-btn ${isSaved ? 'is-saved' : ''}`}
              onClick={() => onToggleSave(word)}
              aria-pressed={isSaved}
            >
              {isSaved ? 'Saved ✓' : '+ Save'}
            </button>
          )}
        </div>

        <div className="practice-prompt">
          <div className="practice-word-row">
            <h2 className="practice-german-word" lang="de">
              {word.german}
            </h2>
            {pronunciation && (
              <span
                className="practice-native-pron"
                dir={rtl ? 'rtl' : 'ltr'}
                title="Pronunciation guide"
              >
                {pronunciation}
              </span>
            )}
          </div>
          <p
            className="practice-english-meaning"
            dir={rtl ? 'rtl' : 'ltr'}
          >
            {meaningText}
          </p>
        </div>

        <SpeechControls
          word={word}
          feedback={feedback}
          onFeedbackChange={onFeedbackChange}
          onTriggerPracticeAgainRef={controlsRef}
          sourceLang={sourceLang}
        />

        <div className="practice-nav-bar">
          <button
            type="button"
            className="nav-action-btn"
            onClick={() => {
              controlsRef.current?.stopAll();
              onPrev();
            }}
            disabled={currentIndex === 0}
          >
            {strings.previous}
          </button>

          {isLastWord ? (
            <button
              type="button"
              className="nav-action-btn nav-action-primary"
              onClick={() => {
                controlsRef.current?.stopAll();
                onStartQuiz();
              }}
            >
              {strings.takeQuiz}
            </button>
          ) : (
            <button
              type="button"
              className="nav-action-btn nav-action-primary"
              onClick={() => {
                controlsRef.current?.stopAll();
                onNext();
              }}
            >
              {strings.next}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
