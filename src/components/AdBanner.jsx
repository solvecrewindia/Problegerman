import React, { useEffect, useRef } from 'react';
import { ADS_CONFIG, isAdConfigured } from '../config/adsConfig.js';

let adsenseScriptPromise = null;

function ensureAdsenseScript(client) {
  if (typeof document === 'undefined' || !client) return Promise.resolve();

  if (adsenseScriptPromise) return adsenseScriptPromise;

  const existing = document.querySelector(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  );
  if (existing) {
    adsenseScriptPromise = Promise.resolve();
    return adsenseScriptPromise;
  }

  adsenseScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      client
    )}`;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });

  return adsenseScriptPromise;
}

export default function AdBanner({
  slot,
  format = 'auto',
  className = '',
  label = 'Advertisement',
}) {
  const adRef = useRef(null);
  const pushedRef = useRef(false);
  const configured = isAdConfigured(slot);

  useEffect(() => {
    if (!configured) return;

    let cancelled = false;

    ensureAdsenseScript(ADS_CONFIG.client).then(() => {
      if (cancelled || pushedRef.current || !adRef.current) return;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      } catch {
        // Ignore adblock / duplicate push errors
      }
    });

    return () => {
      cancelled = true;
    };
  }, [configured, slot]);

  // Avoid showing empty ad placeholder boxes before AdSense approval
  if (!configured) {
    return null;
  }

  return (
    <aside
      className={`ad-banner-wrap ${className}`.trim()}
      aria-label={label}
    >
      <span className="ad-banner-label">{label}</span>
      <div className="ad-banner-slot">
        <ins
          ref={adRef}
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={ADS_CONFIG.client}
          data-ad-slot={slot}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
