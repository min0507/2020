import { pinyin } from "pinyin-pro";

/** Pinyin initials, longest first so zh/ch/sh win over z/c/s/h. */
const INITIALS: ReadonlyArray<readonly [string, string]> = [
  ["zh", "ㄓ"],
  ["ch", "ㄔ"],
  ["sh", "ㄕ"],
  ["b", "ㄅ"],
  ["p", "ㄆ"],
  ["m", "ㄇ"],
  ["f", "ㄈ"],
  ["d", "ㄉ"],
  ["t", "ㄊ"],
  ["n", "ㄋ"],
  ["l", "ㄌ"],
  ["g", "ㄍ"],
  ["k", "ㄎ"],
  ["h", "ㄏ"],
  ["j", "ㄐ"],
  ["q", "ㄑ"],
  ["x", "ㄒ"],
  ["r", "ㄖ"],
  ["z", "ㄗ"],
  ["c", "ㄘ"],
  ["s", "ㄙ"],
];

const FINALS: Readonly<Record<string, string>> = {
  a: "ㄚ",
  o: "ㄛ",
  e: "ㄜ",
  ai: "ㄞ",
  ei: "ㄟ",
  ao: "ㄠ",
  ou: "ㄡ",
  an: "ㄢ",
  en: "ㄣ",
  ang: "ㄤ",
  eng: "ㄥ",
  er: "ㄦ",
  i: "ㄧ",
  ia: "ㄧㄚ",
  io: "ㄧㄛ",
  ie: "ㄧㄝ",
  iai: "ㄧㄞ",
  iao: "ㄧㄠ",
  iu: "ㄧㄡ",
  iou: "ㄧㄡ",
  ian: "ㄧㄢ",
  in: "ㄧㄣ",
  iang: "ㄧㄤ",
  ing: "ㄧㄥ",
  iong: "ㄩㄥ",
  u: "ㄨ",
  ua: "ㄨㄚ",
  uo: "ㄨㄛ",
  uai: "ㄨㄞ",
  ui: "ㄨㄟ",
  uei: "ㄨㄟ",
  uan: "ㄨㄢ",
  un: "ㄨㄣ",
  uen: "ㄨㄣ",
  uang: "ㄨㄤ",
  ueng: "ㄨㄥ",
  ong: "ㄨㄥ",
  v: "ㄩ",
  ve: "ㄩㄝ",
  van: "ㄩㄢ",
  vn: "ㄩㄣ",
};

/** Syllables whose zhuyin is the initial alone, plus standalone interjections. */
const WHOLE: Readonly<Record<string, string>> = {
  zhi: "ㄓ",
  chi: "ㄔ",
  shi: "ㄕ",
  ri: "ㄖ",
  zi: "ㄗ",
  ci: "ㄘ",
  si: "ㄙ",
  er: "ㄦ",
  eh: "ㄝ",
  m: "ㄇ",
  n: "ㄋ",
  ng: "ㄫ",
  hm: "ㄏㄇ",
  hng: "ㄏㄫ",
};

/** Zero-initial spellings rewritten to the final they really stand for. */
const ZERO_INITIAL: Readonly<Record<string, string>> = {
  yi: "i",
  ya: "ia",
  yo: "io",
  ye: "ie",
  yai: "iai",
  yao: "iao",
  you: "iu",
  yan: "ian",
  yin: "in",
  yang: "iang",
  ying: "ing",
  yong: "iong",
  yu: "v",
  yue: "ve",
  yuan: "van",
  yun: "vn",
  wu: "u",
  wa: "ua",
  wo: "uo",
  wai: "uai",
  wei: "ui",
  wan: "uan",
  wen: "un",
  wang: "uang",
  weng: "ueng",
};

/** ㄐㄑㄒ spell the ü finals without the umlaut, so ju/jue/juan/jun are ü syllables. */
const PALATAL_U: Readonly<Record<string, string>> = {
  u: "v",
  ue: "ve",
  uan: "van",
  un: "vn",
};

function syllableToZhuyin(raw: string): string | null {
  const syllable = raw
    .normalize("NFC")
    .toLowerCase()
    .replace(/[üǖǘǚǜ]/g, "v")
    .replace(/[^a-z]/g, "");
  if (!syllable) return null;

  const whole = WHOLE[syllable];
  if (whole) return whole;

  const rewritten = ZERO_INITIAL[syllable];
  if (rewritten) return FINALS[rewritten] ?? null;

  for (const [spelling, symbol] of INITIALS) {
    if (!syllable.startsWith(spelling)) continue;
    let rest = syllable.slice(spelling.length);
    if (spelling === "j" || spelling === "q" || spelling === "x") {
      rest = PALATAL_U[rest] ?? rest;
    }
    if (!rest) return symbol;
    const final = FINALS[rest];
    return final ? symbol + final : null;
  }

  return FINALS[syllable] ?? null;
}

const HAN = /\p{Script=Han}/u;

export type ZhuyinReading = {
  /** The character itself. */
  char: string;
  /** Its full zhuyin, e.g. ㄏㄠ. Empty when the character has no known reading. */
  full: string;
  /** The leading zhuyin symbol, e.g. ㄏ. Empty when the character has no known reading. */
  head: string;
};

/** Reads every Han character in `text` and returns its zhuyin. Non-Han characters are dropped. */
export function read(text: string): ZhuyinReading[] {
  const chars = [...text.trim()].filter((char) => HAN.test(char));
  if (chars.length === 0) return [];
  const syllables = pinyin(chars.join(""), {
    toneType: "none",
    type: "array",
    v: true,
    nonZh: "removed",
  });
  return chars.map((char, index) => {
    const full = syllableToZhuyin(syllables[index] ?? "") ?? "";
    return { char, full, head: full ? [...full][0] : "" };
  });
}

/**
 * The puzzle form of a word: the leading zhuyin symbol of each character,
 * e.g. 好聞 becomes ㄏㄨ. Returns null unless every character could be read.
 */
export function initials(text: string): string | null {
  const readings = read(text);
  if (readings.length === 0) return null;
  if (readings.some((reading) => !reading.head)) return null;
  return readings.map((reading) => reading.head).join("");
}

/** The slash clue shown to the giver, e.g. ㄅㄋ/ㄉㄖㄊ for 保暖/電熱毯. */
export function clueOf(adjective: string, gift: string): string | null {
  const left = initials(adjective);
  const right = initials(gift);
  if (!left || !right) return null;
  return `${left}/${right}`;
}

/** A wish word must be at least one readable Han character (no upper length cap here). */
export function validWord(text: string): boolean {
  const readings = read(text);
  return (
    readings.length >= 1 &&
    readings.length === [...text.trim()].length &&
    readings.every((reading) => reading.head !== "")
  );
}
