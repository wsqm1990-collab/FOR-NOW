/* ---------- para que serve e por que funciona ----------
   Para cada som, música, ruído e técnica de respiração: para que serve, por que funciona (em
   palavras simples, sem prometer nada) e as notas da pesquisa (CIENCIA), cada uma com a força da
   prova e a fonte. O que é só física do som está marcado como tal (nível "som"). */

/* a mesma explicação para os sons de um mesmo tipo (o nome de cada um diz o resto) */
const SOBRE_TIPO = {
  binaural: {
    porque: ['Each ear gets a slightly different tone and the brain hears a slow beat between them. The idea is that the brain follows that rhythm; studies have not confirmed it well. It only works with headphones.',
      'Cada ouvido recebe um tom um pouco diferente e o cérebro ouve uma batida lenta entre eles. A ideia é o cérebro acompanhar esse ritmo; os estudos ainda não confirmaram bem isso. Só funciona com fones.',
      'Cada oído recibe un tono un poco distinto y el cerebro oye un latido lento entre ellos. La idea es que el cerebro siga ese ritmo; los estudios aún no lo confirman bien. Solo funciona con auriculares.'],
    notas: ['binaural'],
  },
  nootropico: {
    porque: ['A tone or a noise that pulses at a set rhythm, so it works on the speaker too. The idea is the same as binaural beats: the brain following the rhythm. There are almost no studies with sound alone.',
      'Um tom ou um ruído que pulsa num ritmo fixo, por isso funciona até no alto-falante. A ideia é a mesma dos binaurais: o cérebro acompanhar o ritmo. Quase não há estudos só com o som.',
      'Un tono o un ruido que late a un ritmo fijo, así que funciona también en el altavoz. La idea es la misma que la de los binaurales: que el cerebro siga el ritmo. Casi no hay estudios solo con sonido.'],
    notas: ['isocronico'],
  },
  frequencia: {
    serve: ['A soft, steady tone, for those who like it.', 'Um tom suave e contínuo, para quem gosta.', 'Un tono suave y continuo, para quien le guste.'],
    porque: ['These frequencies come from traditions; no study shows a special effect from them. What can help is simply a steady, soft sound that does not call attention.',
      'Essas frequências vêm de tradições; nenhum estudo mostra um efeito especial delas. O que pode ajudar é só ser um som contínuo e suave, que não chama atenção.',
      'Estas frecuencias vienen de tradiciones; ningún estudio muestra un efecto especial de ellas. Lo que puede ayudar es solo que es un sonido continuo y suave, que no llama la atención.'],
    notas: ['solfeggio', 'constante'],
  },
};

