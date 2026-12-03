/**
 * MF経費連携で「要確認」になった申請を #dx推進室 に通知する。
 * 申請者名・資格名はMF経費の承認済み申請(本人の実名欄・専用フォーム入力欄)
 * からそのまま取得した事実であり、推定/推測ではない。不確実なのは
 * 「SkillCheck側のどのメンバー/資格と対応するか」の突合だけなので、
 * reasonにその理由を明示する。
 */
export async function notifySlackNeedsReview(
  logId: number,
  subject: string,
  applicantName: string | null,
  certificationNameInput: string | null,
  reason: string | null,
): Promise<void> {
  const webhookUrl = process.env.SLACK_DX_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn('SLACK_DX_WEBHOOK_URL not set; skipping Slack notification');
    return;
  }
  const adminLogUrl = `https://skillcheck.widsley.site/admin/certs?intake=${logId}`;
  const text = [
    ':mag: MF経費連携: 自動反映できない申請があります',
    `件名: ${subject || '(件名なし)'}`,
    `申請者: ${applicantName ?? '不明'}`,
    `資格(申請時の入力): ${certificationNameInput ?? '(未入力)'}`,
    `未反映の理由: ${reason ?? '不明'}`,
    `管理画面で手動反映: ${adminLogUrl}`,
  ].join('\n');

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    throw new Error(`Slack webhook returned ${response.status}`);
  }
}
