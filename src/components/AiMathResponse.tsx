import React, { useMemo } from 'react';
import katex from 'katex';
import { useTheme } from '../context/ThemeContext';

interface AiMathResponseProps {
  content: string;
  className?: string;
}

export const AiMathResponse: React.FC<AiMathResponseProps> = ({ content, className = '' }) => {
  const { isLight } = useTheme();

  // Parse markdown-like text with KaTeX formulas ($...$ for inline, $$...$$ for block)
  const renderedElements = useMemo(() => {
    if (!content) return null;

    // First, normalize double line breaks for paragraph separation
    const paragraphs = content.split(/\n\n+/);

    return paragraphs.map((para, pIdx) => {
      const trimmedPara = para.trim();
      if (!trimmedPara) return null;

      // Check for markdown headers
      if (trimmedPara.startsWith('### ')) {
        return (
          <h4
            key={`h3-${pIdx}`}
            className={`text-[13.5px] font-semibold tracking-tight mt-4 mb-1.5 flex items-center gap-1.5 ${
              isLight ? 'text-slate-900' : 'text-slate-100'
            }`}
          >
            {renderInlineMathAndText(trimmedPara.replace('### ', ''), isLight)}
          </h4>
        );
      }
      if (trimmedPara.startsWith('## ')) {
        return (
          <h3
            key={`h2-${pIdx}`}
            className={`text-[15px] font-semibold tracking-tight mt-5 mb-2 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            {renderInlineMathAndText(trimmedPara.replace('## ', ''), isLight)}
          </h3>
        );
      }
      if (trimmedPara.startsWith('# ')) {
        return (
          <h2
            key={`h1-${pIdx}`}
            className={`text-[17px] font-bold tracking-tight mt-6 mb-2.5 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            {renderInlineMathAndText(trimmedPara.replace('# ', ''), isLight)}
          </h2>
        );
      }

      // Check for bullet lists
      if (trimmedPara.includes('\n- ') || trimmedPara.startsWith('- ') || trimmedPara.startsWith('* ')) {
        const lines = trimmedPara.split('\n');
        return (
          <ul
            key={`ul-${pIdx}`}
            className={`my-2.5 space-y-1.5 pl-5 list-disc ${
              isLight ? 'marker:text-slate-400 text-slate-700' : 'marker:text-slate-500 text-slate-200'
            }`}
          >
            {lines.map((line, lIdx) => {
              const cleanLine = line.replace(/^[-*]\s+/, '').trim();
              if (!cleanLine) return null;
              return (
                <li key={`li-${pIdx}-${lIdx}`} className="text-[14px] sm:text-[14.5px] leading-[1.7]">
                  {renderInlineMathAndText(cleanLine, isLight)}
                </li>
              );
            })}
          </ul>
        );
      }

      // Check for numbered lists
      if (/^\d+\.\s+/.test(trimmedPara)) {
        const lines = trimmedPara.split('\n');
        return (
          <ol
            key={`ol-${pIdx}`}
            className={`my-2.5 space-y-1.5 pl-5 list-decimal ${
              isLight ? 'marker:text-slate-500 font-normal text-slate-700' : 'marker:text-slate-400 font-normal text-slate-200'
            }`}
          >
            {lines.map((line, lIdx) => {
              const cleanLine = line.replace(/^\d+\.\s+/, '').trim();
              if (!cleanLine) return null;
              return (
                <li key={`oli-${pIdx}-${lIdx}`} className="text-[14px] sm:text-[14.5px] leading-[1.7]">
                  {renderInlineMathAndText(cleanLine, isLight)}
                </li>
              );
            })}
          </ol>
        );
      }

      // Regular paragraph block containing text and formulas
      return (
        <div
          key={`p-${pIdx}`}
          className={`text-[14px] sm:text-[14.5px] leading-[1.7] my-2 font-normal ${
            isLight ? 'text-slate-700' : 'text-slate-200'
          }`}
        >
          {renderInlineMathAndText(trimmedPara, isLight)}
        </div>
      );
    });
  }, [content, isLight]);

  return (
    <div
      className={`space-y-1 select-text leading-relaxed font-sans ${
        isLight ? 'text-slate-800' : 'text-slate-200'
      } ${className}`}
    >
      {renderedElements}
    </div>
  );
};

// Helper to render mixed text, bold (**bold**), code (`code`), inline ($...$) and block ($$...$$) math
function renderInlineMathAndText(text: string, isLight = false): React.ReactNode[] {
  // Regex to match block math $$...$$, inline math $...$, or bold **...**
  const regex = /(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$|\*\*[^*]+?\*\*|`[^`]+?`)/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;

    // Block math $$...$$
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      const math = part.slice(2, -2).trim();
      try {
        const html = katex.renderToString(math, {
          displayMode: true,
          throwOnError: false,
        });
        return (
          <div
            key={index}
            className={`my-3 overflow-x-auto py-3 text-center rounded-xl border px-4 shadow-2xs transition-colors ${
              isLight
                ? 'bg-slate-50/80 border-slate-200/80 text-slate-900'
                : 'bg-slate-900/60 border-slate-800/80 text-slate-100'
            }`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return (
          <code
            key={index}
            className={`block my-2 text-center font-mono text-sm ${
              isLight ? 'text-slate-800' : 'text-cyan-300'
            }`}
          >
            {math}
          </code>
        );
      }
    }

    // Inline math $...$
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const math = part.slice(1, -1).trim();
      try {
        const html = katex.renderToString(math, {
          displayMode: false,
          throwOnError: false,
        });
        return (
          <span
            key={index}
            className={`mx-0.5 inline-block ${
              isLight ? 'text-slate-900' : 'text-slate-100'
            }`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return (
          <span
            key={index}
            className={`font-mono text-xs px-1 py-0.5 rounded ${
              isLight ? 'bg-slate-100 text-slate-800' : 'bg-slate-800 text-cyan-300'
            }`}
          >
            {math}
          </span>
        );
      }
    }

    // Bold **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      return (
        <strong
          key={index}
          className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}
        >
          {inner}
        </strong>
      );
    }

    // Inline code `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const inner = part.slice(1, -1);
      return (
        <code
          key={index}
          className={`px-1.5 py-0.5 rounded-md font-mono text-[12px] ${
            isLight
              ? 'bg-slate-100 text-slate-800 border border-slate-200/80'
              : 'bg-slate-800/80 text-slate-200 border border-slate-700/60'
          }`}
        >
          {inner}
        </code>
      );
    }

    // Regular plain text
    return <span key={index}>{part}</span>;
  });
}
