-- 資格表 2027年度 後続案（ボード承認用ドラフト、2026-12-01版PDF）への更新
-- 対象は報奨金付きの正式テーブルのみ(sort_order < 100の行)。
-- sort_order >= 100 の「その他候補」群はこのPDFの対象外のため一切触れない。
-- 既存のuser_certifications紐付けを保つため、改名・再分類は UPDATE で対応し、
-- 新規INSERTにはしない。完全に姿を消した資格はactive=falseの論理削除のみ行う
-- (既存のマイページ表示を壊さないため、物理削除はしない)。

BEGIN;

-- ============================================================
-- 1. 改名・再分類(同一資格が名称/カテゴリ変更された行をUPDATE)
-- ============================================================

-- entry: 一旦非表示だったAzure AI Fundamentalsを復活、カテゴリをAI系→ベンダー系に
UPDATE certifications SET category = 'ベンダー系', active = true WHERE id = 19;

-- associate: JSTQB Advanced Levelのシラバス名称変更(テストマネージャ→テストマネジメント)
UPDATE certifications SET name = 'JSTQB Advanced Level テストマネジメント' WHERE id = 24;

-- associate: 表記ゆれ修正(ハイフン前のスペース抜け)
UPDATE certifications SET name = 'AWS Certified CloudOps Engineer - Associate' WHERE id = 28;

-- associate: Oracle試験バージョン更新 SE11→SE25
UPDATE certifications SET name = 'Oracle Certified Java Programmer, Silver SE 25' WHERE id = 34;

-- professional: JSTQB Specialist→JSTQB/ISTQB Advanced Level (CTAL-TAE)への名称統合
UPDATE certifications SET name = 'JSTQB / ISTQB Advanced Level テスト自動化エンジニア (CTAL-TAE)' WHERE id = 57;

-- professional: Oracle試験バージョン更新 SE11→SE25
UPDATE certifications SET name = 'Oracle Certified Java Programmer, Gold SE 25' WHERE id = 62;

-- professional: LinuCレベル3の試験区分追記(3PS/3SS)
UPDATE certifications SET name = 'LinuCレベル3（3PS / 3SS）' WHERE id = 68;

-- ============================================================
-- 2. 新規追加
-- ============================================================

INSERT INTO certifications (name, level, category, reward, sort_order, active) VALUES
  ('AWS Certified AI Business Strategist', 'entry', 'ベンダー系', '報奨金10,000円', 5, true),
  ('Microsoft Certified: AI Business Professional', 'entry', 'ベンダー系', '報奨金10,000円', 12, true),
  ('Google Cloud Generative AI Leader', 'entry', 'ベンダー系', '報奨金10,000円', 14, true),
  ('ITIL 4 Foundation', 'entry', 'ベンダーニュートラル系', '報奨金10,000円', 21, true),

  ('ISTQB Certified Tester AI Testing (CT-AI)', 'associate', 'QA推奨', '報奨金30,000円', 5, true),
  ('ISTQB Certified Tester Testing with Generative AI (CT-GenAI)', 'associate', 'QA推奨', '報奨金30,000円', 6, true),
  ('Microsoft Certified: Azure AI Apps and Agents Developer Associate', 'associate', 'ベンダー系', '報奨金30,000円', 19, true),
  ('Microsoft Certified: Machine Learning Operations Engineer Associate', 'associate', 'ベンダー系', '報奨金30,000円', 20, true),
  ('Microsoft Certified: AI Transformation Leader', 'associate', 'ベンダー系', '報奨金30,000円', 21, true),
  ('HashiCorp Certified: Terraform Associate', 'associate', 'ベンダー系', '報奨金30,000円', 29, true),

  ('Claude Certified Developer – Professional', 'professional', 'ベンダー系', '報奨金40,000円', 12, true),

  ('高度情報技術マネジメント試験', 'expert', '国家資格', '毎月10,000円（2つ目から5,000円）', 1, true),
  ('高度情報技術データ・AI試験', 'expert', '国家資格', '毎月10,000円（2つ目から5,000円）', 2, true),
  ('高度情報技術システム試験', 'expert', '国家資格', '毎月10,000円（2つ目から5,000円）', 3, true),
  ('Microsoft Certified: Multi-Agent AI Solutions Expert', 'expert', 'ベンダー系', '毎月10,000円（2つ目から5,000円）', 8, true);

-- ============================================================
-- 3. 廃止(論理削除。active=falseのみ。名称・sort_orderは変更しない)
-- ============================================================

