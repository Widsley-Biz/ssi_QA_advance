import type { ProfileForMatch, CertificationForMatch } from './mfExpenseClassifier.js';

/** 全角/半角の空白差異を無視して比較する(姓名間に全角スペースが入る表記ゆれ対策)。 */
function normalizeName(name: string): string {
  return name.replace(/[\s\u3000]+/g, '');
}

/** 完全一致かつ1件のみに絞れた場合だけ採用する(曖昧なら null = 要確認)。 */
export function matchApplicant(mfMemberName: string, profiles: ProfileForMatch[]): string | null {
  const target = normalizeName(mfMemberName);
  const matches = profiles.filter(p => normalizeName(p.display_name) === target);
  return matches.length === 1 ? matches[0].id : null;
}

export function matchCertification(certNameGuess: string, certifications: CertificationForMatch[]): number | null {
  const target = certNameGuess.trim();
  const matches = certifications.filter(
    c => c.name.trim() === target || c.aliases.some(a => a.trim() === target),
  );
  return matches.length === 1 ? matches[0].id : null;
}
