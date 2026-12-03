/* ---------- o que a pesquisa diz sobre som ----------
   O assistente de mix e as seções Treino e Estudo escolhem e explicam com isto. Cada nota diz quão forte
   é a evidência: 'boa' (revisões com muitos estudos), 'media' (alguns estudos bons), 'pouca' (poucos
   estudos, ou resultados que não batem), 'nenhuma' (tradição, sem estudo) e 'som' (como o som funciona:
   acústica, não promessa de efeito). [força, [en, pt, es], fonte em FONTES ou null] */
const NIVEL = {
  boa: ['Strong evidence', 'Evidência forte', 'Evidencia fuerte'],
  media: ['Some evidence', 'Alguma evidência', 'Algo de evidencia'],
  pouca: ['Little evidence', 'Pouca evidência', 'Poca evidencia'],
  nenhuma: ['No evidence (tradition)', 'Sem evidência (tradição)', 'Sin evidencia (tradición)'],
  som: ['How sound works', 'Como o som funciona', 'Cómo funciona el sonido'],
};
const CIENCIA = {
  musicaSono: ['boa', ['Listening to calm music at bedtime improved sleep quality across several studies.', 'Ouvir música calma na hora de dormir melhorou a qualidade do sono em vários estudos.', 'Escuchar música tranquila al acostarse mejoró la calidad del sueño en varios estudios.'], 'musicaSono'],
  musicaEstresse: ['boa', ['Listening to music lowered stress, in the body and in how people felt, in a review of over 100 studies.', 'Ouvir música baixou o estresse, no corpo e na sensação, numa revisão de mais de 100 estudos.', 'Escuchar música bajó el estrés, en el cuerpo y en cómo se sentían, en una revisión de más de 100 estudios.'], 'musicaEstresse'],
  andamento: ['media', ['Slow music tends to slow breathing and heart rate; fast music speeds them up.', 'Música lenta tende a desacelerar a respiração e o coração; música rápida acelera.', 'La música lenta tiende a calmar la respiración y el corazón; la rápida los acelera.'], 'andamento'],
  natureza: ['media', ['Nature sounds were linked to less stress and a better mood in a review of dozens of studies; water sounds did best.', 'Sons da natureza ligaram-se a menos estresse e mais bem-estar numa revisão de dezenas de estudos; os de água foram os melhores.', 'Los sonidos de la naturaleza se asociaron con menos estrés y mejor ánimo en una revisión de decenas de estudios; los de agua fueron los mejores.'], 'natureza'],
  mascara: ['media', ['A steady sound underneath covers talk and noises; speech you can understand is what breaks concentration most.', 'Um som constante por baixo cobre conversas e barulhos; fala que dá para entender é o que mais tira a concentração.', 'Un sonido constante de fondo tapa conversaciones y ruidos; el habla que se entiende es lo que más quita la concentración.'], 'mascara'],
  ruidoSono: ['pouca', ['Continuous noise for sleep: research is weak; it helps most by covering noises from the house and street. Keep it low.', 'Ruído contínuo para dormir: a pesquisa é fraca; ajuda mais cobrindo barulhos da casa e da rua. Deixe baixo.', 'Ruido continuo para dormir: la investigación es débil; ayuda más tapando ruidos de la casa y la calle. Déjalo bajo.'], 'ruidoSono'],
  ruidoFoco: ['media', ['White or pink noise helped attention a little in people with marked focus difficulties; for others it got in the way a little.', 'Ruído branco ou rosa ajudou um pouco a atenção de quem tem muita dificuldade de foco; nos outros, atrapalhou um pouco.', 'El ruido blanco o rosa ayudó un poco a la atención de quien tiene mucha dificultad para concentrarse; a los demás les estorbó un poco.'], 'ruidoTdah'],
  pulso16: ['pouca', ['Music with a 16-per-second pulse helped attention in people who struggle more to focus, in one study.', 'Música com um pulso de 16 por segundo ajudou a atenção de quem tem mais dificuldade de foco, num estudo.', 'Música con un pulso de 16 por segundo ayudó a la atención de quien más le cuesta concentrarse, en un estudio.'], 'pulso16'],
  binaural: ['pouca', ['Binaural beats: studies are few and their results do not agree.', 'Batidas binaurais: os estudos são poucos e os resultados não batem entre si.', 'Pulsos binaurales: los estudios son pocos y sus resultados no coinciden.'], 'binaural'],
  isocronico: ['pouca', ['Pulsing tones: there are hardly any studies; any effect is mild.', 'Tons que pulsam: quase não há estudos; o efeito, se houver, é leve.', 'Tonos que pulsan: casi no hay estudios; el efecto, si lo hay, es leve.'], null],
  gama40: ['pouca', ['40 Hz sound is being studied for memory; results are still early.', 'O som de 40 Hz está sendo estudado para a memória; os resultados ainda são iniciais.', 'El sonido de 40 Hz se estudia para la memoria; los resultados aún son iniciales.'], null],
  solfeggio: ['nenhuma', ['The frequencies (432, 528…) come from traditions, with no studies showing an effect.', 'As frequências (432, 528…) vêm de tradições, sem estudos que mostrem efeito.', 'Las frecuencias (432, 528…) vienen de tradiciones, sin estudios que muestren efecto.'], null],
  agudos: ['som', ['High, hissy sounds grab more attention and annoy more; low sounds feel softer.', 'Sons agudos e chiados chamam mais a atenção e incomodam mais; os graves soam mais macios.', 'Los sonidos agudos y siseantes llaman más la atención y molestan más; los graves suenan más suaves.'], null],
  espaco: ['som', ['The melody lives in the mids: taking a little of them out of the background keeps the music clear.', 'A melodia fica nos médios: tirar um pouco deles do fundo deixa a música clara.', 'La melodía vive en los medios: quitar un poco de ellos al fondo deja la música clara.'], null],
  nivel: ['som', ['Background sounds below the music support it without competing; louder ones pull attention.', 'Sons de fundo abaixo da música acompanham sem competir; mais altos, puxam a atenção.', 'Los sonidos de fondo por debajo de la música acompañan sin competir; más altos, roban la atención.'], null],
  volume: ['som', ['For sleep, low volume is better: just enough to cover noises, and kinder to your ears.', 'Para dormir, volume baixo é melhor: só o bastante para cobrir barulhos, e mais gentil com os ouvidos.', 'Para dormir, mejor volumen bajo: solo lo suficiente para tapar ruidos, y más amable con tus oídos.'], null],
  constante: ['som', ['Steady sounds, without sudden changes, are less likely to grab attention or wake you.', 'Sons constantes, sem mudanças bruscas, chamam menos a atenção e acordam menos.', 'Los sonidos constantes, sin cambios bruscos, llaman menos la atención y despiertan menos.'], null],
  afinado: ['som', ["Tones tuned to the song's key note blend in instead of sounding out of tune.", 'Tons afinados na nota da música se misturam a ela em vez de soar desafinados.', 'Los tonos afinados en la nota de la música se mezclan con ella en vez de sonar desafinados.'], null],
  musicaTreino: ['boa', ['Music during exercise improved mood and performance and made effort feel lighter, in a review of 139 studies.', 'Música durante o exercício melhorou o ânimo e o desempenho e deixou o esforço mais leve, numa revisão de 139 estudos.', 'La música durante el ejercicio mejoró el ánimo y el rendimiento e hizo el esfuerzo más ligero, en una revisión de 139 estudios.'], 'musicaTreino'],
  focoExterno: ['boa', ['Paying attention to the effect of the movement (the bar going up, the foot pushing the floor), not to your body, improved performance across dozens of studies.', 'Prestar atenção no efeito do movimento (a barra subindo, o pé empurrando o chão), e não no corpo, melhorou o desempenho em dezenas de estudos.', 'Prestar atención al efecto del movimiento (la barra subiendo, el pie empujando el suelo), y no al cuerpo, mejoró el rendimiento en decenas de estudios.'], 'focoExterno'],
  musicaPesada: ['pouca', ['In people who like heavy music, listening to it after getting angry did not make them angrier: stress fell as much as in silence, and they felt more active and inspired. One small study.', 'Em quem gosta de música pesada, ouvir essa música depois de ficar com raiva não aumentou a raiva: o estresse caiu tanto quanto no silêncio, e a pessoa se sentiu mais ativa e inspirada. Um estudo pequeno.', 'En quienes disfrutan la música pesada, escucharla después de enojarse no aumentó el enojo: el estrés bajó tanto como en silencio, y se sintieron más activos e inspirados. Un estudio pequeño.'], 'musicaPesada'],
  pausas: ['pouca', ['Planned short breaks improved mood in a study with students; another found more tiredness. Adjust the times to your pace.', 'Pausas curtas marcadas melhoraram o ânimo num estudo com estudantes; outro achou mais cansaço. Ajuste os tempos ao seu ritmo.', 'Las pausas cortas planeadas mejoraron el ánimo en un estudio con estudiantes; otro encontró más cansancio. Ajusta los tiempos a tu ritmo.'], 'pausas'],
};
/* o que todo mix do assistente diz no fim: som ajuda, não garante */
const AVISO_MIX = ["This raises the odds but doesn't guarantee it: everyone reacts differently. If something bothers you, lower or remove that layer.", 'Isso aumenta as chances, mas não garante: cada pessoa reage de um jeito. Se algo incomodar, abaixe ou tire a camada.', 'Esto aumenta las probabilidades, pero no lo garantiza: cada persona reacciona distinto. Si algo te molesta, baja o quita esa capa.'];

