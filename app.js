/* La Ocapp — MVP local-first. Backend compartido: siguiente iteración con Supabase. */
const STORAGE_KEY = 'la-ocapp-data-v1';
const emptyData = () => ({ games: [], players: [], sessions: [], createdAt: new Date().toISOString() });
let data = loadData();
let currentView = 'inicio';
let recommendation = null;
let toastTimer;
let sessionTimer = null;
let timerInterval = null;

function loadData() {
  try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? { ...emptyData(), ...JSON.parse(saved) } : emptyData(); }
  catch { return emptyData(); }
}
function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function uid() { return (crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`); }
function esc(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function fmtDate(date) { if (!date) return 'Sin partidas'; const d = new Date(`${date}T12:00:00`); return d.toLocaleDateString('es-AR',{day:'2-digit',month:'short',year:'numeric'}); }
function dateInputToday() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function gameById(id) { return data.games.find(g => g.id === id); }
function playerById(id) { return data.players.find(p => p.id === id); }
function sessionsForGame(id) { return data.sessions.filter(s => s.gameId === id); }
function gamesPlayedCount() { return data.sessions.length; }
function gameWins(g) { return sessionsForGame(g.id).filter(s => ['victory','group-win','team-win'].includes(s.outcome)).length; }
function sessionsForPlayer(id) { return data.sessions.filter(s => (s.playerIds || []).includes(id)); }
function winsForPlayer(id) {
  return data.sessions.filter(s =>
    (s.outcome === 'victory' && s.winnerId === id) ||
    (s.outcome === 'team-win' && (s.winnerPlayerIds || []).includes(id)) ||
    (s.outcome === 'group-win' && (s.playerIds || []).includes(id))
  ).length;
}
function lastPlayed(g) { const arr=sessionsForGame(g.id).map(s=>s.date).filter(Boolean).sort(); return arr.at(-1) || null; }
function modeLabel(mode) { return ({competitive:'Competitivo',cooperative:'Cooperativo',semi:'Semicooperativo'}[mode] || mode || 'Sin definir'); }
function toast(message) { const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2400); }
function coverMarkup(game, extra='') {
  const colors = game?.colors || ['#37415C','#181A2F'];
  const style = `--cover-a:${esc(colors[0])};--cover-b:${esc(colors[1])}`;
  const image = game?.imageUrl ? `<img src="${esc(game.imageUrl)}" alt="Portada de ${esc(game.name)}" loading="lazy" onerror="this.remove()">` : '';
  return `<div class="game-art ${extra}" style="${style}">${image}<span class="art-letter">${esc((game?.name||'?').trim().charAt(0).toUpperCase())}</span>${extra.includes('with-count')?`<span class="art-count">${sessionsForGame(game.id).length} partidas</span>`:''}</div>`;
}
function smallCoverMarkup(game) { const colors=game?.colors||['#37415C','#181A2F']; const image=game?.imageUrl?`<img src="${esc(game.imageUrl)}" alt="" loading="lazy">`:''; return `<div class="cover" style="--cover-a:${esc(colors[0])};--cover-b:${esc(colors[1])}">${image}${(game?.name||'?').trim().charAt(0).toUpperCase()}</div>`; }
function gameStats(game) { const ss=sessionsForGame(game.id); const dates=ss.map(s=>s.date).filter(Boolean).sort(); return {plays:ss.length,last:dates.at(-1)||null}; }
function topGames(limit=4) { return [...data.games].sort((a,b)=>sessionsForGame(b.id).length-sessionsForGame(a.id).length || a.name.localeCompare(b.name)).slice(0,limit); }
function recentSessions(limit=5) { return [...data.sessions].sort((a,b)=>(b.date||'').localeCompare(a.date||'') || (b.createdAt||'').localeCompare(a.createdAt||'')).slice(0,limit); }
function playerStats(player) {
  const ss = sessionsForPlayer(player.id);
  const wins = winsForPlayer(player.id);
  const cooperativeWins = data.sessions.filter(s => s.outcome === 'group-win' && (s.playerIds || []).includes(player.id)).length;
  const losses = data.sessions.filter(s =>
    (s.outcome === 'defeat' && (s.playerIds || []).includes(player.id)) ||
    (s.outcome === 'victory' && s.winnerId !== player.id && (s.playerIds || []).includes(player.id)) ||
    (s.outcome === 'team-win' && !(s.winnerPlayerIds || []).includes(player.id) && (s.playerIds || []).includes(player.id))
  ).length;
  return { plays: ss.length, wins, losses, cooperativeWins, rate: ss.length ? Math.round(wins / ss.length * 100) : 0 };
}
function playerNickname(player) {
  const st = playerStats(player);
  if (st.plays < 5) return 'En evaluación';
  if (st.rate <= 10) return 'El Perdedor';
  if (st.cooperativeWins >= 3 && st.cooperativeWins >= Math.max(2, st.wins * 0.55)) return 'El Cooperador';
  if (st.wins >= 5 && st.rate >= 65) return 'El Verdugo';
  const mostPlayed = [...data.players].map(p => ({ id: p.id, plays: playerStats(p).plays })).sort((a,b) => b.plays-a.plays)[0];
  if (mostPlayed?.id === player.id && st.plays >= 8) return 'El Infaltable';
  if (st.losses >= 5 && st.losses > st.wins) return 'El Reincidente';
  if (st.rate >= 40 && st.rate <= 60) return 'El Equilibrado';
  return st.rate > 60 ? 'El Aspirante al trono' : 'En busca de revancha';
}
function navSet(view) { currentView=view; recommendation=null; render(); window.scrollTo({top:0,behavior:'smooth'}); }

function render() {
  const app=document.getElementById('app');
  app.innerHTML = ({inicio:renderHome,ludoteca:renderLibrary,jugadores:renderPlayers,historial:renderHistory,estadisticas:renderStats,ajustes:renderSettings}[currentView] || renderHome)();
  document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===currentView));
}
function pageHeading(eyebrow,title,subtitle,actions='') { return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="subtitle">${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`; }
function statCard(label,value,foot,icon) { return `<div class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`; }
function emptyState(icon,title,copy,buttonLabel,action) { return `<div class="empty-state"><div class="empty-icon">${icon}</div><strong>${title}</strong><p>${copy}</p>${buttonLabel?`<button class="btn primary" data-action="${action}">${buttonLabel}</button>`:''}</div>`; }
function renderHome() {
  const played=gamesPlayedCount(), nGames=data.games.length, nPlayers=data.players.length;
  const last=recentSessions(1)[0];
  const heroAction=nGames?`<button class="btn" data-action="new-session">＋ Iniciar partida</button>`:`<button class="btn" data-action="add-game">＋ Cargar primer juego</button>`;
  const top=topGames(4);
  return `${pageHeading('LA LUDOTECA DEL GRUPO','La mesa está abierta','Inventario, resultados y estadísticas. Sin excusas para elegir siempre lo mismo.',`<button class="btn primary" data-action="new-session">＋ Nueva partida</button>`)}
    <section class="hero"><div class="hero-copy"><span class="hero-kicker">La Ocapp · registro de mesa</span><h2>Se juega.<br>Se compite.<br>Se registra.</h2><p>Elegí el juego, reuní a la mesa y dejá que las estadísticas hablen.</p>${heroAction}</div><div class="hero-decoration"><div class="goose-stamp">🪿</div><span class="hero-goose goose-one">🪿</span><span class="hero-goose goose-two">🪿</span></div></section>
    <div class="stats-grid">${statCard('Juegos en la ludoteca',nGames,'En el inventario','▤')}${statCard('Partidas registradas',played,'Historial acumulado','◷')}${statCard('Jugadores',nPlayers,'En la tabla','♙')}${statCard('Última partida',last?fmtDate(last.date):'—',last?esc(gameById(last.gameId)?.name||'Juego eliminado'):'Sin registros','✦')}</div>
    <div class="section-head"><div><h2>Elegí el próximo movimiento</h2><p>La suerte, los datos o una incorporación nueva.</p></div></div>
    <div class="quick-grid"><button class="quick-card" data-action="random"><span class="quick-symbol">⚄</span><strong>Sorteo sin excusas</strong><small>Un juego al azar entre los disponibles.</small></button><button class="quick-card" data-action="recommend"><span class="quick-symbol">✧</span><strong>Elegir con criterio</strong><small>Filtrá por mesa, modalidad y frecuencia.</small></button><button class="quick-card" data-action="add-game"><span class="quick-symbol">＋</span><strong>Ampliar inventario</strong><small>Sumá un juego a la colección.</small></button></div>
    <div class="two-col"><section><div class="section-head"><div><h2>Más jugados</h2><p>La frecuencia también puntúa.</p></div><button class="text-link" data-view="ludoteca">Ver ludoteca →</button></div><div class="panel">${top.length?`<div class="game-list">${top.map(g=>{const st=gameStats(g);return `<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores</small></div><div class="row-trailing"><strong>${st.plays}</strong><br>partidas</div></div>`}).join('')}</div>`:emptyState('▤','Inventario vacío','Cargá los juegos que tiene el grupo y poné fin a la negociación eterna.','Añadir juego','add-game')}</div></section>
    <section><div class="section-head"><div><h2>Últimos resultados</h2><p>La memoria es discutible; el historial, no.</p></div><button class="text-link" data-view="historial">Ver historial →</button></div><div class="panel">${last?`<div class="activity-list">${recentSessions(4).map(s=>{const g=gameById(s.gameId);return `<div class="activity-item"><div class="activity-dot">⚄</div><div class="activity-copy"><strong>${esc(g?.name||'Juego eliminado')}</strong><p>${fmtDate(s.date)} · ${(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean).map(esc).join(', ')||'Sin participantes'}${s.winnerLabel?` · Ganó ${esc(s.winnerLabel)}`:''}</p></div></div>`}).join('')}</div>`:emptyState('◷','Todavía no hay resultados','La primera partida define la línea de base.','Iniciar partida','new-session')}</div></section></div>`;
}
function renderLibrary() {
  const games=[...data.games].sort((a,b)=>a.name.localeCompare(b.name));
  return `${pageHeading('LA COLECCIÓN','Nuestra ludoteca','Inventario, características y frecuencia de uso.',`<button class="btn primary" data-action="add-game">＋ Añadir juego</button>`)}
    <div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="game-search" placeholder="Buscar por nombre o género…" autocomplete="off"></div><select id="game-mode-filter" aria-label="Filtrar por modalidad"><option value="">Todas las modalidades</option><option value="competitive">Competitivo</option><option value="cooperative">Cooperativo</option><option value="semi">Semicooperativo</option></select><select id="game-sort" aria-label="Ordenar juegos"><option value="name">Orden alfabético</option><option value="plays">Más jugados</option><option value="least">Menos jugados</option><option value="recent">Última partida</option><option value="stale">Hace más tiempo</option></select></div>
    <div id="game-grid-wrap">${games.length?`<div class="game-grid">${games.map(gameCard).join('')}</div>`:emptyState('▤','La ludoteca está vacía','Agregá los juegos que tienen entre todos. Después vas a poder filtrarlos, sortearlos y registrar partidas.','Añadir primer juego','add-game')}</div>`;
}
function gameCard(g) { const st=gameStats(g); return `<article class="game-card"><button class="game-art with-count" data-action="game-detail" data-id="${g.id}" style="--cover-a:${esc(g.colors?.[0]||'#37415C')};--cover-b:${esc(g.colors?.[1]||'#181A2F')}">${g.imageUrl?`<img src="${esc(g.imageUrl)}" alt="Portada de ${esc(g.name)}" loading="lazy" onerror="this.remove()">`:''}<span class="art-letter">${esc(g.name.charAt(0).toUpperCase())}</span><span class="art-count">${st.plays} partidas</span></button><div class="game-card-body"><h3 title="${esc(g.name)}">${esc(g.name)}</h3><div class="game-meta"><span>${modeLabel(g.mode)}</span><span>·</span><span>${g.minPlayers}–${g.maxPlayers} jugadores</span></div><div class="tag-row">${(g.genres||[]).slice(0,2).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}${g.owner?`<span class="tag">${esc(g.owner)}</span>`:''}</div><div class="game-card-foot"><span>${st.last?`Última: ${fmtDate(st.last)}`:'Sin estrenar'}</span><span class="card-actions"><button class="icon-btn" title="Editar" data-action="edit-game" data-id="${g.id}">✎</button><button class="icon-btn" title="Ver detalles" data-action="game-detail" data-id="${g.id}">↗</button></span></div></div></article>`; }
function renderPlayers() {
  const players=[...data.players].sort((a,b)=>a.name.localeCompare(b.name));
  return `${pageHeading('EL GRUPO','Jugadores','Ranking individual, victorias y apodos calculados por rendimiento.',`<button class="btn primary" data-action="add-player">＋ Añadir jugador</button>`)}
    ${players.length?`<div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="player-search" placeholder="Buscar jugador…"></div><select id="player-sort"><option value="name">Orden alfabético</option><option value="plays">Más partidas</option><option value="wins">Más victorias</option></select></div><div class="player-grid" id="player-grid">${players.map(playerCard).join('')}</div>`:emptyState('♙','Falta el equipo','Agregá los nombres de tus amigos. No necesitan crearse una cuenta para aparecer en las partidas.','Añadir primer jugador','add-player')}`;
}
function playerCard(p) {
  const st=playerStats(p), nickname=playerNickname(p);
  return `<article class="player-card" data-player-name="${esc(p.name.toLowerCase())}"><div class="player-top"><div class="player-avatar">${esc(p.name.trim().charAt(0).toUpperCase())}</div><div class="player-title"><strong>${esc(p.name)}</strong><small>${st.plays?`Jugó ${st.plays} ${st.plays===1?'partida':'partidas'}`:'Todavía no jugó'}</small><span class="player-nickname">${esc(nickname)}</span></div></div><div class="player-metrics"><div class="player-metric"><strong>${st.plays}</strong><small>Partidas</small></div><div class="player-metric"><strong>${st.wins}</strong><small>Victorias</small></div><div class="player-metric"><strong>${st.rate}%</strong><small>Ratio</small></div></div><div class="game-card-foot"><span>${p.note?esc(p.note):'Jugador del grupo'}</span><span class="card-actions"><button class="icon-btn" data-action="edit-player" data-id="${p.id}" title="Editar">✎</button><button class="icon-btn" data-action="player-detail" data-id="${p.id}" title="Ver perfil">↗</button></span></div></article>`;
}
function renderHistory() {
  const sessions=recentSessions(500);
  return `${pageHeading('EL REGISTRO','Historial de partidas','Resultados, participantes, duración y comentarios. Todo en vertical, sin tablas que se escapen de pantalla.',`<button class="btn primary" data-action="new-session">＋ Nueva partida</button>`)}
    <div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="history-search" placeholder="Buscar juego, jugador o comentario…"></div><select id="history-mode-filter"><option value="">Todos los resultados</option><option value="victory">Victoria individual</option><option value="group-win">Victoria grupal</option><option value="team-win">Victoria por equipo</option><option value="defeat">Derrota</option><option value="draw">Empate</option></select></div>
    <div id="history-table">${historyContent(sessions)}</div>`;
}
function outcomeText(s) { return ({victory:`Ganó ${s.winnerLabel||playerById(s.winnerId)?.name||'—'}`,'group-win':'Victoria grupal','team-win':`Ganó ${s.winnerLabel||'un equipo'}`,defeat:'Derrota',draw:'Empate',none:'Sin resultado'}[s.outcome]||'Sin resultado'); }
function historyContent(sessions) {
  if(!sessions.length) return emptyState('◷','Todavía no hay partidas','Registrá un encuentro y el historial empezará a tomar nota.','Iniciar partida','new-session');
  return `<div class="history-list">${sessions.map(s=>{
    const g=gameById(s.gameId), names=(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean);
    const duration=formatSessionDuration(s);
    return `<article class="history-card"><div class="history-card-head"><div class="history-game">${smallCoverMarkup(g||{name:'?'})}<div class="history-game-copy"><strong>${esc(g?.name||'Juego eliminado')}</strong><small>${fmtDate(s.date)} · ${modeLabel(g?.mode)}</small></div></div><button class="icon-btn history-open" data-action="session-detail" data-id="${s.id}" aria-label="Ver partida">↗</button></div><div class="history-card-info"><div class="history-info-block"><span>Participantes</span><strong>${esc(names.join(', ')||'—')}</strong></div><div class="history-info-block"><span>Resultado</span><strong><span class="winner-pill">${esc(outcomeText(s))}</span></strong></div><div class="history-info-block"><span>Duración</span><strong>${esc(duration)}</strong></div>${s.notes?`<div class="history-info-block history-comment"><span>Comentario</span><p>${esc(s.notes)}</p></div>`:''}</div></article>`;
  }).join('')}</div>`;
}
function renderStats() {
  const n=data.sessions.length, games=data.games.length, players=data.players.length;
  const ranked=[...data.players].map(p=>({p,...playerStats(p)})).sort((a,b)=>b.wins-a.wins||b.plays-a.plays);
  const popular=topGames(5);
  const coop=data.sessions.filter(s=>gameById(s.gameId)?.mode==='cooperative').length;
  const winCount=data.sessions.filter(s=>['victory','group-win','team-win'].includes(s.outcome)).length;
  return `${pageHeading('LOS NÚMEROS','Estadísticas','Frecuencia, resultados y rendimiento de la mesa.')}
    <div class="stats-grid">${statCard('Partidas totales',n,'Encuentros registrados','◷')}${statCard('Juegos distintos',new Set(data.sessions.map(s=>s.gameId)).size,'Juegos que ya salieron a mesa','▤')}${statCard('Victorias',winCount,'Individuales, grupales y por equipo','♛')}${statCard('Cooperativas',coop,n?`${Math.round(coop/n*100)}% de las partidas`:'Sin datos todavía','✦')}</div>
    <div class="two-col"><section><div class="section-head"><div><h2>Ranking de jugadores</h2><p>Ordenado por victorias.</p></div></div><div class="panel">${ranked.length?`<div class="game-list">${ranked.map((r,i)=>`<div class="game-row"><div class="player-avatar">${i+1}</div><div class="game-row-info"><strong>${esc(r.p.name)}</strong><small>${esc(playerNickname(r.p))} · ${r.plays} partidas · ${r.rate}% de victorias</small></div><div class="row-trailing"><strong>${r.wins}</strong><br>victorias</div></div>`).join('')}</div>`:emptyState('♙','Sin jugadores','Agregá jugadores y registrá partidas para generar un ranking.','Añadir jugador','add-player')}</div></section>
    <section><div class="section-head"><div><h2>Juegos más jugados</h2><p>Frecuencia de uso de la colección.</p></div></div><div class="panel">${popular.length?`<div class="game-list">${popular.map((g,i)=>{const st=gameStats(g);return `<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${st.last?`Última vez: ${fmtDate(st.last)}`:'Todavía no se jugó'}</small></div><div class="row-trailing"><strong>${st.plays}</strong><br>partidas</div></div>`}).join('')}</div>`:emptyState('▤','Sin juegos','La estadística aparecerá cuando agreguen juegos.','Añadir juego','add-game')}</div></section></div>
    <div class="section-head"><div><h2>Resumen de la colección</h2><p>Estado actual de los juegos.</p></div></div><div class="panel"><div class="game-list">${games?data.games.map(g=>{const st=gameStats(g);return `<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${modeLabel(g.mode)} · ${st.last?'Jugado '+fmtDate(st.last):'Nunca jugado'}</small></div><div class="row-trailing"><strong>${st.plays}</strong><br>partidas</div></div>`}).join(''):`<span class="muted">Todavía no hay juegos cargados.</span>`}</div></div>`;
}
function renderSettings() {
  return `${pageHeading('CONFIGURACIÓN','Datos y ajustes','Por ahora, esta versión guarda los datos en este dispositivo.')}
    <div class="settings-grid"><section class="setting-card"><h3>Exportar datos</h3><p>Descargá una copia en formato JSON con juegos, jugadores y partidas. Es útil como respaldo o para mover los datos a otro dispositivo.</p><button class="btn primary" data-action="export-data">↓ Descargar respaldo</button></section>
    <section class="setting-card"><h3>Importar datos</h3><p>Recuperá un respaldo JSON de La Ocapp. La importación reemplaza los datos que estén guardados actualmente en este navegador.</p><button class="btn" data-action="import-data">↑ Importar respaldo</button><input id="import-file" type="file" accept="application/json,.json" class="hidden"></section>
    <section class="setting-card"><h3>Cargar datos de ejemplo</h3><p>Probá la aplicación con algunos juegos ficticios. Solo se habilita cuando la ludoteca está vacía.</p><button class="btn" data-action="demo-data" ${data.games.length||data.players.length||data.sessions.length?'disabled':''}>Cargar ejemplo</button></section>
    <section class="setting-card"><h3>Borrar datos locales</h3><p>Eliminá todos los juegos, jugadores y partidas de este navegador. Antes, descargá un respaldo si querés conservarlos.</p><button class="btn danger" data-action="reset-data">Borrar todos los datos</button></section></div>
    <div class="panel" style="margin-top:16px"><div class="panel-title"><h3>Sobre esta versión</h3><span>Prototipo 0.1</span></div><p class="muted" style="font-size:11px;line-height:1.6;margin:0">La Ocapp es una aplicación de uso privado y recreativo. Esta primera versión guarda la información en el almacenamiento local del navegador. Por eso, los datos todavía no se comparten automáticamente entre los celulares del grupo. La próxima etapa es conectar una base de datos compartida.</p></div>`;
}

function openModal(title,subtitle,body,wide=false) {
  document.getElementById('modal-root').innerHTML=`<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${wide?'modal-wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header class="modal-head"><div><h2>${title}</h2><p>${subtitle||''}</p></div><button class="icon-btn" data-action="close-modal" aria-label="Cerrar">✕</button></header><div class="modal-body">${body}</div></section></div>`;
}
function closeModal() {
  if(sessionTimer?.running && !confirm('El cronómetro sigue en marcha. ¿Cerrar y descartar esta partida en curso?')) return;
  if(timerInterval) clearInterval(timerInterval); timerInterval=null; sessionTimer=null;
  document.getElementById('modal-root').innerHTML='';
}
function gameForm(g={}) {
  const editing=!!g.id;
  const body=`<form id="game-form"><div class="form-grid">
    <div class="form-field full"><label for="g-name">Nombre del juego *</label><input id="g-name" name="name" required maxlength="80" value="${esc(g.name||'')}" placeholder="Ej. Catan"></div>
    <div class="form-field"><label for="g-owner">Biblioteca / propietario</label><input id="g-owner" name="owner" value="${esc(g.owner||'')}" placeholder="Ej. Pablo"></div>
    <div class="form-field"><label for="g-mode">Modalidad</label><select id="g-mode" name="mode"><option value="competitive" ${g.mode==='competitive'?'selected':''}>Competitivo</option><option value="cooperative" ${g.mode==='cooperative'?'selected':''}>Cooperativo</option><option value="semi" ${g.mode==='semi'?'selected':''}>Semicooperativo</option></select></div>
    <div class="form-field"><label for="g-min">Mínimo de jugadores</label><input id="g-min" name="minPlayers" type="number" min="1" max="99" value="${g.minPlayers??2}"></div>
    <div class="form-field"><label for="g-max">Máximo de jugadores</label><input id="g-max" name="maxPlayers" type="number" min="1" max="99" value="${g.maxPlayers??4}"></div>
    <div class="form-field"><label for="g-age">Edad mínima</label><input id="g-age" name="minAge" type="number" min="0" max="99" value="${g.minAge??8}" placeholder="Años"></div>
    <div class="form-field"><label for="g-duration">Duración estimada (min)</label><input id="g-duration" name="duration" type="number" min="1" max="999" value="${g.duration??60}"></div>
    <div class="form-field full"><label for="g-teams">¿Se puede jugar por equipos?</label><select id="g-teams" name="supportsTeams"><option value="no" ${g.supportsTeams?'':'selected'}>No</option><option value="yes" ${g.supportsTeams?'selected':''}>Sí</option></select></div>
    <div class="form-field full"><label for="g-genres">Géneros / etiquetas</label><input id="g-genres" name="genres" value="${esc((g.genres||[]).join(', '))}" placeholder="Estrategia, cartas, familiar"><span class="form-hint">Separá las etiquetas con comas.</span></div>
    <div class="form-field full"><label for="g-image">URL de imagen de portada (opcional)</label><input id="g-image" name="imageUrl" type="url" value="${esc(g.imageUrl||'')}" placeholder="https://..."><span class="form-hint">Podés pegar una URL de imagen. La integración directa con BoardGameGeek queda para una próxima versión.</span></div>
    <div class="form-field full"><label for="g-notes">Notas</label><textarea id="g-notes" name="notes" placeholder="Expansiones, edición, ubicación…">${esc(g.notes||'')}</textarea></div>
  </div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary" type="submit">${editing?'Guardar cambios':'Añadir juego'}</button></div></form>`;
  openModal(editing?'Editar juego':'Añadir a la ludoteca',editing?'Actualizá los datos de este juego.':'Completá los datos básicos de la colección.',body);
}
function playerForm(p={}) { const editing=!!p.id; const body=`<form id="player-form"><div class="form-grid"><div class="form-field full"><label for="p-name">Nombre *</label><input id="p-name" name="name" required maxlength="50" value="${esc(p.name||'')}" placeholder="¿Cómo le dicen en el grupo?"></div><div class="form-field full"><label for="p-note">Nota (opcional)</label><input id="p-note" name="note" maxlength="80" value="${esc(p.note||'')}" placeholder="Apodo, equipo habitual…"></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">${editing?'Guardar cambios':'Añadir jugador'}</button></div></form>`; openModal(editing?'Editar jugador':'Añadir jugador','No hace falta que cada persona tenga una cuenta.',body); }
function newSessionForm() {
  if(!data.games.length) { openModal('Falta el inventario','Primero cargá un juego en la ludoteca.',emptyState('▤','No hay juegos disponibles','Sin inventario no hay partida que registrar.','Añadir juego','add-game')); return; }
  if(!data.players.length) { openModal('Falta la mesa','Agregá al menos una persona para iniciar.',emptyState('♙','No hay jugadores','Cargá los nombres del grupo antes de empezar.','Añadir jugador','add-player')); return; }
  sessionTimer = { startedAt: null, elapsedMs: 0, running: false, stopped: false, noTimer: false };
  const gameOpts=data.games.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${g.id}">${esc(g.name)} (${g.minPlayers}–${g.maxPlayers})</option>`).join('');
  const checks=data.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="player-check"><input type="checkbox" name="participants" value="${p.id}"><span>${esc(p.name)}</span></label>`).join('');
  const prompts=[
    '¿Quién reclama revancha y contra quién?',
    '¿Qué jugada cambió el resultado?',
    '¿Qué equipo merece la revancha?',
    '¿Quién dominó la mesa y quién quedó debiendo?',
    '¿Hubo brindis? ¿Quién queda a cargo del próximo?',
    '¿La derrota se paga con revancha o con el próximo brindis?'
  ];
  const promptButtons=prompts.map(t=>`<button type="button" class="prompt-chip" data-action="comment-prompt" data-text="${esc(t)}">${esc(t)}</button>`).join('');
  const body=`<form id="session-form" class="session-form">
    <section class="timer-console" id="timer-console">
      <div class="timer-console-top"><span class="timer-kicker">CRONÓMETRO DE PARTIDA</span><span class="timer-state" id="timer-state">LISTA PARA INICIAR</span></div>
      <div class="timer-clock" id="session-clock">00:00:00</div>
      <p class="timer-status" id="timer-status">Elegí participantes y arrancá el reloj cuando empiece la partida.</p>
      <div class="timer-controls"><button type="button" class="btn timer-start" data-action="timer-start">▶ Iniciar cronómetro</button><button type="button" class="btn timer-pause" data-action="timer-pause" disabled>Ⅱ Pausar</button><button type="button" class="btn timer-finish" data-action="timer-finish" disabled>■ Finalizar reloj</button></div>
      <button type="button" class="timer-mode-switch" id="timer-mode-switch" data-action="timer-no-timer">Registrar sin temporizador</button>
    </section>
    <div class="form-grid session-fields">
      <div class="form-field full"><label for="s-game">Juego *</label><select id="s-game" name="gameId" required>${gameOpts}</select></div>
      <div class="form-field"><label for="s-date">Fecha *</label><input id="s-date" name="date" type="date" value="${dateInputToday()}" required></div>
      <div class="form-field"><label>Modalidad</label><div class="session-mode-hint" id="session-mode-hint">${modeLabel(gameById(data.games[0].id)?.mode)}</div></div>
      <div class="form-field full"><label>¿Quiénes se sientan a la mesa? *</label><div class="player-checks">${checks}</div></div>
      <div class="form-field full"><label for="s-outcome">Resultado</label><select id="s-outcome" name="outcome"><option value="none">Sin resultado</option><option value="victory">Ganó un jugador</option><option value="group-win">Victoria grupal (cooperativo)</option><option value="team-win">Ganó un equipo</option><option value="defeat">Derrota grupal (cooperativo)</option><option value="draw">Empate</option></select></div>
      <div class="form-field full hidden" id="winner-player-field"><label for="s-winner">Jugador ganador</label><select id="s-winner" name="winnerId"><option value="">Seleccionar participante</option></select></div>
      <div class="form-field full hidden" id="winner-team-field"><label for="s-team">Nombre del equipo ganador</label><input name="winnerLabel" id="s-team" placeholder="Ej. Equipo rojo"><label>Integrantes del equipo ganador</label><div class="player-checks" id="team-winner-members"></div><span class="form-hint">Los integrantes sumarán una victoria individual.</span></div>
      <div class="form-field full"><label for="s-notes">Comentario / acta de la partida</label><div class="prompt-chips">${promptButtons}</div><textarea id="s-notes" name="notes" placeholder="Anotá la jugada decisiva, la revancha pendiente o quién queda a cargo del próximo brindis…"></textarea></div>
    </div>
    <div class="modal-actions session-submit-row"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Guardar resultado</button></div>
  </form>`;
  openModal('Nueva partida','Elegí la mesa, poné el cronómetro en marcha y registrá el resultado.',body,true);
  const initialGame=gameById(document.getElementById('s-game')?.value);
  const outcomeSelect=document.getElementById('s-outcome');
  const teamOption=outcomeSelect?.querySelector('option[value="team-win"]'); if(teamOption) teamOption.disabled=!initialGame?.supportsTeams;
  if(initialGame&&outcomeSelect) outcomeSelect.value=initialGame.mode==='cooperative'?'group-win':'victory';
  const modeHint=document.getElementById('session-mode-hint'); if(modeHint) modeHint.textContent=modeLabel(initialGame?.mode);
  updateWinnerFields(); updateTimerUI();
}

function timerElapsedMs() {
  if (!sessionTimer) return 0;
  return sessionTimer.elapsedMs + (sessionTimer.running && sessionTimer.startedAt ? Date.now() - sessionTimer.startedAt : 0);
}
function formatClock(ms) {
  const total=Math.max(0,Math.floor(ms/1000)), h=Math.floor(total/3600), m=Math.floor((total%3600)/60), sec=total%60;
  return [h,m,sec].map(v=>String(v).padStart(2,'0')).join(':');
}
function formatSessionDuration(s) {
  if (s?.timerUsed === false) return 'Sin temporizador';
  if (Number.isFinite(s?.durationSeconds)) {
    const seconds=Math.max(0,Math.round(s.durationSeconds));
    if (seconds < 60) return seconds ? `${seconds} s` : '< 1 min';
    const h=Math.floor(seconds/3600), m=Math.floor((seconds%3600)/60), sec=seconds%60;
    return h ? `${h} h ${String(m).padStart(2,'0')} min` : `${m} min${sec?` ${sec} s`:''}`;
  }
  return s?.duration ? `${s.duration} min` : 'Sin duración registrada';
}
function updateTimerUI() {
  if (!sessionTimer) return;
  const clock=document.getElementById('session-clock'), state=document.getElementById('timer-state'), status=document.getElementById('timer-status');
  const start=document.querySelector('[data-action="timer-start"]'), pause=document.querySelector('[data-action="timer-pause"]'), finish=document.querySelector('[data-action="timer-finish"]'), mode=document.getElementById('timer-mode-switch'), panel=document.getElementById('timer-console');
  if (!clock || !state || !status) return;
  clock.textContent=sessionTimer.noTimer?'—:—:—':formatClock(timerElapsedMs());
  state.textContent=sessionTimer.noTimer?'SIN DURACIÓN':sessionTimer.running?'EN CURSO':sessionTimer.stopped?'FINALIZADO':sessionTimer.elapsedMs>0?'EN PAUSA':'LISTA PARA INICIAR';
  status.textContent=sessionTimer.noTimer?'Esta partida quedará guardada sin duración.':sessionTimer.running?'Cronómetro activo. Podés pausarlo o finalizarlo cuando termine la partida.':sessionTimer.stopped?`Tiempo registrado: ${formatClock(sessionTimer.elapsedMs)}. Ya podés guardar el resultado.`:sessionTimer.elapsedMs>0?'Cronómetro pausado. Reanudalo cuando vuelva a correr la partida.':'El reloj empieza cuando pulses Iniciar cronómetro.';
  if(start) { start.disabled=sessionTimer.noTimer||sessionTimer.running||sessionTimer.stopped; start.textContent=sessionTimer.elapsedMs>0?'▶ Reanudar':'▶ Iniciar cronómetro'; }
  if(pause) pause.disabled=!sessionTimer.running;
  if(finish) finish.disabled=sessionTimer.noTimer||!(sessionTimer.running||sessionTimer.elapsedMs>0)||sessionTimer.stopped;
  if(mode) mode.textContent=sessionTimer.noTimer?'Usar cronómetro':'Registrar sin temporizador';
  panel?.classList.toggle('is-running',sessionTimer.running);
  panel?.classList.toggle('is-paused',Boolean(sessionTimer.elapsedMs>0&&!sessionTimer.running&&!sessionTimer.stopped&&!sessionTimer.noTimer));
  panel?.classList.toggle('is-no-timer',sessionTimer.noTimer);
}
function startSessionTimer() {
  if (!sessionTimer || sessionTimer.noTimer || sessionTimer.running || sessionTimer.stopped) return;
  const participants=[...document.querySelectorAll('#session-form [name="participants"]:checked')];
  if (!participants.length) { toast('Elegí al menos un participante antes de iniciar.'); return; }
  sessionTimer.startedAt=Date.now(); sessionTimer.running=true;
  if (timerInterval) clearInterval(timerInterval);
  timerInterval=setInterval(updateTimerUI,250);
  updateTimerUI();
}
function pauseSessionTimer() {
  if (!sessionTimer?.running) return;
  sessionTimer.elapsedMs += Date.now()-sessionTimer.startedAt;
  sessionTimer.startedAt=null; sessionTimer.running=false;
  if(timerInterval) clearInterval(timerInterval); timerInterval=null; updateTimerUI();
}
function finishSessionTimer() {
  if (!sessionTimer || sessionTimer.noTimer || (!sessionTimer.startedAt && !sessionTimer.elapsedMs) || sessionTimer.stopped) return;
  if(sessionTimer.running) sessionTimer.elapsedMs += Date.now()-sessionTimer.startedAt;
  sessionTimer.startedAt=null; sessionTimer.running=false; sessionTimer.stopped=true;
  if(timerInterval) clearInterval(timerInterval); timerInterval=null; updateTimerUI();
}
function toggleSessionNoTimer() {
  if(!sessionTimer) return;
  if(sessionTimer.noTimer) sessionTimer={startedAt:null,elapsedMs:0,running:false,stopped:false,noTimer:false};
  else {
    if(sessionTimer.startedAt || sessionTimer.elapsedMs) {
      if(!confirm('Se descartará el tiempo acumulado. ¿Registrar sin temporizador?')) return;
    }
    if(timerInterval) clearInterval(timerInterval); timerInterval=null;
    sessionTimer={startedAt:null,elapsedMs:0,running:false,stopped:false,noTimer:true};
  }
  updateTimerUI();
}
function gooseToast(message) {
  toast(message);
  const el=document.createElement('div'); el.className='goose-pop';
  el.innerHTML=`<span class="goose-pop-bird">🪿</span><span>${esc(message)}</span>`;
  document.body.appendChild(el); setTimeout(()=>el.remove(),2100);
}
function updateWinnerFields() {
  const form=document.getElementById('session-form'); if(!form)return;
  const outcome=form.elements.outcome.value; const ids=[...form.querySelectorAll('[name="participants"]:checked')].map(x=>x.value);
  const playerField=document.getElementById('winner-player-field'), teamField=document.getElementById('winner-team-field');
  playerField.classList.toggle('hidden',outcome!=='victory'); teamField.classList.toggle('hidden',outcome!=='team-win');
  const teamName=document.getElementById('s-team'); if(teamName) teamName.required=outcome==='team-win';
  const select=document.getElementById('s-winner'); if(select){ const current=select.value; select.innerHTML='<option value="">Seleccionar participante</option>'+ids.map(id=>playerById(id)).filter(Boolean).map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${esc(p.name)}</option>`).join(''); }
  const members=document.getElementById('team-winner-members'); if(members){ const current=[...members.querySelectorAll('input:checked')].map(x=>x.value); members.innerHTML=ids.map(id=>playerById(id)).filter(Boolean).map(p=>`<label class="player-check"><input type="checkbox" name="teamWinners" value="${p.id}" ${current.includes(p.id)?'checked':''}><span>${esc(p.name)}</span></label>`).join(''); }
}
function recommendForm() {
  const body=`<form id="recommend-form"><div class="form-grid"><div class="form-field"><label for="r-count">Cantidad de jugadores</label><input id="r-count" name="count" type="number" min="1" max="30" placeholder="Ej. 4"></div><div class="form-field"><label for="r-mode">Modalidad</label><select id="r-mode" name="mode"><option value="">Cualquiera</option><option value="competitive">Competitivo</option><option value="cooperative">Cooperativo</option><option value="semi">Semicooperativo</option></select></div><div class="form-field"><label for="r-duration">Tiempo máximo</label><select id="r-duration" name="duration"><option value="">Sin límite</option><option value="30">Hasta 30 min</option><option value="60">Hasta 1 hora</option><option value="90">Hasta 1 h 30</option><option value="120">Hasta 2 horas</option></select></div><div class="form-field"><label for="r-sort">¿Qué priorizamos?</label><select id="r-sort" name="sort"><option value="balanced">Un poco de todo</option><option value="least">Menos jugados</option><option value="stale">Hace más tiempo</option><option value="unplayed">No estrenados</option><option value="popular">Favoritos del grupo</option></select></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Buscar recomendación</button></div></form>`;
  openModal('¿Qué tenemos ganas de jugar?','Combiná filtros y La Ocapp busca entre los juegos compatibles.',body);
}
function runRecommendation(filters={}) {
  const count=Number(filters.count)||null, duration=Number(filters.duration)||null;
  let list=data.games.filter(g=>(!count||(count>=Number(g.minPlayers||1)&&count<=Number(g.maxPlayers||99)))&&(!filters.mode||g.mode===filters.mode)&&(!duration||!g.duration||Number(g.duration)<=duration));
  if(!list.length){ recommendation={game:null,filters}; return; }
  const scored=list.map(g=>{const plays=sessionsForGame(g.id).length;const last=lastPlayed(g);const days=last?Math.floor((Date.now()-new Date(`${last}T12:00:00`).getTime())/86400000):3650;let score=Math.random()*8;
    if(filters.sort==='least')score+=Math.max(0,20-plays*3);else if(filters.sort==='stale')score+=Math.min(days/12,35);else if(filters.sort==='unplayed')score+=plays===0?50:-plays*3;else if(filters.sort==='popular')score+=plays*4;else score+=(plays===0?15:Math.max(0,12-plays*1.5))+Math.min(days/35,12);
    return {g,score,plays,days};}).sort((a,b)=>b.score-a.score);
  recommendation={game:scored[0].g,alternatives:scored.slice(1,4).map(x=>x.g),filters};
}
function showRecommendationResults() {
  if(!recommendation)return;
  const r=recommendation;
  const content=r.game?`<div class="recommend-layout"><div class="recommend-card"><span class="hero-kicker">La sugerencia de La Ocapp</span><h3>${esc(r.game.name)}</h3><p>${modeLabel(r.game.mode)} · ${r.game.minPlayers}–${r.game.maxPlayers} jugadores · ${r.game.duration||'Duración no definida'} min</p><button class="btn" data-action="start-recommended" data-id="${r.game.id}">Jugar este</button></div><div class="recommend-result">${smallCoverMarkup(r.game)}<div><h3>${esc(r.game.name)}</h3><p>${sessionsForGame(r.game.id).length?`${sessionsForGame(r.game.id).length} partidas registradas. Última: ${fmtDate(lastPlayed(r.game))}.`:'Todavía no lo estrenaron. ¡Es una buena oportunidad!'}</p></div></div></div>${r.alternatives?.length?`<div class="section-head"><div><h2>Otras opciones</h2><p>También cumplen con los filtros.</p></div></div><div class="game-list panel">${r.alternatives.map(g=>`<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${modeLabel(g.mode)} · ${sessionsForGame(g.id).length} partidas</small></div><button class="btn small" data-action="choose-recommendation" data-id="${g.id}">Elegir</button></div>`).join('')}</div>`:''}`:emptyState('✧','No encontramos juegos compatibles','Probá ampliar el número de jugadores, el tiempo disponible o la modalidad.','Cambiar filtros','recommend');
  openModal('Recomendación','Una selección basada en tu ludoteca.',content);
}

