/* La Ocapp — aplicación local-first con sincronización de grupo vía Supabase. */
const STORAGE_KEY = 'la-ocapp-data-v1';
// Supabase browser configuration. Publishable keys are designed to be public;
// never place an sb_secret_* or service_role key in this file.
const SUPABASE_PROJECT_URL = 'https://tbytfgkyrqyftgefvbyn.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_p_dntyYmjttn0Fq0XvDfag_KTH_iajo';
const SUPABASE_GROUP_KEY = 'la-ocapp-supabase-group-v1';
const SUPABASE_CONFLICT_KEY = 'la-ocapp-cloud-conflict-backup-v1';
let supabaseClient = null;
let supabaseUser = null;
let supabaseGroupId = localStorage.getItem(SUPABASE_GROUP_KEY) || '';
let supabaseGroupName = localStorage.getItem('la-ocapp-group-name-v1') || '';
let supabaseInviteCode = localStorage.getItem('la-ocapp-group-invite-v1') || '';
let cloudRevision = 0;
let cloudSaveTimer = null;
let cloudSaving = false;
let cloudSavePending = false;
let cloudApplying = false;
let cloudConflict = false;
let cloudChannel = null;
let deferredInstallPrompt = null;
let appInstalled = false;
let pwaInstallDiagnostics = { status: 'Pendiente de comprobación', checks: [] };
const emptyData = () => ({ games: [], players: [], teams: [], sessions: [], nicknameAchievements: {}, nicknameBoard: { holders: {}, history: [] }, createdAt: new Date().toISOString() });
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
  {id:'shakespeare',text:'La obra es el asunto.',by:'William Shakespeare',work:'Hamlet · acto II, escena 2',url:'https://www.folger.edu/explore/shakespeares-works/hamlet/read/3/2/',tone:'game'},
  {id:'ted-goldfish',text:'Sé un pez dorado.',by:'Ted Lasso',work:'Ted Lasso · temporada 1',url:'https://www.l-ten.org/Web/Web/News---Insights/focus-articles/Life-and-Leadership-Lessons-from-Ted-Lasso.aspx',tone:'resilience'},
  {id:'doctor-stories',text:'Todos somos historias al final. Haz que la tuya sea buena.',by:'El Undécimo Doctor',work:'Doctor Who · “The Big Bang” (2010)',url:'https://www.doctorwho.tv/stories',tone:'general'},
  {id:'stitch-left-behind',text:'Nadie se queda atrás.',by:'Stitch',work:'Lilo & Stitch (2002)',url:'https://news.disney.com/stitch-quotes',tone:'team'},
  {id:'nani-change',text:'A veces los cambios son para mejor.',by:'Nani Pelekai',work:'Lilo & Stitch (2002)',url:'https://www.disneylatino.com/novedades/las-7-frases-de-lilo-y-stitch-que-quedaron-en-tu-memoria',tone:'resilience'},
  {id:'bing-bong-moon',text:'Llévala a la luna por mí.',by:'Bing Bong',work:'Intensa-Mente / Inside Out (2015)',url:'https://www.youtube.com/watch?v=_cvMjCNFeMU',tone:'team'},
  {id:'gusteau-cook',text:'Cualquiera puede cocinar; solo los valientes pueden ser grandes.',by:'Chef Gusteau',work:'Ratatouille (2007)',url:'https://news.disney.com/disney-pixar-quotes-to-inspire-your-day',tone:'game'},
  {id:'rafiki-past',text:'El pasado puede doler; también puede enseñarnos.',by:'Rafiki',work:'El rey león (1994)',url:'https://news.disney.com/the-most-important-quotes-from-the-lion-king-according-to-you',tone:'resilience'},
  {id:'mufasa-remember',text:'Recuerda quién eres.',by:'Mufasa',work:'El rey león (1994)',url:'https://news.disney.com/the-most-important-quotes-from-the-lion-king-according-to-you',tone:'general'},
  {id:'obiwan-force',text:'La Fuerza estará contigo. Siempre.',by:'Obi-Wan Kenobi',work:'Star Wars: Una nueva esperanza (1977)',url:'https://www.starwars.com/databank/obi-wan-kenobi',tone:'team'},
  {id:'han-odds',text:'Nunca me digas las probabilidades.',by:'Han Solo',work:'Star Wars: El Imperio contraataca (1980)',url:'https://www.starwars.com/news/a-back-to-school-guide-for-padawans',tone:'competition'},
  {id:'armorer-way',text:'Este es el camino.',by:'La Armera',work:'The Mandalorian · temporada 1 (2019)',url:'https://www.starwars.com/news/20-favorite-quotes-the-mandalorian-season-one',tone:'team'},
  {id:'cap-all-day',text:'Puedo hacer esto todo el día.',by:'Capitán América',work:'Avengers: Endgame (2019)',url:'https://www.youtube.com/watch?v=sfsMq3DWZHg',tone:'resilience'},
  {id:'groot-we',text:'Somos Groot.',by:'Groot',work:'Guardianes de la Galaxia (2014)',url:'https://www.youtube.com/watch?v=7qzNzwRa0l4',tone:'team'},
  {id:'spider-responsibility',text:'Un gran poder conlleva una gran responsabilidad.',by:'Spider-Man',work:'Amazing Fantasy #15 (1962)',url:'https://share.marvel.com/comics/discover/2521/10-issues-for-new-spider-man-readers',tone:'general'},
  {id:'iroh-place',text:'La vida sucede dondequiera que estés.',by:'Tío Iroh',work:'Avatar: La leyenda de Aang · “City of Walls and Secrets” (2006)',url:'https://www.magicalquote.com/seriesquotes/life-happens-wherever-you-are-whether-you-make-it-or-not/',tone:'general'},
  {id:'iroh-pride',text:'El orgullo no es lo opuesto a la vergüenza; es su origen.',by:'Tío Iroh',work:'Avatar: La leyenda de Aang · “Bitter Work” (2006)',url:'https://www.magicalquote.com/seriesquotes/pride-is-not-the-opposite-of-shame-but-its-source/',tone:'general'},
  {id:'eleven-trust',text:'Los amigos no mienten.',by:'Once / Eleven',work:'Stranger Things (2016)',url:'https://www.youtube.com/watch?v=sypLZsHqFL8',tone:'team'},
  {id:'oogway-gift',text:'El ayer es historia; mañana, un misterio; hoy, un regalo.',by:'Maestro Oogway',work:'Kung Fu Panda (2008)',url:'https://www.magicalquote.com/moviequotes/quit-dont-quit-noodles-dont-noodles/',tone:'general'},
  {id:'oogway-destiny',text:'Uno encuentra su destino en el camino que toma para evitarlo.',by:'Maestro Oogway',work:'Kung Fu Panda (2008)',url:'https://en.wikiquote.org/wiki/Kung_Fu_Panda',tone:'general'},
  {id:'tyrion-drink',text:'Bebo y sé cosas.',by:'Tyrion Lannister',work:'Juego de tronos · “Home” (2016)',url:'https://www.magicalquote.com/seriesquotes/thats-what-i-do-i-drink-and-i-know-things/',tone:'drink'},
  {id:'aesop-oxen',text:'Unidos nos mantenemos; divididos caemos.',by:'Esopo',work:'Fábulas · “Los cuatro bueyes y el león”',url:'https://etc.usf.edu/lit2go/35/aesops-fables/392/the-four-oxen-and-the-lion/',tone:'team'},
  {id:'marcus-swarm',text:'Lo que no es bueno para el enjambre tampoco lo es para la abeja.',by:'Marco Aurelio',work:'Meditaciones · libro VI, 54',url:'https://classics.mit.edu/Antoninus/meditations.6.six.html',tone:'team'},
  {id:'lombardi-effort',text:'El compromiso individual con el esfuerzo colectivo hace funcionar a un equipo.',by:'Vince Lombardi',work:'Cita sobre trabajo en equipo',url:'https://vincelombardi.com/quotes/',tone:'team'},
  {id:'wilde-stars',text:'Todos estamos en el fango, pero algunos miramos las estrellas.',by:'Oscar Wilde',work:'El abanico de Lady Windermere · acto III',url:'https://www.gutenberg.org/files/790/790-h/790-h',tone:'general'},
  {id:'carroll-impossible',text:'A veces he creído hasta seis cosas imposibles antes del desayuno.',by:'Lewis Carroll',work:'A través del espejo · capítulo V',url:'https://www.alice-in-wonderland.net/resources/chapters-script/alice-in-wonderland-quotes/',tone:'game'},
  {id:'dumas-musketeers',text:'Uno para todos y todos para uno.',by:'Alexandre Dumas',work:'Los tres mosqueteros (1844)',url:'https://www.gutenberg.org/ebooks/1257',tone:'team'},
  {id:'donne-island',text:'Nadie es una isla.',by:'John Donne',work:'Meditación XVII · Devotions upon Emergent Occasions (1624)',url:'https://www.commonlit.org/texts/no-man-is-an-island/',tone:'team'},
  {id:'emerson-friend',text:'La única manera de tener un amigo es serlo.',by:'Ralph Waldo Emerson',work:'Ensayo “Friendship”',url:'https://www.gutenberg.org/files/2944/2944-h/2944-h.htm',tone:'team'},
  {id:'lao-journey',text:'Un viaje de mil millas comienza bajo tus pies.',by:'Lao-Tsé',work:'Tao Te Ching · capítulo 64 (traducción de Lin Yutang)',url:'https://www.dankalia.com/mind/dt/_ltrtr/00101/0010123.htm',tone:'resilience'},
  {id:'doctor-libraries',text:'¿Queréis armas? Estamos en una biblioteca. ¡Libros! Las mejores armas del mundo.',by:'El Décimo Doctor',work:'Doctor Who · “Tooth and Claw”',url:'https://www.doctorwho.tv/news-and-features/doctor-who-quotes-to-live-by',tone:'game'},
  {id:'doctor-love-hope',text:'El amor, en todas sus formas, es el arma más poderosa que tenemos.',by:'El Decimotercer Doctor',work:'Doctor Who · “Demons of the Punjab”',url:'https://www.doctorwho.tv/news-and-features/doctor-who-quotes-to-live-by',tone:'team'},
  {id:'ted-football-life',text:'El fútbol es vida.',by:'Dani Rojas',work:'Ted Lasso · temporada 1 (2020)',url:'https://www.castingnetworks.com/news/my-casting-story-cristo-fernandez-on-ted-lasso/',tone:'game'},
  {id:'mandalorian-spoken',text:'He hablado.',by:'Kuiil',work:'The Mandalorian (2019)',url:'https://www.starwars.com/news/20-favorite-quotes-the-mandalorian-season-one',tone:'general'},
  {id:'lombardi-combined',text:'Los logros de una organización son el resultado del esfuerzo combinado de cada individuo.',by:'Vince Lombardi',work:'Citas sobre trabajo en equipo',url:'https://vincelombardi.com/quotes/',tone:'team'},
  {id:'lombardi-work',text:'No hay sustituto para el trabajo.',by:'Vince Lombardi',work:'Citas sobre compromiso',url:'https://vincelombardi.com/quotes/',tone:'competition'},
  {id:'lombardi-people',text:'Quienes trabajan juntos vencerán.',by:'Vince Lombardi',work:'Citas sobre trabajo en equipo',url:'https://vincelombardi.com/quotes/',tone:'team'},
  {id:'ford-coming-together',text:'Reunirse es el comienzo; mantenerse unidos es progreso; trabajar juntos es éxito.',by:'Henry Ford',work:'Cita sobre cooperación',url:'https://www.education.ne.gov/nce/careerdevelopment/lesson-plans/self-awareness-lesson-plans//?id=1527710970mghnh&ndepdf=c30babe212&type=lessonplan',tone:'team'},
  {id:'ford-forward',text:'Cuando todos avanzan juntos, el éxito llega por sí solo.',by:'Henry Ford',work:'Cita sobre trabajo en equipo',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'carnegie-team',text:'El trabajo en equipo permite alcanzar resultados extraordinarios.',by:'Andrew Carnegie',work:'Cita sobre trabajo en equipo',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'blanchard-smart',text:'Ninguno de nosotros es tan inteligente como todos nosotros.',by:'Ken Blanchard',work:'Cita sobre colaboración',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'jobs-team',text:'Las grandes cosas nunca las hace una sola persona: las hace un equipo.',by:'Steve Jobs',work:'Cita sobre colaboración',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'alcott-flints',text:'Hacen falta dos piedras para encender un fuego.',by:'Louisa May Alcott',work:'Cita sobre cooperación',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'ingersoll-rise',text:'Nos elevamos ayudando a los demás.',by:'Robert G. Ingersoll',work:'Cita sobre solidaridad',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'booker-lift',text:'Si querés elevarte, ayudá a elevar a alguien más.',by:'Booker T. Washington',work:'Cita sobre cooperación',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'mead-small-group',text:'Nunca dudes de que un pequeño grupo comprometido puede cambiar el mundo.',by:'Margaret Mead',work:'Cita sobre acción colectiva',url:'https://www.unicef.org/montenegro/media/15451/file/My%20Values%20and%20Virtues%20%E2%80%93%20Development%20of%20Social%20and%20Emotional%20Skills.pdf',tone:'team'},
  {id:'ford-work-success',text:'Trabajar juntos es éxito.',by:'Henry Ford',work:'Cita sobre cooperación',url:'https://www.education.ne.gov/nce/careerdevelopment/lesson-plans/self-awareness-lesson-plans//?id=1527710970mghnh&ndepdf=c30babe212&type=lessonplan',tone:'team'},
  {id:'donne-no-island',text:'Ningún hombre es una isla, completo en sí mismo.',by:'John Donne',work:'Meditación XVII · Devotions upon Emergent Occasions (1624)',url:'https://www.commonlit.org/texts/no-man-is-an-island/',tone:'team'},
  {id:'lombardi-winning-habit',text:'Ganar es un hábito.',by:'Vince Lombardi',work:'Citas sobre resultados',url:'https://vincelombardi.com/quotes/',tone:'competition'},
  {id:'lombardi-down',text:'No importa si caés; importa si volvés a levantarte.',by:'Vince Lombardi',work:'Citas sobre compromiso',url:'https://vincelombardi.com/quotes/',tone:'resilience'},
  {id:'lombardi-best',text:'Si no te conformás con menos que tu mejor versión, te sorprenderá lo que podés lograr.',by:'Vince Lombardi',work:'Citas sobre voluntad de ganar',url:'https://vincelombardi.com/quotes/',tone:'competition'},
  {id:'lombardi-score',text:'Si no importa quién gana o pierde, ¿para qué llevan el marcador?',by:'Vince Lombardi',work:'Citas sobre competición',url:'https://vincelombardi.com/quotes/',tone:'competition'},
  {id:'doctor-start',text:'De otro modo, nada llegaría a comenzar.',by:'El Undécimo Doctor',work:'Doctor Who · “A Christmas Carol”',url:'https://www.doctorwho.tv/news-and-features/doctor-who-quotes-to-live-by',tone:'general'},
  {id:'doctor-hope',text:'El amor es una forma de esperanza.',by:'El Decimotercer Doctor',work:'Doctor Who · “Demons of the Punjab”',url:'https://www.doctorwho.tv/news-and-features/doctor-who-quotes-to-live-by',tone:'team'},
  {id:'groot-team',text:'Somos Groot.',by:'Groot',work:'Guardianes de la Galaxia (2014)',url:'https://www.youtube.com/watch?v=7qzNzwRa0l4',tone:'team'},
  {id:'ruby-sunday',text:'Es maravillosa y corriente, pero la quiero por eso.',by:'Ruby Sunday',work:'Doctor Who · “Empire of Death”',url:'https://www.doctorwho.tv/news-and-features/inspirational-and-memorable-quotes-from-the-doctors-friends',tone:'team'},
  {id:'susan-travel',text:'¿No es mejor viajar con esperanza que llegar?',by:'Susan Foreman',work:'Doctor Who · “The Sensorites”',url:'https://www.doctorwho.tv/news-and-features/inspirational-and-memorable-quotes-from-the-doctors-friends',tone:'game'},
  {id:'holt-better-world',text:'Cada vez que alguien dice quién es, el mundo se vuelve un lugar mejor y más interesante.',by:'Capitán Holt',work:'Brooklyn Nine-Nine · “Game Night” (2017)',url:'https://theninenine.com/quotes/episode/510/Game-Night/',tone:'team'},
  {id:'dumbledore-unity',text:'Somos tan fuertes como nuestra unión y tan débiles como nuestra división.',by:'Albus Dumbledore',work:'Harry Potter y el cáliz de fuego · capítulo 37 (2000)',url:'https://www.harrypotter.com/features/the-most-enviable-friendships-in-harry-potter',tone:'team'},
  {id:'iroh-humility',text:'La verdadera humildad es el único antídoto contra la vergüenza.',by:'Tío Iroh',work:'Avatar: La leyenda de Aang · “Bitter Work” (2006)',url:'https://jamerkel.com/story/23-awe-inspiring-quotes-avatar-last-airbender/',tone:'resilience'},
  {id:'mace-peacekeepers',text:'Somos guardianes de la paz, no soldados.',by:'Mace Windu',work:'Star Wars: El ataque de los clones (2002)',url:'https://www.starwars.com/news/clones-at-20-star-wars-attack-of-the-clones-quotes',tone:'team'},
  {id:'padme-mentors',text:'Los mentores ven nuestros defectos mejor que nosotros mismos; así es como crecemos.',by:'Padmé Amidala',work:'Star Wars: El ataque de los clones (2002)',url:'https://www.starwars.com/news/clones-at-20-star-wars-attack-of-the-clones-quotes',tone:'resilience'},
  {id:'yoda-failure',text:'El fracaso es el mejor maestro.',by:'Yoda',work:'Star Wars: Episodio VIII · Los últimos Jedi (2017)',url:'https://www.starwars.com/news/from-a-certain-point-of-view-what-is-the-best-scene-in-star-wars-the-last-jedi',tone:'resilience'},
  {id:'luke-wrong-words',text:'Impresionante. Cada palabra de esa frase estaba equivocada.',by:'Luke Skywalker',work:'Star Wars: Los últimos Jedi (2017)',url:'https://www.starwars.com/news/21-the-last-jedi-quotes-to-use-in-everyday-life',tone:'game'},
  {id:'qui-gon-focus',text:'Tu enfoque determina tu realidad.',by:'Qui-Gon Jinn',work:'Star Wars: La amenaza fantasma (1999)',url:'https://www.starwars.com/news/15-star-wars-quotes-to-use-in-everyday-life',tone:'resilience'},
  {id:'obiwan-no-luck',text:'En mi experiencia, la suerte no existe.',by:'Obi-Wan Kenobi',work:'Star Wars: Una nueva esperanza (1977)',url:'https://www.starwars.com/news/15-star-wars-quotes-to-use-in-everyday-life',tone:'game'},
  {id:'leia-save-skins',text:'Alguien tiene que salvarnos el pellejo.',by:'Leia Organa',work:'Star Wars: Una nueva esperanza (1977)',url:'https://www.starwars.com/news/15-star-wars-quotes-to-use-in-everyday-life',tone:'team'},
  {id:'ahsoka-force',text:'Soy una con la Fuerza y la Fuerza está conmigo.',by:'Ahsoka Tano',work:'Star Wars: The Clone Wars · “Shattered” (2020)',url:'https://www.starwars.com/news/the-clone-wars-rewatch-shattered',tone:'resilience'},
  {id:'ron-whole-ass',text:'No hagas dos cosas a medias; hacé una entera.',by:'Ron Swanson',work:'Parks and Recreation · “Sweet Sixteen” (2012)',url:'https://www.youtube.com/watch?v=k6hZ9KdG1QU',tone:'game'},
  {id:'serena-recover',text:'Un campeón se define por cómo se recupera cuando cae.',by:'Serena Williams',work:'Entrevista posterior al US Open (2012)',url:'https://www.asapsports.com/show_interview.php?id=82994',tone:'resilience'},
  {id:'iago-good-wine',text:'El buen vino es una criatura familiar, si se usa bien.',by:'Iago',work:'William Shakespeare · Otelo, acto II, escena 3',url:'https://www.folger.edu/explore/shakespeares-works/othello/read/2/3/',tone:'drink'},
  {id:'glados-cake',text:'La torta es una mentira.',by:'GLaDOS',work:'Portal (2007)',url:'https://en.wikiquote.org/wiki/Portal_(game)',tone:'game'},
  {id:'master-chief-wake',text:'Despiértame cuando me necesites.',by:'Jefe Maestro',work:'Halo 3 (2007)',url:'https://www.halowaypoint.com/news/anniversary-angle-quips-quotes',tone:'team'},
  {id:'dwight-team',text:'Y hacemos un gran equipo.',by:'Dwight Schrute',work:'The Office · “Office Olympics” (2005)',url:'https://www.theofficelines.com/quotes/scenes/s02e03-dwight-questions-details-of-living-arrangement/',tone:'team'},
  {id:'gman-difference',text:'La persona indicada en el lugar equivocado puede marcar toda la diferencia.',by:'G-Man',work:'Half-Life 2 (2004)',url:'https://www.imdb.com/title/tt0374692/characters/nm0788587',tone:'general'},
  {id:'boss-nass-friends',text:'Quizá podamos ser amigos.',by:'Boss Nass',work:'Star Wars: La amenaza fantasma (1999)',url:'https://www.starwars.com/news/star-wars-the-phantom-menace-quotes',tone:'team'},
  {id:'jarjar-steady',text:'Calma. Calma.',by:'Jar Jar Binks',work:'Star Wars: La amenaza fantasma (1999)',url:'https://www.starwars.com/news/star-wars-the-phantom-menace-quotes',tone:'resilience'},
  {id:'geralt-evil',text:'El mal es el mal. Menor, mayor, mediano: es lo mismo.',by:'Geralt de Rivia',work:'The Witcher · “The End’s Beginning” (2019)',url:'https://www.sparknotes.com/lit/the-last-wish/the-nature-of-evil/',tone:'general'},
  {id:'ellie-endure',text:'Resiste y sobrevive.',by:'Ellie',work:'The Last of Us (2013)',url:'https://www.youtube.com/watch?v=08r8aSHtgu4',tone:'resilience'},
  // ANIME · selección de referencias populares. Traducciones/adaptaciones breves al español.
  {id:'naruto-word',text:'Nunca me retracto de mis palabras. Ese es mi camino ninja.',by:'Naruto Uzumaki',work:'Naruto · cita recurrente',url:'https://en.wikiquote.org/wiki/Naruto',tone:'competition'},
  {id:'naruto-dattebayo',text:'¡Dattebayo!',by:'Naruto Uzumaki',work:'Naruto · latiguillo del personaje',url:'https://en.wikiquote.org/wiki/Naruto',tone:'game'},
  {id:'luffy-pirate-king',text:'¡Voy a ser el rey de los piratas!',by:'Monkey D. Luffy',work:'One Piece',url:'https://www.crunchyroll.com/news/features/2025/5/12/one-piece-quotes',tone:'competition'},
  {id:'robin-live',text:'¡Quiero vivir!',by:'Nico Robin',work:'One Piece · episodio 278',url:'https://www.crunchyroll.com/news/features/2025/5/12/one-piece-quotes',tone:'resilience'},
  {id:'whitebeard-real',text:'¡El One Piece existe!',by:'Barbablanca',work:'One Piece',url:'https://www.crunchyroll.com/news/features/2025/5/12/one-piece-quotes',tone:'game'},
  {id:'saul-alone',text:'Nadie nace en este mundo para estar solo.',by:'Jaguar D. Saul',work:'One Piece · episodio 278',url:'https://www.crunchyroll.com/news/features/2025/5/12/one-piece-quotes',tone:'team'},
  {id:'haikyuu-quit',text:'Si te rendís, el partido termina.',by:'Keishin Ukai',work:'Haikyuu!! · adaptación breve',url:'https://en.wikiquote.org/wiki/Haikyu!!',tone:'competition'},
  {id:'haikyuu-talent',text:'El talento también se cultiva.',by:'Kōtarō Bokuto',work:'Haikyuu!! · adaptación breve',url:'https://en.wikiquote.org/wiki/Haikyu!!',tone:'team'},
  {id:'demon-heart',text:'¡Encendé tu corazón!',by:'Kyojuro Rengoku',work:'Demon Slayer: Kimetsu no Yaiba · adaptación del lema',url:'https://en.wikiquote.org/wiki/Demon_Slayer:_Kimetsu_no_Yaiba',tone:'resilience'},
  {id:'aot-choice',text:'La única forma de saberlo es actuar.',by:'Armin Arlert',work:'Attack on Titan · adaptación breve',url:'https://en.wikiquote.org/wiki/Attack_on_Titan',tone:'game'},
  {id:'mha-here',text:'¡Estoy aquí!',by:'All Might',work:'My Hero Academia',url:'https://en.wikiquote.org/wiki/My_Hero_Academia',tone:'team'},
  {id:'death-note-potato',text:'Tomaré una papa frita… y la comeré.',by:'Light Yagami',work:'Death Note',url:'https://en.wikiquote.org/wiki/Death_Note',tone:'game'},
  {id:'fmab-lesson',text:'Una lección sin dolor carece de sentido.',by:'Edward Elric',work:'Fullmetal Alchemist · adaptación breve',url:'https://en.wikiquote.org/wiki/Fullmetal_Alchemist',tone:'resilience'},
  {id:'slam-dunk-end',text:'Si te rendís, ahí termina el partido.',by:'Mitsuyoshi Anzai',work:'Slam Dunk · adaptación de la frase célebre',url:'https://www.crunchyroll.com/news/features/2023/3/27/feature-5-inspirational-anime-quotes-to-motivate-you',tone:'competition'},
  {id:'gintama-beauty',text:'Viví con belleza hasta el final.',by:'Gintoki Sakata',work:'Gintama · adaptación breve',url:'https://www.crunchyroll.com/news/latest/2014/8/19/otaku-name-their-favorite-anime-quotes',tone:'general'},
  {id:'sailor-moon-punish',text:'¡En nombre de la Luna, te castigaré!',by:'Sailor Moon',work:'Sailor Moon',url:'https://en.wikiquote.org/wiki/Sailor_Moon',tone:'competition'},
  {id:'pokemon-catch',text:'¡Hazte con todos!',by:'Pokémon',work:'Pokémon · lema internacional',url:'https://www.pokemon.com/es',tone:'game'},
  {id:'jjk-honored',text:'En el cielo y la tierra, solo yo soy el honrado.',by:'Satoru Gojo',work:'Jujutsu Kaisen · adaptación breve',url:'https://en.wikiquote.org/wiki/Jujutsu_Kaisen',tone:'competition'},
  {id:'spy-family-peace',text:'La paz mundial depende de esta familia.',by:'Loid Forger',work:'SPY × FAMILY · adaptación breve',url:'https://en.wikiquote.org/wiki/Spy_%C3%97_Family',tone:'team'},
  {id:'evangelion-protect',text:'Yo te protegeré.',by:'Rei Ayanami',work:'Neon Genesis Evangelion',url:'https://www.crunchyroll.com/news/latest/2014/8/19/otaku-name-their-favorite-anime-quotes',tone:'team'},
  {id:'sao-game',text:'Si abandonás, ahí sí termina el juego.',by:'Kirito',work:'Sword Art Online · adaptación breve',url:'https://en.wikiquote.org/wiki/Sword_Art_Online',tone:'resilience'},
  // ARTISTAS POP · declaraciones públicas, no letras de canciones.
  {id:'beyonce-know',text:'Sé quién soy.',by:'Beyoncé',work:'Entrevista recopilada por Time Out',url:'https://www.timeout.com/music/the-best-beyonce-quotes',tone:'resilience'},
  {id:'taylor-fearless',text:'Tenés miedo, pero saltás de todos modos.',by:'Taylor Swift',work:'Entrevista con Extra · 2008',url:'https://extratv.com/2008/12/06/swift-and-fearless/',tone:'resilience'},
  {id:'shakira-terms',text:'Estoy orgullosa de haber triunfado en mis propios términos.',by:'Shakira',work:'Entrevista con Cosmopolitan · 2021',url:'https://www.cosmopolitan.com/entertainment/celebs/a37636616/shakira-cosmopolitan-cover-november-2021/',tone:'competition'},
  {id:'rihanna-power',text:'Las mujeres son seres poderosos.',by:'Rihanna',work:'Entrevista con ELLE UK · 2013',url:'https://www.elle.com/uk/fashion/celebrity-style/articles/a3165/rihanna-read-full-interview-elle-uk-april-2013/',tone:'resilience'},
  {id:'adele-friends',text:'No me rodeo de nadie que señale mis inseguridades.',by:'Adele',work:'British Vogue · recopilación de citas',url:'https://www.vogue.co.uk/gallery/adele-best-quotes',tone:'team'},
  {id:'gaga-true',text:'Sé siempre fiel a vos misma.',by:'Lady Gaga',work:'Vogue · 73 Questions',url:'https://www.vogue.com/video/watch/73-questions-with-lady-gaga',tone:'resilience'},
  {id:'gaga-confidence',text:'Está bien confiar en una misma.',by:'Lady Gaga',work:'Oprah’s Next Chapter · 2012',url:'https://quote.org/quote/i-think-its-ok-to-be-confident-349576',tone:'resilience'},
  {id:'rihanna-focus',text:'Me mantuve enfocada y lo hice.',by:'Rihanna',work:'Entrevista con British Vogue · 2012',url:'https://www.vogue.co.uk/article/rihanna-on-body-confidence-and-nerves',tone:'competition'},
  {id:'shakira-voice',text:'Nunca dejé de agradecer cuando recuperé mi voz.',by:'Shakira',work:'Entrevista con Cosmopolitan · 2021',url:'https://www.cosmopolitan.com/entertainment/celebs/a37636616/shakira-cosmopolitan-cover-november-2021/',tone:'resilience'},
  // SIMULADORES Y JUEGOS DE VIDA.
  {id:'sims-sul-sul',text:'Sul sul.',by:'Los Sims',work:'The Sims · saludo en simlish',url:'https://store.epicgames.com/news/the-sims-history-of-conversations-simlish',tone:'general'},
  {id:'sims-dag-dag',text:'Dag dag.',by:'Los Sims',work:'The Sims · despedida en simlish',url:'https://store.epicgames.com/news/the-sims-history-of-conversations-simlish',tone:'general'},
  {id:'sims-neibs',text:'Neibs.',by:'Los Sims',work:'The Sims · “no” en simlish',url:'https://store.epicgames.com/news/the-sims-history-of-conversations-simlish',tone:'competition'},
  {id:'sims-oh-feebee',text:'Oh feebee lay.',by:'Los Sims',work:'The Sims · “tengo hambre” en simlish',url:'https://store.epicgames.com/news/the-sims-history-of-conversations-simlish',tone:'drink'},
  {id:'animal-crossing',text:'Hoy es un buen día para empezar de nuevo.',by:'Animal Crossing',work:'Animal Crossing · frase original inspirada en el tono del juego',url:'https://www.nintendo.com/us/store/products/animal-crossing-new-horizons-switch/',tone:'resilience'},
  {id:'stardew-valley',text:'La vida en el valle se mide en estaciones.',by:'Stardew Valley',work:'Stardew Valley · frase original inspirada en el juego',url:'https://www.stardewvalley.net/',tone:'general'},
  {id:'flight-sim',text:'La torre concede la palabra; el cielo, la última decisión.',by:'La Ocapp',work:'Homenaje a los simuladores de vuelo',url:'https://www.flightsimulator.com/',tone:'game'},
  // CINE ARGENTINO · réplicas breves y verificables.
  {id:'carroza-ravioles',text:'Yo hago ravioles, ella hace ravioles.',by:'Elvira',work:'Esperando la carroza (1985)',url:'https://www.cultura.gob.ar/noticias/lo-que-nadie-supo-de-lo-que-todos-vieron-1/',tone:'game'},
  {id:'carroza-empanadas',text:'Tres empanadas que sobraron de anoche para dos personas.',by:'Antonio',work:'Esperando la carroza (1985)',url:'https://www.cultura.gob.ar/noticias/lo-que-nadie-supo-de-lo-que-todos-vieron-1/',tone:'drink'},
  {id:'carroza-pelotudo',text:'Ahí lo tenés al pelotudo.',by:'Antonio',work:'Esperando la carroza (1985)',url:'https://www.cultura.gob.ar/noticias/lo-que-nadie-supo-de-lo-que-todos-vieron-1/',tone:'competition'},
  {id:'caballos-vida',text:'La puta que vale la pena estar vivo.',by:'Martín',work:'Caballos salvajes (1995)',url:'https://www.infobae.com/2015/12/08/1775180-12-frases-inolvidables-del-cine-argentino/',tone:'general'},
  {id:'secreto-pasion',text:'No puede cambiar su pasión.',by:'Pablo Sandoval',work:'El secreto de sus ojos (2009)',url:'https://www.imdb.com/es/title/tt1305806/quotes/',tone:'resilience'},
  {id:'secreto-perpetua',text:'Usted dijo perpetua.',by:'Pablo Rago',work:'El secreto de sus ojos (2009)',url:'https://www.infobae.com/2015/12/08/1775180-12-frases-inolvidables-del-cine-argentino/',tone:'competition'},
  {id:'nueve-tarifas',text:'No hay santos, lo que hay son tarifas diferentes.',by:'Marcos',work:'Nueve reinas (2000)',url:'https://tourdesabores.com/cine-argentino-5-peliculas-imperdibles/',tone:'competition'},
  {id:'tango-compra',text:'Todo no se compra, todo no se vende.',by:'Tango Feroz',work:'Tango Feroz (1993)',url:'https://www.infobae.com/2015/12/08/1775180-12-frases-inolvidables-del-cine-argentino/',tone:'general'},
  {id:'novio-sagitario',text:'Todos de sagitario.',by:'Andrea',work:'Un novio para mi mujer (2008)',url:'https://www.infobae.com/2015/12/08/1775180-12-frases-inolvidables-del-cine-argentino/',tone:'game'},
];


