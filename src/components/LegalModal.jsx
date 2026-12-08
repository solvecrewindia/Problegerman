import React, { useEffect } from 'react';

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Overview',
        body: 'Proble German provides free German A1–A2 vocabulary, grammar, and pronunciation practice. We do not require account registration or store personal profiles on our servers.',
      },
      {
        heading: '2. Speech & Microphone Usage',
        body: 'Voice practice and voice search use your browser’s built-in Web Speech API (SpeechSynthesis and SpeechRecognition). Audio is processed by your browser only when you tap Speak or the microphone button.',
      },
      {
        heading: '3. Advertising & Cookies (Google AdSense)',
        body: 'We may display third-party advertisements served by Google AdSense. Google and its partners may use cookies or similar technologies to serve ads based on prior visits to this website or other websites. You can manage personalized advertising settings at Google Ad Settings (adssettings.google.com).',
      },
      {
        heading: '4. Contact',
        body: 'For questions, feedback, or privacy inquiries regarding Proble German, please contact us through our GitHub repository at github.com/solvecrewindia/Problegerman.',
      },
    ],
  },
  terms: {
    title: 'Terms of Use',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Educational Purpose',
        body: 'All German words, example sentences, translations, pronunciation guides, and quizzes on Proble German are provided for free educational and self-study purposes.',
      },
      {
        heading: '2. Acceptable Use',
        body: 'You may use Proble German for personal and classroom learning. Automated scraping, redistribution without attribution, or tampering with advertisements is prohibited.',
      },
      {
        heading: '3. Disclaimer',
        body: 'Speech recognition accuracy and text-to-speech pronunciation depend on your device and browser capabilities. Proble German is provided "as is" without warranties of any kind.',
      },
    ],
  },
  about: {
    title: 'About Proble German',
    updated: 'Free German Learning Platform',
    sections: [
      {
        heading: 'What We Offer',
        body: 'Proble German helps learners practice German sounds, alphabets, numbers, daily-life conversations, vocabulary, and grammar with interactive flashcards, slow/normal audio playback, speaking checks, and quizzes across 120+ modules and multiple source languages.',
      },
      {
        heading: 'How We Keep It Free',
        body: 'To keep Proble German completely free for learners everywhere, this site is supported by non-intrusive display advertisements.',
      },
    ],
  },
};

export default function LegalModal({ docKey, onClose }) {
  const doc = LEGAL_CONTENT[docKey];

  useEffect(() => {
    if (!doc) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [doc, onClose]);

  if (!doc) return null;

  return (
    <div
      className="legal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="legal-modal-card">
        <div className="legal-modal-header">
          <div>
            <h2 id="legal-modal-title" className="legal-modal-title">
              {doc.title}
            </h2>
            <p className="legal-modal-updated">{doc.updated}</p>
          </div>
          <button
            type="button"
            className="legal-modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        <div className="legal-modal-body">
          {doc.sections.map((section) => (
            <section key={section.heading} className="legal-modal-section">
              <h3>{section.heading}</h3>
              <p>{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