UPDATE certifications SET active = false WHERE id IN (
  16,   -- entry: HTML5プロフェッショナル認定試験 レベル1(試験終了)
  29,   -- associate: AWS Certified Data Engineer - Associate
  42,   -- associate: Microsoft Certified: Fabric Analytics Engineer Associate
  43,   -- associate: Microsoft Certified: Fabric Data Engineer Associate
  51,   -- associate: HTML5プロフェッショナル認定試験 レベル2(試験終了)
  56,   -- professional: 応用情報技術者試験
  69,   -- professional: Meta Front-End Developer Professional Certificate
  74,   -- professional: Professional Cloud Developer
  76,   -- expert: データベーススペシャリスト試験(高度情報技術データ・AI試験に統合)
  77,   -- expert: ネットワークスペシャリスト試験(高度情報技術システム試験に統合)
  78,   -- expert: プロジェクトマネージャ試験(高度情報技術マネジメント試験に統合)
  79,   -- expert: システムアーキテクト試験(高度情報技術システム試験に統合)
  80,   -- expert: ITストラテジスト試験(高度情報技術マネジメント試験に統合)
  81,   -- expert: ITサービスマネージャ試験(高度情報技術マネジメント試験に統合)
  82,   -- expert: システム監査技術者試験(高度情報技術システム試験に統合)
  85,   -- expert: AWS Certified Advanced Networking - Specialty
  88    -- expert: Microsoft Certified: Azure Cosmos DB Developer Specialty
);

-- ============================================================
-- 4. 並び順(sort_order)を新資格表の掲載順に合わせて再採番
--    (廃止行・sort_order>=100の「その他候補」群は対象外)
-- ============================================================

-- entry
UPDATE certifications SET sort_order = 6  WHERE id = 7;   -- Oracle Master Bronze
UPDATE certifications SET sort_order = 7  WHERE id = 8;   -- Oracle Certified Java Programmer, Bronze SE
UPDATE certifications SET sort_order = 8  WHERE id = 9;   -- Microsoft Certified: Azure Fundamentals
UPDATE certifications SET sort_order = 9  WHERE id = 10;  -- Microsoft Certified: Azure Data Fundamentals
UPDATE certifications SET sort_order = 10 WHERE id = 19;  -- Microsoft Certified: Azure AI Fundamentals
UPDATE certifications SET sort_order = 11 WHERE id = 11;  -- Microsoft Certified: Security, Compliance, and Identity Fundamentals
UPDATE certifications SET sort_order = 13 WHERE id = 124; -- Claude Certified Associate – Foundations
UPDATE certifications SET sort_order = 15 WHERE id = 12;  -- LPIC-1
UPDATE certifications SET sort_order = 16 WHERE id = 13;  -- LinuCレベル1
UPDATE certifications SET sort_order = 17 WHERE id = 14;  -- Pythonエンジニア認定基礎試験
UPDATE certifications SET sort_order = 18 WHERE id = 15;  -- Pythonエンジニア認定データ分析試験
UPDATE certifications SET sort_order = 19 WHERE id = 17;  -- Javaプログラミング能力認定試験 3級
UPDATE certifications SET sort_order = 20 WHERE id = 18;  -- Certified in Cybersecurity (CC)
UPDATE certifications SET sort_order = 22 WHERE id = 20;  -- 生成AIプラクティショナー 社内認定資格
UPDATE certifications SET sort_order = 23 WHERE id = 21;  -- Playwright 社内認定資格

-- associate
UPDATE certifications SET sort_order = 7  WHERE id = 26;  -- AWS Certified Solutions Architect - Associate
UPDATE certifications SET sort_order = 8  WHERE id = 27;  -- AWS Certified Developer - Associate
UPDATE certifications SET sort_order = 9  WHERE id = 28;  -- AWS Certified CloudOps Engineer - Associate
UPDATE certifications SET sort_order = 10 WHERE id = 30;  -- AWS Certified Machine Learning Engineer - Associate
UPDATE certifications SET sort_order = 11 WHERE id = 31;  -- CCNA
UPDATE certifications SET sort_order = 12 WHERE id = 32;  -- Oracle Master Silver
UPDATE certifications SET sort_order = 13 WHERE id = 33;  -- Oracle Master Silver SQL
UPDATE certifications SET sort_order = 14 WHERE id = 34;  -- Oracle Certified Java Programmer, Silver SE 25
UPDATE certifications SET sort_order = 15 WHERE id = 35;  -- Microsoft Certified: Cloud and AI Security Engineer Associate
UPDATE certifications SET sort_order = 16 WHERE id = 36;  -- Microsoft Certified: Azure Network Engineer Associate
UPDATE certifications SET sort_order = 17 WHERE id = 37;  -- Microsoft Certified: Azure Administrator Associate
UPDATE certifications SET sort_order = 18 WHERE id = 38;  -- Microsoft Certified: Azure AI Cloud Developer Associate
UPDATE certifications SET sort_order = 22 WHERE id = 39;  -- Microsoft Certified: Windows Server Administrator Associate
UPDATE certifications SET sort_order = 23 WHERE id = 40;  -- Microsoft Certified: Azure Database Administrator Associate
UPDATE certifications SET sort_order = 24 WHERE id = 44;  -- Microsoft Certified: Identity and Access Administrator Associate
UPDATE certifications SET sort_order = 25 WHERE id = 45;  -- Microsoft Certified: Security Operations Analyst Associate
UPDATE certifications SET sort_order = 26 WHERE id = 46;  -- Microsoft Certified: Information Security Administrator Associate
UPDATE certifications SET sort_order = 27 WHERE id = 125; -- Claude Certified Developer – Foundations
UPDATE certifications SET sort_order = 28 WHERE id = 126; -- Claude Certified Architect – Foundations
UPDATE certifications SET sort_order = 30 WHERE id = 47;  -- LPIC-2
UPDATE certifications SET sort_order = 31 WHERE id = 48;  -- LinuCレベル2
UPDATE certifications SET sort_order = 32 WHERE id = 49;  -- Pythonエンジニア認定データ分析実践試験
UPDATE certifications SET sort_order = 33 WHERE id = 50;  -- Pythonエンジニア認定実践試験
UPDATE certifications SET sort_order = 34 WHERE id = 52;  -- Javaプログラミング能力認定試験 2級
UPDATE certifications SET sort_order = 35 WHERE id = 54;  -- Systems Security Certified Practitioner (SSCP)

