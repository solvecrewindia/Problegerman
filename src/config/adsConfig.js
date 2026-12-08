/**
 * Google AdSense configuration.
 *
 * Replace the values below (or set VITE_ADSENSE_CLIENT, VITE_ADSENSE_SLOT_HOME,
 * and VITE_ADSENSE_SLOT_FOOTER in your .env / Vercel environment variables)
 * once your Google AdSense account is approved.
 */
export const ADS_CONFIG = {
  // Example: 'ca-pub-1234567890123456'
  client: import.meta.env.VITE_ADSENSE_CLIENT || '',

  // Ad unit slot ID from your Google AdSense dashboard (placed after 4 rows of modules)
  homeFeedSlot: import.meta.env.VITE_ADSENSE_SLOT_HOME || '',
};

export function isAdConfigured(slot) {
  return Boolean(
    ADS_CONFIG.client &&
      ADS_CONFIG.client.startsWith('ca-pub-') &&
      slot &&
      slot.trim().length > 0
  );
}