const SOBRE = {
  /* natureza */
  'midia/sons/N01.ogg': {
    serve: ['Fall asleep or rest while covering noise from the street and the house.', 'Pegar no sono ou descansar cobrindo barulhos da rua e da casa.', 'Dormirse o descansar tapando ruidos de la calle y de la casa.'],
    porque: ['Rain is a steady, soft hiss with no sudden peaks: it covers sudden noises and gives the mind nothing to chase. Sounds of nature are linked to less stress.',
      'A chuva é um chiado constante e macio, sem picos: cobre barulhos súbitos e não dá à mente nada para seguir. Sons da natureza ligam-se a menos estresse.',
      'La lluvia es un siseo constante y suave, sin picos: tapa ruidos súbitos y no le da a la mente nada que seguir. Los sonidos de la naturaleza se asocian con menos estrés.'],
    notas: ['natureza', 'mascara', 'constante'],
  },
  'midia/sons/N06.ogg': {
    serve: ['Slow down at night, with rain heard from a covered porch.', 'Desacelerar à noite, com a chuva ouvida de uma varanda coberta.', 'Bajar el ritmo de noche, con la lluvia oída desde un porche techado.'],
    porque: ['Heard from under a roof, rain is steady and deeper, without the hiss: low sounds feel softer than high ones, and the steady sound covers other noises.',
      'Ouvida debaixo de um teto, a chuva é constante e mais grave, sem o chiado: sons graves soam mais macios que os agudos, e o som contínuo cobre outros barulhos.',
      'Oída bajo techo, la lluvia es constante y más grave, sin el siseo: los sonidos graves se sienten más suaves que los agudos, y el sonido continuo tapa otros ruidos.'],
    notas: ['natureza', 'agudos', 'mascara'],
  },
  'midia/sons/N02.ogg': {
    serve: ['Slow your breathing down and relax.', 'Desacelerar a respiração e relaxar.', 'Bajar el ritmo de la respiración y relajarte.'],
    porque: ['Small waves come and go at a slow pace, close to a calm breath, so it is easy to breathe along with them. In studies, water sounds were the ones most linked to well-being.',
      'As ondas pequenas vêm e vão num ritmo lento, perto de uma respiração calma, e fica fácil respirar junto com elas. Nos estudos, sons de água foram os mais ligados a bem-estar.',
      'Las olas pequeñas van y vienen a un ritmo lento, cercano a una respiración tranquila, y es fácil respirar con ellas. En los estudios, los sonidos de agua fueron los más asociados al bienestar.'],
    notas: ['natureza', 'constante'],
  },
  'midia/sons/N03.ogg': {
    serve: ['Sleep with the soft sound of a forest at nightfall.', 'Dormir com o som suave de uma floresta ao anoitecer.', 'Dormir con el sonido suave de un bosque al anochecer.'],
    porque: ['Night insects sing in a regular, predictable pattern that the brain stops noticing after a few minutes. Keep it low: their song is high-pitched, and high sounds call more attention.',
      'Os insetos da noite cantam num padrão regular e previsível, que o cérebro deixa de notar depois de alguns minutos. Deixe baixo: o canto deles é agudo, e sons agudos chamam mais atenção.',
      'Los insectos de la noche cantan en un patrón regular y predecible que el cerebro deja de notar tras unos minutos. Déjalo bajo: su canto es agudo, y los sonidos agudos llaman más la atención.'],
    notas: ['natureza', 'constante', 'agudos'],
  },
  'midia/sons/N04.ogg': {
    serve: ['Relax while awake, read or work calmly.', 'Relaxar acordado, ler ou trabalhar com calma.', 'Relajarte despierto, leer o trabajar con calma.'],
    porque: ['Running water is a continuous sound that covers talk and noise. In studies, water sounds were the most linked to well-being, and birdsong to less stress.',
      'Água correndo é um som contínuo que cobre conversas e barulhos. Nos estudos, sons de água foram os mais ligados a bem-estar, e o canto de pássaros a menos estresse.',
      'El agua que corre es un sonido continuo que tapa conversaciones y ruidos. En los estudios, los sonidos de agua fueron los más asociados al bienestar, y el canto de pájaros a menos estrés.'],
    notas: ['natureza', 'mascara'],
  },
  'midia/sons/N05.ogg': {
    serve: ['A cozy background to relax or fall asleep.', 'Um fundo aconchegante para relaxar ou pegar no sono.', 'Un fondo acogedor para relajarte o dormirte.'],
    porque: ['The low roar of the fire is soft, and the crackles are light and irregular, with no beat to follow. Low sounds feel softer than high ones.',
      'O ronco grave do fogo é macio, e os estalos são leves e irregulares, sem um ritmo para acompanhar. Sons graves soam mais macios que os agudos.',
      'El rumor grave del fuego es suave, y los chasquidos son leves e irregulares, sin un ritmo que seguir. Los sonidos graves se sienten más suaves que los agudos.'],
    notas: ['agudos', 'constante'],
  },
  /* ruídos */
  'midia/ruidos/marrom.ogg': {
    serve: ['Cover low noises (traffic, neighbors, a fan) and sleep.', 'Cobrir barulhos graves (trânsito, vizinhos, ventilador) e dormir.', 'Tapar ruidos graves (tráfico, vecinos, ventilador) y dormir.'],
    porque: ['Brown noise has more lows than highs, so it sounds like a soft rumble. A steady sound underneath makes outside noises stand out less.',
      'O ruído marrom tem mais graves que agudos, por isso soa como um ronco macio. Um som constante por baixo faz os barulhos de fora se destacarem menos.',
      'El ruido marrón tiene más graves que agudos, por eso suena como un rumor suave. Un sonido constante de fondo hace que los ruidos de fuera destaquen menos.'],
    notas: ['mascara', 'ruidoSono', 'agudos'],
  },
  'midia/ruidos/rosa.ogg': {
    serve: ['Cover talk and noise without a sharp hiss; to sleep or focus.', 'Cobrir conversas e barulhos sem chiado forte; para dormir ou focar.', 'Tapar conversaciones y ruidos sin un siseo fuerte; para dormir o concentrarte.'],
    porque: ['Pink noise has the same energy in each octave, so it sounds balanced, like steady rain. It covers speech better than brown noise and hisses less than white.',
      'O ruído rosa tem a mesma energia em cada oitava, por isso soa equilibrado, como chuva constante. Cobre a fala melhor que o marrom e chia menos que o branco.',
      'El ruido rosa tiene la misma energía en cada octava, por eso suena equilibrado, como lluvia constante. Tapa la voz mejor que el marrón y sisea menos que el blanco.'],
    notas: ['mascara', 'ruidoSono', 'ruidoFoco'],
  },
  'midia/ruidos/branco.ogg': {
    serve: ['Cover talk and high noises; focus when the place is distracting.', 'Cobrir conversas e barulhos agudos; focar quando o lugar distrai.', 'Tapar conversaciones y ruidos agudos; concentrarte cuando el lugar distrae.'],
    porque: ['White noise has the same energy at every frequency, so it hisses more. It covers speech well but can get tiring: keep it low.',
      'O ruído branco tem a mesma energia em todas as frequências, por isso chia mais. Cobre bem a fala, mas pode cansar: deixe baixo.',
      'El ruido blanco tiene la misma energía en todas las frecuencias, por eso sisea más. Tapa bien la voz, pero puede cansar: déjalo bajo.'],
    notas: ['mascara', 'ruidoFoco', 'agudos'],
  },
  /* binaurais (o "por que" vem do tipo) */
  'midia/binaural/delta.ogg': { serve: ['Get very still before sleep (with headphones).', 'Ficar bem quieto antes de dormir (com fones).', 'Quedarte muy quieto antes de dormir (con auriculares).'] },
  'midia/binaural/teta.ogg': { serve: ['Relax deeply or meditate (with headphones).', 'Relaxar fundo ou meditar (com fones).', 'Relajarte a fondo o meditar (con auriculares).'] },
  'midia/binaural/schumann.ogg': { serve: ['Slow down and meditate (with headphones).', 'Desacelerar e meditar (com fones).', 'Bajar el ritmo y meditar (con auriculares).'] },
  'midia/binaural/alfa.ogg': { serve: ['Stay calm and awake (with headphones).', 'Ficar calmo e acordado (com fones).', 'Estar tranquilo y despierto (con auriculares).'] },
  'midia/binaural/beta.ogg': { serve: ['Stay alert to study or work (with headphones).', 'Ficar alerta para estudar ou trabalhar (com fones).', 'Estar alerta para estudiar o trabajar (con auriculares).'] },
  'midia/binaural/gama.ogg': { serve: ['Concentration and memory, still being studied (with headphones).', 'Concentração e memória, ainda em estudo (com fones).', 'Concentración y memoria, aún en estudio (con auriculares).'], notas: ['binaural', 'gama40'] },
  /* nootrópicos (pulsos; o "por que" vem do tipo) */
  'midia/nootropicos/alfa10.ogg': { serve: ['Relax while awake, even without headphones.', 'Relaxar acordado, mesmo sem fones.', 'Relajarte despierto, incluso sin auriculares.'] },
  'midia/nootropicos/smr14.ogg': { serve: ['Calm focus, like reading or studying.', 'Foco calmo, como ler ou estudar.', 'Concentración tranquila, como leer o estudiar.'] },
  'midia/nootropicos/beta18.ogg': { serve: ['Active focus, for tasks that need energy.', 'Foco ativo, para tarefas que pedem energia.', 'Concentración activa, para tareas que piden energía.'] },
  'midia/nootropicos/gama40.ogg': { serve: ['Concentration and memory, still being studied.', 'Concentração e memória, ainda em estudo.', 'Concentración y memoria, aún en estudio.'], notas: ['isocronico', 'gama40'] },
  'midia/nootropicos/ruido16.ogg': {
    serve: ['Stay on boring tasks when your mind keeps drifting.', 'Ficar em tarefas chatas quando a cabeça foge.', 'Seguir con tareas aburridas cuando la mente se escapa.'],
    porque: ['Pink noise rising and falling 16 times a second, close to the music of a study where a 16 Hz pulse helped the attention of people who struggle more to focus.',
      'Ruído rosa que sobe e desce 16 vezes por segundo, parecido com a música de um estudo em que um pulso de 16 Hz ajudou a atenção de quem tem mais dificuldade de foco.',
      'Ruido rosa que sube y baja 16 veces por segundo, parecido a la música de un estudio en el que un pulso de 16 Hz ayudó a la atención de quien tiene más dificultad para concentrarse.'],
    notas: ['pulso16', 'ruidoFoco'],
  },
};