-- professional
UPDATE certifications SET sort_order = 1  WHERE id = 57;  -- JSTQB / ISTQB Advanced Level テスト自動化エンジニア (CTAL-TAE)
UPDATE certifications SET sort_order = 2  WHERE id = 58;  -- AWS Certified Solutions Architect - Professional
UPDATE certifications SET sort_order = 3  WHERE id = 59;  -- AWS Certified DevOps Engineer - Professional
UPDATE certifications SET sort_order = 4  WHERE id = 127; -- AWS Certified Generative AI Developer - Professional
UPDATE certifications SET sort_order = 5  WHERE id = 60;  -- CCNP
UPDATE certifications SET sort_order = 6  WHERE id = 61;  -- Oracle Master Gold
UPDATE certifications SET sort_order = 7  WHERE id = 62;  -- Oracle Certified Java Programmer, Gold SE 25
UPDATE certifications SET sort_order = 8  WHERE id = 63;  -- Microsoft Certified: Azure Solutions Architect Expert
UPDATE certifications SET sort_order = 9  WHERE id = 64;  -- Microsoft Certified: DevOps Engineer Expert
UPDATE certifications SET sort_order = 10 WHERE id = 65;  -- Microsoft Certified: Cybersecurity Architect Expert
UPDATE certifications SET sort_order = 11 WHERE id = 66;  -- Claude Certified Architect – Professional
UPDATE certifications SET sort_order = 13 WHERE id = 67;  -- LPIC-3
UPDATE certifications SET sort_order = 14 WHERE id = 68;  -- LinuCレベル3（3PS / 3SS）
UPDATE certifications SET sort_order = 15 WHERE id = 70;  -- Pythonとネットワークの自動化基礎検定
UPDATE certifications SET sort_order = 16 WHERE id = 71;  -- Javaプログラミング能力認定試験 1級
UPDATE certifications SET sort_order = 17 WHERE id = 72;  -- Certified Cloud Security Professional (CCSP)
UPDATE certifications SET sort_order = 18 WHERE id = 73;  -- Certified Secure Software Lifecycle Professional (CSSLP)

-- expert
UPDATE certifications SET sort_order = 4  WHERE id = 83;  -- 情報処理安全確保支援士試験
UPDATE certifications SET sort_order = 5  WHERE id = 84;  -- ISTQB Certified Tester Expert Level (ISTQB EL)
UPDATE certifications SET sort_order = 6  WHERE id = 86;  -- Microsoft Certified: Azure for SAP Workloads Specialty
UPDATE certifications SET sort_order = 7  WHERE id = 87;  -- Microsoft Certified: Azure Virtual Desktop Specialty
UPDATE certifications SET sort_order = 9  WHERE id = 90;  -- AWS Certified Security - Specialty
UPDATE certifications SET sort_order = 10 WHERE id = 91;  -- Oracle Master Platinum
UPDATE certifications SET sort_order = 11 WHERE id = 92;  -- PMP® (Project Management Professional)
UPDATE certifications SET sort_order = 12 WHERE id = 93;  -- Certified Kubernetes Administrator (CKA)
UPDATE certifications SET sort_order = 13 WHERE id = 94;  -- Certified Information Systems Security Professional (CISSP)

COMMIT;
