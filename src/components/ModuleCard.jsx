import React from 'react';
import { getModuleTitle, isRtlLanguage } from '../data/translations/index.js';

export default function ModuleCard({ module, sourceLang = 'en', onSelect }) {
  const displayTitle = getModuleTitle(module, sourceLang);
  const rtl = isRtlLanguage(sourceLang);

  return (
    <button
      type="button"
      className="module-card"
      onClick={() => onSelect(module.id)}
    >
      <div className="module-card-banner" aria-hidden="true">
        <div className="module-card-banner-inner">
          <div className="module-card-dots" />
        </div>
      </div>

      <div className="module-card-body">
        <h3 className="module-card-title" dir={rtl ? 'rtl' : 'ltr'}>
          {displayTitle}
        </h3>
        <div className="module-card-footer">
          <span className="module-card-subtitle">{module.germanTitle}</span>
        </div>
      </div>
    </button>
  );
}