function showGameDetail(id) { const g=gameById(id); if(!g)return; const st=gameStats(g); const sessions=recentSessions(100).filter(s=>s.gameId===id).slice(0,4);
  const body=`<div class="detail-head">${coverMarkup(g)}<div><h2>${esc(g.name)}</h2><div class="game-meta">${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores</div><div class="tag-row">${(g.genres||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div><p class="muted" style="font-size:10px;margin-top:9px">${g.owner?`Biblioteca: ${esc(g.owner)} · `:''}${g.minAge?`${g.minAge}+ años · `:''}${g.duration?`${g.duration} min`:''}</p></div></div>
  <div class="detail-stats"><div class="detail-stat"><strong>${st.plays}</strong><small>Partidas</small></div><div class="detail-stat"><strong>${st.plays?gameWins(g):0}</strong><small>Victorias registradas*</small></div><div class="detail-stat"><strong>${st.last?fmtDate(st.last):'—'}</strong><small>Última partida</small></div></div>
  ${g.notes?`<p class="muted" style="font-size:11px;line-height:1.5">${esc(g.notes)}</p>`:''}<div class="divider"></div><div class="panel-title"><h3>Partidas recientes</h3><span>${st.plays} en total</span></div>${sessions.length?`<div class="activity-list">${sessions.map(s=>`<div class="activity-item"><div class="activity-dot">⚄</div><div class="activity-copy"><strong>${fmtDate(s.date)} · ${esc(outcomeText(s))}</strong><p>${(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean).map(esc).join(', ')}</p></div></div>`).join('')}</div>`:`<p class="muted" style="font-size:11px">Todavía no se registraron partidas.</p>`}<p class="form-hint" style="margin-top:12px">*Las victorias pueden ser individuales, grupales o por equipos; esta cifra cuenta las partidas con victoria registrada.</p>
  <div class="modal-actions"><button class="btn" data-action="edit-game" data-id="${g.id}">Editar</button><button class="btn primary" data-action="play-game" data-id="${g.id}">Registrar partida</button></div>`;
  openModal('Ficha del juego','Detalles y actividad.',body);
}
function showPlayerDetail(id) {
  const p=playerById(id); if(!p)return;
  const st=playerStats(p), nickname=playerNickname(p);
  const sessions=recentSessions(100).filter(s=>(s.playerIds||[]).includes(id)).slice(0,8);
  const body=`<div class="detail-head"><div class="player-avatar" style="width:74px;height:82px;font-size:31px">${esc(p.name.charAt(0).toUpperCase())}</div><div><h2>${esc(p.name)}</h2><span class="player-nickname">${esc(nickname)}</span><p class="muted" style="font-size:11px">${esc(p.note||'Jugador del grupo')}</p></div></div><div class="detail-stats"><div class="detail-stat"><strong>${st.plays}</strong><small>Partidas</small></div><div class="detail-stat"><strong>${st.wins}</strong><small>Victorias</small></div><div class="detail-stat"><strong>${st.rate}%</strong><small>Ratio de victoria</small></div></div><div class="nickname-explainer">Apodo automático: se recalcula con las partidas, victorias, derrotas y resultados cooperativos. Puede cambiar con cada encuentro.</div><div class="panel-title"><h3>Últimas partidas</h3></div>${sessions.length?`<div class="activity-list">${sessions.map(s=>`<div class="activity-item"><div class="activity-dot">⚄</div><div class="activity-copy"><strong>${esc(gameById(s.gameId)?.name||'Juego eliminado')}</strong><p>${fmtDate(s.date)} · ${esc(outcomeText(s))}</p></div></div>`).join('')}</div>`:'<p class="muted" style="font-size:11px">Todavía no hay partidas.</p>'}<div class="modal-actions"><button class="btn" data-action="edit-player" data-id="${p.id}">Editar jugador</button></div>`;
  openModal('Perfil del jugador','Estadísticas y apodo dinámico.',body);
}
function showSessionDetail(id) {
  const s=data.sessions.find(x=>x.id===id); if(!s)return;
  const g=gameById(s.gameId), names=(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean);
  const body=`<div class="detail-head">${g?coverMarkup(g):'<div class="cover">?</div>'}<div><h2>${esc(g?.name||'Juego eliminado')}</h2><p class="muted" style="font-size:11px">${fmtDate(s.date)} · ${esc(formatSessionDuration(s))}</p><span class="winner-pill">${esc(outcomeText(s))}</span></div></div><div class="divider"></div><strong class="detail-label">Participantes</strong><p class="detail-copy">${esc(names.join(', ')||'—')}</p>${s.notes?`<strong class="detail-label">Comentario</strong><p class="detail-copy">${esc(s.notes)}</p>`:''}<div class="modal-actions"><button class="btn danger" data-action="delete-session" data-id="${s.id}">Eliminar partida</button><button class="btn" data-action="close-modal">Cerrar</button></div>`;
  openModal('Detalle de partida','Registro completo del encuentro.',body);
}

