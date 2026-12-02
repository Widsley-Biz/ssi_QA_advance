-- 既存(2027年度資格表更新より前から存在した)資格の公式リンクを登録。
-- 説明文(description)は既に登録済みのため変更しない。official_urlのみ設定する。
-- 20(生成AIプラクティショナー社内認定資格)・21(Playwright社内認定資格)・
-- 70(Pythonとネットワークの自動化基礎検定)・168(Claude Certified Developer – Professional)は
-- 社内資格、または公式サイトを確信を持って特定できなかったため、NULLのまま据え置く。

BEGIN;

UPDATE certifications SET official_url = 'https://www.jstqb.jp/' WHERE id IN (1, 23, 24);
UPDATE certifications SET official_url = 'https://istqb.org/certifications/certification-list' WHERE id IN (2, 25, 84, 57);
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/fe/index.html' WHERE id = 22;
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/ip/index.html' WHERE id = 3;
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/sg/index.html' WHERE id = 4;
UPDATE certifications SET official_url = 'https://www.ipa.go.jp/shiken/sc/index.html' WHERE id = 83;

UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-solutions-architect-associate/' WHERE id = 26;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-developer-associate/' WHERE id = 27;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-cloudops-engineer-associate/' WHERE id = 28;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/' WHERE id = 30;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-cloud-practitioner/' WHERE id = 5;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-ai-practitioner/' WHERE id = 6;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-solutions-architect-professional/' WHERE id = 58;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-devops-engineer-professional/' WHERE id = 59;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-generative-ai-developer-professional/' WHERE id = 127;
UPDATE certifications SET official_url = 'https://aws.amazon.com/certification/certified-security-specialty/' WHERE id = 90;

UPDATE certifications SET official_url = 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html' WHERE id = 31;
UPDATE certifications SET official_url = 'https://www.cisco.com/c/en/us/training-events/training-certifications/certifications/professional.html' WHERE id = 60;

UPDATE certifications SET official_url = 'https://www.oracle.com/jp/education/certification/certifications-list/' WHERE id IN (32, 33, 34, 7, 8, 61, 62, 91);

UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/cloud-and-ai-security-engineer-associate/' WHERE id = 35;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-network-engineer-associate/' WHERE id = 36;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator' WHERE id = 37;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-cloud-developer-associate/' WHERE id = 38;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/windows-server-administrator-associate/' WHERE id = 39;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-database-administrator-associate/' WHERE id = 40;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/identity-and-access-administrator/' WHERE id = 44;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/security-operations-analyst/' WHERE id = 45;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/information-security-administrator/' WHERE id = 46;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/' WHERE id = 9;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-data-fundamentals/' WHERE id = 10;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/' WHERE id = 19;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/security-compliance-and-identity-fundamentals/' WHERE id = 11;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-for-sap-workloads-specialty/' WHERE id = 86;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-virtual-desktop-specialty/' WHERE id = 87;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-solutions-architect-expert/' WHERE id = 63;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/devops-engineer-expert/' WHERE id = 64;
UPDATE certifications SET official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/cybersecurity-architect-expert/' WHERE id = 65;

UPDATE certifications SET official_url = 'https://www.lpi.org/' WHERE id IN (47, 12, 67);
UPDATE certifications SET official_url = 'https://linuc.org/' WHERE id IN (48, 13, 68);
UPDATE certifications SET official_url = 'https://www.pythonic-exam.com/' WHERE id IN (49, 50, 14, 15);
UPDATE certifications SET official_url = 'https://www.sikaku.gr.jp/' WHERE id IN (52, 17, 71);

UPDATE certifications SET official_url = 'https://www.isc2.org/Certifications/SSCP' WHERE id = 54;
UPDATE certifications SET official_url = 'https://www.isc2.org/Certifications/CC' WHERE id = 18;
UPDATE certifications SET official_url = 'https://www.isc2.org/Certifications/CISSP' WHERE id = 94;
UPDATE certifications SET official_url = 'https://www.isc2.org/Certifications/CCSP' WHERE id = 72;
UPDATE certifications SET official_url = 'https://www.isc2.org/Certifications/CSSLP' WHERE id = 73;

UPDATE certifications SET official_url = 'https://www.pmi.org/certifications/project-management-pmp' WHERE id = 92;
UPDATE certifications SET official_url = 'https://www.cncf.io/training/certification/cka/' WHERE id = 93;

UPDATE certifications SET official_url = 'https://claude.com/resources/articles/four-role-based-claude-certifications' WHERE id IN (124, 125, 126, 66);

COMMIT;
