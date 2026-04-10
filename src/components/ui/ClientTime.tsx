'use client';

import { useState, useEffect } from 'react';

/**
 * Renders a time string only on the client to avoid hydration mismatch
 * caused by timezone-dependent date formatting (server UTC vs client local).
 */
export default function ClientTime({ iso, formatter }: { iso: string; formatter: (iso: string) => string }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    setText(formatter(iso));
  }, [iso, formatter]);

  // During SSR and initial hydration render nothing (or a skeleton)
  if (text === null) {
    return <span className="inline-block min-w-[48px]" />;
  }

  return <>{text}</>;
}
