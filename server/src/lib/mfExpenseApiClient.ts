import { getSecretLatest, addSecretVersion } from './secretManager.js';

const MF_CLIENT_ID_SECRET = 'mf-expense-api-client-id';
const MF_CLIENT_SECRET_SECRET = 'mf-expense-api-client-secret';
const MF_REFRESH_TOKEN_SECRET = 'mf-expense-api-refresh-token';

/**
 * MF経費のOAuthアプリは一度に1つのスコープしか認可できない仕様だったため、
 * このアプリのスコープは office_setting:write 単体で登録してある。
 * 絶対にスコープを追加/変更しないこと(変更すると既存のrefresh_tokenが
 * 壊れ、再認可が必要になる。2026-12-03に実際に起きた)。
 */
export async function refreshAccessToken(): Promise<string> {
  const [clientId, clientSecret, refreshToken] = await Promise.all([
    getSecretLatest(MF_CLIENT_ID_SECRET),
    getSecretLatest(MF_CLIENT_SECRET_SECRET),
    getSecretLatest(MF_REFRESH_TOKEN_SECRET),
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
  const json = (await response.json()) as { access_token?: string; refresh_token?: string; error?: string };
  if (!response.ok || !json.access_token || !json.refresh_token) {
    throw new Error(`MF経費トークン更新失敗: ${json.error ?? response.status}`);
  }
  await addSecretVersion(MF_REFRESH_TOKEN_SECRET, json.refresh_token);
  return json.access_token;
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

/**
 * 資格受験料申請フォーム(ex_report_type_id)の、承認済み(status=approved)の
 * 申請だけを返す。general_reportsにはこのフォーム以外の申請書(バースデー祝い金等)も
 * 混ざって返ってくるため、呼び出し側ではなくここでフィルタする。
 * ページングは最大20ページ(=十分な余裕)までで打ち切る。
 */
export async function fetchApprovedCertificationReports(accessToken: string): Promise<MfGeneralReport[]> {
  const officeId = process.env.MF_OFFICE_ID;
  const reportTypeId = process.env.MF_CERT_EXPENSE_REPORT_TYPE_ID;
  if (!officeId || !reportTypeId) {
    throw new Error('MF_OFFICE_ID / MF_CERT_EXPENSE_REPORT_TYPE_ID が未設定です');
  }

  const results: MfGeneralReport[] = [];
  let path: string | null = `/api/external/v1/offices/${officeId}/general_reports?page=1`;
  for (let i = 0; path && i < 20; i++) {
    const page: MfGeneralReportsPage = await mfApiGet(accessToken, path);
    for (const r of page.general_reports) {
      if (r.ex_report_type_id === reportTypeId && r.status === 'approved') {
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
