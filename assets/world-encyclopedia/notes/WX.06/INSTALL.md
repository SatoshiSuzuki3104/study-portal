# 適用前の手順（revision 2 条件付き候補）
1. 現行公開mainで2026-12-08に確認したWX.06の本文/statusはrevision 1・作成中。適用直前に最新HEAD・マスタ・台帳・旧本文・status・基盤を再取得し、全差分を確認する。既存の最新版がrevision 2以上なら本ZIPの適用を停止、最新版を保存して必要な差分を統合し現行最大+1へ更新する。旧版の独自内容・図を失わないことを確認する。
2. リポジトリ外で展開し、実リポジトリに対し `python validate.py --repo <latest-repo> --pack <unpacked>` および `python editorial_validate.py --repo <latest-repo> --pack <unpacked>` を実行する。旧図は削除しない。今回の図名はr2-で分離した。
3. 本番承認にはERA5実データと実Portal表示、学習状態・オフライン・他機能を検証する。確認済みの範囲を超えてstatusを変更しない。
4. 承認後に対象の本文、status、図、個別notesを同一コミットへ含める。共有ファイル、DB、Actions、キーは変更不要。公開後はPages配信、キャッシュ、対象記事と旧記事を確認。今回のZIPは未コミット・未公開。
