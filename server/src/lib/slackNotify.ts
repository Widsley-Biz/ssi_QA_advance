/** MF経費連携で「要確認」になった申請を #dx推進室 に通知する。 */
export async function notifySlackNeedsReview(
  logId: number,
  subject: string,
  applicantNameGuess: string | null,
  certificationNameGuess: string | null,
): Promise<void> {
  const webhookUrl = process.env.SLACK_DX_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn('SLACK_DX_WEBHOOK_URL not set; skipping Slack notification');
    return;
  }
  // TODO(一時診断、動作確認後に削除): 値そのものは出さず、形式だけ確認する
  console.warn(
    `SLACK_DX_WEBHOOK_URL diagnostic: length=${webhookUrl.length}, ` +
      `startsWithExpectedPrefix=${webhookUrl.startsWith('https://hooks.slack.com/services/')}, ` +
      `hasWhitespace=${/\s/.test(webhookUrl)}`,
  );
  const adminLogUrl = `https://skillcheck.widsley.site/admin/certs?intake=${logId}`;
  const text = [
    ':mag: MF経費連携: 要確認の申請があります',
    `件名: ${subject || '(件名なし)'}`,
    `申請者(推定): ${applicantNameGuess ?? '不明'}`,
    `資格(推定): ${certificationNameGuess ?? '不明'}`,
    `管理画面で確認: ${adminLogUrl}`,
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
