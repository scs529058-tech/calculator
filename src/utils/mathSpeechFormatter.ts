/**
 * Utility to convert spoken mathematics transcripts from Web Speech API
 * into standard clean mathematical symbols and LaTeX expressions.
 */
export function formatSpokenMathTranscript(raw: string): string {
  if (!raw) return '';
  let text = raw.trim();

  // Common spoken mathematical phrase substitutions
  const replacements: [RegExp, string][] = [
    // Powers and exponents
    [/\b(?:squared|to the power of 2)\b/gi, '^2'],
    [/\b(?:cubed|to the power of 3)\b/gi, '^3'],
    [/\bto the power of ([a-zA-Z0-9]+)\b/gi, '^{$1}'],
    [/\braised to the ([a-zA-Z0-9]+)\b/gi, '^{$1}'],

    // Roots
    [/\bsquare root of ([a-zA-Z0-9+*-]+)\b/gi, '\\sqrt{$1}'],
    [/\bcube root of ([a-zA-Z0-9+*-]+)\b/gi, '\\sqrt[3]{$1}'],
    [/\bsquare root\b/gi, '\\sqrt{}'],

    // Calculus: Integrals
    [/\bdefinite integral from ([a-zA-Z0-9-]+) to ([a-zA-Z0-9-]+) of (.+?)(?:dx|with respect to x|$)/gi, '\\int_{$1}^{$2} $3\\, dx'],
    [/\bintegral from ([a-zA-Z0-9-]+) to ([a-zA-Z0-9-]+) of (.+?)(?:dx|with respect to x|$)/gi, '\\int_{$1}^{$2} $3\\, dx'],
    [/\bintegral of (.+?)(?:dx|with respect to x)\b/gi, '\\int $1\\, dx'],

    // Derivatives
    [/\b(?:derivative of|differentiate) (.+?) with respect to ([a-zA-Z])\b/gi, '\\frac{d}{d$2}($1)'],
    [/\bpartial derivative of (.+?) with respect to ([a-zA-Z])\b/gi, '\\frac{\\partial}{\\partial $2}($1)'],
    [/\bderivative of (.+?)\b/gi, '\\frac{d}{dx}($1)'],

    // Limits
    [/\blimit as ([a-zA-Z]) approaches ([a-zA-Z0-9-]+) of (.+?)\b/gi, '\\lim_{$1 \\to $2} $3'],
    [/\blimit as ([a-zA-Z]) approaches infinity\b/gi, '\\lim_{$1 \\to \\infty}'],

    // Fractions
    [/\bfraction ([a-zA-Z0-9+*-]+) over ([a-zA-Z0-9+*-]+)\b/gi, '\\frac{$1}{$2}'],
    [/\b([a-zA-Z0-9+*-]+) divided by ([a-zA-Z0-9+*-]+)\b/gi, '\\frac{$1}{$2}'],

    // Greek letters & constants
    [/\bpi\b/gi, '\\pi'],
    [/\btheta\b/gi, '\\theta'],
    [/\balpha\b/gi, '\\alpha'],
    [/\bbeta\b/gi, '\\beta'],
    [/\bgamma\b/gi, '\\gamma'],
    [/\bdelta\b/gi, '\\delta'],
    [/\blambda\b/gi, '\\lambda'],
    [/\bsigma\b/gi, '\\sigma'],
    [/\bomega\b/gi, '\\omega'],
    [/\binfinity\b/gi, '\\infty'],

    // Operators & Symbols
    [/\bplus or minus\b/gi, '\\pm'],
    [/\bminus or plus\b/gi, '\\mp'],
    [/\btimes\b/gi, '\\cdot'],
    [/\bmultiplied by\b/gi, '\\cdot'],
    [/\bgreater than or equal to\b/gi, '\\geq'],
    [/\bless than or equal to\b/gi, '\\leq'],
    [/\bnot equal to\b/gi, '\\neq'],
    [/\bapproximately equal to\b/gi, '\\approx'],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  return text;
}
