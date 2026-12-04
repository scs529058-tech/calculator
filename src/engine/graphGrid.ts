export interface SquareViewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  centerX: number;
  centerY: number;
  xSpan: number;
  ySpan: number;
  pixelsPerUnit: number;
}

export interface GridResolution {
  step: number;
  subStep: number;
  decimals: number;
  isMaxZoom: boolean;
}

export const MIN_GRID_STEP = 0.001; // Smallest grid division: 3 decimal places
export const MIN_SPAN = 0.008; // Minimum zoom viewport width corresponding to 3 decimal places
export const MAX_SPAN = 100000;

/**
 * Calculates isotropic (1:1 aspect ratio) math bounds so that:
 * 1 unit in X === 1 unit in Y in screen pixels!
 */
export function computeSquareViewport(
  centerX: number,
  centerY: number,
  xSpan: number,
  width: number,
  height: number
): SquareViewport {
  const safeWidth = Math.max(width, 10);
  const safeHeight = Math.max(height, 10);
  const aspect = safeHeight / safeWidth;

  const clampedXSpan = Math.max(MIN_SPAN, Math.min(MAX_SPAN, xSpan));
  const ySpan = clampedXSpan * aspect;

  const halfX = clampedXSpan / 2;
  const halfY = ySpan / 2;

  const xMin = centerX - halfX;
  const xMax = centerX + halfX;
  const yMin = centerY - halfY;
  const yMax = centerY + halfY;
  const pixelsPerUnit = safeWidth / clampedXSpan;

  return {
    xMin,
    xMax,
    yMin,
    yMax,
    centerX,
    centerY,
    xSpan: clampedXSpan,
    ySpan,
    pixelsPerUnit,
  };
}

/**
 * Calculates optimal step size for square grid cells.
 * Capped at minimum 0.001 step (3 decimal places).
 */
export function calculateGridResolution(xSpan: number, width: number): GridResolution {
  // Target 70-100 pixels per major grid square on screen
  const targetPx = 80;
  const desiredSquares = Math.max(2, width / targetPx);
  const rawStep = xSpan / desiredSquares;

  if (rawStep <= MIN_GRID_STEP || xSpan <= MIN_SPAN + 1e-5) {
    return {
      step: 0.001,
      subStep: 0.0005,
      decimals: 3,
      isMaxZoom: true,
    };
  }

  const exponent = Math.floor(Math.log10(rawStep));
  const magnitude = Math.pow(10, exponent);
  const normalized = rawStep / magnitude;

  let step: number;
  let subDivisions = 5;

  if (normalized < 1.6) {
    step = 1 * magnitude;
    subDivisions = 5;
  } else if (normalized < 3.8) {
    step = 2 * magnitude;
    subDivisions = 2;
  } else if (normalized < 7.8) {
    step = 5 * magnitude;
    subDivisions = 5;
  } else {
    step = 10 * magnitude;
    subDivisions = 5;
  }

  const isMaxZoom = step <= MIN_GRID_STEP + 1e-7;
  if (isMaxZoom) {
    step = 0.001;
    subDivisions = 2;
  }

  // Clean rounding
  step = Math.round(step * 1e6) / 1e6;

  let decimals = 0;
  if (step < 1) {
    if (step >= 0.1) decimals = 1;
    else if (step >= 0.01) decimals = 2;
    else decimals = 3;
  }

  return {
    step,
    subStep: step / subDivisions,
    decimals: Math.min(3, decimals),
    isMaxZoom,
  };
}

/**
 * Cleanly format tick number with exact decimals, avoiding float drift (e.g. 0.30000000004)
 */
export function formatTickLabel(val: number, decimals: number): string {
  if (Math.abs(val) < 1e-9) return '0';
  const rounded = Math.round(val * 1e6) / 1e6;
  if (Math.abs(rounded) < 1e-9) return '0';
  return rounded.toFixed(decimals);
}

/**
 * Format coordinate to specified decimal places cleanly, preventing -0 and float drift
 */
export function formatPointCoordinate(val: number, decimals: number): string {
  if (!isFinite(val)) return 'NaN';
  const dec = Math.max(0, Math.min(6, decimals));
  const factor = Math.pow(10, dec);
  const rounded = Math.round(val * factor) / factor;
  if (Object.is(rounded, -0) || Math.abs(rounded) < 1e-12) {
    return (0).toFixed(dec);
  }
  return rounded.toFixed(dec);
}

/**
 * Format 2D point (x, y) with specified decimal rounding
 */
export function formatPoint2D(x: number, y: number, decimals: number): string {
  return `(${formatPointCoordinate(x, decimals)}, ${formatPointCoordinate(y, decimals)})`;
}

/**
 * Derives appropriate point viewing precision from graph grid resolution:
 * - When grid step/decimals <= 1 (single decimal viewing e.g. 0.1, 0.2, 0.5 or integer): 1 decimal place
 * - When grid decimals === 2 (2nd decimal viewing e.g. 0.01, 0.02, 0.05): 2 decimal places
 * - When grid decimals >= 3 (3rd decimal viewing e.g. 0.001): 3 decimal places
 */
export function getViewingDecimals(gridDecimals: number): number {
  if (gridDecimals <= 1) return 1;
  if (gridDecimals === 2) return 2;
  return 3;
}

/**
 * Format math coordinate to 3 decimal places cleanly
 */
export function formatCoordinate3Dec(val: number): string {
  return formatPointCoordinate(val, 3);
}

/**
 * Detect vertical asymptotes and severe discontinuities in functions (e.g. tan(x), 1/x, 1/(x-2))
 */
export function isAsymptoteOrJump(
  currentY: number,
  prevY: number,
  currentScreenY: number,
  prevScreenY: number,
  screenHeight: number,
  mathYSpan: number
): boolean {
  if (!isFinite(currentY) || !isFinite(prevY)) return true;
  const screenDelta = Math.abs(currentScreenY - prevScreenY);
  const mathDelta = Math.abs(currentY - prevY);

  if (screenDelta > screenHeight * 0.7) {
    if (currentY * prevY < 0 || mathDelta > mathYSpan * 0.75) {
      return true;
    }
  }
  return false;
}

/**
 * Utility to convert hex color to rgba string with custom alpha
 */
export function hexToRgba(hex: string, alpha: number): string {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map(char => char + char).join('');
  }
  const num = parseInt(c, 16);
  if (isNaN(num)) return `rgba(100, 116, 139, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
