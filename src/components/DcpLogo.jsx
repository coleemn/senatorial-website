import React from 'react';

/**
 * Official DCP / SKIZA WAKENYA logo extracted directly from the
 * Murang'a Transformation Manifesto PDF (453 x 220 px transparent PNG).
 *
 * - `variant="light"` (Navbar): renders directly on white background.
 * - `variant="dark"` (Footer): sits inside a subtle white badge so the
 *   official green/brown colors remain faithful and legible on dark navy.
 */
export default function DcpLogo({ variant = 'light', compact = false }) {
  const isLight = variant === 'light';

  return (
    <span
      className={`dcp-logo ${isLight ? 'dcp-logo--light' : 'dcp-logo--dark'} ${
        compact ? 'dcp-logo--compact' : ''
      }`}
    >
      <img
        src="/images/dcp-logo.png"
        alt="DCP — Skiza Wakenya logo"
        width={453}
        height={220}
        loading="lazy"
        decoding="async"
        className="dcp-logo__img"
      />
    </span>
  );
}
