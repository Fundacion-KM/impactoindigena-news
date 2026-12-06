create temp table gen as
select f.id from feeds f where f.active and btrim(f.title) in
 ('Radio Bio Bio','The Hindu','Times of India','Premium Times','El Mostrador','La Tercera','TeleSUR','Kathmandu Post','africanews','Radio Universidad de Chile','Rappler','Prensa Latina','El Desconcierto','Desierto FM','Merco Press','The Guardian – Environment','Eco-Business','Alaska News','Página 12','Pew Research Center','Canary Media','Global Voices','Inside Climate News','Climate Home News','Carbon Brief','Lowy Interpreter','Yale E360','Le Monde Diplomatique','Minería y Desarrollo','CIPER Chile');
\set rx '(ind[ií]gen|mapuche|mapudungun|pueblos? originari|naciones? originari|aborigin|first nations?|native (american|people|communit|land|title)|tribal|tribe|adivasi|scheduled tribe|inuit|m[aā]ori|s[aá]mi|quechua|aymara|guaran[ií]|wayuu|rapa ?nui|pehuenche|lafkenche|huilliche|diaguita|kawésqar|yagán|selk.?nam|yanomami|ash[aá]ninka|ancestral|land rights|derechos territoriales|convenio 169|consulta previa|consentimiento libre|fpic|undrip|orang asli|dayak|papuan|janajati|ainu|igorot|lumad)'
with c as (
  select s.status, regexp_count(coalesce(s.source_title,'')||' '||coalesce(s.source_content,''), :'rx', 1, 'i') n
  from stories s join gen g on g.id=s.feed_id where s.created_at >= timestamp '2026-08-28' and s.source_content is not null)
select 'evaluadas (con cuerpo extraído)', count(*), count(*) filter (where status='published') from c
union all select 'pasan con >=1 término en cuerpo/título', count(*) filter (where n>=1), count(*) filter (where status='published' and n>=1) from c
union all select 'pasan con >=2', count(*) filter (where n>=2), count(*) filter (where status='published' and n>=2) from c
union all select 'pasan con >=3', count(*) filter (where n>=3), count(*) filter (where status='published' and n>=3) from c
union all select 'pasan con >=5', count(*) filter (where n>=5), count(*) filter (where status='published' and n>=5) from c;