/* as músicas: o "por que" depende do jeito de cada uma */
const PQ_MUSICA_SONO = ['Slow, soft piano with no words. Slow music tends to slow breathing and the heart, and calm music at bedtime improved sleep in several studies.',
  'Piano lento e suave, sem letra. Música lenta tende a desacelerar a respiração e o coração, e música calma na hora de dormir melhorou o sono em vários estudos.',
  'Piano lento y suave, sin letra. La música lenta tiende a bajar el ritmo de la respiración y del corazón, y la música tranquila al dormir mejoró el sueño en varios estudios.'];
const PQ_MUSICA_CALMA = ['Slow, steady music with no words to follow. Listening to music lowered stress, in the body and in how people felt, across more than 100 studies.',
  'Música lenta e estável, sem letra para acompanhar. Ouvir música baixou o estresse, no corpo e na sensação, em mais de 100 estudos.',
  'Música lenta y estable, sin letra que seguir. Escuchar música bajó el estrés, en el cuerpo y en la sensación, en más de 100 estudios.'];
const PQ_JAZZ = ['Slow jazz with no drums and no words: warm, low sounds at an even volume, with nothing sudden. Listening to music lowered stress, in the body and in how people felt, across more than 100 studies.',
  'Jazz lento, sem bateria e sem letra: sons quentes e graves, num volume constante, sem nada brusco. Ouvir música baixou o estresse, no corpo e na sensação, em mais de 100 estudos.',
  'Jazz lento, sin batería y sin letra: sonidos cálidos y graves, a un volumen constante, sin nada brusco. Escuchar música bajó el estrés, en el cuerpo y en la sensación, en más de 100 estudios.'];
