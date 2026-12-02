-- official_url 一斉登録後、全URLをcurlで疎通確認したところ6件が404だったため修正する。
-- Microsoft 2件はURLスラッグの誤り(-expert付与は不要)、IPA 4件はサイトリニューアルで
-- /shiken/{code}/index.html → /shiken/kubun/{code}.html へパスが変わっていた。

BEGIN;

UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-solutions-architect/'
WHERE name = 'Microsoft Certified: Azure Solutions Architect Expert';

UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/devops-engineer/'
WHERE name = 'Microsoft Certified: DevOps Engineer Expert';

UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/kubun/fe.html' WHERE id = 22;
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/kubun/ip.html' WHERE id = 3;
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/kubun/sg.html' WHERE id = 4;
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/kubun/sc.html' WHERE id = 83;

COMMIT;
