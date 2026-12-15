import { useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import ModuleCard from './components/ModuleCard.jsx';
import ModulePage from './components/ModulePage.jsx';
import NotebookPage from './components/NotebookPage.jsx';
import FloatingVoiceJump from './components/FloatingVoiceJump.jsx';
import AdBanner from './components/AdBanner.jsx';
import LegalModal from './components/LegalModal.jsx';
import { ADS_CONFIG } from './config/adsConfig.js';
import {
  clearSavedWords,
  getSavedWords,
  removeSavedWord,
  toggleSaveWord,
} from './utils/wordlistStorage.js';
import { stopGermanSpeech } from './components/SpeechControls.jsx';
import {
  CEFR_LEVELS,
  MODULE_CATEGORIES,
  MODULES,
  getModuleLevel,
} from './data/modules.js';
import { GERMAN_WORDS } from './data/germanWords.js';
import {
  MODULE_TITLES_BY_LANG,
  WORD_MEANINGS_BY_LANG,
  getUIText,
  isRtlLanguage,
} from './data/translations/index.js';
import brandAmbassadorImg from './Icons/brandambassador.png';
import logoDark from './Icons/logo-dark.png';

export default function App() {
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [initialWordIndex, setInitialWordIndex] = useState(0);
  const [navToken, setNavToken] = useState(0);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [activeLevel, setActiveLevel] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceLang, setSourceLang] = useState('en');
  const [isLoading, setIsLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [legalDoc, setLegalDoc] = useState(null);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [savedWords, setSavedWords] = useState(() => getSavedWords());
  const splashTimersRef = useRef([]);

  const savedWordIds = useMemo(
    () => new Set(savedWords.map((w) => w.id)),
    [savedWords]
  );

  const clearSplashTimers = () => {
    splashTimersRef.current.forEach((id) => window.clearTimeout(id));
    splashTimersRef.current = [];
  };

  const strings = getUIText(sourceLang);
  const rtl = isRtlLanguage(sourceLang);

  const triggerLoadingScreen = (durationMs = 1000, onReady = null) => {
    clearSplashTimers();
    setIsLoading(true);
    setShowSplash(true);

    const readyTimer = window.setTimeout(() => {
      onReady?.();
      setIsLoading(false);
    }, durationMs);

    const hideTimer = window.setTimeout(() => {
      setShowSplash(false);
    }, durationMs + 350);

    splashTimersRef.current = [readyTimer, hideTimer];
  };

  useEffect(() => {
    triggerLoadingScreen(1300);
    return () => {
      clearSplashTimers();
    };
  }, []);

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('de-DE');

    return MODULES.filter((mod) => {
      if (activeCategory !== 'ALL' && mod.category !== activeCategory) {
        return false;
      }

      if (activeLevel !== 'ALL' && getModuleLevel(mod) !== activeLevel) {
        return false;
      }

      if (!query) return true;

      const words = GERMAN_WORDS[mod.id] || [];
      const localizedTitle = (
        MODULE_TITLES_BY_LANG[sourceLang]?.[mod.id] || ''
      ).toLowerCase();
      const wordMap = WORD_MEANINGS_BY_LANG[sourceLang] || {};

      const matchesMeta =
        mod.title.toLowerCase().includes(query) ||
        localizedTitle.includes(query) ||
        mod.germanTitle.toLocaleLowerCase('de-DE').includes(query) ||
        mod.description.toLowerCase().includes(query);

      const matchesWord = words.some(
        (w) =>
          w.german.toLocaleLowerCase('de-DE').includes(query) ||
          w.english.toLowerCase().includes(query) ||
          (wordMap[w.id] || '').toLowerCase().includes(query)
      );

      return matchesMeta || matchesWord;
    });
  }, [activeCategory, activeLevel, searchQuery, sourceLang]);

  const activeModule = useMemo(
    () => MODULES.find((m) => m.id === selectedModuleId) || null,
    [selectedModuleId]
  );

  const handleGoHome = () => {
    stopGermanSpeech();
    setSelectedModuleId(null);
    setIsNotebookOpen(false);
    setInitialWordIndex(0);
    setActiveCategory('ALL');
    setActiveLevel('ALL');
  };

  const handleBackToModules = () => {
    stopGermanSpeech();
    setSelectedModuleId(null);
    setIsNotebookOpen(false);
    setInitialWordIndex(0);
  };

  const handleSelectModule = (moduleId, wordIndex = 0) => {
    stopGermanSpeech();
    setIsNotebookOpen(false);
    setSelectedModuleId(moduleId);
    setInitialWordIndex(wordIndex);
    setNavToken((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSaveWord = (word, mod) => {
    const { list } = toggleSaveWord({
      ...word,
      moduleId: mod.id,
      moduleTitle: mod.title,
      level: getModuleLevel(mod),
    });
    setSavedWords(list);
  };

  const handleOpenSavedWord = (moduleId, wordId) => {
    const words = GERMAN_WORDS[moduleId] || [];
    const idx = Math.max(
      0,
      words.findIndex((w) => w.id === wordId)
    );
    handleSelectModule(moduleId, idx);
  };

  const handleVoiceNavigate = (moduleId, wordIndex = 0) => {
    stopGermanSpeech();
    triggerLoadingScreen(1000, () => {
      setSelectedModuleId(moduleId);
      setInitialWordIndex(wordIndex);
      setNavToken((prev) => prev + 1);
      window.scrollTo({ top: 0 });
    });
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (selectedModuleId) {
      stopGermanSpeech();
      setSelectedModuleId(null);
    }
  };

  return (
    <div className="app-shell">
      {showSplash && (
        <div
          className={`app-splash-loader ${!isLoading ? 'is-fading' : ''}`}
          role="status"
          aria-label="Loading Proble German"
        >
          <img
            src={logoDark}
            alt="Proble"
            className="app-splash-logo"
          />
        </div>
      )}

      <Navbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onGoHome={handleGoHome}
        showSearch={!activeModule && !isNotebookOpen}
        sourceLang={sourceLang}
        onSourceLangChange={setSourceLang}
        savedCount={savedWords.length}
        onOpenNotebook={() => {
          stopGermanSpeech();
          setSelectedModuleId(null);
          setIsNotebookOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {isNotebookOpen ? (
        <NotebookPage
          savedWords={savedWords}
          sourceLang={sourceLang}
          onBack={handleBackToModules}
          onRemove={(id) => setSavedWords(removeSavedWord(id))}
          onClearAll={() => setSavedWords(clearSavedWords())}
          onOpenWord={handleOpenSavedWord}
        />
      ) : activeModule ? (
        <ModulePage
          key={`${activeModule.id}-${navToken}`}
          module={activeModule}
          words={GERMAN_WORDS[activeModule.id] || []}
          initialWordIndex={initialWordIndex}
          sourceLang={sourceLang}
          savedWordIds={savedWordIds}
          onToggleSaveWord={handleToggleSaveWord}
          onBack={handleBackToModules}
        />
      ) : (
        <div className="home-main">
          <section className="hero-banner" aria-label="Quick German Practice">
            <div className="hero-bg-base" aria-hidden="true" />
            <div className="hero-bg-gradient" aria-hidden="true" />
            <div className="hero-blob hero-blob-lg" aria-hidden="true" />
            <div className="hero-blob hero-blob-sm" aria-hidden="true" />

            <div className="hero-banner-inner">
              <div className="hero-copy" dir={rtl ? 'rtl' : 'ltr'}>
                <h2 className="hero-title">{strings.heroTitle}</h2>
                <p className="hero-subtitle">
                  <span className="hero-subtitle-desktop">
                    {strings.heroSubtitle}
                  </span>
                  <span className="hero-subtitle-mobile">
                    {sourceLang === 'en'
                      ? 'Free German A1 audio & speaking practice.'
                      : strings.heroSubtitle}
                  </span>
                </p>
              </div>

              <div className="hero-ambassador-wrap" aria-hidden="true">
                <img
                  src={brandAmbassadorImg}
                  alt=""
                  className="hero-ambassador-img"
                />
              </div>
            </div>
          </section>

          <div className="category-bar-wrap">
            <nav className="category-bar" aria-label="Module categories">
              <div className="category-tabs-list" role="tablist">
                {MODULE_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`category-tab-btn ${
                        cat.id === 'ALL' ? 'category-tab-all' : ''
                      } ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="level-filter-row" role="group" aria-label="CEFR Level filter">
              {CEFR_LEVELS.map((lvl) => {
                const isActive = activeLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    aria-pressed={isActive}
                    className={`level-filter-pill ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveLevel(lvl.id)}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>

          <main className="modules-section" aria-label="Learning Modules">
            {filteredModules.length > 0 ? (
              filteredModules.length > 16 ? (
                <>
                  <div className="modules-grid">
                    {filteredModules.slice(0, 16).map((mod) => (
                      <ModuleCard
                        key={mod.id}
                        module={mod}
                        sourceLang={sourceLang}
                        onSelect={(id) => handleSelectModule(id, 0)}
                      />
                    ))}
                  </div>

                  <AdBanner
                    slot={ADS_CONFIG.homeFeedSlot}
                    className="ad-banner-inline"
                  />

                  <div className="modules-grid">
                    {filteredModules.slice(16).map((mod) => (
                      <ModuleCard
                        key={mod.id}
                        module={mod}
                        sourceLang={sourceLang}
                        onSelect={(id) => handleSelectModule(id, 0)}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="modules-grid">
                  {filteredModules.map((mod) => (
                    <ModuleCard
                      key={mod.id}
                      module={mod}
                      sourceLang={sourceLang}
                      onSelect={(id) => handleSelectModule(id, 0)}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="modules-empty-state">
                <p>No modules matched &ldquo;{searchQuery}&rdquo;.</p>
                <button
                  type="button"
                  className="nav-action-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('ALL');
                    setActiveLevel('ALL');
                  }}
                >
                  Show All Modules
                </button>
              </div>
            )}
          </main>
        </div>
      )}

      <footer className="app-footer">
        <div className="footer-brand-row">
          <span>© 2026 Proble German</span>
          <span>Deutsch Sprechen</span>
        </div>
        <div className="footer-links">
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => setLegalDoc('about')}
          >
            About
          </button>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => setLegalDoc('privacy')}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => setLegalDoc('terms')}
          >
            Terms
          </button>
        </div>
      </footer>

      <LegalModal docKey={legalDoc} onClose={() => setLegalDoc(null)} />

      <FloatingVoiceJump
        sourceLang={sourceLang}
        onNavigate={handleVoiceNavigate}
      />
    </div>
  );
}
