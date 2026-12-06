\copy (
with s as (
  select feed_id,
    count(*) total,
    count(*) filter (where status='published') pub,
    count(*) filter (where status='rejected') rej,
    count(*) filter (where status='fetched') fet,
    count(*) filter (where created_at >= timestamp '2026-10-27') v30,
    count(*) filter (where created_at >= timestamp '2026-08-28') v90,
    count(*) filter (where status='published' and created_at >= timestamp '2026-10-27') p30,
    count(*) filter (where status='published' and created_at >= timestamp '2026-08-28') p90,
    max(created_at) ultima_vista,
    max(created_at) filter (where status='published') ultima_pub,
    round(avg(relevance) filter (where status='published')::numeric,1) rel_pub
  from stories group by feed_id)
select f.id, btrim(f.title) title, f.active, i.name issue, f.region::text region, coalesce(f.feed_category,'') cat,
  f.language lang, f.crawl_interval_hours hrs,
  f.created_at::date creado,
  coalesce(f.last_successful_crawl_at::date::text,'NUNCA') ult_ok,
  f.consecutive_failed_crawls fallos, f.consecutive_empty_crawls vacios,
  coalesce(replace(left(f.last_crawl_error,70),',',';'),'') err,
  coalesce(f.last_crawl_result,'') resultado,
  coalesce(s.total,0) total, coalesce(s.pub,0) pub, coalesce(s.rej,0) rej, coalesce(s.fet,0) fet,
  coalesce(s.v30,0) v30, coalesce(s.v90,0) v90, coalesce(s.p30,0) p30, coalesce(s.p90,0) p90,
  s.ultima_vista::date ult_vista, s.ultima_pub::date ult_pub, s.rel_pub,
  btrim(f.rss_url) rss
from feeds f left join s on s.feed_id=f.id left join issues i on i.id=f.issue_id
order by f.active desc, coalesce(s.pub,0) desc, f.title
) to 'feeds_audit.csv' with csv header