/* nomes curtos para o nome do mix ("Chuva e Satie para dormir") */
const NOME_CURTO = {
  'midia/sons/N01.ogg': ['Rain', 'Chuva', 'Lluvia'], 'midia/sons/N06.ogg': ['Tent rain', 'Chuva na barraca', 'Lluvia en la carpa'],
  'midia/sons/N02.ogg': ['Sea', 'Mar', 'Mar'], 'midia/sons/N03.ogg': ['Country night', 'Noite no campo', 'Noche de campo'],
  'midia/sons/N04.ogg': ['Stream', 'Riacho', 'Arroyo'], 'midia/sons/N05.ogg': ['Fireplace', 'Lareira', 'Chimenea'],
  'midia/ruidos/marrom.ogg': ['Brown noise', 'Ruído marrom', 'Ruido marrón'], 'midia/ruidos/rosa.ogg': ['Pink noise', 'Ruído rosa', 'Ruido rosa'],
  'midia/ruidos/branco.ogg': ['White noise', 'Ruído branco', 'Ruido blanco'],
  'midia/musicas/R01.ogg': ['Chopin', 'Chopin', 'Chopin'], 'midia/musicas/R02.ogg': ['Chopin', 'Chopin', 'Chopin'], 'midia/musicas/R03.ogg': ['Chopin', 'Chopin', 'Chopin'],
  'midia/musicas/R04.ogg': ['Chopin', 'Chopin', 'Chopin'], 'midia/musicas/R05.ogg': ['Chopin', 'Chopin', 'Chopin'], 'midia/musicas/R06.ogg': ['Chopin', 'Chopin', 'Chopin'],
  'midia/musicas/R07.ogg': ['Bach', 'Bach', 'Bach'], 'midia/musicas/R08.ogg': ['Satie', 'Satie', 'Satie'],
  'midia/musicas/M03.ogg': ['strings', 'cordas', 'cuerdas'], 'midia/musicas/M04.ogg': ['harp', 'harpa', 'arpa'], 'midia/musicas/M07.ogg': ['Celtic flute', 'flauta celta', 'flauta celta'],
  'midia/musicas/M08.ogg': ['choir', 'coral', 'coro'], 'midia/musicas/M10.ogg': ['guitar', 'violão', 'guitarra'], 'midia/musicas/M11.ogg': ['morning', 'manhã', 'mañana'],
  'midia/musicas/T01.ogg': ['electronic', 'eletrônica', 'electrónica'], 'midia/musicas/T03.ogg': ['acid rave', 'rave ácida', 'rave ácida'], 'midia/musicas/T04.ogg': ['industrial rave', 'rave industrial', 'rave industrial'], 'midia/musicas/T05.ogg': ['metal + electronic', 'metal + eletrônica', 'metal + electrónica'], 'midia/musicas/E01.ogg': ['lo-fi', 'lo-fi', 'lo-fi'],
};
const OBJ_PARA = {
  relaxar: ['to relax', 'para relaxar', 'para relajarte'], focar: ['to focus', 'para focar', 'para concentrarte'], acalmar: ['to soothe', 'para acalmar', 'para calmarte'],
  dormir: ['to sleep', 'para dormir', 'para dormir'], treino: ['to train', 'para treinar', 'para entrenar'], estudo: ['to study', 'para estudar', 'para estudiar'],
};
const NOTAS_MUSICAIS = { C: ['C', 'Dó', 'Do'], 'C#': ['D♭', 'Ré bemol', 'Re bemol'], D: ['D', 'Ré', 'Re'], Eb: ['E♭', 'Mi bemol', 'Mi bemol'], E: ['E', 'Mi', 'Mi'], F: ['F', 'Fá', 'Fa'], 'F#': ['F♯', 'Fá sustenido', 'Fa sostenido'], G: ['G', 'Sol', 'Sol'], Ab: ['A♭', 'Lá bemol', 'La bemol'], A: ['A', 'Lá', 'La'], Bb: ['B♭', 'Si bemol', 'Si bemol'], B: ['B', 'Si', 'Si'] };

