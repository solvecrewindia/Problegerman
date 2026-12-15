import React from 'react';
import { exportNotebookToAnkiTsv } from '../utils/wordlistStorage.js';
import { stopGermanSpeech } from '../components/SpeechControls.jsx';
import { getWordMeaning, isRtlLanguage } from '../data/translations/index.js';

function speakWord(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  stopGermanSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'de-DE';
  utterance.rate = 0.88;
  window.speechSynthesis.speak(utterance);
}

export default function NotebookPage({
  savedWords,
  sourceLang = 'en',
  onBack,
  onRemove,
  onClearAll,
  onOpenWord,
}) {
  const rtl = isRtlLanguage(sourceLang);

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
          Back
        </button>

        <div className="module-topbar-title">
          <h1>My Notebook</h1>
          <span className="module-topbar-german">
            {savedWords.length} {savedWords.length === 1 ? 'word' : 'words'}
          </span>
        </div>
      </div>

      <section className="notebook-panel">
        <div className="notebook-actions-bar">
          <p className="notebook-subtitle">
            Save words while studying and export them directly to Anki (.tsv).
          </p>
          <div className="notebook-actions-group">
            <button
              type="button"
              className="nav-action-btn nav-action-primary"
              disabled={savedWords.length === 0}
              onClick={() => exportNotebookToAnkiTsv(savedWords)}
            >
              Export to Anki (.tsv)
            </button>
            {savedWords.length > 0 && (
              <button
                type="button"
                className="nav-action-btn"
                onClick={onClearAll}
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {savedWords.length === 0 ? (
          <div className="modules-empty-state">
            <p>
              Your notebook is empty. Tap <strong>Save</strong> on any study
              card to build your personal wordlist.
            </p>
            <button
              type="button"
              className="nav-action-btn nav-action-primary"
              onClick={onBack}
            >
              Browse Modules
            </button>
          </div>
        ) : (
          <div className="notebook-list">
            {savedWords.map((item) => {
              const meaning = getWordMeaning(item, sourceLang);
              return (
                <article key={item.id} className="notebook-item">
                  <div className="notebook-item-main">
                    <div className="notebook-item-top">
                      <strong className="notebook-item-german" lang="de">
                        {item.german}
                      </strong>
                      <span
                        className={`module-level-badge level-${(
                          item.level || 'A1'
                        ).toLowerCase()}`}
                      >
                        {item.level || 'A1'}
                      </span>
                    </div>
                    <p
                      className="notebook-item-meaning"
                      dir={rtl ? 'rtl' : 'ltr'}
                    >
                      {meaning}
                    </p>
                    {item.moduleTitle && (
                      <span className="notebook-item-source">
                        {item.moduleTitle}
                      </span>
                    )}
                  </div>

                  <div className="notebook-item-actions">
                    <button
                      type="button"
                      className="nav-secondary-btn"
                      onClick={() => speakWord(item.speakText || item.german)}
                    >
                      Listen
                    </button>
                    {item.moduleId && (
                      <button
                        type="button"
                        className="nav-secondary-btn"
                        onClick={() => onOpenWord(item.moduleId, item.id)}
                      >
                        Practice
                      </button>
                    )}
                    <button
                      type="button"
                      className="nav-secondary-btn"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.german}`}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
