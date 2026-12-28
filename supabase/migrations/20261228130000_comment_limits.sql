-- The longest text each field takes, whoever sends it. Above what the forms allow, so only runaway text is refused.
do $$
declare
  r record;
begin
  for r in select * from (values
    ('career_comments', 'comment', 2000),
    ('career_comments', 'author_name', 200),
    ('pathway_comments', 'comment', 2000),
    ('pathway_comments', 'author_name', 200)
  ) as v(tbl, col, n) loop
    execute format('alter table edubridge.%I drop constraint if exists %I', r.tbl, r.tbl || '_' || r.col || '_length');
    execute format('alter table edubridge.%I add constraint %I check (char_length(%I) <= %s)', r.tbl, r.tbl || '_' || r.col || '_length', r.col, r.n);
  end loop;
end $$;
