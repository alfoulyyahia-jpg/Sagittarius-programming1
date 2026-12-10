import React from 'react';

/**
 * SAGITTARIUS wordmark.
 *
 * The official brand wordmark image, never stretched: only its width is set and
 * the height follows the original aspect ratio. The wrapper is locked to LTR and
 * excluded from machine translation, so the mark never flips or breaks when the
 * interface language changes.
 */
export default function Logo({ className = '', style, alt = 'SAGITTARIUS' }) {
  return (
    <img
      src="/assets/sagittarius-wordmark.png"
      alt={alt}
      dir="ltr"
      translate="no"
      className={`notranslate codeegy-logo block select-none ${className}`}
      style={{ height: 'auto', objectFit: 'contain', direction: 'ltr', ...style }}
    />
  );
}