const CEREMONY_MOTTOS = [
  ['EL JUEGO','ES UNA FORMA','DE CEREMONIA'],
  ['LA MESA','ES NUESTRO','TERRITORIO'],
  ['CADA PARTIDA','MERECE','SU RITUAL'],
  ['EL AZAR','TAMBIÉN EXIGE','ELEGANCIA'],
  ['DONDE HAY DADOS','HAY DESTINO'],
  ['UNA MESA','MUCHAS','VERSIONES'],
  ['EL TABLERO','NO ADMITE','TESTIGOS MUDOS'],
  ['LA NOCHE','PERTENECE','A QUIEN JUEGA'],
  ['QUE EL AZAR','TOME ASIENTO'],
  ['EL RITUAL','COMIENZA','AL REPARTIR'],
  ['LAS REGLAS','SON EL PRINCIPIO','NO EL FINAL'],
  ['LA SUERTE','TAMBIÉN TIENE','MEMORIA'],
  ['EL ÚLTIMO TURNO','NO ES','UNA SENTENCIA'],
  ['EL CARTÓN','TAMBIÉN ES','CULTURA'],
  ['LA ESTRATEGIA','ES OTRA FORMA','DE ELEGANCIA'],
  ['EL DESTINO','SE DISCUTE','EN LA MESA'],
  ['QUE HABLEN','LAS FICHAS'],
  ['TODA VICTORIA','EXIGE','SU ACTA'],
  ['LA DERROTA','TAMBIÉN','DEJA ARCHIVO'],
  ['LOS DADOS','NO CONOCEN','JERARQUÍAS'],
  ['EL EQUIPO','HACE','LA DIFERENCIA'],
  ['UNA MESA','NO ES','UN ESCENARIO'],
  ['LOS GRANDES RELATOS','CABEN EN','UNA CAJA'],
  ['JUGAR','ES TOMARSE EN SERIO','EL AZAR'],
  ['LA NOCHE','AÚN NO TIENE','GANADOR'],
  ['EL INVENTARIO','ES FINITO','LA AMBICIÓN NO'],
  ['CADA FICHA','TIENE','UN DESTINO'],
  ['EL SILENCIO','ANTES DEL DADO'],
  ['QUE CONSTE','EN EL','LIBRO DE ACTAS'],
  ['ENTRE AMIGOS','HASTA EL AZAR','ES POLÍTICA']
];
const CEREMONY_MOTTO_STORAGE_KEY = 'la-ocapp-ceremony-motto-last-v1';
function chooseCeremonyMottoForVisit() {
  const previousRaw = localStorage.getItem(CEREMONY_MOTTO_STORAGE_KEY);
  const previous = previousRaw === null ? -1 : Number(previousRaw);
  let index = Math.floor(Math.random() * CEREMONY_MOTTOS.length);
  if (CEREMONY_MOTTOS.length > 1 && index === previous) index = (index + 1 + Math.floor(Math.random() * (CEREMONY_MOTTOS.length - 1))) % CEREMONY_MOTTOS.length;
  localStorage.setItem(CEREMONY_MOTTO_STORAGE_KEY, String(index));
  return CEREMONY_MOTTOS[index].map(esc).join('<br>');
}
// One selection per document load: ordinary renders and navigation never rotate it.
const CEREMONY_MOTTO_FOR_VISIT = chooseCeremonyMottoForVisit();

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
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const loaded = saved ? { ...emptyData(), ...JSON.parse(saved) } : emptyData();
    loaded.teams ||= [];
    const needsTeamMigration = (loaded.sessions || []).some(session => session.outcome === 'team-win' && !session.winnerTeamId);
    migrateLegacyTeamWins(loaded);
    // Persist once so migrated historical team identifiers remain stable across reloads.
    if (needsTeamMigration) localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
    return loaded;
  } catch { return emptyData(); }
}
function migrateLegacyTeamWins(target) {
  target.teams ||= [];
  for (const session of target.sessions || []) {
    if (session.outcome !== 'team-win' || session.winnerTeamId) continue;
    const label = String(session.winnerLabel || 'Equipo histórico').trim();
    const members = [...new Set(session.winnerPlayerIds || [])];
    let team = target.teams.find(t => t.name.toLocaleLowerCase('es-AR') === label.toLocaleLowerCase('es-AR') && members.length === (t.memberIds || []).length && members.every(id => (t.memberIds || []).includes(id)));
    if (!team) {
      team = { id: uid(), name: label, emoji: session.winnerEmoji || '🏆', memberIds: members, historical: true, createdAt: session.createdAt || new Date().toISOString() };
      target.teams.push(team);
    }
    session.winnerTeamId = team.id;
    session.winnerEmoji ||= team.emoji;
    session.winnerPlayerIds = members;
  }
}
function saveData() {
  lastNicknameTransfers = reconcileNicknameBoard();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  if (!cloudApplying) scheduleCloudSave();
}

