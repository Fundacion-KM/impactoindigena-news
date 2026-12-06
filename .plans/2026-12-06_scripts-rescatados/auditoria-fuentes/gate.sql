-- Simulación: ¿qué habría hecho un filtro léxico sobre source_title ANTES de evaluar con el modelo?
-- Lista de términos deliberadamente amplia (nombres de pueblos incluidos). 'indian'/'india' NO entra.
create temp table gen as
select f.id, btrim(f.title) t from feeds f where f.active and btrim(f.title) in
 ('Radio Bio Bio','The Hindu','Times of India','Premium Times','El Mostrador','La Tercera','TeleSUR','Kathmandu Post','africanews','Radio Universidad de Chile','Rappler','Prensa Latina','El Desconcierto','Desierto FM','Merco Press','The Guardian – Environment','Eco-Business','Alaska News','Página 12','Pew Research Center','Canary Media','Global Voices','Inside Climate News','Climate Home News','Carbon Brief','Lowy Interpreter','Yale E360','Le Monde Diplomatique','Minería y Desarrollo','CIPER Chile');
\set rx '(ind[ií]gen|mapuche|mapudungun|pueblos? originari|naciones? originari|aborigin|first nations?|native (american|people|communit|land|title)|tribal|tribe|adivasi|scheduled tribe|inuit|m[aā]ori|s[aá]mi|quechua|aymara|guaran[ií]|wayuu|rapa ?nui|pehuenche|lafkenche|huilliche|diaguita|kawésqar|yagán|selk.?nam|kunza|likan|atacame|yanomami|ashaninka|ash[aá]ninka|mapuch|amazon(ia|ian)? (communit|peoples?)|ancestral|territorio ancestral|land rights|derechos territoriales|convenio 169|consulta previa|consentimiento libre|fpic|undrip|declaraci[oó]n de .* pueblos|orang asli|dayak|papuan|bedouin|nomad|hill tribes?|janajati|madhesi|tharu|santhal|gond |bhil |munda |oraon|khasi|naga |garo |bodo |ainu|igorot|lumad|moro |sherpa|dalit)'
select g.t,
  count(*) total,
  count(*) filter (where s.status='published') pub,
  count(*) filter (where s.source_title ~* :'rx') pasa_total,
  count(*) filter (where s.status='published' and s.source_title ~* :'rx') pub_pasa
from stories s join gen g on g.id=s.feed_id
where s.created_at >= timestamp '2026-08-28'
group by g.t order by total desc;
