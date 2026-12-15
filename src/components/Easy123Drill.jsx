import React, { useState } from 'react';
import { stopGermanSpeech } from './SpeechControls.jsx';

const PATTERNS_123 = [
  {
    id: 'cafe',
    topic: 'Ordering (A1)',
    verb: 'möchten',
    variables: ['einen Kaffee', 'einen Tee', 'ein Wasser', 'eine Brezel'],
    build: (v) => ({
      statement: `Ich möchte ${v}.`,
      statementEn: `I would like ${v}.`,
      yesNo: `Möchten Sie ${v}?`,
      yesNoEn: `Would you like ${v}?`,
      openQ: `Was möchten Sie heute bestellen?`,
      openQEn: `What would you like to order today?`,
    }),
  },
  {
    id: 'understand',
    topic: 'Clarifying (A1–A2)',
    verb: 'verstehen',
    variables: ['das Wort', 'diesen Satz', 'die Frage', 'die Aufgabe'],
    build: (v) => ({
      statement: `Ich verstehe ${v} nicht.`,
      statementEn: `I do not understand ${v}.`,
      yesNo: `Verstehen Sie ${v}?`,
      yesNoEn: `Do you understand ${v}?`,
      openQ: `Was verstehen Sie genau nicht?`,
      openQEn: `What exactly do you not understand?`,
    }),
  },
  {
    id: 'plans',
    topic: 'Plans & Time (A2)',
    verb: 'fahren',
    variables: ['nach Berlin', 'ins Büro', 'nach Hause', 'in die Stadt'],
    build: (v) => ({
      statement: `Ich fahre morgen ${v}.`,
      statementEn: `I am going ${v} tomorrow.`,
      yesNo: `Fährst du morgen ${v}?`,
      yesNoEn: `Are you going ${v} tomorrow?`,
      openQ: `Wann fährst du ${v}?`,
      openQEn: `When are you going ${v}?`,
    }),
  },
  {
    id: 'opinions',
    topic: 'Opinions (B1)',
    verb: 'finden',
    variables: ['die Idee gut', 'den Vorschlag sinnvoll', 'das Thema wichtig'],
    build: (v) => ({
      statement: `Ich finde ${v}.`,
      statementEn: `I find ${v}.`,
      yesNo: `Finden Sie ${v}?`,
      yesNoEn: `Do you find ${v}?`,
      openQ: `Warum finden Sie ${v}?`,
      openQEn: `Why do you find ${v}?`,
    }),
  },
];

function speakGerman(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  stopGermanSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'de-DE';
  utterance.rate = 0.86;
  window.speechSynthesis.speak(utterance);
}

export default function Easy123Drill() {
  const [patternIdx, setPatternIdx] = useState(0);
  const [varIdx, setVarIdx] = useState(0);

  const pattern = PATTERNS_123[patternIdx] || PATTERNS_123[0];
  const activeVar = pattern.variables[varIdx] || pattern.variables[0];
  const lines = pattern.build(activeVar);

  const steps = [
    { num: '1', label: 'Statement', de: lines.statement, en: lines.statementEn },
    { num: '2', label: 'Yes / No Question', de: lines.yesNo, en: lines.yesNoEn },
    { num: '3', label: 'Open Question (W-Frage)', de: lines.openQ, en: lines.openQEn },
  ];

  return (
    <section className="easy123-wrap" aria-label="Easy as 1-2-3 Sentence Drill">
      <div className="easy123-header">
        <div>
          <h2 className="easy123-title">Easy as 1-2-3 Method</h2>
          <p className="easy123-desc">
            Keep the verb constant, swap the variable, and speak all 3 steps aloud.
          </p>
        </div>

        <div className="easy123-topics">
          {PATTERNS_123.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              className={`level-filter-pill ${idx === patternIdx ? 'is-active' : ''}`}
              onClick={() => {
                setPatternIdx(idx);
                setVarIdx(0);
              }}
            >
              {p.topic}
            </button>
          ))}
        </div>
      </div>

      <div className="easy123-variables">
        <span className="easy123-var-label">Swap variable:</span>
        {pattern.variables.map((v, idx) => (
          <button
            key={v}
            type="button"
            className={`word-pill ${idx === varIdx ? 'is-active' : ''}`}
            onClick={() => setVarIdx(idx)}
          >
            <span className="word-pill-num">{idx + 1}</span>
            <span className="word-pill-text" lang="de">
              {v}
            </span>
          </button>
        ))}
      </div>

      <div className="easy123-steps">
        {steps.map((s) => (
          <div key={s.num} className="easy123-step-card">
            <div className="easy123-step-meta">
              <span className="practice-counter-badge">
                {s.num}. {s.label}
              </span>
              <button
                type="button"
                className="nav-secondary-btn"
                onClick={() => speakGerman(s.de)}
              >
                Listen
              </button>
            </div>
            <p className="easy123-step-de" lang="de">
              {s.de}
            </p>
            <p className="easy123-step-en">{s.en}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
