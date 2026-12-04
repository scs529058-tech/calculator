import React, { useMemo } from 'react';
import katex from 'katex';

interface MathViewProps {
  math: string;
  displayMode?: boolean;
  className?: string;
  fallback?: string;
}

export const MathView: React.FC<MathViewProps> = ({
  math,
  displayMode = false,
  className = '',
  fallback,
}) => {
  const html = useMemo(() => {
    if (!math) return '';
    try {
      // Clean up common math formats
      let cleaned = math.trim();
      // If wrapped in $$ or $, strip for katex.renderToString
      if (cleaned.startsWith('$$') && cleaned.endsWith('$$')) {
        cleaned = cleaned.slice(2, -2).trim();
      } else if (cleaned.startsWith('$') && cleaned.endsWith('$')) {
        cleaned = cleaned.slice(1, -1).trim();
      }

      return katex.renderToString(cleaned, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch (e) {
      console.warn('KaTeX render error for:', math, e);
      return '';
    }
  }, [math, displayMode]);

  if (!html) {
    return <span className={`font-mono text-sm ${className}`}>{fallback || math}</span>;
  }

  return (
    <span
      className={`inline-block select-text ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
