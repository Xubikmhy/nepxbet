'use client';

import { useState, useEffect } from 'react';

/**
 * Renders a date string only on the client to avoid hydration mismatch
 * caused by locale-dependent date formatting (server UTC vs client local).
 */
export default function FormattedDate({
  iso,
  formatter,
}: {
  iso: string;
  formatter: (iso: string) => string;
}) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    setText(formatter(iso));
  }, [iso, formatter]);

  // During SSR and initial hydration render a placeholder
  if (text === null) {
    return <span className="inline-block min-w-[60px]" />;
  }

  return <>{text}</>;
}
