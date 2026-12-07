import type {NumberNotation} from '../types/currency';

const OPERATORS = new Set(['+', '-', '*', '/']);

export function normalizeExpressionInput(raw: string): string {
  return raw.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
}

export function formatExpressionDisplay(expr: string): string {
  return expr
    .replace(/\*/g, ' × ')
    .replace(/\//g, ' ÷ ')
    .replace(/\+/g, ' + ')
    .replace(/(?!^)-/g, ' − ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function appendCalculatorToken(current: string, token: string): string {
  const normalizedToken = normalizeExpressionInput(token);

  if (normalizedToken === 'C') {
    return '0';
  }

  if (OPERATORS.has(normalizedToken)) {
    if (!current || current === '0') {
      return normalizedToken === '-' ? '-' : `0${normalizedToken}`;
    }
    const lastChar = current.slice(-1);
    if (OPERATORS.has(lastChar)) {
      if (current.length === 1 && lastChar === '-') {
        return '0';
      }
      return current.slice(0, -1) + normalizedToken;
    }
    if (lastChar === '.') {
      return `${current.slice(0, -1)}${normalizedToken}`;
    }
    return current + normalizedToken;
  }

  if (normalizedToken === '.') {
    const segments = current.split(/[+\-*/]/);
    const activeSegment = segments[segments.length - 1] ?? '';
    if (activeSegment.includes('.')) {
      return current;
    }
    if (activeSegment === '') {
      return current + '0.';
    }
    return current + '.';
  }

  if (normalizedToken === '00') {
    if (current === '0' || current === '') {
      return '0';
    }
    const lastChar = current.slice(-1);
    if (OPERATORS.has(lastChar)) {
      return current + '0';
    }
    if (current.length >= 16) return current;
    return current + '00';
  }

  if (/^\d$/.test(normalizedToken)) {
    if (current === '0') {
      return normalizedToken;
    }
    const segments = current.split(/[+\-*/]/);
    const activeSegment = segments[segments.length - 1] ?? '';
    if (activeSegment === '0' && normalizedToken === '0') {
      return current;
    }
    if (activeSegment === '0' && normalizedToken !== '0') {
      return current.slice(0, -1) + normalizedToken;
    }
    if (current.length >= 18) return current;
    return current + normalizedToken;
  }

  return current;
}

export function backspaceExpression(current: string): string {
  if (!current || current.length <= 1) {
    return '0';
  }
  const next = current.slice(0, -1);
  return next === '-' || next === '' ? '0' : next;
}

export function evaluateExpression(expr: string): number | null {
  const cleaned = normalizeExpressionInput(expr).replace(/\s+/g, '');
  if (!cleaned) return 0;

  // Trim trailing incomplete operator or decimal dot so live conversion stays responsive
  let safeExpr = cleaned;
  while (safeExpr.length > 0 && (OPERATORS.has(safeExpr.slice(-1)) || safeExpr.slice(-1) === '.')) {
    safeExpr = safeExpr.slice(0, -1);
  }
  if (!safeExpr) return 0;

  // Tokenize numbers and binary operators
  const tokens: Array<number | string> = [];
  let i = 0;
  while (i < safeExpr.length) {
    const ch = safeExpr[i];
    const isUnaryMinus =
      ch === '-' && (i === 0 || OPERATORS.has(safeExpr[i - 1]));

    if (isUnaryMinus || /\d|\./.test(ch)) {
      let numStr = ch;
      i += 1;
      while (i < safeExpr.length && /\d|\./.test(safeExpr[i])) {
        numStr += safeExpr[i];
        i += 1;
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) return null;
      tokens.push(parsed);
    } else if (OPERATORS.has(ch)) {
      tokens.push(ch);
      i += 1;
    } else {
      return null;
    }
  }

  if (tokens.length === 0) return 0;

  // First pass: * and /
  const highPrec: Array<number | string> = [];
  let idx = 0;
  while (idx < tokens.length) {
    const token = tokens[idx];
    if (token === '*' || token === '/') {
      const left = highPrec.pop();
      const right = tokens[idx + 1];
      if (typeof left !== 'number' || typeof right !== 'number') return null;
      if (token === '/' && right === 0) return null;
      highPrec.push(token === '*' ? left * right : left / right);
      idx += 2;
    } else {
      highPrec.push(token);
      idx += 1;
    }
  }

  // Second pass: + and -
  let result = highPrec[0];
  if (typeof result !== 'number') return null;

  idx = 1;
  while (idx < highPrec.length) {
    const op = highPrec[idx];
    const right = highPrec[idx + 1];
    if (typeof right !== 'number') return null;
    if (op === '+') result += right;
    else if (op === '-') result -= right;
    else return null;
    idx += 2;
  }

  if (!Number.isFinite(result)) return null;
  return Math.round(result * 1e8) / 1e8;
}

export function formatNumberVE(
  value: number,
  decimals = 2,
  notation: NumberNotation = 'us',
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toFixed(decimals);
  const [intPart, fracPart] = fixed.split('.');
  const thousandsSep = notation === 'us' ? ',' : '.';
  const decimalSep = notation === 'us' ? '.' : ',';
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSep);
  return decimals > 0 && fracPart !== undefined
    ? `${formattedInt}${decimalSep}${fracPart}`
    : formattedInt;
}

export function formatInputWithCommas(
  raw: string,
  notation: NumberNotation = 'us',
): string {
  const thousandsChar = notation === 'us' ? ',' : '.';
  const decimalChar = notation === 'us' ? '.' : ',';
  const stripThousandsRegex = notation === 'us' ? /,/g : /\./g;
  const allowedRegex = notation === 'us' ? /[^0-9.]/g : /[^0-9,]/g;

  const cleaned = raw.replace(stripThousandsRegex, '').replace(allowedRegex, '');
  if (!cleaned) return '';

  const decIndex = cleaned.indexOf(decimalChar);
  if (decIndex === -1) {
    const intPart = cleaned.slice(0, 12).replace(/^0+(?=\d)/, '');
    return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsChar);
  }

  const rawInt = cleaned.slice(0, decIndex).slice(0, 12).replace(/^0+(?=\d)/, '') || '0';
  const stripDecRegex = notation === 'us' ? /\./g : /,/g;
  const rawFrac = cleaned.slice(decIndex + 1).replace(stripDecRegex, '').slice(0, 4);
  const formattedInt = rawInt.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsChar);
  return `${formattedInt}${decimalChar}${rawFrac}`;
}

export function parseInputByNotation(input: string, notation: NumberNotation): number {
  if (!input) return 0;
  const normalized =
    notation === 'us'
      ? input.replace(/,/g, '')
      : input.replace(/\./g, '').replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatEditableNumber(
  value: number,
  notation: NumberNotation = 'us',
): string {
  const rounded = Math.round(value * 100) / 100;
  let plain = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  if (notation === 've') {
    plain = plain.replace('.', ',');
  }
  return formatInputWithCommas(plain, notation);
}
