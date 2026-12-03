import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

const client = new SecretManagerServiceClient();
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT ?? 'widsley-skillcheck';

export async function getSecretLatest(name: string): Promise<string> {
  const [version] = await client.accessSecretVersion({
    name: `projects/${PROJECT_ID}/secrets/${name}/versions/latest`,
  });
  const data = version.payload?.data;
  if (!data) throw new Error(`secret ${name} has no payload`);
  return data.toString();
}

/**
 * MF経費のrefresh_tokenは使うたびに新しい値に入れ替わる(ローテーション)ため、
 * Cloud Runの環境変数(起動時に固定)ではなく、都度Secret Managerへ新バージョンを
 * 追加して最新値を保つ。
 */
export async function addSecretVersion(name: string, value: string): Promise<void> {
  await client.addSecretVersion({
    parent: `projects/${PROJECT_ID}/secrets/${name}`,
    payload: { data: Buffer.from(value, 'utf8') },
  });
}
