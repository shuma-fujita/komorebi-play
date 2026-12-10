# Komorebi Play

ゲーム操作・キャラクター・NPC・ゲーム進行・統合実機画面を担当する。

固定移行元: komorebi e6c7c6af063ecfae0708c80867df939dbf0e0c1e / Engine aeb84fc88f3e60c9c5a0717815ab2dd5e3a3551e / World 2582c339a39afe16986df7b05b8106cfff366a62。

旧UIと操作仕様を維持し、WorldとEngineに接続する。専用Labは追加しない。Builderの編集・認証は移植対象外。現在は移行中、Pages・実機未検証。

Playの統合起動ページを追加。Actionsで構文・固定依存・NPC1000体・衝突・キャラクターgeometryを検証し、成功後Pagesへ配信する。Pages設定が必要な場合はSettingsからGitHub Actionsを選択。実機未確認。