function readSupabaseConfig() {
  const url = String(SUPABASE_PROJECT_URL || '').trim().replace(/\/$/, '');
  const key = String(SUPABASE_PUBLISHABLE_KEY || '').trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) return null;
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) && !/^eyJ[A-Za-z0-9._-]+$/.test(key)) return null;
  return { url, key };
}
function hasLocalData() { return Boolean(data.games.length || data.players.length || data.teams.length || data.sessions.length); }
function cloudReady() { return Boolean(supabaseClient && supabaseUser && supabaseGroupId && !cloudConflict); }
function supabaseClientFromConfig(config) {
  if (!window.supabase?.createClient) throw new Error('No se pudo cargar la biblioteca de Supabase. Revisá la conexión a Internet y recargá.');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url)) throw new Error('La URL debe tener el formato https://TU-PROYECTO.supabase.co');
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key) && !/^eyJ[A-Za-z0-9._-]+$/.test(config.key)) throw new Error('Pegá la clave publishable (sb_publishable_…). No uses la secret key.');
  return window.supabase.createClient(config.url, config.key, { auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true } });
}
function scheduleCloudSave() {
  if (!cloudReady() || cloudApplying) return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(flushCloudSave, 850);
}
async function flushCloudSave() {
  if (!cloudReady() || cloudApplying) return;
  if (cloudSaving) { cloudSavePending = true; return; }
  cloudSaving = true;
  try {
    const payload = JSON.parse(JSON.stringify(data));
    const { data: nextRevision, error } = await supabaseClient.rpc('save_group_state', {
      p_group_id: supabaseGroupId,
      p_payload: payload,
      p_expected_revision: cloudRevision
    });
    if (error) {
      if (/REVISION_CONFLICT/i.test(`${error.message} ${error.details||''}`)) {
        localStorage.setItem(SUPABASE_CONFLICT_KEY, JSON.stringify({ data: payload, savedAt: new Date().toISOString(), revision: cloudRevision }));
        cloudConflict = true;
        toast('La ludoteca cambió desde otro dispositivo. Tus cambios locales quedaron respaldados; revisá Datos y ajustes.');
      } else {
        console.error('Supabase save error:', error);
        toast('No se pudo sincronizar. Los cambios siguen guardados en este dispositivo.');
      }
    } else {
      cloudRevision = Number(nextRevision) || cloudRevision + 1;
      updateCloudBadge();
    }
  } catch (error) {
    console.error(error);
    toast('No se pudo contactar Supabase. Los cambios siguen guardados localmente.');
  } finally {
    cloudSaving = false;
    if (cloudSavePending) { cloudSavePending = false; scheduleCloudSave(); }
  }
}
function disconnectCloudChannel() {
  if (cloudChannel && supabaseClient) supabaseClient.removeChannel(cloudChannel).catch(()=>{});
  cloudChannel = null;
}
function subscribeToGroupState() {
  disconnectCloudChannel();
  if (!supabaseClient || !supabaseGroupId) return;
  cloudChannel = supabaseClient.channel(`la-ocapp-group-${supabaseGroupId}`)
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'group_state', filter:`group_id=eq.${supabaseGroupId}` }, payload => {
      const incoming = Number(payload.new?.revision || 0);
      if (!incoming || incoming <= cloudRevision || cloudApplying || cloudSaving) return;
      const current = payload.new?.payload;
      if (!current || typeof current !== 'object') return;
      cloudApplying = true;
      data = { ...emptyData(), ...current };
      data.games ||= []; data.players ||= []; data.teams ||= []; data.sessions ||= [];
      migrateLegacyTeamWins(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      cloudRevision = incoming;
      cloudApplying = false;
      render();
      toast('El archivo compartido se ha actualizado.');
      updateCloudBadge();
    })
    .subscribe();
}
async function loadCloudGroup(groupId, groupName='') {
  if (!supabaseClient || !supabaseUser) throw new Error('Iniciá sesión para abrir la ludoteca compartida.');
  const { data: record, error } = await supabaseClient.from('group_state').select('payload,revision').eq('group_id', groupId).single();
  if (error) throw error;
  cloudApplying = true;
  data = { ...emptyData(), ...(record.payload || {}) };
  data.games ||= []; data.players ||= []; data.teams ||= []; data.sessions ||= [];
  migrateLegacyTeamWins(data);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  supabaseGroupId = groupId; cloudRevision = Number(record.revision) || 1; cloudConflict = false;
  localStorage.setItem(SUPABASE_GROUP_KEY, groupId);
  if (groupName) { supabaseGroupName = groupName; localStorage.setItem('la-ocapp-group-name-v1', groupName); }
  cloudApplying = false;
  subscribeToGroupState();
  render(); updateCloudBadge();
}
async function getMyGroups() {
  const { data: memberships, error } = await supabaseClient.from('group_members').select('group_id,role').eq('user_id', supabaseUser.id);
  if (error) throw error;
  const ids = (memberships || []).map(m=>m.group_id);
  if (!ids.length) return [];
  const { data: groups, error: groupError } = await supabaseClient.from('groups').select('id,name').in('id', ids);
  if (groupError) throw groupError;
  return groups || [];
}
async function initializeCloud() {
  const config = readSupabaseConfig();
  if (!config?.url || !config?.key || !window.supabase?.createClient) { updateInstallButton(); return; }
  try {
    supabaseClient = supabaseClientFromConfig(config);
    const { data: sessionData, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    supabaseUser = sessionData.session?.user || null;
    if (supabaseUser) await initializeUserGroups();
    supabaseClient.auth.onAuthStateChange((event, session) => {
      supabaseUser = session?.user || null;
      if (event === 'SIGNED_OUT') { disconnectCloudChannel(); supabaseGroupId=''; cloudRevision=0; localStorage.removeItem(SUPABASE_GROUP_KEY); }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') setTimeout(()=>initializeUserGroups().catch(err=>{console.error(err);toast('No se pudo abrir la ludoteca compartida.');}),0);
      if (currentView === 'ajustes') render();
    });
    render();
  } catch (error) {
    console.error(error);
    toast(error.message || 'No se pudo inicializar Supabase.');
  }
  updateInstallButton();
}
async function initializeUserGroups() {
  if (!supabaseClient || !supabaseUser) return;
  const groups = await getMyGroups();
  if (!groups.length) {
    supabaseGroupId = ''; supabaseGroupName = ''; cloudRevision = 0;
    localStorage.removeItem(SUPABASE_GROUP_KEY); disconnectCloudChannel();
    if (currentView === 'ajustes') render();
    return;
  }
  let chosen = groups.find(g=>g.id===supabaseGroupId) || groups[0];
  if (chosen.id !== supabaseGroupId || !cloudRevision) await loadCloudGroup(chosen.id, chosen.name);
  else { supabaseGroupName = chosen.name; subscribeToGroupState(); }
  if (currentView === 'ajustes') render();
}
async function signUpCloud() {
  const email = document.getElementById('cloud-email')?.value.trim();
  const password = document.getElementById('cloud-password')?.value;
  if (!email || !password || password.length < 8) { toast('Indicá un correo y una contraseña de al menos 8 caracteres.'); return; }
  const { data: result, error } = await supabaseClient.auth.signUp({ email, password });
  if (error) throw error;
  supabaseUser = result.session?.user || null;
  if (!result.session) toast('Cuenta creada. Revisá el correo para confirmar y después iniciá sesión.');
  else { await initializeUserGroups(); toast('Cuenta creada.'); }
  render();
}
async function signInCloud() {
  const email = document.getElementById('cloud-email')?.value.trim();
  const password = document.getElementById('cloud-password')?.value;
  const { data: result, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) throw error;
  supabaseUser = result.user;
  await initializeUserGroups();
  render(); toast('Sesión iniciada.');
}
async function signOutCloud() {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (error) throw error;
  supabaseUser = null; supabaseGroupId=''; cloudRevision=0; disconnectCloudChannel();
  localStorage.removeItem(SUPABASE_GROUP_KEY);
  render(); toast('Sesión cerrada. Los datos locales no se borraron.');
}
function makeInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(10); crypto.getRandomValues(bytes);
  return Array.from(bytes, b=>alphabet[b % alphabet.length]).join('');
}
async function createCloudGroup() {
  const name = document.getElementById('cloud-group-name')?.value.trim() || 'La ludoteca';
  const inviteCode = makeInviteCode();
  const payload = JSON.parse(JSON.stringify(data));
  const { data: groupId, error } = await supabaseClient.rpc('create_group', { p_name:name, p_invite_code:inviteCode, p_initial_payload:payload });
  if (error) throw error;
  supabaseInviteCode = inviteCode; localStorage.setItem('la-ocapp-group-invite-v1', inviteCode);
  supabaseGroupId = groupId; localStorage.setItem(SUPABASE_GROUP_KEY, groupId);
  await loadCloudGroup(groupId, name);
  // The RPC has already inserted the local payload at revision 1.
  const { data: row, error: loadError } = await supabaseClient.from('group_state').select('revision').eq('group_id', groupId).single();
  if (loadError) throw loadError;
  cloudRevision = Number(row.revision) || 1;
  render(); toast('Ludoteca compartida creada. Compartí el código de invitación.');
}
async function joinCloudGroup() {
  const code = document.getElementById('cloud-join-code')?.value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
  if (!code) { toast('Ingresá el código de invitación.'); return; }
  if (hasLocalData() && !confirm('Al incorporarte, los datos compartidos reemplazarán los datos de este navegador. Descargá un respaldo antes si necesitás conservarlos. ¿Continuar?')) return;
  const { data: groupId, error } = await supabaseClient.rpc('join_group_by_code', { p_invite_code:code });
  if (error) throw error;
  const groups = await getMyGroups();
  const group = groups.find(g=>g.id===groupId);
  await loadCloudGroup(groupId, group?.name || 'Ludoteca compartida');
  toast('Te incorporaste a la ludoteca compartida.');
}
async function reloadCloudGroup() {
  if (!supabaseGroupId) return;
  const { data: groups } = await getMyGroups();
  const group = groups.find(g=>g.id===supabaseGroupId);
  localStorage.removeItem(SUPABASE_CONFLICT_KEY);
  await loadCloudGroup(supabaseGroupId, group?.name || supabaseGroupName);
  toast('Se cargó la versión compartida.');
}
function updateCloudBadge() {
  const el = document.getElementById('cloud-connection-status');
  if (el) el.textContent = cloudConflict ? 'CONFLICTO PENDIENTE' : cloudReady() ? `SINCRONIZADO · REV. ${cloudRevision}` : supabaseUser ? 'SESIÓN ACTIVA · SIN LUDOTECA' : 'NO CONECTADO';
}
function renderCloudSettings() {
  const config = readSupabaseConfig();
  if (!config) return `<section class="setting-card cloud-setup-card"><h3>LA LUDOTECA COMPARTIDA</h3><p>La configuración de conexión no pudo validarse. La ludoteca local sigue disponible, pero la sincronización no está activa.</p><p class="form-hint">Revisá las constantes SUPABASE_PROJECT_URL y SUPABASE_PUBLISHABLE_KEY en app.js. Nunca introduzcas una clave secreta en el navegador.</p></section>`;
  const authMarkup = !supabaseUser ? `<section class="setting-card cloud-auth-card" id="cloud-access-card"><h3>ACCESO DEL GRUPO</h3><p>Cada amigo tendrá su propio acceso. El nombre del jugador en las partidas sigue siendo un registro del grupo, no una cuenta.</p><div class="form-field"><label for="cloud-email">CORREO ELECTRÓNICO</label><input id="cloud-email" type="email" autocomplete="email" placeholder="vos@ejemplo.com"></div><div class="form-field"><label for="cloud-password">CONTRASEÑA</label><input id="cloud-password" type="password" minlength="8" autocomplete="current-password" placeholder="Mínimo 8 caracteres"></div><div class="cloud-actions"><button class="btn primary" data-action="cloud-sign-in">INICIAR SESIÓN</button><button class="btn" data-action="cloud-sign-up">CREAR CUENTA</button></div></section>` : `<section class="setting-card cloud-auth-card" id="cloud-access-card"><h3>SESIÓN</h3><p>Autenticado como <strong>${esc(supabaseUser.email || 'usuario')}</strong>.</p><button class="btn" data-action="cloud-sign-out">CERRAR SESIÓN</button></section>`;
  const groupMarkup = !supabaseUser ? '' : supabaseGroupId ? `<section class="setting-card cloud-group-card"><h3>${esc(supabaseGroupName || 'LUDOTECA COMPARTIDA')}</h3><p id="cloud-connection-status">${cloudConflict?'CONFLICTO PENDIENTE':`SINCRONIZADO · REV. ${cloudRevision}`}</p><div class="cloud-actions"><button class="btn" data-action="cloud-sync-now">SINCRONIZAR AHORA</button>${supabaseInviteCode?`<button class="btn primary" data-action="cloud-copy-invite">COPIAR INVITACIÓN · ${esc(supabaseInviteCode)}</button>`:''}</div>${cloudConflict?`<p class="form-hint">Tus cambios locales están guardados en una copia separada. Descargala antes de recargar la versión compartida.</p><div class="cloud-actions"><button class="btn" data-action="cloud-download-conflict">DESCARGAR CAMBIOS LOCALES</button><button class="btn primary" data-action="cloud-reload">RECARGAR DATOS COMPARTIDOS</button></div>`:`<p class="form-hint">Compartí el código de invitación con tus amigos. Los cambios se sincronizan automáticamente; si dos personas editan al mismo tiempo, la app evita sobrescribir silenciosamente el trabajo de la otra.</p>`}</section>` : `<section class="setting-card cloud-group-card"><h3>CONSTITUIR LA MESA</h3><p>Creá una nueva ludoteca compartida con los datos que ya guardaste en este navegador, o incorporate con un código que te haya enviado otro integrante.</p><div class="form-field"><label for="cloud-group-name">NOMBRE DEL GRUPO</label><input id="cloud-group-name" maxlength="70" value="La ludoteca" placeholder="Ej. Los jueves de mesa"></div><button class="btn primary" data-action="cloud-create-group">CREAR LUDOTECA Y SUBIR MIS DATOS</button><div class="divider"></div><div class="form-field"><label for="cloud-join-code">CÓDIGO DE INVITACIÓN</label><input id="cloud-join-code" maxlength="16" placeholder="ABC123XYZ9" autocomplete="off"></div><button class="btn" data-action="cloud-join-group">UNIRME A UNA LUDOTECA</button></section>`;
  return `${authMarkup}${groupMarkup}<section class="setting-card cloud-config-card"><h3>PROYECTO SUPABASE</h3><p>Conectado mediante configuración de código a <strong>${esc(config.url)}</strong>. La clave publishable se incluye en app.js.</p><p class="form-hint">El acceso individual se administra aquí; el código de invitación vincula cada cuenta con la misma ludoteca.</p></section>`;
}
function downloadConflictBackup() {
  const raw = localStorage.getItem(SUPABASE_CONFLICT_KEY);
  if (!raw) { toast('No hay una copia local pendiente.'); return; }
  const blob = new Blob([raw], {type:'application/json'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=`la-ocapp-cambios-locales-${dateInputToday()}.json`; a.click(); URL.revokeObjectURL(a.href);
}
async function handleCloudAction(action) {
  try {
    if (action === 'cloud-sign-in') await signInCloud();
    else if (action === 'cloud-sign-up') await signUpCloud();
    else if (action === 'cloud-sign-out') await signOutCloud();
    else if (action === 'cloud-create-group') await createCloudGroup();
    else if (action === 'cloud-join-group') await joinCloudGroup();
    else if (action === 'cloud-sync-now') { await flushCloudSave(); toast('Se solicitó la sincronización.'); }
    else if (action === 'cloud-reload') await reloadCloudGroup();
    else if (action === 'cloud-download-conflict') downloadConflictBackup();
    else if (action === 'cloud-copy-invite') { await navigator.clipboard.writeText(supabaseInviteCode); toast('Código de invitación copiado.'); }
  } catch (error) {
    console.error(error);
    toast(error.message || 'La operación no pudo completarse.');
  }
}

function uid() { return (crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`); }
function esc(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function fmtDate(date) { if (!date) return 'Sin partidas'; const d = new Date(`${date}T12:00:00`); return d.toLocaleDateString('es-AR',{day:'2-digit',month:'short',year:'numeric'}); }
function dateInputToday() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function gameById(id) { return data.games.find(g => g.id === id); }
function playerById(id) { return data.players.find(p => p.id === id); }
function teamById(id) { return (data.teams || []).find(t => t.id === id); }
function teamWins(id) { return data.sessions.filter(s => s.outcome === 'team-win' && s.winnerTeamId === id).length; }
function gameTeamWins(game) { return sessionsForGame(game.id).filter(s => s.outcome === 'team-win').length; }
function teamSessions(id) { const team = teamById(id); if (!team) return []; const members = team.memberIds || []; return data.sessions.filter(s => s.winnerTeamId === id || (members.length && members.every(memberId => (s.playerIds || []).includes(memberId)))); }
function sessionsForGame(id) { return data.sessions.filter(s => s.gameId === id); }
function gamesPlayedCount() { return data.sessions.length; }
function gameWins(g) { return sessionsForGame(g.id).filter(s => ['victory','group-win','team-win'].includes(s.outcome)).length; }
function sessionsForPlayer(id) { return data.sessions.filter(s => (s.playerIds || []).includes(id)); }
function winsForPlayer(id) {
  return data.sessions.filter(s =>
    (s.outcome === 'victory' && s.winnerId === id) ||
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
  const personalSessions = ss.filter(s => s.outcome !== 'team-win');
  const losses = data.sessions.filter(s =>
    (s.outcome === 'defeat' && (s.playerIds || []).includes(player.id)) ||
    (s.outcome === 'victory' && s.winnerId !== player.id && (s.playerIds || []).includes(player.id))
  ).length;
  return { plays: ss.length, wins, losses, cooperativeWins, ratePlays: personalSessions.length, rate: personalSessions.length ? Math.round(wins / personalSessions.length * 100) : 0 };
}

function playerMetric(player, metric) {
  const sessions=sessionsForPlayer(player.id), st=playerStats(player);
  if(metric==='plays') return st.plays;
  if(metric==='wins') return st.wins;
  if(metric==='losses') return st.losses;
  if(metric==='rate') return st.rate;
  if(metric==='lossRate') { const denominator=sessions.filter(s=>s.outcome!=='team-win').length; return denominator?Math.round(st.losses/denominator*100):0; }
  if(metric==='coopWins') return st.cooperativeWins;
  if(metric==='variety') return new Set(sessions.map(s=>s.gameId)).size;
  if(metric==='library') return data.games.filter(g=>(g.owner||'').trim().toLocaleLowerCase('es-AR')===player.name.trim().toLocaleLowerCase('es-AR')).length;
  if(metric==='draws') return sessions.filter(s=>s.outcome==='draw').length;
  if(metric==='seconds') return sessions.reduce((n,s)=>n+(Number.isFinite(s.durationSeconds)?Math.max(0,s.durationSeconds):0),0);
  if(metric==='lossStreak') {
    const ordered=sessions.filter(s=>['victory','group-win','defeat','draw'].includes(s.outcome)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||'').localeCompare(a.createdAt||''));
    let count=0;
    for(const s of ordered){
      const lost=(s.outcome==='defeat'&&(s.playerIds||[]).includes(player.id))||(s.outcome==='victory'&&s.winnerId!==player.id&&(s.playerIds||[]).includes(player.id));
      if(!lost) break; count++;
    }
    return count;
  }
  if(metric==='streak') {
    const ordered=sessions.filter(s=>['victory','group-win','defeat','draw'].includes(s.outcome)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||'').localeCompare(a.createdAt||''));
    let count=0;
    for(const s of ordered){
      const won=(s.outcome==='victory'&&s.winnerId===player.id)||(s.outcome==='group-win'&&(s.playerIds||[]).includes(player.id));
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
  if(scope==='session') pool=OCAPP_QUOTES.filter(q=>['team','game','resilience','competition','drink'].includes(q.tone));
  const previous=lastQuoteIds[scope];
  let available=pool.filter(q=>q.id!==previous);
  if(!available.length) available=pool;
  const selected=available[Math.floor(Math.random()*available.length)];
  lastQuoteIds[scope]=selected.id;
  return selected;
}
function quoteMarkup(scope='general',compact=false) {
  const q=pickQuote(scope);
  return `<aside class="quote-plaque ${compact?'compact':''}"><span class="quote-mark" aria-hidden="true">“</span><div class="quote-content"><p>${esc(q.text)}</p><div class="quote-credit">— ${esc(q.by)} <span>${esc(q.work)}</span></div></div>${q.url?`<a class="quote-source" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar referencia de la cita">FUENTE ↗</a>`:''}</aside>`;
}

function navSet(view) { currentView=view; recommendation=null; render(); window.scrollTo({top:0,behavior:'smooth'}); if(view==='ajustes') setTimeout(()=>{document.getElementById('cloud-access-card')?.scrollIntoView({behavior:'smooth',block:'start'});checkPwaReadiness(false);},100); }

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
  return `${pageHeading('LA LUDOTECA DEL GRUPO','La mesa está dispuesta','Inventario, memoria y ceremonial estadístico de la mesa.',`<button class="btn primary" data-action="new-session">＋ Nueva partida</button>`)}${!supabaseUser ? `<section class="account-entry-banner"><div><span class="account-entry-kicker">ACCESO A LA MESA</span><strong>La ludoteca compartida espera su credencial.</strong><small>Iniciá sesión o creá tu cuenta para sincronizar juegos y partidas con el grupo.</small></div><button class="btn primary" data-view="ajustes">INICIAR SESIÓN ↗</button></section>` : ''}
    <section class="hero"><div class="hero-copy"><span class="hero-kicker">LA OCAPP · ARCHIVO DE LA MESA</span><h2 class="ceremony-motto">${CEREMONY_MOTTO_FOR_VISIT}</h2><p>Un inventario, una memoria compartida y el debido reconocimiento de cada hazaña.</p>${heroAction}</div><div class="hero-decoration"><div class="goose-stamp">🪿</div><span class="hero-goose goose-one">🪿</span><span class="hero-goose goose-two">🪿</span></div></section>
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
function gameCard(g) { const st=gameStats(g), teamCount=gameTeamWins(g); return `<article class="game-card"><button class="game-art with-count" data-action="game-detail" data-id="${g.id}" style="--cover-a:${esc(g.colors?.[0]||'#2C2D33')};--cover-b:${esc(g.colors?.[1]||'#0A0A0A')}">${g.imageUrl?`<img src="${esc(g.imageUrl)}" alt="Portada de ${esc(g.name)}" loading="lazy" onerror="this.remove()">`:''}<span class="art-letter">${esc(g.name.charAt(0).toUpperCase())}</span><span class="art-count">${st.plays} PARTIDAS</span></button><div class="game-card-body"><h3 title="${esc(g.name)}">${esc(g.name)}</h3><div class="game-meta"><span>${modeLabel(g.mode)}</span><span>·</span><span>${g.minPlayers}–${g.maxPlayers} jugadores</span></div><div class="tag-row">${(g.genres||[]).slice(0,2).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}${g.owner?`<span class="tag">${esc(g.owner)}</span>`:''}</div>${g.supportsTeams?`<div class="team-win-chip">♜ ${teamCount} VICTORIAS POR EQUIPO</div>`:''}<div class="game-card-foot"><span>${st.last?`Última: ${fmtDate(st.last)}`:'Sin estrenar'}</span><span class="card-actions"><button class="icon-btn" title="Editar" data-action="edit-game" data-id="${g.id}">✎</button><button class="icon-btn" title="Ver detalles" data-action="game-detail" data-id="${g.id}">↗</button></span></div></div></article>`; }
function renderPlayers() {
  const players=[...data.players].sort((a,b)=>a.name.localeCompare(b.name));
  const teamCards=(data.teams||[]).slice().sort((a,b)=>a.name.localeCompare(b.name)).map(teamCard).join('');
  return `${pageHeading('EL GRUPO','Jugadores','Prosopografía de la mesa: trayectorias, méritos y distinciones.',`<button class="btn primary" data-action="add-player">＋ Añadir jugador</button>`)}
    ${players.length?`<div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="player-search" placeholder="Buscar jugador…"></div><select id="player-sort"><option value="name">Orden alfabético</option><option value="plays">Más partidas</option><option value="wins">Más victorias individuales / grupales</option></select></div><div class="player-grid" id="player-grid">${players.map(playerCard).join('')}</div>`:emptyState('♙','Falta el equipo','Agregá los nombres de tus amigos. No necesitan crearse una cuenta para aparecer en las partidas.','Añadir primer jugador','add-player')}
    <section class="team-cabinet"><div class="section-head"><div><h2>LOS EQUIPOS DE LA CASA</h2><p>Cuadrillas constituidas, emblemas y palmarés colectivo.</p></div><button class="btn primary" data-action="add-team">＋ Crear equipo</button></div>
    ${teamCards?`<div class="team-grid">${teamCards}</div>`:`<div class="panel team-empty"><span class="team-empty-mark">♜</span><strong>EL PALMARÉS COLECTIVO AGUARDA SU PRIMERA FORMACIÓN</strong><p>Creá equipos con nombre, emblema y miembros. Sus victorias quedarán atribuidas al equipo, nunca a cada integrante por separado.</p><button class="btn primary" data-action="add-team">Crear el primer equipo</button></div>`}</section>`;
}
function teamCard(team) {
  const members=(team.memberIds||[]).map(id=>playerById(id)?.name).filter(Boolean);
  const wins=teamWins(team.id);
  return `<article class="team-card"><div class="team-card-emblem">${esc(team.emoji||'🏆')}</div><div class="team-card-copy"><h3>${esc(team.name)}</h3><p>${esc(members.join(' · ')||'Sin integrantes asignados')}</p><div class="team-card-stats"><span><strong>${wins}</strong> VICTORIAS DEL EQUIPO</span><span><strong>${members.length}</strong> INTEGRANTES</span></div></div><button class="icon-btn" data-action="edit-team" data-id="${team.id}" aria-label="Editar equipo">✎</button></article>`;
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
function outcomeText(s) { const winnerTeam=teamById(s.winnerTeamId); return ({victory:`Ganó ${s.winnerLabel||playerById(s.winnerId)?.name||'—'}`,'group-win':'Victoria grupal','team-win':`Ganó ${s.winnerEmoji||winnerTeam?.emoji||'🏆'} ${s.winnerLabel||winnerTeam?.name||'un equipo'}`,defeat:'Derrota',draw:'Empate',none:'Sin resultado'}[s.outcome]||'Sin resultado'); }
function historyContent(sessions) {
  if(!sessions.length) return emptyState('◷','Todavía no hay partidas','Incorporá un encuentro y el archivo adquirirá su primera pieza.','Iniciar partida','new-session');
  return `<div class="history-list">${sessions.map(s=>{
    const g=gameById(s.gameId), names=(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean);
    const duration=formatSessionDuration(s);
    return `<article class="history-card"><div class="history-card-head"><div class="history-game">${smallCoverMarkup(g||{name:'?'})}<div class="history-game-copy"><strong>${esc(g?.name||'Juego eliminado')}</strong><small>${fmtDate(s.date)} · ${modeLabel(g?.mode)}</small></div></div><span class="history-actions"><button class="icon-btn" data-action="edit-session" data-id="${s.id}" aria-label="Editar partida">✎</button><button class="icon-btn history-open" data-action="session-detail" data-id="${s.id}" aria-label="Ver partida">↗</button></span></div><div class="history-card-info"><div class="history-info-block"><span>Participantes</span><strong>${esc(names.join(', ')||'—')}</strong></div><div class="history-info-block"><span>Resultado</span><strong><span class="winner-pill">${esc(outcomeText(s))}</span></strong></div><div class="history-info-block"><span>Duración</span><strong>${esc(duration)}</strong></div>${s.notes?`<div class="history-info-block history-comment"><span>Comentario</span><p>${esc(s.notes)}</p></div>`:''}</div></article>`;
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
    <div class="settings-grid">${renderCloudSettings()}<section class="setting-card"><h3>INSTALAR LA OCAPP</h3><p>Agregá La Ocapp a la pantalla de inicio para abrirla como una aplicación independiente.</p><button class="btn primary" data-action="install-app">INSTALAR LA OCAPP</button><div class="pwa-diagnostics" id="pwa-diagnostics" aria-live="polite"><p>Comprobando los requisitos de instalación…</p></div><button class="btn" data-action="check-pwa">COMPROBAR REQUISITOS</button><p class="form-hint">Chrome solo ofrece instalación completa cuando reconoce el manifiesto, el sitio seguro y el service worker. Si no habilita la instalación, puede ofrecer únicamente un acceso directo.</p></section><section class="setting-card"><h3>EXPORTAR DATOS</h3><p>Descargá una copia en formato JSON con juegos, jugadores y partidas. Es útil como respaldo o para mover los datos a otro dispositivo.</p><button class="btn" data-action="export-data">↓ DESCARGAR RESPALDO</button></section>
    <section class="setting-card"><h3>IMPORTAR DATOS</h3><p>Seleccioná un catálogo de juegos o un respaldo JSON. Los catálogos se agregan sin reemplazar jugadores, equipos ni partidas existentes.</p><button class="btn primary" data-action="import-data">↑ SELECCIONAR ARCHIVO JSON</button><input id="import-file" type="file" accept="application/json,.json,application/octet-stream" class="hidden"></section>
    <section class="setting-card"><h3>CARGAR DATOS DE EJEMPLO</h3><p>Probá la aplicación con algunos juegos ficticios. Solo se habilita cuando la ludoteca está vacía.</p><button class="btn" data-action="demo-data" ${data.games.length||data.players.length||data.sessions.length?'disabled':''}>CARGAR EJEMPLO</button></section>
    <section class="setting-card"><h3>BORRAR DATOS LOCALES</h3><p>Eliminá todos los juegos, jugadores y partidas de este navegador. Antes, descargá un respaldo si querés conservarlos.</p><button class="btn danger" data-action="reset-data">BORRAR TODOS LOS DATOS</button></section></div>
    <div class="panel" style="margin-top:16px"><div class="panel-title"><h3>SOBRE ESTA VERSIÓN</h3><span>0.7.7 · ART DÉCO</span></div><p class="muted" style="font-size:11px;line-height:1.6;margin:0">La Ocapp conserva una copia local y, cuando hay una ludoteca conectada, sincroniza un archivo compartido con Supabase. GitHub Pages publica la interfaz; Supabase gestiona las cuentas, las invitaciones y los datos del grupo. Los juegos se incorporan manualmente y se sincronizan entre los dispositivos de los integrantes del grupo.</p></div>`;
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
    <div class="form-field full"><label for="g-image">URL DE IMAGEN DE PORTADA</label><input id="g-image" name="imageUrl" type="url" value="${esc(g.imageUrl||'')}" placeholder="https://..."><span class="form-hint">La imagen es opcional; podés pegar la dirección de una portada si la tenés.</span></div>
    <div class="form-field full"><label for="g-notes">Notas</label><textarea id="g-notes" name="notes" placeholder="Expansiones, edición, ubicación…">${esc(g.notes||'')}</textarea></div>
  </div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary" type="submit">${editing?'Guardar cambios':'Incorporar juego'}</button></div></form>`;
  openModal(editing?'Editar juego':'Añadir a la ludoteca',editing?'Actualizá los datos de este juego.':'Incorporá los datos esenciales al catálogo.',body);
}

function playerForm(p={}) { const editing=!!p.id; const body=`<form id="player-form"><div class="form-grid"><div class="form-field full"><label for="p-name">Nombre *</label><input id="p-name" name="name" required maxlength="50" value="${esc(p.name||'')}" placeholder="¿Cómo le dicen en el grupo?"></div><div class="form-field full"><label for="p-note">Nota (opcional)</label><input id="p-note" name="note" maxlength="80" value="${esc(p.note||'')}" placeholder="Apodo, equipo habitual…"></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">${editing?'Guardar cambios':'Incorporar jugador'}</button></div></form>`; openModal(editing?'Editar jugador':'Incorporar jugador','No se exige credencial individual para comparecer en el registro.',body); }
function teamForm(team={}) {
  const editing=!!team.id;
  const chosen=new Set(team.memberIds||[]);
  const members=data.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="player-check"><input type="checkbox" name="teamMembers" value="${p.id}" ${chosen.has(p.id)?'checked':''}><span>${esc(p.name)}</span></label>`).join('');
  const emojis=['🏆','🦢','♟️','🦊','🐺','🐉','🦁','🐙','🍷','🎲','⚔️','🌿'];
  const body=`<form id="team-form" data-id="${esc(team.id||'')}"><div class="form-grid"><div class="form-field full"><label for="t-name">Nombre del equipo *</label><input id="t-name" name="name" required maxlength="48" value="${esc(team.name||'')}" placeholder="Ej. La Orden del Meeple"></div><div class="form-field full"><label for="t-emoji">Emblema</label><div class="emoji-picker" id="team-emoji-picker">${emojis.map(e=>`<button type="button" class="emoji-choice ${e===(team.emoji||'🏆')?'selected':''}" data-action="choose-team-emoji" data-emoji="${e}">${e}</button>`).join('')}</div><input id="t-emoji" name="emoji" maxlength="8" value="${esc(team.emoji||'🏆')}" aria-label="Emoji del equipo"></div><div class="form-field full"><label>Integrantes *</label><div class="player-checks">${members||'<p class="muted">Primero incorporá jugadores al grupo.</p>'}</div><span class="form-hint">Un equipo debe tener al menos dos integrantes. Los integrantes no recibirán victorias individuales por triunfos del equipo.</span></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary" type="submit">${editing?'Guardar equipo':'Constituir equipo'}</button></div></form>`;
  openModal(editing?'Editar equipo':'Constituir equipo','Toda formación merece nombre, emblema y acta de fundación.',body);
}
function eligibleTeams(participantIds) {
  return (data.teams||[]).filter(team=>{const ids=team.memberIds||[];return ids.length>=1&&ids.every(id=>participantIds.includes(id));}).sort((a,b)=>a.name.localeCompare(b.name));
}
function newSessionForm() {
  if(!data.games.length) { openModal('Inventario insuficiente','El catálogo requiere al menos un título antes de convocar la mesa.',emptyState('▤','No hay juegos disponibles','Sin inventario no hay partida que registrar.','Incorporar juego','add-game')); return; }
  if(!data.players.length) { openModal('Concurrencia insuficiente','El acta requiere al menos un participante.',emptyState('♙','No hay jugadores','Incorporá a los integrantes antes de dar comienzo.','Incorporar jugador','add-player')); return; }
  sessionTimer = { startedAt: null, elapsedMs: 0, running: false, stopped: false, noTimer: false };
  const gameOpts=data.games.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${g.id}">${esc(g.name)} (${g.minPlayers}–${g.maxPlayers})</option>`).join('');
  const checks=data.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="player-check"><input type="checkbox" name="participants" value="${p.id}"><span>${esc(p.name)}</span></label>`).join('');
  const body=`<form id="session-form" class="session-form">
    <section class="timer-console" id="timer-console"><div class="timer-console-top"><span class="timer-kicker">CRONÓMETRO DE PARTIDA</span><span class="timer-state" id="timer-state">LISTA PARA INICIAR</span></div><div class="timer-clock" id="session-clock">00:00:00</div><p class="timer-status" id="timer-status">Elegí participantes y arrancá el reloj cuando empiece la partida.</p><div class="timer-controls"><button type="button" class="btn timer-start" data-action="timer-start">▶ Iniciar cronómetro</button><button type="button" class="btn timer-pause" data-action="timer-pause" disabled>Ⅱ Pausar</button><button type="button" class="btn timer-finish" data-action="timer-finish" disabled>■ Finalizar reloj</button></div><button type="button" class="timer-mode-switch" id="timer-mode-switch" data-action="timer-no-timer">Registrar sin temporizador</button></section>
    <div class="form-grid session-fields"><div class="form-field full"><label for="s-game">Juego *</label><select id="s-game" name="gameId" required>${gameOpts}</select></div><div class="form-field"><label for="s-date">Fecha *</label><input id="s-date" name="date" type="date" value="${dateInputToday()}" required></div><div class="form-field"><label>Modalidad</label><div class="session-mode-hint" id="session-mode-hint">${modeLabel(gameById(data.games[0].id)?.mode)}</div></div><div class="form-field full"><label>¿Quiénes se sientan a la mesa? *</label><div class="player-checks">${checks}</div></div><div class="form-field full"><label for="s-outcome">Resultado</label><select id="s-outcome" name="outcome"><option value="none">Sin resultado</option><option value="victory">Ganó un jugador</option><option value="group-win">Victoria grupal (cooperativo)</option><option value="team-win" ${data.teams.length?'':'disabled'}>Victoria por equipo</option><option value="defeat">Derrota grupal (cooperativo)</option><option value="draw">Empate</option></select></div><div class="form-field full hidden" id="winner-player-field"><label for="s-winner">Jugador ganador</label><select id="s-winner" name="winnerId"><option value="">Seleccionar participante</option></select></div><div class="form-field full hidden" id="winner-team-field"><label for="s-team">Equipo ganador</label><select id="s-team" name="winnerTeamId"><option value="">Seleccioná participantes</option></select><span class="form-hint" id="team-eligibility-hint">La victoria se asentará en el palmarés del equipo, no en los contadores individuales.</span></div><div class="form-field full"><label for="s-notes">ACTA Y OBSERVACIONES</label><textarea id="s-notes" name="notes" placeholder="Incidencias, jugadas memorables y observaciones para la posteridad…"></textarea></div></div>
    <div class="modal-actions session-submit-row"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Guardar resultado</button></div>
  </form>`;
  openModal('Nueva partida','Que consten los asistentes. El tiempo comenzará cuando la mesa lo disponga.',body,true,'session');
  const initialGame=gameById(document.getElementById('s-game')?.value), outcomeSelect=document.getElementById('s-outcome');
  const teamOption=outcomeSelect?.querySelector('option[value="team-win"]'); if(teamOption) teamOption.disabled=!initialGame?.supportsTeams||!data.teams.length;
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
  const outcome=form.elements.outcome.value, ids=[...form.querySelectorAll('[name="participants"]:checked')].map(x=>x.value);
  const playerField=document.getElementById('winner-player-field'), teamField=document.getElementById('winner-team-field');
  playerField.classList.toggle('hidden',outcome!=='victory'); teamField.classList.toggle('hidden',outcome!=='team-win');
  const select=document.getElementById('s-winner');
  if(select){const current=select.value;select.innerHTML='<option value="">Seleccionar participante</option>'+ids.map(id=>playerById(id)).filter(Boolean).map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${esc(p.name)}</option>`).join('');refreshCustomSelect(select);}
  const teamSelect=document.getElementById('s-team');
  if(teamSelect){const current=teamSelect.value, eligible=eligibleTeams(ids);teamSelect.innerHTML='<option value="">Seleccionar equipo</option>'+eligible.map(t=>`<option value="${t.id}" ${t.id===current?'selected':''}>${esc(t.emoji||'🏆')} ${esc(t.name)}</option>`).join('');refreshCustomSelect(teamSelect);}
  const hint=document.getElementById('team-eligibility-hint');
  if(hint) hint.innerHTML=eligibleTeams(ids).length?'La victoria se asentará en el palmarés del equipo, no en los contadores individuales.':'No hay equipos completos entre los participantes seleccionados. <button type="button" class="inline-link" data-action="go-teams">Constituir o revisar equipos</button>.';
}
function updateEditWinnerFields() {
  const form=document.getElementById('session-edit-form'); if(!form)return;
  const outcome=form.elements.outcome.value, ids=[...form.querySelectorAll('[name="participants"]:checked')].map(x=>x.value);
  form.querySelector('#edit-winner-player-field').classList.toggle('hidden',outcome!=='victory');
  form.querySelector('#edit-winner-team-field').classList.toggle('hidden',outcome!=='team-win');
  const winner=form.querySelector('#edit-winner-id'); if(winner){const current=winner.value||form.dataset.winnerId||'';winner.innerHTML='<option value="">Seleccionar participante</option>'+ids.map(id=>playerById(id)).filter(Boolean).map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${esc(p.name)}</option>`).join('');refreshCustomSelect(winner);if(current)form.dataset.winnerId='';}
  const teamSel=form.querySelector('#edit-winner-team'); if(teamSel){const current=teamSel.value||form.dataset.winnerTeamId||'';teamSel.innerHTML='<option value="">Seleccionar equipo</option>'+eligibleTeams(ids).map(t=>`<option value="${t.id}" ${t.id===current?'selected':''}>${esc(t.emoji||'🏆')} ${esc(t.name)}</option>`).join('');refreshCustomSelect(teamSel);if(current)form.dataset.winnerTeamId='';}
  const hint=form.querySelector('#edit-team-hint'); if(hint)hint.textContent=eligibleTeams(ids).length?'La victoria quedará en el palmarés colectivo.':'No hay equipos completos entre los participantes seleccionados.';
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
  <div class="detail-stats"><div class="detail-stat"><strong>${st.plays}</strong><small>Partidas</small></div><div class="detail-stat"><strong>${st.plays?gameWins(g):0}</strong><small>Victorias registradas</small></div>${g.supportsTeams?`<div class="detail-stat team-stat"><strong>${gameTeamWins(g)}</strong><small>Victorias por equipo</small></div>`:''}<div class="detail-stat"><strong>${st.last?fmtDate(st.last):'—'}</strong><small>Última partida</small></div></div>
  ${g.notes?`<p class="muted" style="font-size:11px;line-height:1.5">${esc(g.notes)}</p>`:''}${g.bggUrl?`<p class="form-hint"><a href="${esc(g.bggUrl)}" target="_blank" rel="noopener noreferrer">CONSULTAR FICHA EN BOARDGAMEGEEK ↗</a></p>`:''}<div class="divider"></div><div class="panel-title"><h3>Partidas recientes</h3><span>${st.plays} en total</span></div>${sessions.length?`<div class="activity-list">${sessions.map(s=>`<div class="activity-item"><div class="activity-dot">⚄</div><div class="activity-copy"><strong>${fmtDate(s.date)} · ${esc(outcomeText(s))}</strong><p>${(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean).map(esc).join(', ')}</p></div></div>`).join('')}</div>`:`<p class="muted" style="font-size:11px">Todavía no se registraron partidas.</p>`}<p class="form-hint" style="margin-top:12px">Las victorias por equipo se computan en el palmarés colectivo y no se suman a los perfiles individuales.</p>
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
function editSessionForm(session) {
  const gameOpts=data.games.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${g.id}" ${g.id===session.gameId?'selected':''}>${esc(g.name)}</option>`).join('');
  const participants=data.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<label class="player-check"><input type="checkbox" name="participants" value="${p.id}" ${(session.playerIds||[]).includes(p.id)?'checked':''}><span>${esc(p.name)}</span></label>`).join('');
  const body=`<form id="session-edit-form" data-id="${session.id}" data-winner-team-id="${esc(session.winnerTeamId||'')}" data-winner-id="${esc(session.winnerId||'')}"><div class="form-grid"><div class="form-field full"><label for="edit-s-game">Juego *</label><select id="edit-s-game" name="gameId">${gameOpts}</select></div><div class="form-field"><label for="edit-s-date">Fecha *</label><input id="edit-s-date" name="date" type="date" value="${esc(session.date||dateInputToday())}" required></div><div class="form-field"><label for="edit-s-duration">Duración registrada (min)</label><input id="edit-s-duration" name="duration" type="number" min="1" max="9999" value="${session.duration??''}" placeholder="Vacío = sin tiempo"></div><div class="form-field full"><label>Participantes *</label><div class="player-checks">${participants}</div></div><div class="form-field full"><label for="edit-s-outcome">Resultado</label><select id="edit-s-outcome" name="outcome"><option value="none" ${session.outcome==='none'?'selected':''}>Sin resultado</option><option value="victory" ${session.outcome==='victory'?'selected':''}>Ganó un jugador</option><option value="group-win" ${session.outcome==='group-win'?'selected':''}>Victoria grupal</option><option value="team-win" ${session.outcome==='team-win'?'selected':''}>Victoria por equipo</option><option value="defeat" ${session.outcome==='defeat'?'selected':''}>Derrota grupal</option><option value="draw" ${session.outcome==='draw'?'selected':''}>Empate</option></select></div><div class="form-field full hidden" id="edit-winner-player-field"><label for="edit-winner-id">Jugador ganador</label><select id="edit-winner-id" name="winnerId"><option value="">Seleccionar participante</option></select></div><div class="form-field full hidden" id="edit-winner-team-field"><label for="edit-winner-team">Equipo ganador</label><select id="edit-winner-team" name="winnerTeamId"><option value="">Seleccionar equipo</option></select><span class="form-hint" id="edit-team-hint">La victoria quedará en el palmarés colectivo.</span></div><div class="form-field full"><label for="edit-s-notes">Acta y observaciones</label><textarea id="edit-s-notes" name="notes">${esc(session.notes||'')}</textarea></div></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Guardar correcciones</button></div></form>`;
  openModal('Editar acta','Toda corrección modifica también las estadísticas derivadas.',body,true);
  const teamOpt=document.querySelector('#edit-s-outcome option[value="team-win"]'); if(teamOpt)teamOpt.disabled=!gameById(session.gameId)?.supportsTeams||!data.teams.length;
  updateEditWinnerFields();
}

function showSessionDetail(id) {
  const s=data.sessions.find(x=>x.id===id); if(!s)return;
  const g=gameById(s.gameId), names=(s.playerIds||[]).map(id=>playerById(id)?.name).filter(Boolean);
  const body=`<div class="detail-head">${g?coverMarkup(g):'<div class="cover">?</div>'}<div><h2>${esc(g?.name||'Juego eliminado')}</h2><p class="muted" style="font-size:11px">${fmtDate(s.date)} · ${esc(formatSessionDuration(s))}</p><span class="winner-pill">${esc(outcomeText(s))}</span></div></div><div class="divider"></div><strong class="detail-label">Participantes</strong><p class="detail-copy">${esc(names.join(', ')||'—')}</p>${s.notes?`<strong class="detail-label">Comentario</strong><p class="detail-copy">${esc(s.notes)}</p>`:''}<div class="modal-actions"><button class="btn" data-action="edit-session" data-id="${s.id}">Editar acta</button><button class="btn danger" data-action="delete-session" data-id="${s.id}">Eliminar partida</button><button class="btn" data-action="close-modal">Cerrar</button></div>`;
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
    case 'add-team': closeModal(); teamForm(); break;
    case 'edit-team': {const t=teamById(id);if(t)teamForm(t);break;}
    case 'choose-team-emoji': {const input=document.getElementById('t-emoji');if(input)input.value=el.dataset.emoji;document.querySelectorAll('.emoji-choice').forEach(x=>x.classList.toggle('selected',x===el));break;}
    case 'go-teams': closeModal();navSet('jugadores');toast('Constituí o revisá equipos antes de atribuir una victoria colectiva.');break;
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
    case 'edit-session': {const session=data.sessions.find(x=>x.id===id);if(session)editSessionForm(session);break;}
    case 'delete-session': if(confirm('¿Eliminar esta partida del historial? Las estadísticas se recalcularán.')){data.sessions=data.sessions.filter(s=>s.id!==id);saveData();closeModal();render();toast('Partida eliminada.');}break;
    case 'random': randomGame(); break;
    case 'recommend': closeModal();recommendForm();break;
    case 'start-recommended': {const gameId=id;closeModal();newSessionForm();const sel=document.getElementById('s-game');if(sel){sel.value=gameId;sel.dispatchEvent(new Event('change',{bubbles:true}));}break;}
    case 'choose-recommendation': {const g=gameById(id);if(g){closeModal();openModal('Juego elegido','La recomendación ha sido incorporada al orden del día.',`<div class="recommend-result">${smallCoverMarkup(g)}<div><h3>${esc(g.name)}</h3><p>${modeLabel(g.mode)} · ${g.minPlayers}–${g.maxPlayers} jugadores</p></div></div><div class="modal-actions"><button class="btn primary" data-action="start-recommended" data-id="${g.id}">Registrar partida</button></div>`);}break;}
    case 'export-data': exportData(); break;
    case 'import-data': document.getElementById('import-file')?.click(); break;
    case 'reset-data': if(confirm('Esto eliminará todos los datos de La Ocapp guardados en este navegador. ¿Continuar?')){data=emptyData();saveData();render();toast('Se borraron los datos locales.');}break;
    case 'demo-data': loadDemoData(); break;
    case 'cloud-sign-in': case 'cloud-sign-up': case 'cloud-sign-out': case 'cloud-create-group': case 'cloud-join-group': case 'cloud-sync-now': case 'cloud-reload': case 'cloud-download-conflict': case 'cloud-copy-invite': handleCloudAction(action); break;
    case 'install-app': installLaOcapp(); break;
    case 'check-pwa': checkPwaReadiness(true); break;
  }
});
document.addEventListener('submit', e=>{
  e.preventDefault(); const form=e.target;
  if(form.id==='game-form'){
    const fd=new FormData(form);const name=String(fd.get('name')||'').trim();const min=Math.max(1,Number(fd.get('minPlayers'))||1);const max=Math.max(min,Number(fd.get('maxPlayers'))||min);const existing=form.dataset.id;
    const previous=existing?gameById(existing):null;const g={...(previous||{}),id:existing||uid(),name,owner:String(fd.get('owner')||'').trim(),mode:fd.get('mode'),minPlayers:min,maxPlayers:max,minAge:Number(fd.get('minAge'))||null,duration:Number(fd.get('duration'))||null,supportsTeams:fd.get('supportsTeams')==='yes',genres:String(fd.get('genres')||'').split(',').map(x=>x.trim()).filter(Boolean),imageUrl:String(fd.get('imageUrl')||'').trim(),notes:String(fd.get('notes')||'').trim(),colors:previous?.colors,createdAt:previous?.createdAt||new Date().toISOString()};
    if(existing){data.games=data.games.map(x=>x.id===existing?g:x);}else{data.games.push(g);}saveData();closeModal();render();existing?toast('Juego actualizado.'):gooseToast('Nuevo juego en la bandada');
  }
  if(form.id==='player-form'){
    const fd=new FormData(form);const name=String(fd.get('name')||'').trim();const existing=form.dataset.id;
    if(data.players.some(p=>p.name.toLowerCase()===name.toLowerCase()&&p.id!==existing)){toast('Ya existe un jugador con ese nombre.');return;}
    const p={id:existing||uid(),name,note:String(fd.get('note')||'').trim(),createdAt:existing?playerById(existing)?.createdAt:new Date().toISOString()};
    if(existing)data.players=data.players.map(x=>x.id===existing?p:x);else data.players.push(p);saveData();closeModal();render();toast(existing?'Jugador actualizado.':'Jugador añadido al grupo.');
  }
  if(form.id==='team-form'){
    const fd=new FormData(form), name=String(fd.get('name')||'').trim(), existing=form.dataset.id||'';
    const memberIds=[...form.querySelectorAll('[name="teamMembers"]:checked')].map(x=>x.value);
    if(!name){toast('El equipo necesita un nombre.');return;}
    if(memberIds.length<2){toast('Un equipo debe tener al menos dos integrantes.');return;}
    if(data.teams.some(t=>t.name.toLocaleLowerCase('es-AR')===name.toLocaleLowerCase('es-AR')&&t.id!==existing)){toast('Ya existe un equipo con ese nombre.');return;}
    const old=teamById(existing), team={id:existing||uid(),name,emoji:String(fd.get('emoji')||'🏆').trim()||'🏆',memberIds,createdAt:old?.createdAt||new Date().toISOString()};
    if(existing)data.teams=data.teams.map(t=>t.id===existing?team:t);else data.teams.push(team);
    saveData();closeModal();render();gooseToast(existing?'EQUIPO REVISADO':'NUEVA CASA CONSTITUIDA');
  }
  if(form.id==='session-edit-form'){
    const fd=new FormData(form), id=form.dataset.id, original=data.sessions.find(x=>x.id===id);
    if(!original)return;
    const playerIds=[...form.querySelectorAll('[name="participants"]:checked')].map(x=>x.value);
    if(!playerIds.length){toast('El acta debe consignar al menos un participante.');return;}
    const outcome=String(fd.get('outcome')||'none'), game=gameById(fd.get('gameId'));
    if(outcome==='victory'&&!playerIds.includes(String(fd.get('winnerId')||''))){toast('Seleccioná un ganador entre los participantes.');return;}
    const winnerTeam=outcome==='team-win'?teamById(String(fd.get('winnerTeamId')||'')):null;
    if(outcome==='team-win'&&(!game?.supportsTeams||!winnerTeam||!eligibleTeams(playerIds).some(t=>t.id===winnerTeam.id))){toast('Seleccioná un equipo registrado cuyos integrantes estén presentes.');return;}
    const durationValue=String(fd.get('duration')||'').trim(), durationMinutes=durationValue?Math.max(1,Number(durationValue)):null;
    const winnerId=outcome==='victory'?String(fd.get('winnerId')):'';
    const updated={...original,gameId:String(fd.get('gameId')),date:String(fd.get('date')||dateInputToday()),playerIds,outcome,winnerId,winnerTeamId:winnerTeam?.id||null,winnerPlayerIds:winnerTeam?[...(winnerTeam.memberIds||[])]:[],winnerLabel:outcome==='victory'?playerById(winnerId)?.name||'':outcome==='team-win'?winnerTeam.name:outcome==='group-win'?'El grupo':'',winnerEmoji:winnerTeam?.emoji||'',duration:durationMinutes,durationSeconds:durationMinutes===null?null:durationMinutes*60,timerUsed:durationMinutes!==null,notes:String(fd.get('notes')||'').trim()};
    data.sessions=data.sessions.map(x=>x.id===id?updated:x);saveData();closeModal();render();if(lastNicknameTransfers.length)announceNicknameTransfers();else gooseToast('ACTA RECTIFICADA · ESTADÍSTICAS ACTUALIZADAS');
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
    const winnerTeam=outcome==='team-win'?teamById(String(fd.get('winnerTeamId')||'')):null;
    if(outcome==='team-win'&&(!game?.supportsTeams||!winnerTeam||!eligibleTeams(playerIds).some(t=>t.id===winnerTeam.id))){toast('Seleccioná un equipo registrado cuyos integrantes estén presentes.');return;}
    const winnerLabel=outcome==='victory'?playerById(winnerId)?.name||'':outcome==='team-win'?winnerTeam.name:outcome==='group-win'?'El grupo':'';
    const winnerPlayerIds=winnerTeam?[...(winnerTeam.memberIds||[])]:[];
    const s={id:uid(),gameId:String(fd.get('gameId')),date:String(fd.get('date')||dateInputToday()),duration:durationSeconds===null?null:Math.ceil(durationSeconds/60),durationSeconds,timerUsed:timer?.noTimer?false:true,playerIds,outcome,winnerId,winnerTeamId:winnerTeam?.id||null,winnerPlayerIds,winnerLabel,winnerEmoji:winnerTeam?.emoji||'',notes:String(fd.get('notes')||'').trim(),createdAt:new Date().toISOString()};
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
  if(e.target.closest('#session-edit-form')&&(e.target.name==='outcome'||e.target.name==='participants'))updateEditWinnerFields();
  if(e.target.id==='import-file'&&e.target.files?.[0])importData(e.target.files[0]);
  if(e.target.id==='s-game'){
    const g=gameById(e.target.value);const outcome=document.getElementById('s-outcome');
    const teamOption=outcome?.querySelector('option[value="team-win"]'); if(teamOption) teamOption.disabled=!g?.supportsTeams||!data.teams.length; if(outcome) refreshCustomSelect(outcome);
    if(g&&outcome&&g.mode==='cooperative')outcome.value='group-win';else if(g&&outcome&&g.mode==='competitive')outcome.value='victory';
    if(teamOption?.disabled&&outcome?.value==='team-win')outcome.value='victory';
    const hint=document.getElementById('session-mode-hint');if(hint)hint.textContent=modeLabel(g?.mode);updateWinnerFields();
  }
  if(e.target.id==='edit-s-game'){const g=gameById(e.target.value),opt=document.querySelector('#edit-s-outcome option[value="team-win"]'),outcome=document.getElementById('edit-s-outcome');if(opt)opt.disabled=!g?.supportsTeams||!data.teams.length;if(opt?.disabled&&outcome?.value==='team-win'){outcome.value='none';document.getElementById('session-edit-form').dataset.winnerTeamId='';}refreshCustomSelect(outcome);updateEditWinnerFields();}
  if(e.target.id==='edit-s-outcome'||e.target.name==='participants'&&e.target.closest('#session-edit-form'))updateEditWinnerFields();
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
function catalogNameKey(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR').replace(/[^a-z0-9]+/g, ' ').trim();
}

async function readJsonFile(file) {
  if (!file) throw new Error('No se seleccionó ningún archivo.');
  let text = '';
  if (typeof file.text === 'function') {
    try { text = await file.text(); } catch (error) { console.warn('File.text() no disponible; se usará FileReader.', error); }
  }
  if ((!text || !text.trim()) && typeof FileReader !== 'undefined') {
    text = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('El navegador no pudo leer el archivo seleccionado. Probá descargarlo nuevamente.'));
      reader.readAsText(file, 'UTF-8');
    });
  }
  if (!text || !text.trim()) throw new Error('El archivo está vacío o el navegador no pudo leerlo.');
  try { return JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch (error) { throw new Error('El archivo se pudo leer, pero su contenido no es JSON válido. Volvé a descargar el catálogo.'); }
}

async function importJsonPayload(raw, sourceLabel='archivo') {
  // A catalogue import is additive: preserve current players, teams, history and settings.
  // If a matching game already exists, enrich an empty cover from the catalogue without
  // replacing user-edited fields, ownership, statistics or a manually selected image.
  if (raw?.format === 'la-ocapp-game-catalog' && Array.isArray(raw.games)) {
    const seenNames = new Set(data.games.map(g => catalogNameKey(g.name)));
    const seenBggIds = new Set(data.games.map(g => String(g.bggId || '')).filter(Boolean));
    const additions = [];
    let duplicates = 0;
    let enriched = 0;
    for (const source of raw.games) {
      if (!source || typeof source.name !== 'string' || !source.name.trim()) continue;
      const nameKey = catalogNameKey(source.name);
      const bggId = source.bggId ? String(source.bggId) : '';
      const existing = (bggId && data.games.find(g => String(g.bggId || '') === bggId))
        || data.games.find(g => catalogNameKey(g.name) === nameKey);
      if (existing || seenNames.has(nameKey) || (bggId && seenBggIds.has(bggId))) {
        duplicates++;
        if (existing && !String(existing.imageUrl || '').trim() && String(source.imageUrl || '').trim()) {
          existing.imageUrl = String(source.imageUrl);
          ['bggImageId','bggImagePageUrl','imageSource','imageCaption','imageAttribution','imageNote']
            .forEach(key => { if (source[key] != null) existing[key] = source[key]; });
          enriched++;
        }
        continue;
      }
      seenNames.add(nameKey);
      if (bggId) seenBggIds.add(bggId);
      const minPlayers = Math.max(1, Number(source.minPlayers) || 1);
      const maxPlayers = Math.max(minPlayers, Number(source.maxPlayers) || minPlayers);
      additions.push({
        ...source,
        id: (source.id && !data.games.some(g => g.id === source.id) && !additions.some(g => g.id === source.id)) ? source.id : uid(),
        name: source.name.trim(),
        owner: String(source.owner || 'Santi y Maky'),
        mode: ['competitive','cooperative','semi'].includes(source.mode) ? source.mode : 'competitive',
        minPlayers, maxPlayers,
        minAge: source.minAge == null ? null : Math.max(0, Number(source.minAge) || 0),
        duration: source.duration == null ? null : Math.max(1, Number(source.duration) || 1),
        supportsTeams: Boolean(source.supportsTeams),
        genres: Array.isArray(source.genres) ? source.genres : [],
        imageUrl: String(source.imageUrl || ''),
        notes: String(source.notes || ''),
        createdAt: source.createdAt || new Date().toISOString()
      });
    }
    if (!additions.length && !enriched) {
      toast(duplicates ? `La biblioteca ya contiene estos juegos: ${duplicates} coincidencias; no había portadas nuevas para incorporar.` : 'El catálogo no contiene juegos importables.');
      return { added: 0, duplicates, enriched: 0 };
    }
    const detail = [
      duplicates ? `${duplicates} coincidencias existentes` : '',
      enriched ? `${enriched} portadas añadidas a fichas existentes` : ''
    ].filter(Boolean).join('; ');
    if (!confirm(`Se agregarán ${additions.length} juegos y se completarán ${enriched} portadas de juegos existentes para ${raw.owner || 'la colección'}. No se reemplazarán propietarios, jugadores, equipos, partidas ni estadísticas.${detail ? ` (${detail})` : ''} ¿Continuar?`)) return { added: 0, duplicates, enriched: 0, cancelled: true };
    data.games.push(...additions);
    saveData();
    render();
    toast(`${additions.length} juegos incorporados; ${enriched} portadas completadas.${duplicates ? ` ${duplicates} coincidencias revisadas.` : ''}`);
    return { added: additions.length, duplicates, enriched };
  }
  // A full backup remains a replacement operation, clearly labelled and confirmed.
  if (!raw || !Array.isArray(raw.games) || !Array.isArray(raw.players) || !Array.isArray(raw.sessions)) {
    throw new Error(`El JSON es legible, pero no tiene un formato reconocido. Se esperaba un catálogo de La Ocapp o un respaldo completo. Archivo: ${sourceLabel}.`);
  }
  if (!confirm('Este archivo es un respaldo completo y reemplazará los juegos, jugadores, equipos e historial actuales. ¿Continuar?')) return { added: 0, cancelled: true };
  data = { ...emptyData(), ...raw };
  data.teams ||= [];
  migrateLegacyTeamWins(data);
  saveData(); render(); toast('Respaldo completo importado.');
  return { backup: true };
}

async function importData(file) {
  try {
    const raw = await readJsonFile(file);
    await importJsonPayload(raw, file?.name || 'archivo local');
  } catch (error) {
    console.error('Import error:', error);
    toast(error?.message || 'No pudimos leer ese archivo JSON.');
  } finally {
    const input = document.getElementById('import-file');
    if (input) input.value = '';
  }
}

function loadDemoData() { if(data.games.length||data.players.length||data.sessions.length)return;const ps=['Ana','Bruno','Cami','Dani'].map(name=>({id:uid(),name,note:'Jugador del grupo'}));const gs=[['Catan','competitive',3,4,'Estrategia',75,'#37415C','#181A2F',true],['Pandemic','cooperative',2,4,'Cooperativo',45,'#54162B','#242E49',false],['Azul','competitive',2,4,'Abstracto',40,'#B4182D','#54162B',false],['Dixit','competitive',3,6,'Creativo',30,'#FDAA81','#37415C',false]].map(([name,mode,minPlayers,maxPlayers,genre,duration,a,b,supportsTeams])=>({id:uid(),name,owner:'Biblioteca del grupo',mode,minPlayers,maxPlayers,minAge:8,duration,supportsTeams,genres:[genre],imageUrl:'',notes:'',colors:[a,b]}));data.players=ps;data.games=gs;data.sessions=[];saveData();render();toast('Ejemplo cargado. Podés editarlo o borrarlo.'); }

// Mark edit forms so their submit handlers retain the entity id.
const originalGameForm=gameForm; gameForm=function(g={}){originalGameForm(g);if(g.id)document.getElementById('game-form').dataset.id=g.id;};
const originalPlayerForm=playerForm; playerForm=function(p={}){originalPlayerForm(p);if(p.id)document.getElementById('player-form').dataset.id=p.id;};

document.getElementById('header-add')?.addEventListener('click',newSessionForm);

reconcileNicknameBoard();
render();


function isStandaloneApp() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true || appInstalled;
}
function supportsWebInstall() {
  return typeof Navigator !== 'undefined' && typeof Navigator.prototype.install === 'function';
}
function updateInstallButton() {
  const button = document.getElementById('header-install');
  if (!button) return;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isAndroid = /Android/i.test(ua);
  button.hidden = isStandaloneApp() || !(supportsWebInstall() || deferredInstallPrompt || isIOS);
}
async function checkPwaReadiness(showToast=false) {
  const panel = document.getElementById('pwa-diagnostics');
  const checks = [];
  const add = (label, ok, detail='') => checks.push({label, ok, detail});
  add('HTTPS / contexto seguro', window.isSecureContext, window.location.protocol);
  let manifest = null;
  try {
    const link = document.querySelector('link[rel="manifest"]');
    if (!link) throw new Error('No hay enlace al manifiesto.');
    const response = await fetch(link.href, {cache:'no-store'});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    add('Redirección del manifiesto', !response.redirected, response.redirected ? response.url : 'Sin redirecciones');
    const manifestMime = response.headers.get('content-type') || 'Sin Content-Type';
    add('MIME JSON del manifiesto', /json/i.test(manifestMime), manifestMime);
    manifest = await response.json();
    add('Manifiesto accesible', true, link.href);
    add('Nombre y nombre corto', Boolean(manifest.name && manifest.short_name));
    const start = new URL(manifest.start_url || './', link.href);
    const scope = new URL(manifest.scope || './', link.href);
    add('Inicio y alcance válidos', start.origin === location.origin && scope.origin === location.origin && start.href.startsWith(scope.href), manifest.display || 'sin display');
    add('Modo de aplicación', ['standalone','fullscreen','minimal-ui'].includes(manifest.display) || (manifest.display_override||[]).some(x=>['standalone','fullscreen','minimal-ui'].includes(x)), manifest.display || 'no definido');
    const required = [192,512];
    for (const size of required) {
      const found = (manifest.icons||[]).some(icon => String(icon.sizes||'').split(/\s+/).includes(`${size}x${size}`) && (icon.purpose||'any').split(/\s+/).includes('any'));
      let ok = found;
      if (found) {
        const icon = (manifest.icons||[]).find(item=>String(item.sizes||'').split(/\s+/).includes(`${size}x${size}`) && (item.purpose||'any').split(/\s+/).includes('any'));
        const iconResponse = await fetch(new URL(icon.src, link.href), {cache:'no-store'});
        ok = iconResponse.ok;
      }
      add(`Icono PNG ${size}×${size}`, ok);
    }
  } catch (error) {
    add('Manifiesto accesible', false, error.message);
  }
  let registration = null;
  try {
    const appScope = new URL('./', document.baseURI).pathname;
    registration = await navigator.serviceWorker?.getRegistration(appScope);
    const active = Boolean(registration?.active && registration.active.state === 'activated');
    const pendingState = registration?.installing?.state || registration?.waiting?.state || '';
    add('Service worker activo', active, active ? registration.active.state : (registration ? `Registro presente; estado ${pendingState || 'esperando activación'}` : 'No registrado'));
    add('Página controlada por service worker', Boolean(navigator.serviceWorker?.controller), navigator.serviceWorker?.controller ? 'Sí' : 'Recargá la página después de que el service worker se active');
  } catch (error) {
    add('Service worker activo', false, error.message);
  }
  const requiredOk = checks.filter(c=>!['Página controlada por service worker'].includes(c.label)).every(c=>c.ok);
  const promptKnown = Boolean(deferredInstallPrompt || supportsWebInstall());
  pwaInstallDiagnostics = {status: requiredOk ? (promptKnown ? 'Instalación disponible' : 'Requisitos técnicos presentes; Chrome aún no habilitó el diálogo') : 'Hay requisitos pendientes', checks};
  if (panel) {
    panel.innerHTML = `<strong class="pwa-diagnostic-summary ${requiredOk?'is-ok':'is-warning'}">${esc(pwaInstallDiagnostics.status)}</strong><ul>${checks.map(c=>`<li class="${c.ok?'is-ok':'is-warning'}"><span>${c.ok?'✓':'!'}</span><div><strong>${esc(c.label)}</strong>${c.detail?`<small>${esc(c.detail)}</small>`:''}</div></li>`).join('')}</ul>${requiredOk&&!promptKnown?'<p class="form-hint">El diálogo depende de Chrome y de sus criterios de elegibilidad y uso. Probá nuevamente después de usar el sitio y recargarlo.</p>':''}`;
  }
  if (showToast) toast(requiredOk ? (promptKnown ? 'La Ocapp cumple los requisitos técnicos y el navegador ofrece instalación.' : 'Los archivos PWA están correctos; Chrome todavía no habilita el diálogo de instalación.') : 'La comprobación encontró requisitos que debemos corregir.');
  return pwaInstallDiagnostics;
}
async function installLaOcapp() {
  if (isStandaloneApp()) { toast('La Ocapp ya está instalada en este dispositivo.'); return; }
  // Prefer the current Web Install API when the browser exposes it.
  if (supportsWebInstall()) {
    try {
      await navigator.install();
      appInstalled = true;
      updateInstallButton();
      toast('La Ocapp quedó instalada o abierta como aplicación.');
    } catch (error) {
      if (error?.name === 'AbortError') toast('La instalación fue cancelada. Podés intentarlo nuevamente.');
      else { console.error('Web Install API:', error); toast('El navegador no pudo iniciar la instalación. Probá desde su menú.'); }
    }
    return;
  }
  if (deferredInstallPrompt) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') toast('La Ocapp se está instalando.');
      else toast('La instalación fue cancelada.');
    } catch (error) {
      console.error('beforeinstallprompt:', error);
      toast('No se pudo abrir el diálogo de instalación.');
    }
    updateInstallButton();
    return;
  }
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua);
  const android = /Android/i.test(ua);
  const instructions = ios
    ? '<ol><li>Abrí el menú <strong>Compartir</strong> de Safari.</li><li>Elegí <strong>Agregar a pantalla de inicio</strong>.</li><li>Confirmá con <strong>Agregar</strong>.</li></ol>'
    : '<ol><li>Abrí el menú <strong>⋮</strong> de Chrome.</li><li>Elegí <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</li><li>Confirmá la instalación.</li></ol>';
  const platformNote = android ? 'Chrome todavía no ha habilitado el diálogo de instalación completa para esta visita. La comprobación de abajo permite identificar los requisitos técnicos; el navegador decide cuándo ofrece instalar.' : 'La disponibilidad depende del navegador y del sistema operativo.';
  openModal('INSTALAR LA OCAPP', 'La aplicación quedará disponible desde la pantalla de inicio.', `<div class="install-instructions"><div class="install-mark">🪿</div><p>${platformNote}</p>${instructions}<p class="form-hint">Añadir un acceso directo no equivale a instalar una PWA. Para una instalación completa, Chrome debe reconocer el manifiesto y el service worker y habilitar su diálogo nativo.</p></div><div class="modal-actions"><button class="btn primary" data-action="close-modal">ENTENDIDO</button></div>`);
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  updateInstallButton();
  checkPwaReadiness(false);
});
window.addEventListener('appinstalled', () => {
  appInstalled = true;
  deferredInstallPrompt = null;
  updateInstallButton();
  toast('La Ocapp quedó instalada.');
});

initializeCloud();
updateInstallButton();
checkPwaReadiness(false);
