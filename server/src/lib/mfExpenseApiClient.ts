import { getSecretLatest, getSecretLatestVersionName, addSecretVersion } from './secretManager.js';

const MF_CLIENT_ID_SECRET = 'mf-expense-api-client-id';
const MF_CLIENT_SECRET_SECRET = 'mf-expense-api-client-secret';
const MF_REFRESH_TOKEN_SECRET = 'mf-expense-api-refresh-token';
const MF_ACCESS_TOKEN_CACHE_SECRET = 'mf-expense-api-access-token-cache';

/** アクセストークンの有効期限が切れる3日前からは再利用せず、先に更新しておく。 */
const EXPIRY_BUFFER_MS = 3 * 24 * 60 * 60 * 1000;

interface AccessTokenCache {
  access_token: string;
  expires_at: string; // ISO8601
}

async function requestNewAccessToken(): Promise<string> {
  const [clientId, clientSecret, refreshToken, oldVersionName] = await Promise.all([
    getSecretLatest(MF_CLIENT_ID_SECRET),
    getSecretLatest(MF_CLIENT_SECRET_SECRET),
    getSecretLatest(MF_REFRESH_TOKEN_SECRET),
    getSecretLatestVersionName(MF_REFRESH_TOKEN_SECRET),
  ]);

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch('https://expense.moneyforward.com/oauth/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
  });
  const json = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
  };
  if (!response.ok || !json.access_token || !json.refresh_token) {
    throw new Error(`MF経費トークン更新失敗: ${json.error ?? response.status}`);
  }

  await addSecretVersion(MF_REFRESH_TOKEN_SECRET, json.refresh_token, oldVersionName);

  const expiresAt = new Date(Date.now() + (json.expires_in ?? 0) * 1000).toISOString();
  await addSecretVersion(MF_ACCESS_TOKEN_CACHE_SECRET, JSON.stringify({ access_token: json.access_token, expires_at: expiresAt }));

  return json.access_token;
}

/**
 * MF経費のOAuthアプリは一度に1つのスコープしか認可できない仕様だったため、
 * このアプリのスコープは office_setting:write 単体で登録してある。
 * 絶対にスコープを追加/変更しないこと(変更すると既存のrefresh_tokenが
 * 壊れ、再認可が必要になる。2026-12-03に実際に起きた)。
 *
 * アクセストークンは約90日有効なため、毎回リフレッシュせずSecret Managerに
 * キャッシュして使い回す(リフレッシュのたびにrefresh_tokenがローテーションするため、
 * 不要なリフレッシュは実行間の競合リスクを増やすだけで意味が無い)。
 */
export async function refreshAccessToken(): Promise<string> {
  try {
    const cached = JSON.parse(await getSecretLatest(MF_ACCESS_TOKEN_CACHE_SECRET)) as Partial<AccessTokenCache>;
    if (cached.access_token && cached.expires_at) {
      const expiresAt = new Date(cached.expires_at).getTime();
      if (expiresAt - Date.now() > EXPIRY_BUFFER_MS) {
        return cached.access_token;
      }
    }
  } catch (err) {
    console.warn('アクセストークンキャッシュの読み取りに失敗、再取得します', err);
  }
  return requestNewAccessToken();
}

export interface MfFormInput {
  label: string;
  value: string | null;
  is_required: boolean;
  is_hidden: boolean;
}

export interface MfGeneralReport {
  id: string;
  ex_report_type_id: string;
  office_member_id: string;
  status: string;
  title: string;
  number: number;
  submitted_at: string | null;
  approved_at: string | null;
  ex_report_form_inputs: MfFormInput[];
}

interface MfGeneralReportsPage {
  general_reports: MfGeneralReport[];
  next: string | null;
}

interface MfOfficeMember {
  id: string;
  name: string;
}

interface MfOfficeMembersPage {
  office_members: MfOfficeMember[];
  next: string | null;
}