const PQ_MUSICA_TREINO = ['A fast, steady beat you can move to. Music during exercise improved mood and performance and made the effort feel lighter, across 139 studies; fast music had the biggest effect.',
  'Batida rápida e regular, que dá para acompanhar com o movimento. Música no exercício melhorou o ânimo e o desempenho e deixou o esforço mais leve, em 139 estudos; música rápida teve o maior efeito.',
  'Ritmo rápido y regular, que se puede seguir con el movimiento. La música durante el ejercicio mejoró el ánimo y el rendimiento e hizo el esfuerzo más ligero, en 139 estudios; la música rápida tuvo el mayor efecto.'];
const SERVE_SONO = ['Slow down and fall asleep.', 'Desacelerar e pegar no sono.', 'Bajar el ritmo y dormirte.'];
const SERVE_RELAXAR = ['Relax and slow down.', 'Relaxar e desacelerar.', 'Relajarte y bajar el ritmo.'];
const SERVE_ACALMAR = ['Soothe a racing mind.', 'Aquietar a cabeça acelerada.', 'Aquietar la mente acelerada.'];
const SERVE_FOCAR = ['A calm background to focus.', 'Um fundo calmo para focar.', 'Un fondo tranquilo para concentrarte.'];
Object.assign(SOBRE, {
  'midia/musicas/R01.ogg': { serve: SERVE_RELAXAR, porque: PQ_MUSICA_SONO, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/R02.ogg': { serve: SERVE_ACALMAR, porque: PQ_MUSICA_SONO, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/R03.ogg': { serve: SERVE_SONO, porque: PQ_MUSICA_SONO, notas: ['musicaSono', 'andamento'] },
  'midia/musicas/R04.ogg': { serve: SERVE_RELAXAR, porque: PQ_MUSICA_SONO, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/R05.ogg': { serve: SERVE_ACALMAR, porque: PQ_MUSICA_SONO, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/R06.ogg': { serve: SERVE_SONO, porque: PQ_MUSICA_SONO, notas: ['musicaSono', 'andamento'] },
  'midia/musicas/R07.ogg': {
    serve: SERVE_FOCAR,
    porque: ['Clear, orderly piano at a steady pace, with no words and no surprises. Music without lyrics gets in the way of reading much less than music with lyrics.',
      'Piano claro e ordenado, em ritmo constante, sem letra e sem surpresas. Música sem letra atrapalha muito menos a leitura que música com letra.',
      'Piano claro y ordenado, a ritmo constante, sin letra y sin sorpresas. La música sin letra estorba mucho menos la lectura que la música con letra.'],
    notas: ['musicaLeitura', 'constante'],
  },
  'midia/musicas/R08.ogg': { serve: SERVE_SONO, porque: PQ_MUSICA_SONO, notas: ['musicaSono', 'andamento'] },
  'midia/musicas/M03.ogg': { serve: SERVE_ACALMAR, porque: PQ_MUSICA_CALMA, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/M04.ogg': { serve: SERVE_RELAXAR, porque: PQ_MUSICA_CALMA, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/M07.ogg': { serve: SERVE_RELAXAR, porque: PQ_MUSICA_CALMA, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/M08.ogg': {
    serve: SERVE_SONO,
    porque: ['Long, soft voices with no words to understand, flowing slowly. Words you can understand are what pulls attention most; here there are none.',
      'Vozes longas e suaves, sem palavras para entender, fluindo devagar. Palavras que dá para entender são o que mais puxa a atenção; aqui não há nenhuma.',
      'Voces largas y suaves, sin palabras que entender, fluyendo despacio. Las palabras que se entienden son lo que más atrae la atención; aquí no hay ninguna.'],
    notas: ['musicaSono', 'mascara'],
  },
  'midia/musicas/M12.ogg': {
    serve: SERVE_RELAXAR,
    porque: ['One soft voice singing without words over slow, warm sounds and a gentle pulse, about as slow as a resting heart. With no words to follow, the voice soothes without pulling your attention.',
      'Uma voz suave cantando sem palavras, sobre sons lentos e quentes e um pulso leve, mais ou menos no ritmo de um coração em repouso. Sem palavras para seguir, a voz acalma sem puxar a atenção.',
      'Una voz suave cantando sin palabras, sobre sonidos lentos y cálidos y un pulso leve, más o menos al ritmo de un corazón en reposo. Sin palabras que seguir, la voz calma sin atraer la atención.'],
    notas: ['musicaEstresse', 'andamento'],
  },
  'midia/musicas/M13.ogg': {
    serve: SERVE_SONO,
    porque: ['Many soft voices in layers, with no words, rising and falling slowly. Words you can understand are what pulls attention most; here there are none.',
      'Muitas vozes suaves em camadas, sem palavras, subindo e descendo devagar. Palavras que dá para entender são o que mais puxa a atenção; aqui não há nenhuma.',
      'Muchas voces suaves en capas, sin palabras, subiendo y bajando despacio. Las palabras que se entienden son lo que más atrae la atención; aquí no hay ninguna.'],
    notas: ['musicaSono', 'mascara'],
  },
  'midia/musicas/M10.ogg': { serve: SERVE_FOCAR, porque: PQ_MUSICA_CALMA, notas: ['musicaLeitura', 'musicaEstresse'] },
  'midia/musicas/M14.ogg': { serve: SERVE_RELAXAR, porque: PQ_JAZZ, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/M15.ogg': { serve: SERVE_SONO, porque: PQ_MUSICA_SONO, notas: ['musicaSono', 'andamento'] },
  'midia/musicas/M16.ogg': { serve: SERVE_RELAXAR, porque: PQ_JAZZ, notas: ['musicaEstresse', 'andamento'] },
  'midia/musicas/M11.ogg': {
    serve: ['Wake up gently or get going with a light mood.', 'Acordar com calma ou seguir em frente com leveza.', 'Despertar con calma o seguir adelante con ligereza.'],
    porque: ['Light, clear music at a medium pace: enough to lift the mood without rushing. Listening to music lowered stress across more than 100 studies.',
      'Música leve e clara, em ritmo médio: o bastante para animar sem acelerar. Ouvir música baixou o estresse em mais de 100 estudos.',
      'Música ligera y clara, a ritmo medio: lo justo para animar sin acelerar. Escuchar música bajó el estrés en más de 100 estudios.'],
    notas: ['musicaEstresse', 'andamento'],
  },
  'midia/musicas/T01.ogg': { serve: ['Train with rhythm and energy.', 'Treinar com ritmo e energia.', 'Entrenar con ritmo y energía.'], porque: PQ_MUSICA_TREINO, notas: ['musicaTreino'] },
  'midia/musicas/T03.ogg': { serve: ['Cardio and heavy sets with a hard, steady beat.', 'Cardio e séries pesadas com batida firme e rápida.', 'Cardio y series pesadas con un ritmo firme y rápido.'], porque: PQ_MUSICA_TREINO, notas: ['musicaTreino'] },
  'midia/musicas/T04.ogg': { serve: ['Intense training with a hammering beat.', 'Treino intenso com batida martelando.', 'Entrenamiento intenso con un ritmo que martillea.'], porque: PQ_MUSICA_TREINO, notas: ['musicaTreino'] },
  'midia/musicas/T05.ogg': {
    serve: ['Lift heavy and let off steam.', 'Levantar peso e descarregar a raiva.', 'Levantar peso y descargar la rabia.'],
    porque: ['Heavy guitars over a steady electronic beat. Music during exercise made the effort feel lighter across 139 studies, and in people who like heavy music it did not increase anger.',
      'Guitarras pesadas sobre batida eletrônica constante. Música no exercício deixou o esforço mais leve em 139 estudos, e em quem gosta de música pesada ela não aumentou a raiva.',
      'Guitarras pesadas sobre un ritmo electrónico constante. La música durante el ejercicio hizo el esfuerzo más ligero en 139 estudios, y en quien disfruta la música pesada no aumentó la rabia.'],
    notas: ['musicaTreino', 'musicaPesada'],
  },
  'midia/musicas/E01.ogg': {
    serve: ['Study and read with a background that hardly calls attention.', 'Estudar e ler com um fundo que quase não chama atenção.', 'Estudiar y leer con un fondo que casi no llama la atención.'],
    porque: ['A slow, steady beat with no lyrics. Music with lyrics gets in the way of reading more than instrumental music; for the hardest reading, silence is still the best.',
      'Batida lenta e constante, sem letra. Música com letra atrapalha mais a leitura que a instrumental; para a leitura mais difícil, o silêncio ainda é o melhor.',
      'Ritmo lento y constante, sin letra. La música con letra estorba más la lectura que la instrumental; para la lectura más difícil, el silencio sigue siendo lo mejor.'],
    notas: ['musicaLeitura', 'constante'],
  },
});

/* para que serve e por que funciona cada respiração */
const SOBRE_RESP = {
  quadrada: {
    serve: ['Sort out a racing mind and bring the agitation down.', 'Organizar a cabeça acelerada e baixar a agitação.', 'Ordenar la mente acelerada y bajar la agitación.'],
    porque: ['Equal times give a rhythm that is easy to follow and keep the breath slow, about 4 breaths a minute. In one study it improved mood, less than the double sigh; in another, 6 breaths a minute did more for the heart.',
      'Tempos iguais dão um ritmo fácil de seguir e deixam a respiração lenta, umas 4 por minuto. Num estudo, melhorou o humor, menos que o suspiro duplo; noutro, 6 respirações por minuto fizeram mais pelo coração.',
      'Tiempos iguales dan un ritmo fácil de seguir y mantienen la respiración lenta, unas 4 por minuto. En un estudio mejoró el ánimo, menos que el suspiro doble; en otro, 6 respiraciones por minuto hicieron más por el corazón.'],
    notas: ['respQuadrada'],
  },
  r478: {
    serve: ['Slow down before sleep.', 'Desacelerar antes de dormir.', 'Bajar el ritmo antes de dormir.'],
    porque: ['The long breath out (8 s) and the held breath (7 s) make breathing very slow, about 3 a minute, which pulls the body toward rest. The studies are still small.',
      'A saída longa (8 s) e o ar parado (7 s) deixam a respiração bem lenta, umas 3 por minuto, o que puxa o corpo para o descanso. Os estudos ainda são pequenos.',
      'La salida larga (8 s) y el aire retenido (7 s) hacen la respiración muy lenta, unas 3 por minuto, lo que lleva al cuerpo hacia el descanso. Los estudios todavía son pequeños.'],
    notas: ['resp478'],
  },
  coerente: {
    serve: ['Settle without getting sleepy; bring heart and breath into step.', 'Acalmar sem dar sono; pôr coração e respiração no mesmo passo.', 'Serenarte sin dar sueño; poner corazón y respiración al mismo paso.'],
    porque: ['5 s in and 5 s out make 6 breaths a minute. At this pace the heartbeat speeds up and slows down with each breath, a healthy sign; training at this pace, guided by the heartbeat, lowered stress and anxiety in a review of 24 studies.',
      '5 s entrando e 5 s saindo dão 6 respirações por minuto. Nesse ritmo os batimentos aceleram e desaceleram a cada respiração, um sinal saudável; treinar nesse ritmo, guiado pelos batimentos, baixou estresse e ansiedade numa revisão de 24 estudos.',
      '5 s entrando y 5 s saliendo dan 6 respiraciones por minuto. A ese ritmo el corazón acelera y desacelera con cada respiración, una señal sana; entrenar a ese ritmo, guiado por el latido, bajó el estrés y la ansiedad en una revisión de 24 estudios.'],
    notas: ['resp6'],
  },
  longa: {
    serve: ['Bring anxiety down quickly, anywhere.', 'Baixar a ansiedade rápido, em qualquer lugar.', 'Bajar la ansiedad rápido, en cualquier lugar.'],
    porque: ['While air goes out, the heart slows a little; a breath out longer than the breath in makes the most of that. 4 in and 6 out is also 6 breaths a minute.',
      'Enquanto o ar sai, o coração desacelera um pouco; soltar mais devagar do que puxa aproveita isso. 4 entrando e 6 saindo também dá 6 respirações por minuto.',
      'Mientras el aire sale, el corazón se frena un poco; soltar más despacio de lo que tomas aprovecha eso. 4 entrando y 6 saliendo también dan 6 respiraciones por minuto.'],
    notas: ['respLonga'],
  },
  suspiro: {
    serve: ['Ease stress in a few minutes.', 'Aliviar o estresse em poucos minutos.', 'Aliviar el estrés en pocos minutos.'],
    porque: ['The second breath in opens the lungs a little more, and the long breath out lets out more air. In a one-month study, 5 minutes a day improved mood and slowed resting breathing more than meditation.',
      'A segunda puxada abre um pouco mais o pulmão, e a saída longa solta mais ar. Num estudo de um mês, 5 minutos por dia melhoraram o humor e deixaram a respiração em repouso mais lenta, mais que a meditação.',
      'La segunda toma de aire abre un poco más los pulmones, y la salida larga suelta más aire. En un estudio de un mes, 5 minutos al día mejoraron el ánimo y hicieron más lenta la respiración en reposo, más que la meditación.'],
    notas: ['respSuspiro'],
  },
  livre: {
    serve: ['Breathe at a pace that is comfortable for you.', 'Respirar num ritmo confortável para você.', 'Respirar a un ritmo cómodo para ti.'],
    porque: ['What calms most, in the studies, is breathing slowly and letting the air out more slowly than it comes in. Adjust the times until it feels comfortable.',
      'O que mais acalma, nos estudos, é respirar devagar e soltar o ar mais devagar do que puxa. Ajuste os tempos até ficar confortável.',
      'Lo que más calma, en los estudios, es respirar despacio y soltar el aire más despacio de lo que entra. Ajusta los tiempos hasta que sea cómodo.'],
    notas: ['resp6'],
  },
};

/* para que serve e por que funciona um som: o dele, ou o do tipo dele */
function sobreDe(v) {
  const s = SOBRE[v] || {};
  const f = FUNDOS.find(x => x.v === v);
  const tipo = SOBRE_TIPO[f && f.c] || {};
  return { serve: s.serve || tipo.serve || null, porque: s.porque || tipo.porque || null, notas: s.notas || tipo.notas || [] };
}
