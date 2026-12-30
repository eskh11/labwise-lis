import type React from 'react';

// Physical key-code (KeyboardEvent.code) <-> Windows 101/102 Arabic & English QWERTY mapper.
// Using e.code guarantees 100% layout-independent accuracy (e.g. KeyB always produces 'b' in EN
// and 'لا' in AR, regardless of the OS keyboard layout).

const CODE_TO_EN: Record<string, [string, string]> = {
  Backquote: ['`', '~'],
  KeyQ: ['q', 'Q'],
  KeyW: ['w', 'W'],
  KeyE: ['e', 'E'],
  KeyR: ['r', 'R'],
  KeyT: ['t', 'T'],
  KeyY: ['y', 'Y'],
  KeyU: ['u', 'U'],
  KeyI: ['i', 'I'],
  KeyO: ['o', 'O'],
  KeyP: ['p', 'P'],
  BracketLeft: ['[', '{'],
  BracketRight: [']', '}'],
  KeyA: ['a', 'A'],
  KeyS: ['s', 'S'],
  KeyD: ['d', 'D'],
  KeyF: ['f', 'F'],
  KeyG: ['g', 'G'],
  KeyH: ['h', 'H'],
  KeyJ: ['j', 'J'],
  KeyK: ['k', 'K'],
  KeyL: ['l', 'L'],
  Semicolon: [';', ':'],
  Quote: ["'", '"'],
  KeyZ: ['z', 'Z'],
  KeyX: ['x', 'X'],
  KeyC: ['c', 'C'],
  KeyV: ['v', 'V'],
  KeyB: ['b', 'B'],
  KeyN: ['n', 'N'],
  KeyM: ['m', 'M'],
  Comma: [',', '<'],
  Period: ['.', '>'],
  Slash: ['/', '?'],
};

const CODE_TO_AR: Record<string, [string, string]> = {
  Backquote: ['ذ', 'ّ'],
  KeyQ: ['ض', 'َ'],
  KeyW: ['ص', 'ً'],
  KeyE: ['ث', 'ُ'],
  KeyR: ['ق', 'ٌ'],
  KeyT: ['ف', 'لإ'],
  KeyY: ['غ', 'إ'],
  KeyU: ['ع', '‘'],
  KeyI: ['ه', '÷'],
  KeyO: ['خ', '×'],
  KeyP: ['ح', '؛'],
  BracketLeft: ['ج', '<'],
  BracketRight: ['د', '>'],
  KeyA: ['ش', 'ِ'],
  KeyS: ['س', 'ٍ'],
  KeyD: ['ي', ']'],
  KeyF: ['ب', '['],
  KeyG: ['ل', 'لأ'],
  KeyH: ['ا', 'أ'],
  KeyJ: ['ت', 'ـ'],
  KeyK: ['ن', '،'],
  KeyL: ['م', '/'],
  Semicolon: ['ك', ':'],
  Quote: ['ط', '"'],
  KeyZ: ['ئ', '~'],
  KeyX: ['ء', 'ْ'],
  KeyC: ['ؤ', '}'],
  KeyV: ['ر', '{'],
  KeyB: ['لا', 'لآ'],
  KeyN: ['ى', 'آ'],
  KeyM: ['ة', "'"],
  Comma: ['و', ','],
  Period: ['ز', '.'],
  Slash: ['ظ', '؟'],
};

