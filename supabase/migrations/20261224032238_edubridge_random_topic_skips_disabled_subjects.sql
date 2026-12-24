-- "Random topic" could open topics in courses that are switched off.
create or replace function edubridge.get_random_topic()
returns table(id uuid, subject_slug text)
language plpgsql security definer set search_path to 'edubridge'
as $function$
begin
  return query
  select t.id, s.slug as subject_slug
  from topics t
  inner join chapters c on t.chapter_id = c.id
  inner join subjects s on c.subject_id = s.id and s.slug is not null
  where s.is_disabled is not true
  order by random()
  limit 1;
end;
$function$;
