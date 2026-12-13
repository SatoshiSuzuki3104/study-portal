-- Operator-only observation ACL audit. No data reads or privilege changes.
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';

WITH targets(name) AS (
    VALUES ('world500_records'), ('world500_revisions'),
           ('world500_runs'), ('world502_backfill_jobs')
),
roles(name) AS (VALUES ('anon'), ('authenticated')),
tables AS (
    SELECT name, pg_catalog.to_regclass('public.' || name) AS oid
    FROM targets
),
writers(signature) AS (
    VALUES ('public.world500_ingest(jsonb)'),
           ('public.world500_log(jsonb)'),
           ('public.world502_enqueue(text,text,date,date)'),
           ('public.world502_claim(text,text,text,integer)'),
           ('public.world502_finish(text,text,text,date,text,integer,text)')
),
functions AS (
    SELECT signature, pg_catalog.to_regprocedure(signature) AS oid
    FROM writers
),
checks AS (
    SELECT 'rls:' || t.name AS check_name,
           c.relrowsecurity AND c.relkind = 'r' AS ok
    FROM tables t LEFT JOIN pg_catalog.pg_class c ON c.oid = t.oid
    UNION ALL
    SELECT 'read:' || r.name || ':' || t.name,
           pg_catalog.has_table_privilege(r.name, t.oid, 'SELECT')
    FROM tables t CROSS JOIN roles r
    UNION ALL
    SELECT 'no_write:' || r.name || ':' || t.name,
           NOT (
               pg_catalog.has_table_privilege(
                   r.name, t.oid, 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'
               )
               OR pg_catalog.has_any_column_privilege(r.name, t.oid, 'INSERT,UPDATE,REFERENCES')
           )
    FROM tables t CROSS JOIN roles r
    UNION ALL
    SELECT 'no_rpc:' || r.name || ':' || f.signature,
           NOT pg_catalog.has_function_privilege(r.name, f.oid, 'EXECUTE')
    FROM functions f CROSS JOIN roles r
    UNION ALL
    SELECT 'service_rpc:' || f.signature,
           pg_catalog.has_function_privilege('service_role', f.oid, 'EXECUTE')
    FROM functions f
    UNION ALL
    SELECT 'invoker:' || f.signature, NOT p.prosecdef
    FROM functions f LEFT JOIN pg_catalog.pg_proc p ON p.oid = f.oid
    UNION ALL
    SELECT 'no_rls_bypass:' || r.name,
           NOT (p.rolsuper OR p.rolbypassrls)
    FROM roles r LEFT JOIN pg_catalog.pg_roles p ON p.rolname = r.name
)
SELECT statement_timestamp() AS measured_at, check_name,
       CASE WHEN ok IS TRUE THEN 'PASS'
            WHEN ok IS FALSE THEN 'FAIL'
            ELSE 'UNKNOWN' END AS status
FROM checks
ORDER BY check_name;

COMMIT;
