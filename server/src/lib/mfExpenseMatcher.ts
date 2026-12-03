import type { ProfileForMatch, CertificationForMatch } from './mfExpenseClassifier.js';

/**
 * 全角/半角の空白差異・全角英数字・大文字小文字の違いを無視して比較する
 * (姓名間の全角スペース、資格名の全角英数字表記など、入力時のゆれ対策)。
 */
function normalize(text: string): string {
  return text.normalize('NFKC').replace(/[\s\u3000]+/g, '').toLowerCase();
}

export interface MatchResult<T> {
  id: T | null;
  /** 一致候補が複数あった場合(曖昧)かどうか。要確認の理由表示に使う。 */
  ambiguous: boolean;
}

/** 完全一致かつ1件のみに絞れた場合だけ採用する(曖昧なら null = 要確認)。 */
export function matchApplicant(mfMemberName: string, profiles: ProfileForMatch[]): MatchResult<string> {
  const target = normalize(mfMemberName);
  const matches = profiles.filter(p => normalize(p.display_name) === target);
  if (matches.length === 1) return { id: matches[0].id, ambiguous: false };
  return { id: null, ambiguous: matches.length > 1 };
}

export function matchCertification(
  certNameGuess: string,
  certifications: CertificationForMatch[],
): MatchResult<number> {
  const target = normalize(certNameGuess);
  const matches = certifications.filter(
    c => normalize(c.name) === target || c.aliases.some(a => normalize(a) === target),
  );
  if (matches.length === 1) return { id: matches[0].id, ambiguous: false };
  return { id: null, ambiguous: matches.length > 1 };
}
