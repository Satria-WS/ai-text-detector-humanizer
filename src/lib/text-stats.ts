/**
 * Pure text statistics utilities used by the AI-detection heuristics.
 *
 * All functions are deterministic and side-effect free.
 */

export interface SentenceStats {
  /** Raw sentence text (trimmed). */
  text: string;
  /** Number of words in the sentence. */
  wordCount: number;
  /** Whether the sentence ends with a question mark. */
  isQuestion: boolean;
  /** Whether the sentence ends with an exclamation mark. */
  isExclamatory: boolean;
}

export interface ParagraphStats {
  /** Raw paragraph text (trimmed). */
  text: string;
  /** Number of sentences detected in the paragraph. */
  sentenceCount: number;
  /** Number of words in the paragraph. */
  wordCount: number;
  /** Average words per sentence within the paragraph. */
  avgWordsPerSentence: number;
}

export interface TextStats {
  /** Total number of words. */
  wordCount: number;
  /** Total number of characters (including whitespace). */
  charCount: number;
  /** Total number of characters excluding whitespace. */
  charCountNoSpaces: number;
  /** Total number of sentences detected. */
  sentenceCount: number;
  /** Total number of paragraphs (blocks separated by blank lines). */
  paragraphCount: number;
  /** Average number of words per sentence. */
  avgWordsPerSentence: number;
  /** Ratio of words with 3+ syllables (approximated by vowel groups), 0–1. */
  longWordRatio: number;
  /** Type-token ratio: unique words / total words, 0–1. */
  lexicalDiversity: number;
  /** Number of lines that look like bullet or numbered list items. */
  bulletPointCount: number;
  /** Phrases (bigrams/trigrams) that repeat suspiciously often. */
  repeatedPhrases: string[];
  /** Per-sentence breakdown. */
  sentences: SentenceStats[];
  /** Per-paragraph breakdown. */
  paragraphs: ParagraphStats[];
}

/** Common English abbreviations that should not end a sentence. */
const ABBREVIATIONS = new Set([
  'mr.', 'mrs.', 'ms.', 'dr.', 'prof.', 'sr.', 'jr.', 'st.',
  'vs.', 'etc.', 'e.g.', 'i.e.', 'a.m.', 'p.m.', 'inc.', 'ltd.',
  'fig.', 'no.', 'approx.',
]);

/**
 * Count the number of words in a text.
 */
export function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

/**
 * Count characters, optionally excluding whitespace.
 */
export function countCharacters(text: string, excludeWhitespace = false): number {
  return excludeWhitespace ? text.replace(/\s/g, '').length : text.length;
}

/**
 * Split text into sentences. Handles common abbreviations and decimal
 * numbers so they are not mistaken for sentence boundaries.
 */
export function countSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const candidates = trimmed.split(/(?<=[.!?])\s+/);
  const sentences: string[] = [];

  for (const candidate of candidates) {
    const last = sentences.length - 1;
    const trailingToken = candidate.match(/(\S+\.?)\s*$/)?.[1]?.toLowerCase();

    // Merge back into the previous sentence when the split point was an
    // abbreviation or a decimal number (e.g. "3.14").
    if (
      last >= 0 &&
      ((trailingToken !== undefined && ABBREVIATIONS.has(trailingToken)) ||
        /^\d+\.\d+$/.test(candidate.split(/\s+/)[0] ?? ''))
    ) {
      sentences[last] = `${sentences[last]} ${candidate}`;
    } else {
      sentences.push(candidate);
    }
  }

  return sentences.filter((s) => s.trim().length > 0);
}

/**
 * Split text into paragraphs (blocks separated by one or more blank lines).
 */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/**
 * Calculate lexical diversity (type-token ratio) of a text, 0–1.
 * Higher means more varied vocabulary.
 */
