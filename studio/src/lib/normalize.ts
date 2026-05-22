/**
 * Normalizes a scraped follower count string into a raw integer.
 * Handles patterns like "1.5M", "25K", "10,000", "950"
 */
export function normalizeFollowers(countStr?: string): number {
  if (!countStr) return 0;
  
  let multiplier = 1;
  const normalizedLower = countStr.toLowerCase();
  
  // Clean string of commas, spaces, and the word "followers/subscribers"
  let numPart = countStr.replace(/,/g, '').replace(/\s+/g, '').replace(/followers?|subscribers?/gi, '');
  
  if (normalizedLower.includes('k')) {
    multiplier = 1000;
    numPart = numPart.replace(/k/gi, '');
  } else if (normalizedLower.includes('m')) {
    multiplier = 1000000;
    numPart = numPart.replace(/m/gi, '');
  }
  
  const parsed = parseFloat(numPart) * multiplier;
  return isNaN(parsed) ? 0 : Math.round(parsed);
}

/**
 * Standardizes platform strings from raw URLs or mixed text.
 */
export function normalizePlatform(rawPlatform?: string, url?: string): string {
  const detectString = `${rawPlatform || ''} ${url || ''}`.toLowerCase();
  
  if (detectString.includes('instagram') || detectString.includes('picuki')) {
    return 'Instagram';
  } else if (detectString.includes('tiktok')) {
    return 'TikTok';
  } else if (detectString.includes('youtube')) {
    return 'YouTube';
  }
  
  // Fallback
  return rawPlatform ? rawPlatform.trim() : 'Unknown';
}

/**
 * Standardizes a Handle to exclude '@' and ensure correct format.
 */
export function normalizeHandle(handle?: string, url?: string): string {
  if (handle) {
    let clean = handle.replace(/^@/, '').trim();
    if (clean) return clean;
  }
  
  // Extract from URL if handle unprovided or malformed
  if (url) {
    const parts = url.split('/').filter(Boolean);
    const lastPart = parts[parts.length - 1] || '';
    return lastPart.replace(/^@/, '').split('?')[0]; // Strip query params
  }
  
  return 'unknown_handle';
}
