/* La Ocapp — MVP local-first. Backend compartido: siguiente iteración con Supabase. */
const STORAGE_KEY = 'la-ocapp-data-v1';
const emptyData = () => ({ games: [], players: [], sessions: [], nicknameAchievements: {}, nicknameBoard: { holders: {}, history: [] }, createdAt: new Date().toISOString() });
let data = loadData();
let currentView = 'inicio';
let recommendation = null;
let toastTimer;
let sessionTimer = null;
let timerInterval = null;
let lastQuoteIds = {};
let lastNicknameTransfers = [];

// Banco curado: citas breves, con atribución y referencia consultable.
const OCAPP_QUOTES = [
  {id:'ted-curious',text:'Sé curioso.',by:'Ted Lasso',work:'Ted Lasso · serie (2021)',url:'https://www.wsna.org/news/2024/the-lasso-way-evidence-based-practices-for-effective-teams',tone:'team'},
  {id:'ted-we',text:'Convierte ese «yo» en un «nosotros».',by:'Ted Lasso',work:'Ted Lasso · cita sobre trabajo en equipo',url:'https://www.wsna.org/news/2024/the-lasso-way-evidence-based-practices-for-effective-teams',tone:'team'},
  {id:'doctor-imagination',text:'Mundos enteros giran sobre actos de imaginación.',by:'El Decimotercer Doctor',work:'Doctor Who · “The Tsuranga Conundrum”',url:'https://www.doctorwho.tv/news-and-features/doctor-who-quotes-to-live-by',tone:'game'},
  {id:'doctor-play',text:'¿De qué sirve crecer si no puedes ser niño a veces?',by:'El Cuarto Doctor',work:'Doctor Who · “Robot”',url:'https://www.doctorwho.tv/news-and-features/doctor-who-quotes-to-live-by',tone:'game'},
  {id:'alfred',text:'¿Por qué caemos? Para aprender a levantarnos.',by:'Alfred Pennyworth',work:'Batman Begins (2005)',url:'https://en.wikiquote.org/wiki/Batman_Begins',tone:'resilience'},
  {id:'sora',text:'Mis amigos son mi poder.',by:'Sora',work:'Kingdom Hearts (2002)',url:'https://en.wikiquote.org/wiki/Kingdom_Hearts',tone:'team'},
  {id:'snow',text:'Que la suerte esté siempre de vuestra parte.',by:'Effie Trinket',work:'Los juegos del hambre (2012)',url:'https://www.quotes.net/movies/the_hunger_games_13480',tone:'competition'},
  {id:'patches',text:'Si puedes esquivar una llave inglesa, puedes esquivar una pelota.',by:'Patches O’Houlihan',work:'Dodgeball (2004)',url:'https://www.theringer.com/2024/06/18/movies/dodgeball-true-underdog-story-movie-oral-history-vince-vaughn',tone:'game'},
  {id:'dory',text:'Sigue nadando.',by:'Dory',work:'Buscando a Nemo (2003)',url:'https://news.disney.com/disney-pixar-quotes-to-inspire-your-day',tone:'resilience'},
  {id:'mike',text:'Tú y yo somos un equipo.',by:'Mike Wazowski',work:'Monsters, Inc. (2001)',url:'https://news.disney.com/disney-pixar-quotes-to-inspire-your-day',tone:'team'},
  {id:'merida',text:'Nuestro destino vive dentro de nosotros.',by:'Mérida',work:'Valiente (2012)',url:'https://news.disney.com/disney-pixar-quotes-to-inspire-your-day',tone:'resilience'},
  {id:'anton',text:'Un gran artista puede venir de cualquier parte.',by:'Anton Ego',work:'Ratatouille (2007)',url:'https://news.disney.com/disney-pixar-quotes-to-inspire-your-day',tone:'game'},
  {id:'buzz',text:'¡Hasta el infinito y más allá!',by:'Buzz Lightyear',work:'Toy Story (1995)',url:'https://news.disney.com/ultimate-list-toy-story-quotes',tone:'game'},
  {id:'dumbledore',text:'Son nuestras decisiones las que revelan quiénes somos.',by:'Albus Dumbledore',work:'Harry Potter y la cámara secreta · novela (1998)',url:'https://www.hp-lexicon.org/quote/it-is-our-choices/',tone:'general'},
  {id:'gandalf',text:'Solo nos toca decidir qué hacer con el tiempo que se nos ha dado.',by:'Gandalf',work:'El Señor de los Anillos: La Comunidad del Anillo (2001)',url:'https://en.wikiquote.org/wiki/The_Lord_of_the_Rings_(film_series)',tone:'resilience'},
  {id:'sam',text:'Aún hay cosas buenas en este mundo, señor Frodo.',by:'Samwise Gamgee',work:'El Señor de los Anillos: Las dos torres (2002)',url:'https://en.wikiquote.org/wiki/The_Lord_of_the_Rings_(film_series)',tone:'team'},
  {id:'rocky',text:'No importa cuánto golpees: importa cuánto puedas seguir avanzando.',by:'Rocky Balboa',work:'Rocky Balboa (2006)',url:'https://en.wikiquote.org/wiki/Rocky_Balboa_(film)',tone:'resilience'},
  {id:'yoda',text:'Hazlo. O no lo hagas. No existe el intento.',by:'Yoda',work:'Star Wars: El Imperio contraataca (1980)',url:'https://www.starwars.com/news/empire-at-40-teaching-with-star-wars-the-wisdom-of-do-or-do-not',tone:'game'},
  {id:'jordan',text:'El talento gana partidos; el trabajo en equipo y la inteligencia, campeonatos.',by:'Michael Jordan',work:'I Can’t Accept Not Trying (1994)',url:'https://www.csmonitor.com/USA/Sports/2013/0219/Michael-Jordan-10-quotes-from-His-Airness-the-King/On-talent-and-teamwork',tone:'team'},
  {id:'jackson',text:'La fuerza del equipo es cada integrante; la fuerza de cada integrante es el equipo.',by:'Phil Jackson',work:'Sacred Hoops',url:'https://www.oreilly.com/library/view/am-i-doing/9781637423189/text/chapter09.xhtml',tone:'team'},
  {id:'disney',text:'Todo lo que conseguimos se debe al esfuerzo conjunto.',by:'Walt Disney',work:'Archivo de citas D23',url:'https://d23.com/walt-disney-quote/page/2/',tone:'team'},
  {id:'keller',text:'Solos podemos hacer muy poco; juntos podemos hacer muchísimo.',by:'Helen Keller',work:'Cita sobre progreso y cooperación',url:'https://afb.org/about-afb/history/helen-keller/quotes/helen-keller-quotes-progress',tone:'team'},
  {id:'wooden',text:'El ingrediente principal de una estrella es el resto del equipo.',by:'John Wooden',work:'On Staying Power',url:'https://www.accp.com/docs/academy/leadershipAndManagement/AcademyNewsletter_1_2.pdf',tone:'team'},
  {id:'lebron',text:'Primero pienso en el equipo. Eso permite que triunfemos todos.',by:'LeBron James',work:'Entrevista con 60 Minutes (2008)',url:'https://www.cbsnews.com/news/the-incredible-drive-of-lebron-james/',tone:'team'},
  {id:'billie',text:'Los campeones siguen jugando hasta que lo consiguen.',by:'Billie Jean King',work:'Cita sobre perseverancia',url:'https://www.usopen.org/en_US/news/articles/2023-08-15/champions_of_equality_just_keep_playing.html',tone:'competition'},
  {id:'aristotle',text:'El todo es más que la suma de sus partes.',by:'Aristóteles',work:'Metafísica',url:'https://classics.mit.edu/Aristotle/metaphysics.html',tone:'team'},
  {id:'shakespeare',text:'La obra es el asunto.',by:'William Shakespeare',work:'Hamlet · acto II, escena 2',url:'https://www.folger.edu/explore/shakespeares-works/hamlet/read/3/2/',tone:'game'}
];

