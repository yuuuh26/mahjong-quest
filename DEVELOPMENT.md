# 開発と復旧

Node 24、ES modules、esbuild。npm ci --ignore-scripts → npm audit → npm test → npm run build。distだけをHTTP配信。Python 3.11以上、Playwright、Chromeを用意し CHROME 環境変数にブラウザ実行ファイルを設定して python tests/mobile.py。任意のCAPTUREは既存の画像出力先。テストは一時コピーをサブパスで配信し、端末幅6種とオフライン、復元、更新、切戻しを検証する。

src/engine.js は進行・評価、lessons.js は教材、art.js は牌、app.js は表示、state.js は保存形式v1。乱数列と手順から対局を再現するため変更時は旧版再生経路を保持する。依存のMIT表示をビルド時に同梱。

作業ブランチのPRを検査し、対象差分と先端を確認してmainへ統合。PagesのSourceはGitHub Actions。mainで再検査し合格したdistのみ配信する。別アプリの設定や鍵は不要。失敗したら最初の失敗工程を同じPRで再現する。公開後はURL、版、手牌、既存記録を照合する。

更新は全タブ終了後に有効。キャッシュ名は配布内容から生成し専用接頭辞だけを掃除する。問題があればJSONを保全し、正常版へのrevertをPRで再検査して同一URLに再公開する。サイトデータは消去しない。復元は別プロファイルで試し、件数と中断局を比較後に本人が確認する。実機と本番復旧は別途検証が必要。