// UI events
document.addEventListener('click', e=>{
  const nav=e.target.closest('[data-view]'); if(nav){navSet(nav.dataset.view);return;}
  const el=e.target.closest('[data-action]'); if(!el)return;
  const {action,id}=el.dataset;
  switch(action){
    case 'close-modal': closeModal(); break;
    case 'backdrop-close': if(e.target.classList.contains('modal-backdrop'))closeModal(); break;
    case 'add-game': closeModal(); gameForm(); break;
    case 'edit-game': {const g=gameById(id); if(g)gameForm(g);break;}
    case 'game-detail': showGameDetail(id); break;
    case 'add-player': closeModal(); playerForm(); break;
    case 'edit-player': {const p=playerById(id);if(p)playerForm(p);break;}
    case 'player-detail': showPlayerDetail(id); break;
    case 'new-session': closeModal(); newSessionForm(); break;
    case 'timer-start': startSessionTimer(); break;
    case 'timer-pause': pauseSessionTimer(); break;
    case 'timer-finish': finishSessionTimer(); break;
    case 'timer-no-timer': toggleSessionNoTimer(); break;
    case 'comment-prompt': {const notes=document.getElementById('s-notes');if(notes){const text=el.dataset.text||'';notes.value=notes.value?`${notes.value}\n${text}`:text;notes.focus();}break;}
    case 'play-game': {closeModal();newSessionForm();const sel=document.getElementById('s-game');if(sel){sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}));}break;}
    case 'session-detail': showSessionDetail(id); break;
    case 'delete-session': if(confirm('¿Eliminar esta partida del historial? Las estadísticas se recalcularán.')){data.sessions=data.sessions.filter(s=>s.id!==id);saveData();closeModal();render();toast('Partida eliminada.');}break;
    case 'random': randomGame(); break;
    case 'recommend': closeModal();recommendForm();break;
    case 'start-recommended': {const gameId=id;closeModal();newSessionForm();const sel=document.getElementById('s-game');if(sel){sel.value=gameId;sel.dispatchEvent(new Event('change',{bubbles:true}));}break;}
    case 'choose-recommendation': {const g=gameById(id);if(g){closeModal();openModal('Juego elegido','La sugerencia del grupo.',`<div class="recommend-result">${smallCoverMarkup(g)}<div><h3>${esc(g.name)}</h3><p>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores</p></div></div><div class="modal-actions"><button class="btn primary" data-action="start-recommended" data-id="${g.id}">Registrar partida</button></div>`);}break;}
    case 'export-data': exportData(); break;
    case 'import-data': document.getElementById('import-file')?.click(); break;
    case 'reset-data': if(confirm('Esto eliminará todos los datos de La Ocapp guardados en este navegador. ¿Continuar?')){data=emptyData();saveData();render();toast('Se borraron los datos locales.');}break;
    case 'demo-data': loadDemoData(); break;
  }
});
document.addEventListener('submit', e=>{
  e.preventDefault(); const form=e.target;
  if(form.id==='game-form'){
    const fd=new FormData(form);const name=String(fd.get('name')||'').trim();const min=Math.max(1,Number(fd.get('minPlayers'))||1);const max=Math.max(min,Number(fd.get('maxPlayers'))||min);const existing=form.dataset.id;
    const g={id:existing||uid(),name,owner:String(fd.get('owner')||'').trim(),mode:fd.get('mode'),minPlayers:min,maxPlayers:max,minAge:Number(fd.get('minAge'))||null,duration:Number(fd.get('duration'))||null,supportsTeams:fd.get('supportsTeams')==='yes',genres:String(fd.get('genres')||'').split(',').map(x=>x.trim()).filter(Boolean),imageUrl:String(fd.get('imageUrl')||'').trim(),notes:String(fd.get('notes')||'').trim(),colors:existing?gameById(existing)?.colors:undefined,createdAt:existing?gameById(existing)?.createdAt:new Date().toISOString()};
    if(existing){data.games=data.games.map(x=>x.id===existing?g:x);}else{data.games.push(g);}saveData();closeModal();render();existing?toast('Juego actualizado.'):gooseToast('Nuevo juego en la bandada');
  }
  if(form.id==='player-form'){
    const fd=new FormData(form);const name=String(fd.get('name')||'').trim();const existing=form.dataset.id;
    if(data.players.some(p=>p.name.toLowerCase()===name.toLowerCase()&&p.id!==existing)){toast('Ya existe un jugador con ese nombre.');return;}
    const p={id:existing||uid(),name,note:String(fd.get('note')||'').trim(),createdAt:existing?playerById(existing)?.createdAt:new Date().toISOString()};
    if(existing)data.players=data.players.map(x=>x.id===existing?p:x);else data.players.push(p);saveData();closeModal();render();toast(existing?'Jugador actualizado.':'Jugador añadido al grupo.');
  }
  if(form.id==='session-form'){
    const fd=new FormData(form);
    const playerIds=[...form.querySelectorAll('[name="participants"]:checked')].map(x=>x.value);
    if(!playerIds.length){toast('Elegí al menos un participante.');return;}
    const timer=sessionTimer;
    const timerUsed=Boolean(timer && !timer.noTimer && timer.startedAt);
    if(!timer?.noTimer && !timerUsed && !timer?.stopped){toast('Iniciá el cronómetro o elegí registrar sin temporizador.');return;}
    if(timer?.running) finishSessionTimer();
    const durationSeconds=timer?.noTimer?null:Math.max(0,Math.floor((timer?.elapsedMs||0)/1000));
    const outcome=fd.get('outcome'), game=gameById(fd.get('gameId'));
    const winnerId=outcome==='victory'?String(fd.get('winnerId')||''):'';
    if(outcome==='victory'&&!winnerId){toast('Seleccioná quién ganó.');return;}
    const winnerLabel=outcome==='victory'?playerById(winnerId)?.name||'':outcome==='team-win'?String(fd.get('winnerLabel')||'').trim():outcome==='group-win'?'El grupo':'';
    const winnerPlayerIds=outcome==='team-win'?[...form.querySelectorAll('[name="teamWinners"]:checked')].map(x=>x.value):[];
    if(outcome==='team-win'&&!winnerPlayerIds.length){toast('Seleccioná quiénes integraron el equipo ganador.');return;}
    const s={id:uid(),gameId:String(fd.get('gameId')),date:String(fd.get('date')||dateInputToday()),duration:durationSeconds===null?null:Math.ceil(durationSeconds/60),durationSeconds,timerUsed:timer?.noTimer?false:true,playerIds,outcome,winnerId,winnerPlayerIds,winnerLabel,notes:String(fd.get('notes')||'').trim(),createdAt:new Date().toISOString()};
    data.sessions.push(s);saveData();
    if(timerInterval) clearInterval(timerInterval); timerInterval=null; sessionTimer=null;
    document.getElementById('modal-root').innerHTML=''; render(); gooseToast(`Partida registrada: ${game?.name||'juego'}`);
  }
  if(form.id==='recommend-form'){
    const fd=new FormData(form);runRecommendation({count:fd.get('count'),mode:fd.get('mode'),duration:fd.get('duration'),sort:fd.get('sort')});showRecommendationResults();
  }
});
document.addEventListener('change',e=>{
  if(e.target.name==='outcome'||e.target.name==='participants')updateWinnerFields();
  if(e.target.id==='import-file'&&e.target.files?.[0])importData(e.target.files[0]);
  if(e.target.id==='s-game'){
    const g=gameById(e.target.value);const outcome=document.getElementById('s-outcome');
    const teamOption=outcome?.querySelector('option[value="team-win"]'); if(teamOption) teamOption.disabled=!g?.supportsTeams;
    if(g&&outcome&&g.mode==='cooperative')outcome.value='group-win';else if(g&&outcome&&g.mode==='competitive')outcome.value='victory';
    if(teamOption?.disabled&&outcome?.value==='team-win')outcome.value='victory';
    const hint=document.getElementById('session-mode-hint');if(hint)hint.textContent=modeLabel(g?.mode);updateWinnerFields();
  }
  if(e.target.id==='game-mode-filter'||e.target.id==='game-sort')filterGames();
  if(e.target.id==='history-mode-filter')filterHistory();
  if(e.target.id==='player-sort')sortPlayers();
});
document.addEventListener('input',e=>{ if(e.target.id==='game-search')filterGames(); if(e.target.id==='history-search')filterHistory(); if(e.target.id==='player-search')filterPlayers(); });
function randomGame() { const list=data.games; if(!list.length){toast('Cargá juegos en la ludoteca antes de sortear.');navSet('ludoteca');return;} const g=list[Math.floor(Math.random()*list.length)];openModal('¡Que decida el azar!','El azar eligió. No se aceptan reclamos.',`<div class="recommend-result">${smallCoverMarkup(g)}<div><h3>${esc(g.name)}</h3><p>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores · ${sessionsForGame(g.id).length} partidas registradas</p></div></div><div class="modal-actions"><button class="btn" data-action="random">Volver a sortear</button><button class="btn primary" data-action="start-recommended" data-id="${g.id}">Vamos a jugar</button></div>`); }
function filterGames() { const q=(document.getElementById('game-search')?.value||'').toLowerCase();const mode=document.getElementById('game-mode-filter')?.value||'';const sort=document.getElementById('game-sort')?.value||'name';let arr=data.games.filter(g=>(!q||g.name.toLowerCase().includes(q)||(g.genres||[]).join(' ').toLowerCase().includes(q)||(g.owner||'').toLowerCase().includes(q))&&(!mode||g.mode===mode));arr.sort((a,b)=>{const pa=sessionsForGame(a.id).length,pb=sessionsForGame(b.id).length;if(sort==='plays')return pb-pa;if(sort==='least')return pa-pb;if(sort==='recent')return (lastPlayed(b)||'').localeCompare(lastPlayed(a)||'');if(sort==='stale')return (lastPlayed(a)||'0000').localeCompare(lastPlayed(b)||'0000');return a.name.localeCompare(b.name);});document.getElementById('game-grid-wrap').innerHTML=arr.length?`<div class="game-grid">${arr.map(gameCard).join('')}</div>`:emptyState('⌕','No encontramos juegos','Probá con otro nombre o cambiá los filtros.'); }
function filterHistory() { const q=(document.getElementById('history-search')?.value||'').toLowerCase();const outcome=document.getElementById('history-mode-filter')?.value||'';const arr=recentSessions(500).filter(s=>{const g=gameById(s.gameId);const names=(s.playerIds||[]).map(id=>playerById(id)?.name||'').join(' ');return (!outcome||s.outcome===outcome)&&(!q||`${g?.name||''} ${names} ${s.notes||''} ${s.winnerLabel||''}`.toLowerCase().includes(q));});document.getElementById('history-table').innerHTML=historyContent(arr); }
function filterPlayers() { const q=(document.getElementById('player-search')?.value||'').toLowerCase();document.querySelectorAll('.player-card').forEach(el=>el.classList.toggle('hidden',!el.dataset.playerName.includes(q))); }
function sortPlayers() { const sort=document.getElementById('player-sort')?.value||'name';const players=[...data.players];players.sort((a,b)=>sort==='plays'?playerStats(b).plays-playerStats(a).plays:sort==='wins'?playerStats(b).wins-playerStats(a).wins:a.name.localeCompare(b.name));document.getElementById('player-grid').innerHTML=players.map(playerCard).join(''); }
function exportData() { const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`la-ocapp-respaldo-${dateInputToday()}.json`;a.click();URL.revokeObjectURL(a.href);toast('Respaldo descargado.'); }
async function importData(file) { try { const raw=JSON.parse(await file.text());if(!raw||!Array.isArray(raw.games)||!Array.isArray(raw.players)||!Array.isArray(raw.sessions))throw new Error('Formato inválido');if(!confirm('La importación reemplazará los datos actuales de este navegador. ¿Continuar?'))return;data={...emptyData(),...raw};saveData();render();toast('Respaldo importado.'); }catch{toast('No pudimos leer ese archivo JSON.');}finally{const input=document.getElementById('import-file');if(input)input.value='';} }
function loadDemoData() { if(data.games.length||data.players.length||data.sessions.length)return;const ps=['Ana','Bruno','Cami','Dani'].map(name=>({id:uid(),name,note:'Jugador del grupo'}));const gs=[['Catan','competitive',3,4,'Estrategia',75,'#37415C','#181A2F',true],['Pandemic','cooperative',2,4,'Cooperativo',45,'#54162B','#242E49',false],['Azul','competitive',2,4,'Abstracto',40,'#B4182D','#54162B',false],['Dixit','competitive',3,6,'Creativo',30,'#FDAA81','#37415C',false]].map(([name,mode,minPlayers,maxPlayers,genre,duration,a,b,supportsTeams])=>({id:uid(),name,owner:'Biblioteca del grupo',mode,minPlayers,maxPlayers,minAge:8,duration,supportsTeams,genres:[genre],imageUrl:'',notes:'',colors:[a,b]}));data.players=ps;data.games=gs;data.sessions=[];saveData();render();toast('Ejemplo cargado. Podés editarlo o borrarlo.'); }

// Mark edit forms so their submit handlers retain the entity id.
const originalGameForm=gameForm; gameForm=function(g={}){originalGameForm(g);if(g.id)document.getElementById('game-form').dataset.id=g.id;};
const originalPlayerForm=playerForm; playerForm=function(p={}){originalPlayerForm(p);if(p.id)document.getElementById('player-form').dataset.id=p.id;};

document.getElementById('header-add')?.addEventListener('click',newSessionForm);
document.getElementById('bottom-add')?.addEventListener('click',newSessionForm);
render();
