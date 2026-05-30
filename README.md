# 三行ノート

概念を3行に凝縮して暗記するPWAフラッシュカードアプリ。

## 機能

- **カード作成** — タイトル（概念・単語）＋3行の説明を入力
- **一覧表示** — タップで3行を展開、検索フィルター付き
- **復習モード** — 概念を見て思い出し→1行ずつ確認→覚えているか自己評価
- **マスター度管理** — ✕覚えていない / △うろ覚え / ○完璧 の3段階
- **フィルター** — 復習モードでマスター度別にフィルタリング
- **PWA対応** — ホーム画面に追加してオフライン動作

## セットアップ

### 1. Neon DBを作成
[neon.tech](https://neon.tech) でアカウント作成 → 新規プロジェクト → 接続文字列をコピー

### 2. 環境変数を設定
```bash
cp .env.example .env.local
# DATABASE_URL を編集
```

### 3. ローカル起動
```bash
npm install
npm run dev
# → http://localhost:3000 にアクセス
```

### 4. Vercelにデプロイ
```bash
# Vercel CLIの場合
npx vercel --prod

# または GitHub連携
# 1. GitHubにpush
# 2. vercel.com でインポート
# 3. 環境変数 DATABASE_URL を設定
```

初回アクセス時に `/api/init` が自動的にDBテーブルを作成します。

## 技術スタック

- **フレームワーク**: Next.js 15 (App Router)
- **DB**: Neon (PostgreSQL Serverless)
- **スタイル**: CSS Variables (Tailwind最小利用)
- **PWA**: manifest.json + Service Worker
- **デプロイ**: Vercel