const EN_TO_AR_MAP: Record<string, string> = {
  '`': 'ذ',
  q: 'ض',
  w: 'ص',
  e: 'ث',
  r: 'ق',
  t: 'ف',
  y: 'غ',
  u: 'ع',
  i: 'ه',
  o: 'خ',
  p: 'ح',
  '[': 'ج',
  ']': 'د',
  a: 'ش',
  s: 'س',
  d: 'ي',
  f: 'ب',
  g: 'ل',
  h: 'ا',
  j: 'ت',
  k: 'ن',
  l: 'م',
  ';': 'ك',
  "'": 'ط',
  z: 'ئ',
  x: 'ء',
  c: 'ؤ',
  v: 'ر',
  b: 'لا',
  n: 'ى',
  m: 'ة',
  ',': 'و',
  '.': 'ز',
  '/': 'ظ',
  H: 'أ',
  Y: 'إ',
  N: 'آ',
  G: 'لأ',
  T: 'لإ',
  B: 'لآ',
  Q: 'َ',
  W: 'ً',
  E: 'ُ',
  R: 'ٌ',
  A: 'ِ',
  S: 'ٍ',
  X: 'ْ',
  Z: '~',
  '~': 'ّ',
};

const AR_TO_EN_MAP: Record<string, string> = {
  ذ: '`',
  ض: 'q',
  ص: 'w',
  ث: 'e',
  ق: 'r',
  ف: 't',
  غ: 'y',
  ع: 'u',
  ه: 'i',
  خ: 'o',
  ح: 'p',
  ج: '[',
  د: ']',
  ش: 'a',
  س: 's',
  ي: 'd',
  ب: 'f',
  ل: 'g',
  ا: 'h',
  ت: 'j',
  ن: 'k',
  م: 'l',
  ك: ';',
  ط: "'",
  ئ: 'z',
  ء: 'x',
  ؤ: 'c',
  ر: 'v',
  ى: 'n',
  ة: 'm',
  و: ',',
  ز: '.',
  ظ: '/',
  أ: 'h',
  إ: 'y',
  آ: 'n',
};

const AR_LIGATURE_TO_EN: Array<[string, string]> = [
  ['لأ', 'G'],
  ['لإ', 'T'],
  ['لآ', 'B'],
  ['لا', 'b'],
];

function applyReplacementAtCursor(
  el: HTMLInputElement | HTMLTextAreaElement,
  inserted: string,
  setValue: (next: string) => void
) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const next = el.value.slice(0, start) + inserted + el.value.slice(end);
  setValue(next);
  const caret = start + inserted.length;
  if (typeof window !== 'undefined') {
    window.requestAnimationFrame(() => {
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        // ignore selection errors on unsupported input types
      }
    });
  }
}

const KEYCODE_TO_CODE: Record<number, string> = {
  192: 'Backquote',
  219: 'BracketLeft',
  221: 'BracketRight',
  186: 'Semicolon',
  222: 'Quote',
  188: 'Comma',
  190: 'Period',
  191: 'Slash',
};

function resolvePhysicalCode(
  e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
): string {
  if (e.code && (CODE_TO_EN[e.code] || CODE_TO_AR[e.code])) {
    return e.code;
  }
  const kc = e.keyCode || e.which;
  if (kc >= 65 && kc <= 90) {
    return `Key${String.fromCharCode(kc)}`;
  }
  if (kc && KEYCODE_TO_CODE[kc]) {
    return KEYCODE_TO_CODE[kc];
  }
  // Fallback for Arabic ligature keys fired without code/keyCode
  if (e.key === 'لا' || e.key === 'لآ') return 'KeyB';
  if (e.key === 'لأ') return 'KeyG';
  if (e.key === 'لإ') return 'KeyT';
  return '';
}

/**
 * onKeyDown handler that forces physical keystrokes into Arabic using KeyboardEvent.code (with keyCode fallback).
 * Ignores Ctrl/Alt/Meta shortcuts, Backspace, Enter, arrows, digits, etc.
 */
export function handleForceArabicKeyDown(
  e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  setValue: (next: string) => void
) {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const code = resolvePhysicalCode(e);
  if (!code) return;
  const pair = CODE_TO_AR[code];
  if (!pair) return;
  const expected = e.shiftKey ? pair[1] : pair[0];
  if (e.key === expected) return;
  e.preventDefault();
  applyReplacementAtCursor(e.currentTarget, expected, setValue);
}

