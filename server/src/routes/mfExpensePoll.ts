import crypto from 'node:crypto';
import { Router } from 'express';
import { pool } from '../db.js';
import {
  refreshAccessToken,
  fetchApprovedCertificationReports,
  fetchOfficeMemberNameMap,
  type MfGeneralReport,
} from '../lib/mfExpenseApiClient.js';
import { matchApplicant, matchCertification } from '../lib/mfExpenseMatcher.js';
import { notifySlackNeedsReview, notifySlackAutoReflected } from '../lib/slackNotify.js';
import type { ProfileForMatch, CertificationForMatch } from '../lib/mfExpenseClassifier.js';
import { setCertificationAcquired } from './certifications.js';

/**
 * Cloud Schedulerから定期的に叩かれ、MF経費APIに「資格受験料申請フォームの
 * 承認済み申請」を取りに行って、SkillCheck側へ自動反映する。
 * Firebase IDトークンを持たない外部(Cloud Scheduler)からの呼び出しのため、
 * server/src/index.ts で /health と同様に requireAuth より前にマウントし、
 * 共有シークレット(mf-expense-intakeと同じ MF_INTAKE_SECRET)だけで認証する。
 */
export const mfExpensePollRouter = Router();

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getFormValue(report: MfGeneralReport, label: string): string | null {
  const field = report.ex_report_form_inputs.find(f => f.label === label);
  const value = field?.value?.trim();
  return value ? value : null;
}

/** "2026/11/25" -> "2026-11-25"。想定外の形式ならnull(acquired_atは未設定のまま進める)。 */
function parseAcquiredAt(value: string | null): string | null {
  if (!value) return null;
  const m = value.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

mfExpensePollRouter.post('/integrations/mf-expense-poll', async (req, res) => {
  const secret = process.env.MF_INTAKE_SECRET;
  if (!secret) {
    console.error('MF_INTAKE_SECRET is not set; rejecting mf-expense-poll requests');
    res.status(500).json({ error: 'poll not configured' });
    return;
  }
  const provided = req.headers['x-intake-secret'];
  if (typeof provided !== 'string' || !timingSafeEqual(provided, secret)) {
    res.status(403).json({ error: 'forbidden' });
    return;
  }

  try {
    const accessToken = await refreshAccessToken();
    const officeId = process.env.MF_OFFICE_ID;

    const [reports, memberNames, { rows: profiles }, { rows: certifications }] = await Promise.all([
      fetchApprovedCertificationReports(accessToken),
      fetchOfficeMemberNameMap(accessToken),
      pool.query<ProfileForMatch>("SELECT id, display_name FROM profiles WHERE role != 'retired'"),
      pool.query<CertificationForMatch>('SELECT id, name, aliases FROM certifications WHERE active'),
    ]);

    let acquiredSet = 0;
    let needsReview = 0;
    let duplicate = 0;

    for (const report of reports) {
      const applicantName = memberNames.get(report.office_member_id) ?? null;
      const certNameInput = getFormValue(report, '受験した資格名');
      const acquiredAt = parseAcquiredAt(getFormValue(report, '合格日'));
      const mfApplicationUrl = `https://expense.moneyforward.com/approving_general_reports/${report.id}?toi=${officeId}`;

      // 申請者・資格名ともMF経費の構造化データ(本人の実名欄・専用フォーム項目)から
      // そのまま取っているので「推定」ではない。不確実なのは「それがSkillCheckの
      // どのメンバー/資格に対応するか」の突合だけ。
      const applicantMatch = applicantName ? matchApplicant(applicantName, profiles) : { id: null, ambiguous: false };
      const certMatch = certNameInput
        ? matchCertification(certNameInput, certifications)
        : { id: null, ambiguous: false };

      let outcome: 'acquired_set' | 'needs_review' = 'needs_review';
      let reviewReason: string | null = null;
      if (applicantMatch.id && certMatch.id) {
        outcome = 'acquired_set';
      } else {
        const reasons: string[] = [];
        if (!applicantMatch.id) {
          reasons.push(
            applicantMatch.ambiguous
              ? '申請者名が複数のメンバーと一致し特定できませんでした'
              : '申請者をSkillCheckのメンバーと一意に特定できませんでした',
          );
        }
        if (!certMatch.id) {
          reasons.push(
            certMatch.ambiguous
              ? '入力された資格名が複数の資格候補と一致しました'
              : `入力された資格名「${certNameInput ?? '(未入力)'}」が資格一覧と一致しませんでした`,
          );
        }
        reviewReason = reasons.join(' / ');
      }

      const parsed = {
        applicantNameGuess: applicantName,
        certificationNameGuess: certNameInput,
        submittedAt: report.submitted_at,
        acquiredAt,
        reviewReason,
      };

      // 突合結果を確定させてから1トランザクションでログ記録+反映を行う
      // (ログだけ記録されて反映が失敗する/その逆、を防ぐ)。
      const client = await pool.connect();
      let logId: number | null = null;
      try {
        await client.query('BEGIN');
        const inserted = await client.query<{ id: number }>(
          `INSERT INTO mf_expense_intake_log
             (received_at, source_message_id, raw_subject, parsed, matched_user_id,
              matched_certification_id, action_taken, mf_application_url)
           VALUES (COALESCE($1::timestamptz, now()), $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (source_message_id) WHERE source_message_id IS NOT NULL DO NOTHING
           RETURNING id`,
          [
            report.approved_at,
            report.id,
            report.title,
            JSON.stringify(parsed),
            applicantMatch.id,
            certMatch.id,
            outcome,
            mfApplicationUrl,
          ],
        );
        if (inserted.rows.length === 0) {
          await client.query('ROLLBACK');
          duplicate++;
          continue;
        }
        logId = inserted.rows[0].id;

        if (outcome === 'acquired_set' && applicantMatch.id && certMatch.id) {
          await setCertificationAcquired(
            applicantMatch.id,
            certMatch.id,
            { confirmedBy: 'system:mf-expense', acquiredAt, mfApplicationUrl },
            client,
          );
          acquiredSet++;
        } else {
          needsReview++;
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }

      if (logId) {
        try {
          if (outcome === 'needs_review') {
            await notifySlackNeedsReview(logId, report.title, applicantName, certNameInput, reviewReason);
          } else if (applicantName && certNameInput) {
            await notifySlackAutoReflected(logId, applicantName, certNameInput, acquiredAt, mfApplicationUrl);
          }
        } catch (err) {
          // Slack通知の失敗で本処理(ログ記録・反映)まで失敗扱いにしない
          console.error('Slack notify failed (non-fatal):', err);
        }
      }
    }

    res.status(200).json({ checked: reports.length, acquiredSet, needsReview, duplicate });
  } catch (err) {
    console.error('mf-expense-poll failed:', err);
    res.status(500).json({ error: 'internal error' });
  }
});
