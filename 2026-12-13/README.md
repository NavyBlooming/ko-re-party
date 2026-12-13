# 7カ国ピザパーティー 共有ページ（レビュー用切り出し）

公開中のページ: https://pizza-party.pizza-party.workers.dev/

会社のピザパーティー用に作った、ログイン不要の共有ページです。
7カ国のピザのレシピと買い物リストがあり、チェック状態と国ごとの枚数が
開いている全員にリアルタイム共有されます（Cloudflare Workers + Durable Objects）。

## ファイル構成

- `body.html` … ページ本体（HTML/CSS/JS。メニュー・レシピ・買い物リストのデータと描画）
- `client.js` … 共有まわり（WebSocket接続、チェックと枚数の同期、コピー機能）
- `build.mjs` … body.html の `/*CLIENT*/` に client.js を差し込み、`src/page.js` を生成
- `src/index.js` … Worker本体。Durable Object `Room` がチェックと枚数を保持して全員に配信
- `public/img/` … ピザのイラスト（静的アセット）
- `wrangler.jsonc` … Workers設定（Durable Objectバインディング、アセット）

## ビルドとデプロイ

```sh
npm install
npm run deploy   # node build.mjs && wrangler deploy
```

## 振り返り

[振り返り.md](振り返り.md) に、次回への反省点とチェックリストをまとめています。

## レビューしてほしい観点

- 枚数を変えたときの分量計算（レシピ材料と買い物リスト集約）の正しさ・分かりやすさ
- 共有まわり（WebSocket、再接続、入力中の上書き防止）の堅牢さ
- スマホでの表示・操作性（カード、枚数フォーム、タブ切り替え）
- セキュリティ面（合言葉なしの公開ページとして、荒らし対策の要否など）
- その他、気づいた改善点

指摘は「ファイル名と該当箇所、問題、直し方の案」の形だと助かります。