async function mfApiGet<T>(accessToken: string, path: string): Promise<T> {
  const res = await fetch(`https://expense.moneyforward.com${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`MF経費API ${path} 失敗: ${res.status}`);
  }
  return (await res.json()) as T;
}

/** "2026-12-03 00:00:00 +0900" 形式(MF経費APIのquery_object用)でJSTの日時文字列を作る。 */
function formatMfDateTime(date: Date): string {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = jst.getUTCFullYear();
  const mo = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(jst.getUTCDate()).padStart(2, '0');
  const h = String(jst.getUTCHours()).padStart(2, '0');
  const mi = String(jst.getUTCMinutes()).padStart(2, '0');
  const s = String(jst.getUTCSeconds()).padStart(2, '0');
  return `${y}-${mo}-${d} ${h}:${mi}:${s} +0900`;
}

/**
 * 資格受験料申請フォーム(ex_report_type_id)の、承認済み(status=approved)の
 * 申請だけを返す。general_reportsにはこのフォーム以外の申請書(バースデー祝い金等)も
 * 混ざって返ってくるため、呼び出し側ではなくここでフィルタする。
 * approved_atで直近(デフォルト60日)に絞ることで、申請数が増えてもページ数を
 * 低く抑える(万一ページ上限に達しても、重複排除があるため取りこぼしは次回以降の
 * ウィンドウで拾える)。
 *
 * レベル別4フォーム化(2026-12-04)に伴い、対象フォームは複数になりうるため
 * MF_CERT_EXPENSE_REPORT_TYPE_IDS をカンマ区切りで複数指定する
 * (旧単数形 MF_CERT_EXPENSE_REPORT_TYPE_ID が設定されていればそれも含める)。
 */
export async function fetchApprovedCertificationReports(
  accessToken: string,
  lookbackDays = 60,
): Promise<MfGeneralReport[]> {
  const officeId = process.env.MF_OFFICE_ID;
  const reportTypeIds = new Set(
    [
      ...(process.env.MF_CERT_EXPENSE_REPORT_TYPE_IDS?.split(',') ?? []),
      ...(process.env.MF_CERT_EXPENSE_REPORT_TYPE_ID ? [process.env.MF_CERT_EXPENSE_REPORT_TYPE_ID] : []),
    ]
      .map(id => id.trim())
      .filter(Boolean),
  );
  if (!officeId || reportTypeIds.size === 0) {
    throw new Error('MF_OFFICE_ID / MF_CERT_EXPENSE_REPORT_TYPE_IDS が未設定です');
  }

  const from = formatMfDateTime(new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000));
  const query = `query_object[approved_at_from]=${encodeURIComponent(from)}`;

  const results: MfGeneralReport[] = [];
  let path: string | null = `/api/external/v1/offices/${officeId}/general_reports?page=1&${query}`;
  for (let i = 0; path && i < 20; i++) {
    const page: MfGeneralReportsPage = await mfApiGet(accessToken, path);
    for (const r of page.general_reports) {
      if (reportTypeIds.has(r.ex_report_type_id) && r.status === 'approved') {
        results.push(r);
      }
    }
    path = page.next;
  }
  return results;
}

/** office_member_id -> 氏名 のマップを作る(申請の申請者名解決に使う)。 */
export async function fetchOfficeMemberNameMap(accessToken: string): Promise<Map<string, string>> {
  const officeId = process.env.MF_OFFICE_ID;
  if (!officeId) throw new Error('MF_OFFICE_ID が未設定です');

  const map = new Map<string, string>();
  let path: string | null = `/api/external/v2/offices/${officeId}/office_members?page=1`;
  for (let i = 0; path && i < 20; i++) {
    const page: MfOfficeMembersPage = await mfApiGet(accessToken, path);
    for (const m of page.office_members) {
      map.set(m.id, m.name);
    }
    path = page.next;
  }
  return map;
}