/* as seções Treino e Estudo: os sons de cada uma, em grupos que dizem para que servem */
const TREINO_SONS = [
  ['treino_g_energia', ['midia/musicas/T03.ogg', 'midia/musicas/T04.ogg', 'midia/musicas/T05.ogg', 'midia/musicas/T01.ogg', 'midia/musicas/M11.ogg']],
  ['treino_g_foco', ['midia/nootropicos/beta18.ogg', 'midia/nootropicos/ruido16.ogg', 'midia/binaural/beta.ogg']],
  ['treino_g_abafar', ['midia/ruidos/marrom.ogg', 'midia/ruidos/rosa.ogg']],
];
const ESTUDO_SONS = [
  ['estudo_g_constantes', ['midia/sons/N06.ogg', 'midia/sons/N04.ogg', 'midia/ruidos/rosa.ogg', 'midia/ruidos/marrom.ogg']],
  ['estudo_g_distrai', ['midia/nootropicos/ruido16.ogg', 'midia/nootropicos/smr14.ogg']],
  ['estudo_g_musica', ['midia/musicas/E01.ogg', 'midia/musicas/R07.ogg', 'midia/musicas/M10.ogg', 'midia/musicas/M04.ogg']],
  ['estudo_g_silencio', ['silencio']],
];
