import React, { useCallback, useEffect, useState } from 'react';
import PracticeCard from './PracticeCard.jsx';
import ModuleQuiz from './ModuleQuiz.jsx';
import Easy123Drill from './Easy123Drill.jsx';
import { stopGermanSpeech } from './SpeechControls.jsx';
import {
  getModuleTitle,
  getWordMeaning,
  getUIText,
  isRtlLanguage,
} from '../data/translations/index.js';

export default function ModulePage({
  module,
  words,
  initialWordIndex = 0,
  sourceLang = 'en',
  savedWordIds,
  onToggleSaveWord,
  onBack,
}) {
  const [currentIndex, setCurrentIndex] = useState(initialWordIndex);
  const [feedback, setFeedback] = useState(null);
  const [isQuizMode, setIsQuizMode] = useState(false);
  const [isDrillMode, setIsDrillMode] = useState(false);

  const strings = getUIText(sourceLang);
  const displayModuleTitle = getModuleTitle(module, sourceLang);
  const rtl = isRtlLanguage(sourceLang);

  useEffect(() => {
    setCurrentIndex(initialWordIndex);
    setFeedback(null);
    setIsQuizMode(false);
    setIsDrillMode(false);
  }, [module.id, initialWordIndex]);

  useEffect(() => {
    return () => {
      stopGermanSpeech();
    };
  }, []);

  const handleSelectIndex = useCallback((index) => {
    stopGermanSpeech();
    setCurrentIndex(index);
    setFeedback(null);
    setIsQuizMode(false);
  }, []);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      handleSelectIndex(currentIndex - 1);
    }
  }, [currentIndex, handleSelectIndex]);

  const handleNext = useCallback(() => {
    if (currentIndex < words.length - 1) {
      handleSelectIndex(currentIndex + 1);
    }
  }, [currentIndex, handleSelectIndex, words.length]);

  useEffect(() => {
    if (isQuizMode) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrev, handleNext, isQuizMode]);

  if (!words || words.length === 0) {
    return (
      <section className="module-page-empty">
        <p>No practice items available in this module yet.</p>
        <button type="button" className="nav-action-btn" onClick={onBack}>
          {strings.back}
        </button>
      </section>
    );
  }

  const activeWord = words[currentIndex] || words[0];

  return (
    <main className="module-practice-main">
      <div className="module-topbar">
        <button
          type="button"
          className="back-to-modules-btn"
          onClick={() => {
            stopGermanSpeech();
            onBack();
          }}
        >
          {strings.back}
        </button>

        <div className="module-topbar-title">
          <h1 dir={rtl ? 'rtl' : 'ltr'}>{displayModuleTitle}</h1>
          <span className="module-topbar-german">{module.germanTitle}</span>
        </div>

        <div className="module-mode-tabs" role="tablist" aria-label="Study mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isQuizMode && !isDrillMode}
            className={`level-filter-pill ${
              !isQuizMode && !isDrillMode ? 'is-active' : ''
            }`}
            onClick={() => {
              stopGermanSpeech();
              setIsQuizMode(false);
              setIsDrillMode(false);
            }}
          >
            Cards
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isDrillMode}
            className={`level-filter-pill ${isDrillMode ? 'is-active' : ''}`}
            onClick={() => {
              stopGermanSpeech();
              setIsQuizMode(false);
              setIsDrillMode(true);
            }}
          >
            1-2-3 Drill
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isQuizMode}
            className={`level-filter-pill ${isQuizMode ? 'is-active' : ''}`}
            onClick={() => {
              stopGermanSpeech();
              setIsDrillMode(false);
              setIsQuizMode(true);
            }}
          >
            Quiz
          </button>
        </div>
      </div>

      {isDrillMode ? (
        <Easy123Drill />
      ) : isQuizMode ? (
        <div className="module-quiz-wrap">
          <ModuleQuiz
            moduleTitle={displayModuleTitle}
            words={words}
            sourceLang={sourceLang}
            onBackToPractice={() => {
              stopGermanSpeech();
              setIsQuizMode(false);
            }}
            onBackToModules={() => {
              stopGermanSpeech();
              onBack();
            }}
          />
        </div>
      ) : (
        <div className="module-practice-layout">
          <div className="module-practice-left">
            <PracticeCard
              word={activeWord}
              currentIndex={currentIndex}
              totalCount={words.length}
              feedback={feedback}
              onFeedbackChange={setFeedback}
              onPrev={handlePrev}
              onNext={handleNext}
              onStartQuiz={() => {
                stopGermanSpeech();
                setIsQuizMode(true);
              }}
              isSaved={Boolean(savedWordIds?.has(activeWord.id))}
              onToggleSave={
                onToggleSaveWord
                  ? (w) => onToggleSaveWord(w, module)
                  : undefined
              }
              sourceLang={sourceLang}
            />
          </div>

          <aside className="module-practice-right" aria-label="Jump to word">
            <div className="word-pills-wrap">
              {words.map((item, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`word-pill ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectIndex(idx)}
                  >
                    <span className="word-pill-num">
                      {item.label || idx + 1}
                    </span>
                    <span className="word-pill-text" dir={rtl ? 'rtl' : 'ltr'}>
                      {getWordMeaning(item, sourceLang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
