# Study Portal の追加専用保存

NEXUS Chrome 1.4.0 のクラウド登録は、未登録の項目と照合した版番号・更新日時を `study_portal_append` に送ります。通常同期による保存は既存の `study_portal_commit` を使います。

## 適用

追加マイグレーションは `supabase/migrations/20261216000100_study_portal_append.sql` です。既存の `study_portal_state`、`study_portal_history`、`study_portal_commit(bigint,jsonb)` に依存します。適用時の既存行の書き換えや再計算はありません。

1. 隔離Supabaseで既存スキーマに対して同じマイグレーションを実行し、追加、衝突、拒否後の原子性、履歴保全、アカウント分離を検証します。PRの `NEXUS disposable local Supabase fixture` がこの検査を実行します。
2. 本番では対象プロジェクトと既存の契約を確認してから、権限のある担当者が追加マイグレーションを適用します。関数のシグネチャ、`SECURITY INVOKER`、実行権限を読み取り専用で照合します。実データを使う保存試験は不要です。
3. Portalの公開資産と拡張の配布は、関数が本番で利用できることを確認した後に行います。関数が未適用の場合、拡張のクラウド保存はエラーを表示し、旧APIを経由する再送信は行いません。

## 復旧

Portalと拡張を戻した後で、追加した関数が不要であれば次を実行します。既存の通常同期・履歴スキーマを維持し、登録に成功した学習データには触れません。

```sql
begin;
drop function public.study_portal_append(bigint, timestamptz, jsonb);
drop function public.study_portal_additions(jsonb, jsonb);
commit;
```