// Tracks Windows Arabic 2-event ligature keys (KeyB -> 'ل' then 'ا', which otherwise turns into 'b' + 'h'!)
let lastLigatureKeyTime = 0;
let lastLigatureCode = '';
let lastLigatureSecondChars: Set<string> = new Set();

function recordLigatureIfNeeded(code: string, shiftKey: boolean) {
  if (code === 'KeyB') {
    lastLigatureKeyTime = Date.now();
    lastLigatureCode = code;
    lastLigatureSecondChars = shiftKey ? new Set(['آ', 'ا', 'أ', 'إ']) : new Set(['ا', 'أ', 'آ', 'إ']);
  } else if (shiftKey && code === 'KeyG') {
    lastLigatureKeyTime = Date.now();
    lastLigatureCode = code;
    lastLigatureSecondChars = new Set(['أ', 'ا']);
  } else if (shiftKey && code === 'KeyT') {
    lastLigatureKeyTime = Date.now();
    lastLigatureCode = code;
    lastLigatureSecondChars = new Set(['إ', 'ا']);
  }
}

function isSyntheticLigatureFollowUp(
  e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
): boolean {
  const elapsed = Date.now() - lastLigatureKeyTime;
  if (elapsed > 120) return false;
  // Windows emits the 2nd char of لا/لآ/لأ/لإ either with the same e.code, an empty e.code, or within ~50ms
  const isSecondChar = lastLigatureSecondChars.has(e.key);
  if (!isSecondChar) return false;
  const rawCode = e.code || '';
  if (rawCode === lastLigatureCode || rawCode === '') return true;
  if (elapsed < 45) return true;
  return false;
}

/**
 * onKeyDown handler that forces physical keystrokes into English using KeyboardEvent.code (with keyCode fallback).
 * Guarantees KeyB -> 'b' (never 'gh', 'bh', or 'لا'), KeyY -> 'y', etc. even when OS keyboard is set to Arabic.
 */
export function handleForceEnglishKeyDown(
  e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  setValue: (next: string) => void
) {
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  // Swallow the synthetic 2nd keydown Windows Arabic emits for لا (KeyB), لأ (Shift+G), لإ (Shift+T), لآ (Shift+B)
  if (isSyntheticLigatureFollowUp(e)) {
    e.preventDefault();
    lastLigatureKeyTime = 0;
    return;
  }

  const code = resolvePhysicalCode(e);
  if (!code) return;
  const pair = CODE_TO_EN[code];
  if (!pair) return;
  const expected = e.shiftKey ? pair[1] : pair[0];
  if (e.key === expected) return;

  recordLigatureIfNeeded(code, e.shiftKey);
  e.preventDefault();
  applyReplacementAtCursor(e.currentTarget, expected, setValue);
}

/**
 * Fallback onChange converter for pasted text or mobile touch keyboards (EN -> AR).
 */
export function mapEnKeysToAr(value: string): string {
  if (!value) return value;
  if (!/[a-zA-Z`\[\];',./~]/.test(value)) return value;
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    out += EN_TO_AR_MAP[ch] ?? ch;
  }
  return out;
}

/**
 * Fallback onChange converter for pasted text or mobile touch keyboards (AR -> EN).
 */
export function mapArKeysToEn(value: string): string {
  if (!value) return value;
  if (!/[\u0600-\u06FF]/.test(value)) return value;
  let next = value;
  if (Date.now() - lastLigatureKeyTime < 120 && /[اأآإ]$/.test(next)) {
    next = next.slice(0, -1);
    lastLigatureKeyTime = 0;
  }
  for (const [lig, en] of AR_LIGATURE_TO_EN) {
    if (next.includes(lig)) {
      next = next.split(lig).join(en);
    }
  }
  let out = '';
  for (let i = 0; i < next.length; i++) {
    const ch = next[i];
    out += AR_TO_EN_MAP[ch] ?? ch;
  }
  return out;
}