const NICKNAME_TITLES = [
  {id:'debutante',name:'EL DEBUTANTE',kind:'achievement',metric:'plays',target:1,description:'La primera acta quedó asentada. Tu nombre ya pertenece al archivo.',flair:'PRIMERA PARTIDA'},
  {id:'habitual',name:'EL HABITUAL',kind:'achievement',metric:'plays',target:10,description:'Diez comparecencias. La mesa ya reconoce tu presencia.',flair:'10 PARTIDAS'},
  {id:'veterano',name:'EL VETERANO',kind:'achievement',metric:'plays',target:25,description:'Veinticinco partidas. La experiencia ha adquirido forma de institución.',flair:'25 PARTIDAS'},
  {id:'asiduo',name:'EL VIEJO CONOCIDO',kind:'achievement',metric:'plays',target:50,description:'Cincuenta partidas. Tu silla parece formar parte del mobiliario.',flair:'50 PARTIDAS'},
  {id:'cartografo',name:'EL CARTÓGRAFO',kind:'achievement',metric:'variety',target:5,description:'Cinco juegos distintos forman ya parte de tu territorio.',flair:'5 JUEGOS DISTINTOS'},
  {id:'mecenas',name:'EL MECENAS DE LA VARIEDAD',kind:'achievement',metric:'variety',target:8,description:'Ocho títulos distintos. Una curiosidad digna de catálogo.',flair:'8 JUEGOS DISTINTOS'},
  {id:'aliado',name:'EL ALIADO',kind:'achievement',metric:'coopWins',target:3,description:'Tres triunfos cooperativos: el mérito fue colectivo y la distinción, personal.',flair:'3 VICTORIAS COOP'},
  {id:'cronista',name:'EL CRONISTA',kind:'achievement',metric:'seconds',target:7200,description:'Dos horas cronometradas como mínimo. La posteridad agradece el registro.',flair:'2 HORAS DE MESA'},
  {id:'anfitrion',name:'EL ANFITRIÓN',kind:'achievement',metric:'library',target:1,description:'Al menos un juego de tu propiedad ha comparecido en el inventario común.',flair:'1 JUEGO EN LA LUDOTECA'},
  {id:'todoterreno',name:'EL TODOTERRENO',kind:'achievement',metric:'variety',target:10,description:'Diez títulos distintos. Ningún género parece intimidarte.',flair:'10 JUEGOS DISTINTOS'},
  {id:'soberano',name:'EL SOBERANO DE LA MESA',kind:'stealable',metric:'wins',target:5,description:'Quien reúna más victorias verificadas ocupará el sitial. La titularidad es provisional.',flair:'MÁS VICTORIAS',unit:'victorias'},
  {id:'ineludible',name:'EL INELUDIBLE',kind:'stealable',metric:'plays',target:10,description:'La presencia más constante de la temporada. Se obtiene compareciendo.',flair:'MÁS PARTIDAS',unit:'partidas'},
  {id:'oraculo',name:'EL ORÁCULO DE LA MESA',kind:'stealable',metric:'rate',target:55,minPlays:8,description:'El mejor porcentaje de victorias, con una muestra mínima de ocho partidas.',flair:'MEJOR RATIO',unit:'% de victorias'},
  {id:'cooperante',name:'EL GRAN COOPERANTE',kind:'stealable',metric:'coopWins',target:3,description:'La persona con más triunfos cooperativos. El mérito se comparte; el título, no.',flair:'VICTORIAS COOP',unit:'victorias coop'},
  {id:'cronometrista',name:'EL CRONOMETRISTA',kind:'stealable',metric:'seconds',target:3600,description:'Acumula el mayor tiempo de mesa registrado. Las partidas sin reloj no computan.',flair:'TIEMPO REGISTRADO',unit:'tiempo'},
  {id:'racha',name:'EL DUEÑO DE LA RACHA',kind:'stealable',metric:'streak',target:3,description:'Tres victorias consecutivas o más. Una secuencia que merece mención en acta.',flair:'RACHA ACTUAL',unit:'victorias seguidas'},
  {id:'perdedor',name:'EL PERDEDOR',kind:'stealable',metric:'lossRate',target:55,minPlays:5,description:'El mayor porcentaje de derrotas entre quienes ya disputaron cinco partidas. Distinción enteramente reversible.',flair:'MAYOR RATIO DE DERROTA',unit:'% de derrotas'},
  {id:'poliglota',name:'EL POLÍGLOTA',kind:'stealable',metric:'variety',target:5,description:'La persona que ha recorrido más títulos distintos de la ludoteca.',flair:'MAYOR VARIEDAD',unit:'juegos distintos'},
  {id:'coleccionista',name:'EL COLECCIONISTA',kind:'stealable',metric:'library',target:3,description:'La titularidad corresponde a quien más juegos haya aportado al inventario, con un mínimo de tres.',flair:'MÁS JUEGOS PROPIOS',unit:'juegos en biblioteca'},
  {id:'reincidente',name:'EL REINCIDENTE',kind:'stealable',metric:'lossStreak',target:3,description:'La racha vigente más larga de derrotas. La estadística no juzga; se limita a dejar constancia.',flair:'DERROTAS CONSECUTIVAS',unit:'derrotas seguidas'},
  {id:'paciente',name:'EL PACIENTE',kind:'stealable',metric:'draws',target:3,description:'Quien más empates haya acumulado, siempre que reúna al menos tres. La igualdad también deja huella.',flair:'MÁS EMPATES',unit:'empates'}
];

