import { useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import ModuleCard from './components/ModuleCard.jsx';
import ModulePage from './components/ModulePage.jsx';
import FloatingVoiceJump from './components/FloatingVoiceJump.jsx';
import { stopGermanSpeech } from './components/SpeechControls.jsx';
import { MODULE_CATEGORIES, MODULES } from './data/modules.js';
import { GERMAN_WORDS } from './data/germanWords.js';
import {
  MODULE_TITLES_BY_LANG,
  WORD_MEANINGS_BY_LANG,
  getUIText,
  isRtlLanguage,
} from './data/translations/index.js';
import brandAmbassadorImg from './Icons/brandambassador.png';

function SkeletonCard() {
  return (
    <div className="module-skeleton-card" aria-hidden="true">
      <div className="module-skeleton-banner" />
      <div className="module-skeleton-body">
        <div className="module-skeleton-title" />
        <div className="module-skeleton-title short" />
        <div className="module-skeleton-footer">
          <div className="module-skeleton-meta" />
          <div className="module-skeleton-badge" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [initialWordIndex, setInitialWordIndex] = useState(0);
  const [navToken, setNavToken] = useState(0);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceLang, setSourceLang] = useState('en');
  const [isLoading, setIsLoading] = useState(true);

  const strings = getUIText(sourceLang);
  const rtl = isRtlLanguage(sourceLang);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('de-DE');

    return MODULES.filter((mod) => {
      if (activeCategory !== 'ALL' && mod.category !== activeCategory) {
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
  }, [activeCategory, searchQuery, sourceLang]);

  const activeModule = useMemo(
    () => MODULES.find((m) => m.id === selectedModuleId) || null,
    [selectedModuleId]
  );

  const handleGoHome = () => {
    stopGermanSpeech();
    setSelectedModuleId(null);
    setInitialWordIndex(0);
    setActiveCategory('ALL');
  };

  const handleBackToModules = () => {
    stopGermanSpeech();
    setSelectedModuleId(null);
    setInitialWordIndex(0);
  };

  const handleSelectModule = (moduleId, wordIndex = 0) => {
    stopGermanSpeech();
    setSelectedModuleId(moduleId);
    setInitialWordIndex(wordIndex);
    setNavToken((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onGoHome={handleGoHome}
        showSearch={!activeModule}
        sourceLang={sourceLang}
        onSourceLangChange={setSourceLang}
      />

      {activeModule ? (
        <ModulePage
          key={`${activeModule.id}-${navToken}`}
          module={activeModule}
          words={GERMAN_WORDS[activeModule.id] || []}
          initialWordIndex={initialWordIndex}
          sourceLang={sourceLang}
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
                <p className="hero-subtitle">{strings.heroSubtitle}</p>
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
          </div>

          <main className="modules-section" aria-label="Learning Modules">
            {isLoading ? (
              <div className="modules-grid" aria-label="Loading modules">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : filteredModules.length > 0 ? (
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
            ) : (
              <div className="modules-empty-state">
                <p>No modules matched &ldquo;{searchQuery}&rdquo;.</p>
                <button
                  type="button"
                  className="nav-action-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('ALL');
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
        <span>© 2026 Proble German</span>
        <span>Deutsch Sprechen</span>
      </footer>

      <FloatingVoiceJump
        sourceLang={sourceLang}
        onNavigate={handleSelectModule}
      />
    </div>
  );
}
