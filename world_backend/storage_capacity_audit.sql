-- Operator-only, read-only PostgreSQL capacity snapshot. Never run as a migration.
-- No application row scan, credentials, cleanup, or schema change.
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';

WITH targets(name) AS (
    VALUES ('world500_records'), ('world500_revisions'),
           ('world500_runs'), ('world502_backfill_jobs')
),
relations AS (
    SELECT t.name, c.oid, s.n_live_tup, s.n_dead_tup
    FROM targets t
    LEFT JOIN pg_catalog.pg_namespace n ON n.nspname = 'public'
    LEFT JOIN pg_catalog.pg_class c
      ON c.relnamespace = n.oid AND c.relname = t.name AND c.relkind = 'r'
    LEFT JOIN pg_catalog.pg_stat_all_tables s ON s.relid = c.oid
),
sizes AS (
    SELECT name, oid, n_live_tup, n_dead_tup,
           pg_catalog.pg_relation_size(oid) AS heap_bytes,
           pg_catalog.pg_table_size(oid) AS table_bytes,
           pg_catalog.pg_indexes_size(oid) AS index_bytes,
           pg_catalog.pg_total_relation_size(oid) AS total_bytes
    FROM relations
),
totals AS (
    SELECT count(oid) AS present_tables,
           sum(total_bytes) AS measured_observation_bytes
    FROM sizes
)
SELECT statement_timestamp() AS measured_at,
       s.name AS table_name,
       CASE WHEN s.oid IS NULL THEN 'NOT_FOUND' ELSE 'MEASURED' END AS status,
       s.n_live_tup AS estimated_live_rows,
       s.n_dead_tup AS estimated_dead_rows,
       s.heap_bytes,
       s.table_bytes - s.heap_bytes AS toast_and_auxiliary_bytes,
       s.index_bytes,
       s.total_bytes,
       t.present_tables,
       t.measured_observation_bytes,
       pg_catalog.pg_database_size(current_database()) AS database_bytes
FROM sizes s CROSS JOIN totals t
ORDER BY s.name;

COMMIT;