function loadData() {
  try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? { ...emptyData(), ...JSON.parse(saved) } : emptyData(); }
  catch { return emptyData(); }
}
function saveData() { lastNicknameTransfers = reconcileNicknameBoard(); localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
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

function playerMetric(player, metric) {
  const sessions=sessionsForPlayer(player.id), st=playerStats(player);
  if(metric==='plays') return st.plays;
  if(metric==='wins') return st.wins;
  if(metric==='losses') return st.losses;
  if(metric==='rate') return st.rate;
  if(metric==='lossRate') return st.plays?Math.round(st.losses/st.plays*100):0;
  if(metric==='coopWins') return st.cooperativeWins;
  if(metric==='variety') return new Set(sessions.map(s=>s.gameId)).size;
  if(metric==='library') return data.games.filter(g=>(g.owner||'').trim().toLocaleLowerCase('es-AR')===player.name.trim().toLocaleLowerCase('es-AR')).length;
  if(metric==='draws') return sessions.filter(s=>s.outcome==='draw').length;
  if(metric==='seconds') return sessions.reduce((n,s)=>n+(Number.isFinite(s.durationSeconds)?Math.max(0,s.durationSeconds):0),0);
  if(metric==='lossStreak') {
    const ordered=sessions.filter(s=>['victory','team-win','group-win','defeat','draw'].includes(s.outcome)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||'').localeCompare(a.createdAt||''));
    let count=0;
    for(const s of ordered){
      const lost=(s.outcome==='defeat'&&(s.playerIds||[]).includes(player.id))||(s.outcome==='victory'&&s.winnerId!==player.id&&(s.playerIds||[]).includes(player.id))||(s.outcome==='team-win'&&!(s.winnerPlayerIds||[]).includes(player.id)&&(s.playerIds||[]).includes(player.id));
      if(!lost) break; count++;
    }
    return count;
  }
  if(metric==='streak') {
    const ordered=sessions.filter(s=>['victory','group-win','team-win','defeat','draw'].includes(s.outcome)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||'').localeCompare(a.createdAt||''));
    let count=0;
    for(const s of ordered){
      const won=(s.outcome==='victory'&&s.winnerId===player.id)||(s.outcome==='team-win'&&(s.winnerPlayerIds||[]).includes(player.id))||(s.outcome==='group-win'&&(s.playerIds||[]).includes(player.id));
      if(!won) break; count++;
    }
    return count;
  }
  return 0;
}
function metricLabel(value, metric) {
  if(metric==='rate'||metric==='lossRate') return `${value}%`;
  if(metric==='seconds') return `${Math.floor(value/3600)} h ${Math.floor((value%3600)/60)} min`;
  return String(value);
}
function reconcileNicknameBoard() {
  data.nicknameAchievements ||= {};
  data.nicknameBoard ||= {holders:{},history:[]};
  data.nicknameBoard.holders ||= {};
  data.nicknameBoard.history ||= [];
  const transfers=[];
  for(const player of data.players){
    data.nicknameAchievements[player.id] ||= {};
    for(const title of NICKNAME_TITLES.filter(t=>t.kind==='achievement')){
      if(playerMetric(player,title.metric)>=title.target && !data.nicknameAchievements[player.id][title.id]) {
        data.nicknameAchievements[player.id][title.id]=new Date().toISOString();
      }
    }
  }
  for(const title of NICKNAME_TITLES.filter(t=>t.kind==='stealable')){
    let candidates=data.players.filter(p=>{
      const metric=playerMetric(p,title.metric);
      return metric>=title.target && (!title.minPlays||playerStats(p).plays>=title.minPlays);
    }).sort((a,b)=>{
      const diff=playerMetric(b,title.metric)-playerMetric(a,title.metric);
      return diff || a.name.localeCompare(b.name);
    });
    const incumbentId=data.nicknameBoard.holders[title.id]||null;
    const leaderValue=candidates.length?playerMetric(candidates[0],title.metric):null;
    const incumbent=candidates.find(p=>p.id===incumbentId);
    // El titular conserva el título en caso de empate; se lo arrebatan al superarlo.
    let next=incumbent && playerMetric(incumbent,title.metric)===leaderValue ? incumbent : candidates[0]||null;
    const nextId=next?.id||null;
    if(nextId!==incumbentId){
      const old=playerById(incumbentId);
      if(nextId){
        const event={id:uid(),titleId:title.id,fromId:incumbentId,toId:nextId,date:new Date().toISOString(),metric:playerMetric(next,title.metric)};
        data.nicknameBoard.history.unshift(event);
        transfers.push({...event,titleName:title.name,fromName:old?.name||null,toName:next.name});
      }
      data.nicknameBoard.holders[title.id]=nextId;
    }
  }
  data.nicknameBoard.history=data.nicknameBoard.history.slice(0,100);
  return transfers;
}
function playerTitles(player) {
  reconcileNicknameBoard();
  const earned=NICKNAME_TITLES.filter(t=>t.kind==='achievement'&&data.nicknameAchievements?.[player.id]?.[t.id]);
  const held=NICKNAME_TITLES.filter(t=>t.kind==='stealable'&&data.nicknameBoard?.holders?.[t.id]===player.id);
  return [...held,...earned];
}
function playerNickname(player) {
  const titles=playerTitles(player);
  return titles[0]?.name || 'EN OBSERVACIÓN';
}
function pickQuote(scope='general') {
  let pool=OCAPP_QUOTES;
  if(scope==='session') pool=OCAPP_QUOTES.filter(q=>['team','game','resilience','competition'].includes(q.tone));
  const previous=lastQuoteIds[scope];
  let available=pool.filter(q=>q.id!==previous);
  if(!available.length) available=pool;
  const selected=available[Math.floor(Math.random()*available.length)];
  lastQuoteIds[scope]=selected.id;
  return selected;
}
function quoteMarkup(scope='general',compact=false) {
  const q=pickQuote(scope);
  return `<aside class="quote-plaque ${compact?'compact':''}"><span class="quote-mark" aria-hidden="true">“</span><div class="quote-content"><p>${esc(q.text)}</p><div class="quote-credit">— ${esc(q.by)} <span>${esc(q.work)}</span></div></div><a class="quote-source" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar referencia de la cita">FUENTE ↗</a></aside>`;
}

function navSet(view) { currentView=view; recommendation=null; render(); window.scrollTo({top:0,behavior:'smooth'}); }

