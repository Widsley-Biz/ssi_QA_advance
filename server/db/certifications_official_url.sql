-- certifications に公式サイトリンク列を追加し、2027年度資格表更新(cert_table_2027_update.sql)で
-- 新規追加した15件の説明文・公式リンクを登録する。

ALTER TABLE certifications ADD COLUMN IF NOT EXISTS official_url text;

BEGIN;

UPDATE certifications SET
  description = 'AI投資の評価・事業活用・組織への浸透を担うビジネス人材向けに、技術知識を前提としないAI活用力を証明するAWS認定資格です。',
  official_url = 'https://aws.amazon.com/certification/certified-ai-business-strategist/'
WHERE name = 'AWS Certified AI Business Strategist';

UPDATE certifications SET
  description = 'コードを書かないビジネス職向けに、Microsoft 365 Copilot等の生成AIツールを業務で活用する力を証明するMicrosoft認定資格です。',
  official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/ai-business-professional/'
WHERE name = 'Microsoft Certified: AI Business Professional';

UPDATE certifications SET
  description = '技術者でなくても取得できる、生成AIの基礎知識とGoogle Cloudの生成AIサービス活用力を証明するGoogle Cloud認定資格です。',
  official_url = 'https://cloud.google.com/learn/certification/generative-ai-leader'
WHERE name = 'Google Cloud Generative AI Leader';

UPDATE certifications SET
  description = 'ITサービスマネジメントの基礎知識とベストプラクティスを証明する、AXELOS/PeopleCertによる国際資格です。',
  official_url = 'https://www.peoplecert.org/credentials/itil-4-foundation'
WHERE name = 'ITIL 4 Foundation';

UPDATE certifications SET
  description = 'AIを利用したシステム(機械学習モデル等)そのものをテストする知識を証明するISTQB認定資格です(ISTQB Foundation Levelが前提)。',
  official_url = 'https://istqb.org/certifications/artificial-inteligence-tester/'
WHERE name = 'ISTQB Certified Tester AI Testing (CT-AI)';

UPDATE certifications SET
  description = '生成AI・LLMをソフトウェアテストの実務(プロンプト設計・テスト基盤構築等)に活用する知識を証明するISTQB認定資格です。',
  official_url = 'https://istqb.org/certifications/certification-list'
WHERE name = 'ISTQB Certified Tester Testing with Generative AI (CT-GenAI)';

UPDATE certifications SET
  description = 'Microsoft Foundry等を用いてAzure上でAIアプリ・AIエージェントを設計・開発・運用する力を証明するMicrosoft認定資格です。',
  official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/'
WHERE name = 'Microsoft Certified: Azure AI Apps and Agents Developer Associate';

UPDATE certifications SET
  description = 'Azure上で機械学習・生成AIソリューションの運用基盤(MLOps/GenAIOps)を構築・運用する力を証明するMicrosoft認定資格です(旧DP-100後継)。',
  official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/operationalizing-machine-learning-and-generative-ai-solutions/'
WHERE name = 'Microsoft Certified: Machine Learning Operations Engineer Associate';

UPDATE certifications SET
  description = 'コードを書かない事業責任者向けに、Microsoft 365 CopilotやAzure AIを用いた全社的なAI変革を主導する力を証明するMicrosoft認定資格です。',
  official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/ai-transformation-leader/'
WHERE name = 'Microsoft Certified: AI Transformation Leader';

UPDATE certifications SET
  description = 'Terraformを用いたインフラのコード化(IaC)に関する基礎知識とスキルを証明するHashiCorp認定資格です。',
  official_url = 'https://developer.hashicorp.com/certifications/terraform-associate'
WHERE name = 'HashiCorp Certified: Terraform Associate';

-- 注意: Web調査の結果、Anthropic社の現行ラインナップはCCAO-F/CCDV-F/CCAR-F/CCAR-Pの4種のみで、
-- 「Claude Certified Developer – Professional」に該当する公式資格ページは2026-12時点で確認できなかった。
-- 公式リンクは空のままとし、確認待ちである旨だけ記載する。
UPDATE certifications SET
  description = 'Claude(Anthropic社)を用いたアプリ・エージェント開発の実務知識を証明する資格として掲載されていますが、2026年12月時点でAnthropic公式サイト上に本資格(Developer–Professional)の情報は確認できていません(要確認)。'
WHERE name = 'Claude Certified Developer – Professional';

-- 高度情報技術マネジメント/データ・AI/システムの3区分は、IPAの個別試験名ではなく
-- Widsley社内で複数の高度情報処理技術者試験(IPA)をまとめた独自の区分。
-- 公式リンクはIPAの試験区分一覧ページを暫定で設定(個別試験の詳細はそちらから確認)。
UPDATE certifications SET
  description = 'プロジェクトマネージャ試験・ITサービスマネージャ試験・ITストラテジスト試験など、マネジメント系の高度情報処理技術者試験(IPA)をまとめた社内区分です。',
  official_url = 'https://www.ipa.go.jp/shiken/kubun/list.html'
WHERE name = '高度情報技術マネジメント試験';

UPDATE certifications SET
  description = 'データベーススペシャリスト試験など、データ・AI系の高度情報処理技術者試験(IPA)をまとめた社内区分です。',
  official_url = 'https://www.ipa.go.jp/shiken/kubun/list.html'
WHERE name = '高度情報技術データ・AI試験';

UPDATE certifications SET
  description = 'ネットワークスペシャリスト試験・システムアーキテクト試験・システム監査技術者試験など、システム系の高度情報処理技術者試験(IPA)をまとめた社内区分です。',
  official_url = 'https://www.ipa.go.jp/shiken/kubun/list.html'
WHERE name = '高度情報技術システム試験';

UPDATE certifications SET
  description = '複数のAIエージェントが連携する本番運用レベルのマルチエージェントAIシステムを設計・構築・運用する力を証明するMicrosoft認定資格(Expertレベル)です。',
  official_url = 'https://learn.microsoft.com/en-us/credentials/certifications/exams/ai-500/'
WHERE name = 'Microsoft Certified: Multi-Agent AI Solutions Expert';

COMMIT;
