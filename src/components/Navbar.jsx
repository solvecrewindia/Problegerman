import React, { useEffect, useRef, useState } from 'react';
import logoDark from '../Icons/logo-dark.png';
import { SOURCE_LANGUAGES, getUIText } from '../data/translations/index.js';

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="navbar-search-svg"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="11"
        cy="11"
        r="7"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M20 20L16.2 16.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M3.6 9H20.4M3.6 15H20.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12 3C9.7 5.5 8.5 8.6 8.5 12C8.5 15.4 9.7 18.5 12 21C14.3 18.5 15.5 15.4 15.5 12C15.5 8.6 14.3 5.5 12 3Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export default function Navbar({
  searchQuery,
  onSearchChange,
  onGoHome,
  showSearch = true,
  sourceLang = 'en',
  onSourceLangChange,
  savedCount = 0,
  onOpenNotebook,
}) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const mobileInputRef = useRef(null);
  const langMenuRef = useRef(null);

  const activeLang =
    SOURCE_LANGUAGES.find((l) => l.id === sourceLang) || SOURCE_LANGUAGES[0];
  const strings = getUIText(sourceLang);

  useEffect(() => {
    if (!showSearch) {
      setMobileSearchOpen(false);
    }
  }, [showSearch]);

  useEffect(() => {
    if (mobileSearchOpen && mobileInputRef.current) {
      mobileInputRef.current.focus();
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="brand-button"
          onClick={onGoHome}
          aria-label="Proble German Home"
        >
          <img
            src={logoDark}
            alt="Proble"
            className="brand-logo-img"
          />
          <span className="brand-german-label">German</span>
        </button>

        <div className="navbar-right-group">
          {showSearch && (
            <div className="navbar-search-wrap">
              <div className="navbar-search-pill">
                <input
                  type="search"
                  className="navbar-search-input"
                  placeholder={strings.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  aria-label="Search German learning modules"
                />
                <span className="navbar-search-icon">
                  <SearchIcon />
                </span>
              </div>
            </div>
          )}

          {showSearch && (
            <button
              type="button"
              className="mobile-search-trigger"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Open search"
            >
              <SearchIcon />
            </button>
          )}

          {onOpenNotebook && (
            <button
              type="button"
              className="notebook-nav-btn"
              onClick={onOpenNotebook}
              aria-label={`Open My Notebook (${savedCount} saved words)`}
            >
              <span>Notebook</span>
              {savedCount > 0 && (
                <span className="notebook-nav-badge">{savedCount}</span>
              )}
            </button>
          )}

          <div className="lang-dropdown-wrap" ref={langMenuRef}>
            <button
              type="button"
              className="lang-selector-btn"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={langMenuOpen}
              aria-label="Choose source language to learn German from"
            >
              <GlobeIcon />
              <span className="lang-btn-text">{activeLang.shortLabel}</span>
              <span className="lang-btn-caret" aria-hidden="true">
                ▾
              </span>
            </button>

            {langMenuOpen && (
              <div
                className="lang-dropdown-menu"
                role="listbox"
                aria-label="Learn German from language"
              >
                {SOURCE_LANGUAGES.map((lang) => {
                  const isSelected = lang.id === sourceLang;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`lang-dropdown-item ${
                        isSelected ? 'is-selected' : ''
                      }`}
                      onClick={() => {
                        onSourceLangChange?.(lang.id);
                        setLangMenuOpen(false);
                      }}
                    >
                      <span>{lang.label}</span>
                      {isSelected && (
                        <span className="lang-check" aria-hidden="true">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {showSearch && mobileSearchOpen && (
          <div className="mobile-search-overlay" role="search">
            <span className="navbar-search-icon">
              <SearchIcon />
            </span>
            <input
              ref={mobileInputRef}
              type="search"
              className="mobile-search-input"
              placeholder={strings.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search German learning modules"
            />
            <button
              type="button"
              className="mobile-search-close"
              onClick={() => setMobileSearchOpen(false)}
              aria-label="Close search"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