function render() {
  const app=document.getElementById('app');
  app.innerHTML = ({inicio:renderHome,ludoteca:renderLibrary,jugadores:renderPlayers,apodos:renderNicknames,historial:renderHistory,estadisticas:renderStats,ajustes:renderSettings}[currentView] || renderHome)();
  enhanceSelects(app);
  document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===currentView));
}
function pageHeading(eyebrow,title,subtitle,actions='') { return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="subtitle">${subtitle}</p>${quoteMarkup('page',true)}</div><div class="heading-actions">${actions}</div></div>`; }
function statCard(label,value,foot,icon) { return `<div class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`; }
function emptyState(icon,title,copy,buttonLabel,action) { return `<div class="empty-state"><div class="empty-icon">${icon}</div><strong>${title}</strong><p>${copy}</p>${buttonLabel?`<button class="btn primary" data-action="${action}">${buttonLabel}</button>`:''}</div>`; }
function renderHome() {
  const played=gamesPlayedCount(), nGames=data.games.length, nPlayers=data.players.length;
  const last=recentSessions(1)[0];
  const heroAction=nGames?`<button class="btn" data-action="new-session">＋ Iniciar partida</button>`:`<button class="btn" data-action="add-game">＋ Cargar primer juego</button>`;
  const top=topGames(4);
  return `${pageHeading('LA LUDOTECA DEL GRUPO','La mesa está dispuesta','Inventario, memoria y ceremonial estadístico de la mesa.',`<button class="btn primary" data-action="new-session">＋ Nueva partida</button>`)}
    <section class="hero"><div class="hero-copy"><span class="hero-kicker">LA OCAPP · ARCHIVO DE LA MESA</span><h2>EL JUEGO<br>ES UNA FORMA<br>DE CEREMONIA.</h2><p>Un inventario, una memoria compartida y el debido reconocimiento de cada hazaña.</p>${heroAction}</div><div class="hero-decoration"><div class="goose-stamp">🪿</div><span class="hero-goose goose-one">🪿</span><span class="hero-goose goose-two">🪿</span></div></section>
    <div class="stats-grid">${statCard('Juegos en la ludoteca',nGames,'En el inventario','▤')}${statCard('Partidas registradas',played,'Historial acumulado','◷')}${statCard('Jugadores',nPlayers,'En la tabla','♙')}${statCard('Última partida',last?fmtDate(last.date):'—',last?esc(gameById(last.gameId)?.name||'Juego eliminado'):'Sin registros','✦')}</div>
    <div class="section-head"><div><h2>Elegí el próximo movimiento</h2><p>La suerte, los datos o una incorporación nueva.</p></div></div>
    <div class="quick-grid"><button class="quick-card" data-action="random"><span class="quick-symbol">⚄</span><strong>SORTEO DE LA OCASIÓN</strong><small>Que el azar asuma la responsabilidad de elegir.</small></button><button class="quick-card" data-action="recommend"><span class="quick-symbol">✧</span><strong>SELECCIÓN CURADA</strong><small>Una recomendación dictada por los datos de la colección.</small></button><button class="quick-card" data-action="add-game"><span class="quick-symbol">＋</span><strong>NUEVA ADQUISICIÓN</strong><small>Incorporá otra pieza al acervo.</small></button></div>
    <div class="two-col"><section><div class="section-head"><div><h2>Más jugados</h2><p>La constancia deja sus propias pruebas.</p></div><button class="text-link" data-view="ludoteca">Ver ludoteca →</button></div><div class="panel">${top.length?`<div class="game-list">${top.map(g=>{const st=gameStats(g);return `<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores</small></div><div class="row-trailing"><strong>${st.plays}</strong><br>partidas</div></div>`}).join('')}</div>`:emptyState('▤','Inventario vacío','Cargá los juegos que tiene el grupo y poné fin a la negociación eterna.','Incorporar juego','add-game')}</div></section>
    <section><div class="section-head"><div><h2>Últimos resultados</h2><p>La memoria vacila; el acta permanece.</p></div><button class="text-link" data-view="historial">Ver historial →</button></div><div class="panel">${last?`<div class="activity-list">${recentSessions(4).map(s=>{const g=gameById(s.gameId);return `<div class="activity-item"><div class="activity-dot">⚄</div><div class="activity-copy"><strong>${esc(g?.name||'Juego eliminado')}</strong><p>${fmtDate(s.date)} · ${(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean).map(esc).join(', ')||'Sin participantes'}${s.winnerLabel?` · Ganó ${esc(s.winnerLabel)}`:''}</p></div></div>`}).join('')}</div>`:emptyState('◷','Todavía no hay resultados','La primera acta inaugura el archivo.','Iniciar partida','new-session')}</div></section></div>`;
}
function renderLibrary() {
  const games=[...data.games].sort((a,b)=>a.name.localeCompare(b.name));
  return `${pageHeading('LA COLECCIÓN','Nuestra ludoteca','Inventario, características y frecuencia de uso de la colección.',`<button class="btn primary" data-action="add-game">＋ Añadir juego</button>`)}
    <div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="game-search" placeholder="Buscar por nombre o género…" autocomplete="off"></div><select id="game-mode-filter" aria-label="Filtrar por modalidad"><option value="">Todas las modalidades</option><option value="competitive">Competitivo</option><option value="cooperative">Cooperativo</option><option value="semi">Semicooperativo</option></select><select id="game-sort" aria-label="Ordenar juegos"><option value="name">Orden alfabético</option><option value="plays">Más jugados</option><option value="least">Menos jugados</option><option value="recent">Última partida</option><option value="stale">Hace más tiempo</option></select></div>
    <div id="game-grid-wrap">${games.length?`<div class="game-grid">${games.map(gameCard).join('')}</div>`:emptyState('▤','La ludoteca está vacía','Agregá los juegos que tienen entre todos. Después vas a poder filtrarlos, sortearlos y registrar partidas.','Añadir primer juego','add-game')}</div>`;
}
function gameCard(g) { const st=gameStats(g); return `<article class="game-card"><button class="game-art with-count" data-action="game-detail" data-id="${g.id}" style="--cover-a:${esc(g.colors?.[0]||'#37415C')};--cover-b:${esc(g.colors?.[1]||'#181A2F')}">${g.imageUrl?`<img src="${esc(g.imageUrl)}" alt="Portada de ${esc(g.name)}" loading="lazy" onerror="this.remove()">`:''}<span class="art-letter">${esc(g.name.charAt(0).toUpperCase())}</span><span class="art-count">${st.plays} partidas</span></button><div class="game-card-body"><h3 title="${esc(g.name)}">${esc(g.name)}</h3><div class="game-meta"><span>${modeLabel(g.mode)}</span><span>·</span><span>${g.minPlayers}–${g.maxPlayers} jugadores</span></div><div class="tag-row">${(g.genres||[]).slice(0,2).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}${g.owner?`<span class="tag">${esc(g.owner)}</span>`:''}</div><div class="game-card-foot"><span>${st.last?`Última: ${fmtDate(st.last)}`:'Sin estrenar'}</span><span class="card-actions"><button class="icon-btn" title="Editar" data-action="edit-game" data-id="${g.id}">✎</button><button class="icon-btn" title="Ver detalles" data-action="game-detail" data-id="${g.id}">↗</button></span></div></div></article>`; }
function renderPlayers() {
  const players=[...data.players].sort((a,b)=>a.name.localeCompare(b.name));
  return `${pageHeading('EL GRUPO','Jugadores','Prosopografía de la mesa: trayectorias, méritos y distinciones.',`<button class="btn primary" data-action="add-player">＋ Añadir jugador</button>`)}
    ${players.length?`<div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="player-search" placeholder="Buscar jugador…"></div><select id="player-sort"><option value="name">Orden alfabético</option><option value="plays">Más partidas</option><option value="wins">Más victorias</option></select></div><div class="player-grid" id="player-grid">${players.map(playerCard).join('')}</div>`:emptyState('♙','Falta el equipo','Agregá los nombres de tus amigos. No necesitan crearse una cuenta para aparecer en las partidas.','Añadir primer jugador','add-player')}`;
}
function playerCard(p) {
  const st=playerStats(p), nickname=playerNickname(p);
  return `<article class="player-card" data-player-name="${esc(p.name.toLowerCase())}"><div class="player-top"><div class="player-avatar">${esc(p.name.trim().charAt(0).toUpperCase())}</div><div class="player-title"><strong>${esc(p.name)}</strong><small>${st.plays?`Jugó ${st.plays} ${st.plays===1?'partida':'partidas'}`:'Todavía no jugó'}</small><span class="player-nickname">${esc(nickname)}</span><small class="player-title-count">${playerTitles(p).length} DISTINCIONES</small></div></div><div class="player-metrics"><div class="player-metric"><strong>${st.plays}</strong><small>Partidas</small></div><div class="player-metric"><strong>${st.wins}</strong><small>Victorias</small></div><div class="player-metric"><strong>${st.rate}%</strong><small>Ratio</small></div></div><div class="game-card-foot"><span>${p.note?esc(p.note):'Jugador del grupo'}</span><span class="card-actions"><button class="icon-btn" data-action="edit-player" data-id="${p.id}" title="Editar">✎</button><button class="icon-btn" data-action="player-detail" data-id="${p.id}" title="Ver perfil">↗</button></span></div></article>`;
}
function renderNicknames() {
  reconcileNicknameBoard();
  const cards=NICKNAME_TITLES.map(title=>{
    const holders=title.kind==='achievement'
      ? data.players.filter(p=>data.nicknameAchievements?.[p.id]?.[title.id])
      : [playerById(data.nicknameBoard?.holders?.[title.id])].filter(Boolean);
    const owner=holders[0]||null;
    const ranked=[...data.players].map(p=>({p,value:playerMetric(p,title.metric)})).sort((a,b)=>b.value-a.value||a.p.name.localeCompare(b.p.name));
    const progress=title.kind==='achievement'
      ? ranked.filter(x=>!holders.some(h=>h.id===x.p.id)).sort((a,b)=>Math.abs(title.target-a.value)-Math.abs(title.target-b.value)).slice(0,2)
      : ranked.filter(x=>!owner||x.p.id!==owner.id).slice(0,2);
    const metricText=owner&&title.kind==='stealable'?metricLabel(playerMetric(owner,title.metric),title.metric):'';
    const holdersMarkup=title.kind==='achievement'
      ? (holders.length?`<span class="title-holder-label">EN LA COLECCIÓN DE</span><div class="title-holder-list">${holders.map(p=>`<span>${esc(p.name)}</span>`).join('')}</div>`:`<span class="title-holder-label">AÚN SIN CONCEDER</span><strong>El expediente permanece abierto.</strong>`)
      : (owner?`<span class="title-holder-label">TITULAR ACTUAL</span><strong>${esc(owner.name)}</strong><small>${esc(metricText)} ${esc(title.unit||'')}</small>`:`<span class="title-holder-label">SIN TITULAR</span><strong>El título aguarda candidato.</strong>`);
    return `<article class="title-card ${title.kind==='stealable'?'is-stealable':'is-achievement'}"><div class="title-card-top"><span class="title-kind">${title.kind==='stealable'?'TÍTULO DISPUTABLE':'DISTINCIÓN DE TRAYECTORIA'}</span><span class="title-seal">${title.kind==='stealable'?'✧':'✦'}</span></div><h3>${esc(title.name)}</h3><p>${esc(title.description)}</p><div class="title-holder">${holdersMarkup}</div>${progress.length?`<div class="title-chasers"><span>${title.kind==='stealable'?'ASPIRANTES':'PRÓXIMOS EN OBTENERLO'}</span>${progress.map(x=>`<small>${esc(x.p.name)} · ${metricLabel(x.value,title.metric)} / ${title.kind==='achievement'?metricLabel(title.target,title.metric):'marca actual'}</small>`).join('')}</div>`:''}<button class="title-challenge" data-action="title-challenge" data-id="${title.id}">${title.kind==='stealable'?'CONSULTAR EL EXPEDIENTE':'VER REQUISITO'} ↗</button></article>`;
  }).join('');
  const history=(data.nicknameBoard?.history||[]).slice(0,8);
  return `${pageHeading('EL HERÁLDICO','Apodos y distinciones','Un repertorio de honores, motes y títulos cuya titularidad depende del historial.',`<button class="btn" data-view="jugadores">Ver jugadores</button>`)}
    <div class="nickname-intro"><div class="deco-medallion">✦</div><div><h2>LA GLORIA ES UN BIEN CIRCULANTE</h2><p>Algunas distinciones se incorporan para siempre al expediente. Otras circulan según las estadísticas: basta superar la marca vigente para recibir la titularidad. En caso de empate, prevalece quien llegó primero.</p></div></div>
    <div class="title-grid">${cards}</div>
    <section class="nickname-ledger"><div class="section-head"><div><h2>EL LIBRO DE LOS TRASPASOS</h2><p>Una relación minuciosa de incorporaciones y cambios de titularidad.</p></div></div><div class="panel">${history.length?`<div class="ledger-list">${history.map(h=>{const t=NICKNAME_TITLES.find(x=>x.id===h.titleId);return `<div class="ledger-item"><span class="ledger-glyph">♜</span><div><strong>${h.fromName||playerById(h.fromId)?.name?`El título ${esc(h.titleName||t?.name||'')} pasó de ${esc(h.fromName||playerById(h.fromId)?.name||'—')} a ${esc(h.toName||playerById(h.toId)?.name||'Nuevo titular')}`:`${esc(h.toName||playerById(h.toId)?.name||'Nuevo titular')} incorporó ${esc(t?.name||'un título')} a su expediente`}</strong><small>${fmtDate((h.date||'').slice(0,10))} · ${esc(t?.flair||'TÍTULO')}</small></div></div>`}).join('')}</div>`:'<div class="empty-state"><div class="empty-icon">♜</div><strong>El libro todavía no registra cambios de titularidad.</strong><p>La primera partida pondrá en marcha el registro de distinciones.</p></div>'}</div></section>`;
}

function renderHistory() {
  const sessions=recentSessions(500);
  return `${pageHeading('EL REGISTRO','Historial de partidas','Actas, participantes, duración y resoluciones. Nada queda librado a la memoria.',`<button class="btn primary" data-action="new-session">＋ Nueva partida</button>`)}
    <div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="history-search" placeholder="Buscar juego, jugador o comentario…"></div><select id="history-mode-filter"><option value="">Todos los resultados</option><option value="victory">Victoria individual</option><option value="group-win">Victoria grupal</option><option value="team-win">Victoria por equipo</option><option value="defeat">Derrota</option><option value="draw">Empate</option></select></div>
    <div id="history-table">${historyContent(sessions)}</div>`;
}
function outcomeText(s) { return ({victory:`Ganó ${s.winnerLabel||playerById(s.winnerId)?.name||'—'}`,'group-win':'Victoria grupal','team-win':`Ganó ${s.winnerLabel||'un equipo'}`,defeat:'Derrota',draw:'Empate',none:'Sin resultado'}[s.outcome]||'Sin resultado'); }
function historyContent(sessions) {
  if(!sessions.length) return emptyState('◷','Todavía no hay partidas','Incorporá un encuentro y el archivo adquirirá su primera pieza.','Iniciar partida','new-session');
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
  return `${pageHeading('LOS NÚMEROS','Estadísticas','Frecuencia, resultados y reputación estadística del grupo.')}
    <div class="stats-grid">${statCard('Partidas totales',n,'Encuentros registrados','◷')}${statCard('Juegos distintos',new Set(data.sessions.map(s=>s.gameId)).size,'Juegos que ya salieron a mesa','▤')}${statCard('Victorias',winCount,'Individuales, grupales y por equipo','♛')}${statCard('Cooperativas',coop,n?`${Math.round(coop/n*100)}% de las partidas`:'Sin datos todavía','✦')}</div>
    <div class="two-col"><section><div class="section-head"><div><h2>Ranking de jugadores</h2><p>Ordenado por victorias.</p></div></div><div class="panel">${ranked.length?`<div class="game-list">${ranked.map((r,i)=>`<div class="game-row"><div class="player-avatar">${i+1}</div><div class="game-row-info"><strong>${esc(r.p.name)}</strong><small>${esc(playerNickname(r.p))} · ${r.plays} partidas · ${r.rate}% de victorias</small></div><div class="row-trailing"><strong>${r.wins}</strong><br>victorias</div></div>`).join('')}</div>`:emptyState('♙','Sin jugadores','Agregá jugadores y registrá partidas para generar un ranking.','Incorporar jugador','add-player')}</div></section>
    <section><div class="section-head"><div><h2>Juegos más jugados</h2><p>Frecuencia de uso de la colección.</p></div></div><div class="panel">${popular.length?`<div class="game-list">${popular.map((g,i)=>{const st=gameStats(g);return `<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${st.last?`Última vez: ${fmtDate(st.last)}`:'Todavía no se jugó'}</small></div><div class="row-trailing"><strong>${st.plays}</strong><br>partidas</div></div>`}).join('')}</div>`:emptyState('▤','Sin juegos','La estadística aparecerá cuando agreguen juegos.','Incorporar juego','add-game')}</div></section></div>
    <div class="section-head"><div><h2>Resumen de la colección</h2><p>Estado actual de los juegos.</p></div></div><div class="panel"><div class="game-list">${games?data.games.map(g=>{const st=gameStats(g);return `<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${modeLabel(g.mode)} · ${st.last?'Jugado '+fmtDate(st.last):'Nunca jugado'}</small></div><div class="row-trailing"><strong>${st.plays}</strong><br>partidas</div></div>`}).join(''):`<span class="muted">Todavía no hay juegos cargados.</span>`}</div></div>`;
}
function renderSettings() {
  return `${pageHeading('CONFIGURACIÓN','Datos y ajustes','El archivo local, su conservación y las operaciones de traslado.')}
    <div class="settings-grid"><section class="setting-card"><h3>Exportar datos</h3><p>Descargá una copia en formato JSON con juegos, jugadores y partidas. Es útil como respaldo o para mover los datos a otro dispositivo.</p><button class="btn primary" data-action="export-data">↓ Descargar respaldo</button></section>
    <section class="setting-card"><h3>Importar datos</h3><p>Recuperá un respaldo JSON de La Ocapp. La importación reemplaza los datos que estén guardados actualmente en este navegador.</p><button class="btn" data-action="import-data">↑ Importar respaldo</button><input id="import-file" type="file" accept="application/json,.json" class="hidden"></section>
    <section class="setting-card"><h3>Cargar datos de ejemplo</h3><p>Probá la aplicación con algunos juegos ficticios. Solo se habilita cuando la ludoteca está vacía.</p><button class="btn" data-action="demo-data" ${data.games.length||data.players.length||data.sessions.length?'disabled':''}>Cargar ejemplo</button></section>
    <section class="setting-card"><h3>Borrar datos locales</h3><p>Eliminá todos los juegos, jugadores y partidas de este navegador. Antes, descargá un respaldo si querés conservarlos.</p><button class="btn danger" data-action="reset-data">Borrar todos los datos</button></section></div>
    <div class="panel" style="margin-top:16px"><div class="panel-title"><h3>Sobre esta versión</h3><span>PROTOTIPO 0.4 · ART DÉCO</span></div><p class="muted" style="font-size:11px;line-height:1.6;margin:0">La Ocapp es una aplicación de uso privado y recreativo. Esta primera versión guarda la información en el almacenamiento local del navegador. Por eso, los datos todavía no se comparten automáticamente entre los celulares del grupo. La próxima etapa es conectar una base de datos compartida.</p></div>`;
}

function enhanceSelects(scope=document) {
  scope.querySelectorAll('select').forEach(select=>{
    if(select.dataset.customReady==='true') { refreshCustomSelect(select); return; }
    const wrapper=document.createElement('div'); wrapper.className='custom-select';
    select.parentNode.insertBefore(wrapper,select); wrapper.appendChild(select);
    select.classList.add('native-select-proxy'); select.dataset.customReady='true'; select.tabIndex=-1;
    const trigger=document.createElement('button'); trigger.type='button'; trigger.className='custom-select-trigger';
    trigger.id=`${select.id||'select'}-trigger`; trigger.setAttribute('aria-haspopup','listbox'); trigger.setAttribute('aria-expanded','false');
    trigger.innerHTML='<span class="custom-select-value"></span><span class="custom-select-caret">⌄</span>';
    const menu=document.createElement('div'); menu.id=`${select.id||'select'}-options`; menu.className='custom-select-menu'; menu.setAttribute('role','listbox'); trigger.setAttribute('aria-controls',menu.id);
    wrapper.append(trigger,menu);
    const label=select.id?scope.querySelector(`label[for="${CSS.escape(select.id)}"]`):null;
    if(label) { label.htmlFor=trigger.id; trigger.setAttribute('aria-label',`${label.textContent.trim()}: ${select.options[select.selectedIndex]?.textContent||'Seleccionar opción'}`); }
    trigger.addEventListener('click',()=>{
      const isOpen=wrapper.classList.toggle('is-open'); trigger.setAttribute('aria-expanded',String(isOpen));
      document.querySelectorAll('.custom-select.is-open').forEach(other=>{if(other!==wrapper){other.classList.remove('is-open');other.querySelector('.custom-select-trigger')?.setAttribute('aria-expanded','false');}});
    });
    trigger.addEventListener('keydown',event=>{
      if(event.key==='ArrowDown'||event.key==='Enter'||event.key===' '){event.preventDefault();wrapper.classList.add('is-open');trigger.setAttribute('aria-expanded','true');menu.querySelector('[role="option"]:not([aria-disabled="true"])')?.focus();}
      if(event.key==='Escape'){wrapper.classList.remove('is-open');trigger.setAttribute('aria-expanded','false');}
    });
    menu.addEventListener('click',event=>{
      const option=event.target.closest('[data-option-value]'); if(!option||option.disabled)return;
      select.value=option.dataset.optionValue;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      wrapper.classList.remove('is-open'); trigger.setAttribute('aria-expanded','false'); refreshCustomSelect(select); trigger.focus();
    });
    menu.addEventListener('keydown',event=>{
      const options=[...menu.querySelectorAll('[role="option"]:not([disabled])')];
      const index=options.indexOf(document.activeElement);
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        event.preventDefault(); const step=event.key==='ArrowDown'?1:-1; options[(index+step+options.length)%options.length]?.focus();
      } else if(event.key==='Escape'){event.preventDefault();wrapper.classList.remove('is-open');trigger.setAttribute('aria-expanded','false');trigger.focus();}
    });
    refreshCustomSelect(select);
  });
}
function refreshCustomSelect(select) {
  const wrapper=select?.closest('.custom-select'); if(!wrapper)return;
  const trigger=wrapper.querySelector('.custom-select-trigger'), value=trigger?.querySelector('.custom-select-value'), menu=wrapper.querySelector('.custom-select-menu');
  if(!trigger||!value||!menu)return;
  const selected=select.options[select.selectedIndex]; value.textContent=selected?.textContent||'Seleccionar…';
  menu.innerHTML=[...select.options].map(option=>`<button type="button" role="option" class="custom-select-option ${option.selected?'selected':''}" data-option-value="${esc(option.value)}" aria-selected="${option.selected?'true':'false'}" ${option.disabled?'disabled aria-disabled="true"':''}>${esc(option.textContent)}</button>`).join('');
  trigger.disabled=select.disabled; if(!trigger.getAttribute('aria-label')||!trigger.getAttribute('aria-label').includes(':')) trigger.setAttribute('aria-label',selected?.textContent||'Seleccionar opción'); else { const fieldLabel=trigger.getAttribute('aria-label').split(':')[0]; trigger.setAttribute('aria-label',`${fieldLabel}: ${selected?.textContent||'Seleccionar opción'}`); }
}
document.addEventListener('click',event=>{
  if(!event.target.closest('.custom-select')) document.querySelectorAll('.custom-select.is-open').forEach(wrapper=>{wrapper.classList.remove('is-open');wrapper.querySelector('.custom-select-trigger')?.setAttribute('aria-expanded','false');});
});

function openModal(title,subtitle,body,wide=false,quoteScope='modal') {
  document.getElementById('modal-root').innerHTML=`<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${wide?'modal-wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header class="modal-head"><div><span class="modal-overline">LA OCAPP · ACTA DE MESA</span><h2>${title}</h2><p>${subtitle||''}</p></div><button class="icon-btn" data-action="close-modal" aria-label="Cerrar">✕</button></header>${quoteMarkup(quoteScope,true)}<div class="modal-body">${body}</div></section></div>`;
  enhanceSelects(document.getElementById('modal-root'));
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
  </div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary" type="submit">${editing?'Guardar cambios':'Incorporar juego'}</button></div></form>`;
  openModal(editing?'Editar juego':'Añadir a la ludoteca',editing?'Actualizá los datos de este juego.':'Incorporá los datos esenciales al catálogo.',body);
}
function playerForm(p={}) { const editing=!!p.id; const body=`<form id="player-form"><div class="form-grid"><div class="form-field full"><label for="p-name">Nombre *</label><input id="p-name" name="name" required maxlength="50" value="${esc(p.name||'')}" placeholder="¿Cómo le dicen en el grupo?"></div><div class="form-field full"><label for="p-note">Nota (opcional)</label><input id="p-note" name="note" maxlength="80" value="${esc(p.note||'')}" placeholder="Apodo, equipo habitual…"></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">${editing?'Guardar cambios':'Incorporar jugador'}</button></div></form>`; openModal(editing?'Editar jugador':'Incorporar jugador','No se exige credencial individual para comparecer en el registro.',body); }
function newSessionForm() {
  if(!data.games.length) { openModal('Inventario insuficiente','El catálogo requiere al menos un título antes de convocar la mesa.',emptyState('▤','No hay juegos disponibles','Sin inventario no hay partida que registrar.','Incorporar juego','add-game')); return; }
  if(!data.players.length) { openModal('Concurrencia insuficiente','El acta requiere al menos un participante.',emptyState('♙','No hay jugadores','Incorporá a los integrantes antes de dar comienzo.','Incorporar jugador','add-player')); return; }
  sessionTimer = { startedAt: null, elapsedMs: 0, running: false, stopped: false, noTimer: false };
  const gameOpts=data.games.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${g.id}">${esc(g.name)} (${g.minPlayers}–${g.maxPlayers})</option>`).join('');
  const checks=data.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="player-check"><input type="checkbox" name="participants" value="${p.id}"><span>${esc(p.name)}</span></label>`).join('');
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
      <div class="form-field full"><label for="s-notes">ACTA Y OBSERVACIONES</label><textarea id="s-notes" name="notes" placeholder="Incidencias, jugadas memorables, acuerdos y observaciones para la posteridad…"></textarea></div>
    </div>
    <div class="modal-actions session-submit-row"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Guardar resultado</button></div>
  </form>`;
  openModal('Nueva partida','Que consten los asistentes. El tiempo comenzará cuando la mesa lo disponga.',body,true,'session');
  const initialGame=gameById(document.getElementById('s-game')?.value);
  const outcomeSelect=document.getElementById('s-outcome');
  const teamOption=outcomeSelect?.querySelector('option[value="team-win"]'); if(teamOption) teamOption.disabled=!initialGame?.supportsTeams;
  if(initialGame&&outcomeSelect) outcomeSelect.value=initialGame.mode==='cooperative'?'group-win':'victory';
  refreshCustomSelect(outcomeSelect);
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
  if (!participants.length) { toast('El cronómetro requiere al menos un integrante en la mesa.'); return; }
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
function announceNicknameTransfers() {
  const events=[...lastNicknameTransfers];
  lastNicknameTransfers=[];
  const rows=events.map(event=>`<div class="ledger-item"><span class="ledger-glyph">♜</span><div><strong>${event.fromName?`El título ${esc(event.titleName)} pasó de ${esc(event.fromName)} a ${esc(event.toName)}`:`${esc(event.toName)} incorporó ${esc(event.titleName)} a su expediente`}</strong><small>${esc(event.titleName)} · ${metricLabel(event.metric,NICKNAME_TITLES.find(t=>t.id===event.titleId)?.metric||'wins')}</small></div></div>`).join('');
  openModal('Nuevas titularidades','La última acta ha actualizado el registro de distinciones.',`<div class="nickname-transfer-notice"><p>El archivo deja constancia de los siguientes cambios de titularidad:</p><div class="ledger-list">${rows}</div></div><div class="modal-actions"><button class="btn primary" data-action="close-modal">ASÍ CONSTA</button><button class="btn" data-view="apodos">CONSULTAR EL HERÁLDICO</button></div>`);
  gooseToast('EL HERÁLDICO HA SIDO ACTUALIZADO');
}
function updateWinnerFields() {
  const form=document.getElementById('session-form'); if(!form)return;
  const outcome=form.elements.outcome.value; const ids=[...form.querySelectorAll('[name="participants"]:checked')].map(x=>x.value);
  const playerField=document.getElementById('winner-player-field'), teamField=document.getElementById('winner-team-field');
  playerField.classList.toggle('hidden',outcome!=='victory'); teamField.classList.toggle('hidden',outcome!=='team-win');
  const teamName=document.getElementById('s-team'); if(teamName) teamName.required=outcome==='team-win';
  const select=document.getElementById('s-winner'); if(select){ const current=select.value; select.innerHTML='<option value="">Seleccionar participante</option>'+ids.map(id=>playerById(id)).filter(Boolean).map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${esc(p.name)}</option>`).join(''); refreshCustomSelect(select); }
  const members=document.getElementById('team-winner-members'); if(members){ const current=[...members.querySelectorAll('input:checked')].map(x=>x.value); members.innerHTML=ids.map(id=>playerById(id)).filter(Boolean).map(p=>`<label class="player-check"><input type="checkbox" name="teamWinners" value="${p.id}" ${current.includes(p.id)?'checked':''}><span>${esc(p.name)}</span></label>`).join(''); }
}
function recommendForm() {
  const body=`<form id="recommend-form"><div class="form-grid"><div class="form-field"><label for="r-count">Cantidad de jugadores</label><input id="r-count" name="count" type="number" min="1" max="30" placeholder="Ej. 4"></div><div class="form-field"><label for="r-mode">Modalidad</label><select id="r-mode" name="mode"><option value="">Cualquiera</option><option value="competitive">Competitivo</option><option value="cooperative">Cooperativo</option><option value="semi">Semicooperativo</option></select></div><div class="form-field"><label for="r-duration">Tiempo máximo</label><select id="r-duration" name="duration"><option value="">Sin límite</option><option value="30">Hasta 30 min</option><option value="60">Hasta 1 hora</option><option value="90">Hasta 1 h 30</option><option value="120">Hasta 2 horas</option></select></div><div class="form-field"><label for="r-sort">¿Qué priorizamos?</label><select id="r-sort" name="sort"><option value="balanced">Un poco de todo</option><option value="least">Menos jugados</option><option value="stale">Hace más tiempo</option><option value="unplayed">No estrenados</option><option value="popular">Favoritos del grupo</option></select></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Buscar recomendación</button></div></form>`;
  openModal('Consulta al comité de selección','Establecé los parámetros. El catálogo elevará una selección razonada.',body);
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
  const content=r.game?`<div class="recommend-layout"><div class="recommend-card"><span class="hero-kicker">La sugerencia de La Ocapp</span><h3>${esc(r.game.name)}</h3><p>${modeLabel(r.game.mode)} · ${r.game.minPlayers}–${r.game.maxPlayers} jugadores · ${r.game.duration||'Duración no definida'} min</p><button class="btn" data-action="start-recommended" data-id="${r.game.id}">Jugar este</button></div><div class="recommend-result">${smallCoverMarkup(r.game)}<div><h3>${esc(r.game.name)}</h3><p>${sessionsForGame(r.game.id).length?`${sessionsForGame(r.game.id).length} partidas registradas. Última: ${fmtDate(lastPlayed(r.game))}.`:'Aún no figura en el historial. Su estreno permanece pendiente.'}</p></div></div></div>${r.alternatives?.length?`<div class="section-head"><div><h2>Otras opciones</h2><p>También cumplen con los filtros.</p></div></div><div class="game-list panel">${r.alternatives.map(g=>`<div class="game-row">${smallCoverMarkup(g)}<div class="game-row-info"><strong>${esc(g.name)}</strong><small>${modeLabel(g.mode)} · ${sessionsForGame(g.id).length} partidas</small></div><button class="btn small" data-action="choose-recommendation" data-id="${g.id}">Elegir</button></div>`).join('')}</div>`:''}`:emptyState('✧','El comité no ha hallado coincidencias','Considérese ampliar la concurrencia, el tiempo disponible o la modalidad.','Cambiar filtros','recommend');
  openModal('Recomendación','Dictamen estadístico del inventario común.',content);
}

function showTitleChallenge(id) {
  const title=NICKNAME_TITLES.find(t=>t.id===id); if(!title)return;
  reconcileNicknameBoard();
  const owner=title.kind==='stealable'?playerById(data.nicknameBoard?.holders?.[id]):null;
  const ranked=[...data.players].map(p=>({p,value:playerMetric(p,title.metric)})).sort((a,b)=>b.value-a.value||a.p.name.localeCompare(b.p.name));
  const list=ranked.map((r,i)=>`<div class="ledger-item"><span class="ledger-glyph">${i===0?'♛':`0${i+1}`}</span><div><strong>${esc(r.p.name)}</strong><small>${metricLabel(r.value,title.metric)} ${title.unit||''} · ${playerStats(r.p).plays} partidas</small></div></div>`).join('');
  const body=`<div class="title-challenge-detail"><span class="title-kind">${title.kind==='stealable'?'TÍTULO DISPUTABLE':'DISTINCIÓN DE TRAYECTORIA'}</span><h3>${esc(title.name)}</h3><p>${esc(title.description)}</p>${owner?`<div class="title-holder"><span class="title-holder-label">TITULAR ACTUAL</span><strong>${esc(owner.name)}</strong><small>Marca: ${metricLabel(playerMetric(owner,title.metric),title.metric)} ${title.unit||''}</small></div>`:`<div class="title-holder"><span class="title-holder-label">SIN TITULAR</span><strong>La ocasión está abierta.</strong></div>`}<div class="divider"></div><strong class="detail-label">TABLA DE ASPIRANTES</strong><div class="ledger-list">${list||'<p class="muted">Aún no hay aspirantes.</p>'}</div><p class="detail-copy">${title.kind==='stealable'?'El sistema transferirá este título cuando un jugador supere la marca del titular al guardar una nueva partida. Un empate no produce un cambio de titular.':'Este distintivo se incorpora a la colección personal cuando se alcanza el requisito. Una vez obtenido, permanece en el expediente del jugador.'}</p></div><div class="modal-actions"><button class="btn" data-action="close-modal">CERRAR ACTA</button></div>`;
  openModal('Expediente del título','La sucesión de la mesa, examinada con rigor.',body);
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
  const body=`<div class="detail-head"><div class="player-avatar" style="width:74px;height:82px;font-size:31px">${esc(p.name.charAt(0).toUpperCase())}</div><div><h2>${esc(p.name)}</h2><span class="player-nickname">${esc(nickname)}</span><p class="muted" style="font-size:11px">${esc(p.note||'Jugador del grupo')}</p></div></div><div class="detail-stats"><div class="detail-stat"><strong>${st.plays}</strong><small>Partidas</small></div><div class="detail-stat"><strong>${st.wins}</strong><small>Victorias</small></div><div class="detail-stat"><strong>${st.rate}%</strong><small>Ratio de victoria</small></div></div><div class="nickname-explainer"><strong>DISTINCIONES EN SU PODER</strong><div class="player-title-collection">${playerTitles(p).length?playerTitles(p).map(t=>`<span class="player-nickname">${esc(t.name)}</span>`).join(''):'<span class="muted">Todavía no ha obtenido títulos.</span>'}</div><p>Los títulos de trayectoria se conservan. Los disputables cambian de titular cuando otro jugador supera la marca registrada.</p></div><div class="panel-title"><h3>Últimas partidas</h3></div>${sessions.length?`<div class="activity-list">${sessions.map(s=>`<div class="activity-item"><div class="activity-dot">⚄</div><div class="activity-copy"><strong>${esc(gameById(s.gameId)?.name||'Juego eliminado')}</strong><p>${fmtDate(s.date)} · ${esc(outcomeText(s))}</p></div></div>`).join('')}</div>`:'<p class="muted" style="font-size:11px">Todavía no hay partidas.</p>'}<div class="modal-actions"><button class="btn" data-action="edit-player" data-id="${p.id}">Editar jugador</button></div>`;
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
    case 'title-challenge': showTitleChallenge(id); break;
    case 'new-session': closeModal(); newSessionForm(); break;
    case 'timer-start': startSessionTimer(); break;
    case 'timer-pause': pauseSessionTimer(); break;
    case 'timer-finish': finishSessionTimer(); break;
    case 'timer-no-timer': toggleSessionNoTimer(); break;
    case 'play-game': {closeModal();newSessionForm();const sel=document.getElementById('s-game');if(sel){sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}));}break;}
    case 'session-detail': showSessionDetail(id); break;
    case 'delete-session': if(confirm('¿Eliminar esta partida del historial? Las estadísticas se recalcularán.')){data.sessions=data.sessions.filter(s=>s.id!==id);saveData();closeModal();render();toast('Partida eliminada.');}break;
    case 'random': randomGame(); break;
    case 'recommend': closeModal();recommendForm();break;
    case 'start-recommended': {const gameId=id;closeModal();newSessionForm();const sel=document.getElementById('s-game');if(sel){sel.value=gameId;sel.dispatchEvent(new Event('change',{bubbles:true}));}break;}
    case 'choose-recommendation': {const g=gameById(id);if(g){closeModal();openModal('Juego elegido','La recomendación ha sido incorporada al orden del día.',`<div class="recommend-result">${smallCoverMarkup(g)}<div><h3>${esc(g.name)}</h3><p>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores</p></div></div><div class="modal-actions"><button class="btn primary" data-action="start-recommended" data-id="${g.id}">Registrar partida</button></div>`);}break;}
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
    if(!playerIds.length){toast('El acta debe consignar al menos un participante.');return;}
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
    document.getElementById('modal-root').innerHTML=''; render(); if(lastNicknameTransfers.length) announceNicknameTransfers(); else gooseToast(`ACTA INCORPORADA · ${game?.name||'JUEGO'}`);
  }
  if(form.id==='recommend-form'){
    const fd=new FormData(form);runRecommendation({count:fd.get('count'),mode:fd.get('mode'),duration:fd.get('duration'),sort:fd.get('sort')});showRecommendationResults();
  }
});
document.addEventListener('change',e=>{
  if(e.target.tagName==='SELECT') refreshCustomSelect(e.target);
  if(e.target.name==='outcome'||e.target.name==='participants')updateWinnerFields();
  if(e.target.id==='import-file'&&e.target.files?.[0])importData(e.target.files[0]);
  if(e.target.id==='s-game'){
    const g=gameById(e.target.value);const outcome=document.getElementById('s-outcome');
    const teamOption=outcome?.querySelector('option[value="team-win"]'); if(teamOption) teamOption.disabled=!g?.supportsTeams; if(outcome) refreshCustomSelect(outcome);
    if(g&&outcome&&g.mode==='cooperative')outcome.value='group-win';else if(g&&outcome&&g.mode==='competitive')outcome.value='victory';
    if(teamOption?.disabled&&outcome?.value==='team-win')outcome.value='victory';
    const hint=document.getElementById('session-mode-hint');if(hint)hint.textContent=modeLabel(g?.mode);updateWinnerFields();
  }
  if(e.target.id==='game-mode-filter'||e.target.id==='game-sort')filterGames();
  if(e.target.id==='history-mode-filter')filterHistory();
  if(e.target.id==='player-sort')sortPlayers();
});
document.addEventListener('input',e=>{ if(e.target.id==='game-search')filterGames(); if(e.target.id==='history-search')filterHistory(); if(e.target.id==='player-search')filterPlayers(); });
function randomGame() { const list=data.games; if(!list.length){toast('El inventario aún no ofrece piezas para el sorteo.');navSet('ludoteca');return;} const g=list[Math.floor(Math.random()*list.length)];openModal('Dictamen del azar','La fortuna ha seleccionado una pieza del inventario. Toda impugnación deberá presentarse en la sobremesa.',`<div class="recommend-result">${smallCoverMarkup(g)}<div><h3>${esc(g.name)}</h3><p>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores · ${sessionsForGame(g.id).length} partidas registradas</p></div></div><div class="modal-actions"><button class="btn" data-action="random">Volver a sortear</button><button class="btn primary" data-action="start-recommended" data-id="${g.id}">Vamos a jugar</button></div>`); }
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
reconcileNicknameBoard();
render();