export function calculateLexicalDiversity(text: string): number {
  const words = text
    .toLowerCase()
    .match(/[a-z0-9']+/g);
  if (!words || words.length === 0) return 0;

  const unique = new Set(words);
  return unique.size / words.length;
}

/**
 * Calculate the average number of words per sentence.
 */
export function calculateAvgWordsPerSentence(text: string): number {
  const sentences = countSentences(text);
  if (sentences.length === 0) return 0;

  const totalWords = sentences.reduce((sum, s) => sum + countWords(s), 0);
  return totalWords / sentences.length;
}

/**
 * Approximate the ratio of "long" words (3+ vowel groups, i.e. likely
 * 3+ syllables) among all words, 0–1.
 */
export function calculateLongWordRatio(text: string): number {
  const words = text.toLowerCase().match(/[a-z']+/g);
  if (!words || words.length === 0) return 0;

  const countSyllableGroups = (word: string): number => {
    const groups = word.match(/[aeiouy]+/g);
    return groups ? groups.length : 0;
  };

  const longWords = words.filter((w) => countSyllableGroups(w) >= 3);
  return longWords.length / words.length;
}

/**
 * Detect lines that look like bullet or numbered list items.
 */
export function detectBulletPoints(text: string): number {
  const bulletPattern = /^\s*(?:[-*•–—]|\d+[.)]|[a-z][.)])\s+\S/i;
  return text
    .split(/\r?\n/)
    .filter((line) => bulletPattern.test(line)).length;
}

/**
 * Detect phrases (bigrams and trigrams) that repeat more than once.
 * Useful as a heuristic signal for formulaic / templated text.
 */
export function detectRepetitivePhrases(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length < 4) return [];

  const counts = new Map<string, number>();
  const sizes = [2, 3];

  for (const size of sizes) {
    for (let i = 0; i <= words.length - size; i++) {
      const phrase = words.slice(i, i + size).join(' ');
      counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
    }
  }

  // Keep only phrases repeated at least twice, preferring the longest
  // variant when a shorter phrase is contained in a repeated longer one.
  const repeated = [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([phrase]) => phrase);

  const longest = repeated
    .filter((phrase) => !repeated.some((other) => other !== phrase && other.includes(phrase)))
    .sort((a, b) => b.length - a.length);

  return longest.slice(0, 10);
}

/**
 * Core deterministic metrics required by the detector & humanizer routes.
 */
export interface CoreTextStats {
  /** Total number of words. */
  wordCount: number;
  /** Total number of sentences detected. */
  sentenceCount: number;
  /** Average words per sentence (rounded to 2 decimals). */
  avgWordsPerSentence: number;
  /**
   * Population standard deviation of sentence lengths in words — a
   * "burstiness" signal. Human writing typically varies more than AI text.
   */
  sentenceLengthVariation: number;
}

/**
 * Compute the core deterministic text statistics used across features.
 * Pure TypeScript — no Node/browser-only APIs.
 */
export function computeTextStats(text: string): CoreTextStats {
  const trimmed = text.trim();
  const sentences = countSentences(trimmed);
  const wordCount = countWords(trimmed);

  if (sentences.length === 0) {
    return {
      wordCount,
      sentenceCount: 0,
      avgWordsPerSentence: 0,
      sentenceLengthVariation: 0,
    };
  }

  const sentenceLengths = sentences.map((sentence) => countWords(sentence));
  const avg = sentenceLengths.reduce((sum, len) => sum + len, 0) / sentenceLengths.length;
  const variance =
    sentenceLengths.reduce((sum, len) => sum + (len - avg) ** 2, 0) /
    sentenceLengths.length;

  return {
    wordCount,
    sentenceCount: sentences.length,
    avgWordsPerSentence: Math.round(avg * 100) / 100,
    sentenceLengthVariation: Math.round(Math.sqrt(variance) * 100) / 100,
  };
}

/**
 * Compute a full statistical profile of a text.
 */
export function getTextStats(text: string): TextStats {
  const trimmed = text.trim();
  const sentences = countSentences(trimmed);
  const paragraphTexts = splitParagraphs(trimmed);

  const sentenceStats: SentenceStats[] = sentences.map((sentence) => ({
    text: sentence,
    wordCount: countWords(sentence),
    isQuestion: sentence.trimEnd().endsWith('?'),
    isExclamatory: sentence.trimEnd().endsWith('!'),
  }));

  const paragraphStats: ParagraphStats[] = paragraphTexts.map((paragraph) => {
    const sentenceCount = countSentences(paragraph).length;
    const wordCount = countWords(paragraph);
    return {
      text: paragraph,
      sentenceCount,
      wordCount,
      avgWordsPerSentence: sentenceCount > 0 ? wordCount / sentenceCount : 0,
    };
  });

  const wordCount = countWords(trimmed);

  return {
    wordCount,
    charCount: countCharacters(trimmed),
    charCountNoSpaces: countCharacters(trimmed, true),
    sentenceCount: sentences.length,
    paragraphCount: paragraphTexts.length,
    avgWordsPerSentence:
      sentences.length > 0 ? wordCount / sentences.length : 0,
    longWordRatio: calculateLongWordRatio(trimmed),
    lexicalDiversity: calculateLexicalDiversity(trimmed),
    bulletPointCount: detectBulletPoints(trimmed),
    repeatedPhrases: detectRepetitivePhrases(trimmed),
    sentences: sentenceStats,
    paragraphs: paragraphStats,
  };
}