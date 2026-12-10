const DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

const NUMBER_WORDS = {
  ar: { 'صفر': 0, 'واحد': 1, 'واحدة': 1, 'اثنين': 2, 'اتنين': 2, 'ثلاثة': 3, 'تلاتة': 3, 'أربعة': 4, 'اربعة': 4, 'خمسة': 5, 'ستة': 6, 'سبعة': 7, 'تمانية': 8, 'ثمانية': 8, 'تسعة': 9, 'عشرة': 10 },
  de: { 'null': 0, 'eins': 1, 'zwei': 2, 'drei': 3, 'vier': 4, 'fünf': 5, 'funf': 5, 'sechs': 6, 'sieben': 7, 'acht': 8, 'neun': 9, 'zehn': 10 },
  fr: { 'zéro': 0, 'zero': 0, 'un': 1, 'une': 1, 'deux': 2, 'trois': 3, 'quatre': 4, 'cinq': 5, 'six': 6, 'sept': 7, 'huit': 8, 'neuf': 9, 'dix': 10 },
  en: { 'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10 },
};

const AR_LETTERS = { 'س': 'x', 'ص': 'y', 'ع': 'z', 'ا': 'a', 'أ': 'a', 'ب': 'b', 'ت': 't', 'ن': 'n', 'م': 'm', 'ك': 'k', 'ل': 'l', 'ف': 'f' };

function clean(text) {
  return String(text || '')
    .replace(/[٠-٩]/g, (d) => DIGITS[d])
    .replace(/[.؟?!]$/, '')
    .trim();
}

function toNumber(token, langGroup) {
  if (!token) return null;
  const numeric = token.replace(/[^\d.-]/g, '');
  if (numeric && !Number.isNaN(Number(numeric))) return Number(numeric);
  return NUMBER_WORDS[langGroup]?.[token.toLowerCase()] ?? null;
}

function toIdentifier(name) {
  if (!name) return 'x';
  const trimmed = name.trim();
  if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmed)) return trimmed;
  if (AR_LETTERS[trimmed]) return AR_LETTERS[trimmed];
  return `v_${trimmed.replace(/[^\w]/g, '').slice(0, 6) || 'x'}`;
}

function printCall(expr, language) {
  switch (language) {
    case 'python': return `print(${expr})`;
    case 'javascript': return `console.log(${expr});`;
    case 'c': return `printf("%d\\n", ${expr});`;
    case 'cpp': return `cout << ${expr} << endl;`;
    case 'csharp': return `Console.WriteLine(${expr});`;
    case 'sql': return `SELECT ${expr};`;
    default: return `print(${expr})`;
  }
}

function assignCode(name, value, language) {
  if (language === 'python') return `${name} = ${value}`;
  if (language === 'sql') return `-- ${name} = ${value}`;
  return `let ${name} = ${value};`;
}

const DECL = [
  /(?:اكتب|اعمل|عرف|خلي)\s+(?:لي\s+)?(?:متغير|فاريابل)\s+(?:اسمه|اسمها|باسم|بإسم)?\s*(\S+)\s*(?:يساوي|=|بقيمة|بيساوي)\s*(.+)$/,
  /(?:schreibe|erstelle|definiere|setze)\s+(?:eine\s+)?variable\s+(\S+)\s*(?:gleich|=|auf|mit)\s*(.+)$/,
  /(?:écris|ecris|crée|créer|cree|déclare|declare)\s+(?:une\s+)?variable\s+(\S+)\s*(?:égal|egale|=|à|a|avec)\s*(.+)$/,
  /(?:write|create|declare|make|define|set)\s+(?:a\s+)?variable\s+(?:named\s+|called\s+)?(\S+)\s*(?:equal\s+to|equals|=|to|as)\s*(.+)$/,
];

const PRINT_VAR = [
  /(?:اطبع|اطبعلي|طبع|اعرض)\s+(?:قيمة\s+)?(?:المتغير\s+)?(\S+)\s*$/,
  /(?:drucke|gib)\s+(?:den\s+)?(?:wert\s+)?(?:der\s+)?variable[n]?\s*(\S+)\s*(?:aus)?$/,
  /(?:affiche|imprime|montre)\s+(?:la\s+)?(?:valeur\s+)?(?:de\s+)?(?:la\s+)?variable\s+(\S+)\s*$/,
  /(?:print|show|display)\s+(?:the\s+)?(?:value\s+of\s+)?(?:variable\s+)?(\S+)\s*$/,
];

const PRINT_TEXT = [
  /(?:اطبع|اطبعلي|طبع|اعرض|قول)\s+(.+)$/,
  /(?:drucke|gib)\s+(.+?)\s*(?:aus)?$/,
  /(?:affiche|imprime|dis)\s+(.+)$/,
  /(?:print|say|display)\s+(.+)$/,
];

const GROUPS = { ar: 'ar', eg: 'ar', de: 'de', fr: 'fr', en: 'en' };

/**
 * Turns a spoken command into physical code for the active editor language.
 * Returns the code snippet, or null when the phrase isn't a known command.
 */
export function parseVoiceCommand(rawText, language = 'javascript', uiLang = 'ar') {
  const text = clean(rawText);
  if (!text) return null;
  const group = GROUPS[uiLang] || 'ar';

  for (const pattern of DECL) {
    const match = text.match(pattern);
    if (!match) continue;
    const name = toIdentifier(match[1]);
    const rawValue = match[2].trim().replace(/["'«»]/g, '');
    const numeric = toNumber(rawValue, group);
    const value = numeric !== null ? numeric : `"${rawValue}"`;
    return assignCode(name, value, language);
  }

  for (const pattern of PRINT_VAR) {
    const match = text.match(pattern);
    if (!match) continue;
    const target = match[1].trim().replace(/["'«»]/g, '');
    const numeric = toNumber(target, group);
    const expr = numeric !== null ? numeric : toIdentifier(target);
    return printCall(expr, language);
  }

  for (const pattern of PRINT_TEXT) {
    const match = text.match(pattern);
    if (!match) continue;
    return printCall(`"${match[1].trim().replace(/["'«»]/g, '')}"`, language);
  }

  return null;
}

export const VOICE_HINTS = {
  ar: 'جرّب: «اكتب متغير اسمه س يساوي 5» أو «اطبع المتغير س»',
  eg: 'جرّب: «اكتب متغير اسمه س يساوي 5» أو «اطبع المتغير س»',
  de: 'Zum Beispiel: „Schreibe Variable x gleich 5“ oder „Drucke x“',
  fr: 'Par exemple : « Écris variable x égal 5 » ou « Affiche x »',
  en: 'Try: "write variable x equals 5" or "print x"',
};

export function commandHint(uiLang = 'ar') {
  return VOICE_HINTS[uiLang] || VOICE_HINTS.ar;
}