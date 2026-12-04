import React, { useState, useCallback } from 'react';
import { Copy, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export interface CopyLatexButtonProps {
  latex: string;
  fallbackText?: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'default' | 'subtle' | 'pill' | 'compact' | 'ghost';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  title?: string;
  onCopy?: (copiedText: string) => void;
}

export function cleanLatexString(raw: string, fallback?: string): string {
  if (!raw && !fallback) return '';
  let str = (raw || fallback || '').trim();
  
  // Remove wrapping $$ ... $$ or $ ... $ if present
  if (str.startsWith('$$') && str.endsWith('$$') && str.length >= 4) {
    str = str.slice(2, -2).trim();
  } else if (str.startsWith('$') && str.endsWith('$') && str.length >= 2) {
    str = str.slice(1, -1).trim();
  }
  
  return str;
}

export const CopyLatexButton: React.FC<CopyLatexButtonProps> = ({
  latex,
  fallbackText,
  label = 'Copy LaTeX',
  copiedLabel = 'Copied LaTeX!',
  variant = 'default',
  size = 'sm',
  className = '',
  title = 'Copy LaTeX equation to clipboard',
  onCopy,
}) => {
  const { isLight } = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const textToCopy = cleanLatexString(latex, fallbackText);
      if (!textToCopy) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).catch(() => {
          // Fallback if clipboard API blocked
          const textarea = document.createElement('textarea');
          textarea.value = textToCopy;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          try {
            document.execCommand('copy');
          } catch {
            // ignore
          }
          document.body.removeChild(textarea);
        });
      }

      // Optional vibration
      if (typeof window !== 'undefined' && 'navigator' in window && navigator.vibrate) {
        try {
          navigator.vibrate(8);
        } catch {
          // ignore
        }
      }

      setCopied(true);
      if (onCopy) onCopy(textToCopy);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    },
    [latex, fallbackText, onCopy]
  );

  // Styling configurations
  let sizeClasses = 'text-xs px-2.5 py-1 gap-1.5';
  let iconSize = 'h-3.5 w-3.5';
  if (size === 'xs') {
    sizeClasses = 'text-[11px] px-2 py-0.5 gap-1';
    iconSize = 'h-3 w-3';
  } else if (size === 'md') {
    sizeClasses = 'text-sm px-3 py-1.5 gap-2';
    iconSize = 'h-4 w-4';
  }

  let variantClasses = '';
  if (copied) {
    variantClasses = isLight
      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400/30 font-semibold'
      : 'border border-emerald-500/60 bg-emerald-950/60 text-emerald-300 ring-1 ring-emerald-500/30';
  } else {
    switch (variant) {
      case 'pill':
        variantClasses = isLight
          ? 'rounded-full border border-slate-300 bg-slate-100 text-slate-700 hover:border-blue-500 hover:bg-slate-200 hover:text-slate-900 shadow-2xs'
          : 'rounded-full border border-slate-700/80 bg-slate-800/80 text-slate-300 hover:border-indigo-500/60 hover:bg-slate-750 hover:text-white';
        break;
      case 'subtle':
        variantClasses = isLight
          ? 'rounded-lg border border-slate-200 bg-slate-100 text-slate-600 hover:border-slate-300 hover:bg-slate-200 hover:text-slate-900'
          : 'rounded-lg border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:bg-slate-800 hover:text-slate-200';
        break;
      case 'ghost':
        variantClasses = isLight
          ? 'rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200'
          : 'rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent hover:border-slate-700/50';
        break;
      case 'compact':
        variantClasses = isLight
          ? 'rounded-md border border-slate-300 bg-slate-100 text-slate-700 hover:border-blue-400 hover:bg-slate-200 hover:text-slate-900'
          : 'rounded-md border border-slate-700/70 bg-slate-800/90 text-slate-300 hover:border-indigo-500 hover:text-white';
        break;
      case 'default':
      default:
        variantClasses = isLight
          ? 'rounded-lg border border-slate-300 bg-slate-100 text-slate-700 hover:border-blue-400 hover:bg-slate-200 hover:text-slate-900 shadow-xs'
          : 'rounded-lg border border-slate-700/70 bg-slate-800/90 text-slate-200 hover:border-indigo-500 hover:bg-slate-800 hover:text-white shadow-xs';
        break;
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={title}
      aria-label={label}
      className={`inline-flex items-center justify-center font-medium transition cursor-pointer select-none whitespace-nowrap active:scale-95 ${sizeClasses} ${variantClasses} ${className}`}
    >
      {copied ? (
        <Check className={`${iconSize} ${isLight ? 'text-emerald-700' : 'text-emerald-400'} shrink-0`} />
      ) : (
        <Copy className={`${iconSize} ${isLight ? 'text-slate-600 group-hover:text-slate-900' : 'text-slate-400 group-hover:text-slate-200'} shrink-0`} />
      )}
      <span className={copied ? (isLight ? 'text-emerald-800 font-semibold' : 'text-emerald-300 font-semibold') : ''}>
        {copied ? copiedLabel : label}
      </span>
    </button>
  );
};
