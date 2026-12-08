/* ---------- prática diária: as práticas ----------
   Cada prática diz para que serve, por que funciona, os limites e a força da evidência (notas em CIENCIA).
   Tipos: 'guiada' (voz e frases com tempo, como as técnicas), 'relaxar' (guiada em 4 etapas), 'ie' (provocar
   sensações do pânico), 'escada' (lugares evitados), 'adiar' (hora da preocupação), 'escrita' (campos para
   escrever), 'perdao' (5 passos, um por dia), 'link' (outra parte do app). Passos: [segundos, en, pt, es, quando?]
   onde quando = 'fe' (tem religião), 'esp' (espiritualidade do seu jeito), 'sem' (sem fé) ou 'crer' (fe ou esp). */

const ATT_SONS = [
  ['midia/sons/N01.ogg', ['the rain', 'na chuva', 'la lluvia'], ['Rain.', 'Chuva.', 'Lluvia.']],
  ['midia/sons/N04.ogg', ['the stream', 'no riacho', 'el arroyo'], ['Stream.', 'Riacho.', 'Arroyo.']],
  ['midia/sons/N05.ogg', ['the fire', 'no fogo', 'el fuego'], ['Fire.', 'Fogo.', 'Fuego.']],
  ['midia/sons/N03.ogg', ['the night sounds', 'nos sons da noite', 'los sonidos de la noche'], ['Night.', 'Noite.', 'Noche.']],
  ['midia/sons/N02.ogg', ['the waves', 'nas ondas', 'las olas'], ['Waves.', 'Ondas.', 'Olas.']],
];
/* o treino da atenção: atenção seletiva em cada som, troca rápida e atenção dividida (Wells, 1990) */
function passosATT() {
  const p = [
    [10, 'This is attention training. It trains you to move your attention where you choose, even with thoughts around.', 'Este é o treino da atenção. Ele treina você a levar a atenção para onde escolher, mesmo com pensamentos em volta.', 'Este es el entrenamiento atencional. Te entrena a llevar la atención adonde elijas, aun con pensamientos alrededor.'],
    [8, 'Keep your eyes open, resting on one spot.', 'Deixe os olhos abertos, apoiados num ponto.', 'Deja los ojos abiertos, apoyados en un punto.'],
    [12, "If thoughts or feelings come, that's fine. Let them be there, like noise in the background.", 'Se vierem pensamentos ou sensações, tudo bem. Deixe que fiquem ali, como um barulho de fundo.', 'Si vienen pensamientos o sensaciones, está bien. Déjalos ahí, como un ruido de fondo.'],
    [8, "You'll hear several sounds at the same time.", 'Você vai ouvir vários sons ao mesmo tempo.', 'Vas a oír varios sonidos a la vez.'],
  ];
  for (const [, nome] of ATT_SONS) {
    p.push([5, `Focus on ${nome[0]}.`, `Concentre-se ${nome[1]}.`, `Concéntrate en ${nome[2]}.`]);
    p.push([22, 'Give it all your attention. If your mind wanders, come back to it.', 'Dê toda a sua atenção a esse som. Se a mente se distrair, volte para ele.', 'Dale toda tu atención a ese sonido. Si la mente se distrae, vuelve a él.']);
    p.push([32, '', '', '']);
  }
  p.push([10, "Now you'll switch faster. Go to each sound as I name it.", 'Agora você vai trocar mais rápido. Vá para cada som quando eu disser o nome.', 'Ahora vas a cambiar más rápido. Ve a cada sonido cuando lo nombre.']);
  const ordem = [0, 2, 4, 1, 3, 2, 0, 4, 3, 1, 4, 0, 2, 3, 1];
  for (const i of ordem) p.push([5, ...ATT_SONS[i][2]]);
  p.push([8, 'Keep switching between the sounds on your own.', 'Continue trocando entre os sons por conta própria.', 'Sigue cambiando entre los sonidos por tu cuenta.']);
  p.push([50, '', '', '']);
  p.push([10, 'Now open your attention to all the sounds at once.', 'Agora abra a atenção para todos os sons ao mesmo tempo.', 'Ahora abre tu atención a todos los sonidos a la vez.']);
  p.push([8, 'Hear them all together, as wide as you can.', 'Ouça todos juntos, o mais amplo que puder.', 'Escúchalos todos juntos, tan amplio como puedas.']);
  p.push([60, '', '', '']);
  p.push([8, 'Count how many sounds you can hear at once.', 'Conte quantos sons você consegue ouvir ao mesmo tempo.', 'Cuenta cuántos sonidos puedes oír a la vez.']);
  p.push([30, '', '', '']);
  p.push([12, 'That is the end of the training. You chose where your attention went, even with thoughts around.', 'Fim do treino. Você escolheu para onde a atenção ia, mesmo com pensamentos em volta.', 'Fin del entrenamiento. Elegiste adónde iba tu atención, aun con pensamientos alrededor.']);
  return p;
}

/* exercícios de sensação (exposição interoceptiva): o que provoca e quando evitar sem falar com o médico */
const EXERCICIOS_IE = {
  correr: { nome: ['Run in place', 'Correr parado', 'Correr en el sitio'], seg: 60, sint: ['coracao', 'ar', 'suor', 'calor'], evitar: ['coracao', 'pressao', 'gravidez', 'coluna'],
    como: ['Run in place, lifting your knees, as fast as is comfortable.', 'Corra no lugar, levantando os joelhos, o mais rápido que for confortável.', 'Corre en el sitio, subiendo las rodillas, tan rápido como te resulte cómodo.'] },
  canudo: { nome: ['Breathe through a thin straw', 'Respirar por um canudo fino', 'Respirar por una pajita fina'], seg: 60, sint: ['ar', 'sufoco'], evitar: ['pulmao', 'coracao', 'gravidez'],
    como: ['Hold your nose and breathe only through a thin straw.', 'Tape o nariz e respire só por um canudo fino.', 'Tápate la nariz y respira solo por una pajita fina.'] },
  hiper: { nome: ['Breathe fast and deep', 'Respirar rápido e fundo', 'Respirar rápido y hondo'], seg: 60, sint: ['formigamento', 'tontura', 'ar', 'calor'], evitar: ['convulsao', 'coracao', 'pulmao', 'gravidez', 'desmaio'],
    como: ['Sitting down, breathe fast and deep through your mouth, about one breath every two seconds.', 'Sentado, respire rápido e fundo pela boca, mais ou menos uma respiração a cada dois segundos.', 'Sentado, respira rápido y hondo por la boca, más o menos una respiración cada dos segundos.'] },
  girar: { nome: ['Spin in a chair', 'Girar numa cadeira', 'Girar en una silla'], seg: 30, sint: ['tontura', 'nausea'], evitar: ['convulsao', 'desmaio', 'gravidez', 'coluna'],
    como: ['Sitting in a swivel chair, spin around, or ask someone to spin you. Stay seated afterwards.', 'Numa cadeira giratória, gire, ou peça para alguém girar você. Continue sentado depois.', 'En una silla giratoria, gira, o pide que te giren. Quédate sentado después.'] },
  cabeca: { nome: ['Shake your head', 'Balançar a cabeça', 'Mover la cabeza'], seg: 30, sint: ['tontura'], evitar: ['coluna', 'desmaio'],
    como: ['Sitting down, shake your head from side to side, without force.', 'Sentado, balance a cabeça de um lado para o outro, sem força.', 'Sentado, mueve la cabeza de un lado a otro, sin fuerza.'] },
  prender: { nome: ['Hold your breath', 'Prender a respiração', 'Contener la respiración'], seg: 30, sint: ['ar', 'sufoco', 'coracao'], evitar: ['coracao', 'pulmao', 'convulsao', 'gravidez'],
    como: ['Take a normal breath and hold it as long as you can, up to 30 seconds.', 'Respire normalmente e prenda o ar o quanto conseguir, até 30 segundos.', 'Respira normal y contén el aire todo lo que puedas, hasta 30 segundos.'] },
  tensao: { nome: ['Tense your whole body', 'Contrair o corpo todo', 'Tensar todo el cuerpo'], seg: 60, sint: ['tremor', 'coracao', 'calor'], evitar: ['coracao', 'pressao', 'gravidez'],
    como: ['Tense every muscle you can, hard, and keep it tense.', 'Contraia todos os músculos que conseguir, com força, e mantenha.', 'Tensa todos los músculos que puedas, con fuerza, y mantenlos.'] },
  olhar: { nome: ['Stare at one spot', 'Olhar fixo para um ponto', 'Mirar fijo un punto'], seg: 90, sint: ['irreal'], evitar: [],
    como: ['Stare at a small spot on the wall, or at your hand, without looking away.', 'Olhe fixo para um ponto pequeno na parede, ou para a sua mão, sem desviar o olhar.', 'Mira fijo un punto pequeño en la pared, o tu mano, sin apartar la vista.'] },
};
const SINT_IRREAL = ['Feeling unreal or far away', 'Sensação de irrealidade', 'Sensación de irrealidad'];

/* etapa 1 do relaxamento aplicado: cada grupo de músculos duas vezes, como no método de Öst */
function passosTensao() {
  const grupos = [
    [[7, 'Close your hands into fists and bend your arms. Hold the tension.', 'Feche as mãos e dobre os braços. Mantenha a tensão.', 'Cierra las manos y dobla los brazos. Mantén la tensión.'],
      [20, 'Now let go. Notice the difference between tension and release.', 'Agora solte. Repare na diferença entre tensão e relaxamento.', 'Ahora suelta. Nota la diferencia entre tensión y relajación.']],
    [[7, 'Scrunch your face: forehead and eyes, and press your lips together.', 'Franza o rosto: a testa e os olhos, e aperte os lábios.', 'Arruga la cara: la frente y los ojos, y aprieta los labios.'],
      [20, 'And let it go. Let your face soften.', 'E solte. Deixe o rosto amolecer.', 'Y suelta. Deja que la cara se afloje.']],
    [[7, 'Lift your shoulders up toward your ears. Hold.', 'Suba os ombros em direção às orelhas. Segure.', 'Sube los hombros hacia las orejas. Mantén.'],
      [20, 'Let them drop. Feel the warmth in your neck and shoulders.', 'Deixe que caiam. Sinta o calor no pescoço e nos ombros.', 'Déjalos caer. Siente el calor en el cuello y los hombros.']],
    [[7, 'Push your shoulder blades back and arch your back a little. Hold.', 'Leve as escápulas para trás e arqueie um pouco as costas. Segure.', 'Lleva los omóplatos hacia atrás y arquea un poco la espalda. Mantén.'],
      [20, 'And release. Let your back rest.', 'E solte. Deixe as costas descansarem.', 'Y suelta. Deja que la espalda descanse.']],
    [[7, 'Tighten your belly, as if bracing for a push. Hold.', 'Contraia a barriga, como se fosse receber um empurrão. Segure.', 'Aprieta el abdomen, como si fueras a recibir un empujón. Mantén.'],
      [20, 'Let it go. Let your breathing be loose and easy.', 'Solte. Deixe a respiração solta e leve.', 'Suelta. Deja que la respiración sea suelta y fácil.']],
    [[7, 'Press your heels down and pull your toes up. Hold.', 'Empurre os calcanhares para baixo e puxe as pontas dos pés para cima. Segure.', 'Empuja los talones hacia abajo y lleva las puntas de los pies hacia arriba. Mantén.'],
      [20, 'And let your legs go completely.', 'E solte as pernas por completo.', 'Y suelta las piernas por completo.']],
  ];
  const outraVez = [4, 'Once more.', 'Mais uma vez.', 'Una vez más.'];
  const p = [
    [8, 'Get into a comfortable position, in a chair or lying down.', 'Fique numa posição confortável, numa cadeira ou deitado.', 'Ponte en una posición cómoda, en una silla o acostado.'],
    [8, "We'll tense and release some muscles, one group at a time. If any part hurts, skip it and just relax it.", 'Vamos contrair e soltar alguns músculos, um grupo de cada vez. Se alguma parte doer, pule e só relaxe.', 'Vamos a tensar y soltar algunos músculos, un grupo a la vez. Si alguna parte duele, sáltala y solo relájala.'],
  ];
  for (const [tensao, solta] of grupos) p.push(tensao, solta, outraVez, tensao, solta);
  p.push([14, "Now go through your body and let go of any tension that's left.", 'Agora percorra o corpo e solte qualquer tensão que tenha ficado.', 'Ahora recorre el cuerpo y suelta cualquier tensión que haya quedado.']);
  p.push([40, 'Breathe slowly and stay with the feeling of a loose, heavy body.', 'Respire devagar e fique com a sensação do corpo solto e pesado.', 'Respira despacio y quédate con la sensación del cuerpo suelto y pesado.']);
  p.push([10, "When you're ready, open your eyes and move slowly.", 'Quando quiser, abra os olhos e se mova devagar.', 'Cuando quieras, abre los ojos y muévete despacio.']);
  return p;
}

/* relaxamento aplicado (Öst): 4 etapas, cada uma depois de algumas sessões da anterior */
const ETAPAS_RELAX = [
  { ate: 5, nome: ['Tense and release', 'Contrair e soltar', 'Tensar y soltar'], min: 8, passos: passosTensao() },
  { ate: 9, nome: ['Release only', 'Só soltar', 'Solo soltar'], min: 4, passos: [
    [10, "Get comfortable. This time you won't tense anything, only release.", 'Fique confortável. Desta vez você não vai contrair nada, só soltar.', 'Ponte cómodo. Esta vez no vas a tensar nada, solo soltar.'],
    [16, 'Bring your attention to your forehead and eyes, and let them relax.', 'Leve a atenção para a testa e os olhos, e deixe que relaxem.', 'Lleva la atención a la frente y los ojos, y deja que se relajen.'],
    [16, 'Let your jaw loosen. Let your tongue rest.', 'Deixe o maxilar afrouxar. Deixe a língua descansar.', 'Deja que la mandíbula se afloje. Deja que la lengua descanse.'],
    [16, 'Let your neck and shoulders drop.', 'Deixe o pescoço e os ombros caírem.', 'Deja caer el cuello y los hombros.'],
    [16, 'Let the relaxation spread down your arms to your hands.', 'Deixe o relaxamento descer pelos braços até as mãos.', 'Deja que la relajación baje por los brazos hasta las manos.'],
    [16, 'Let your chest and back relax each time the air goes out.', 'Deixe o peito e as costas relaxarem cada vez que o ar sai.', 'Deja que el pecho y la espalda se relajen cada vez que sale el aire.'],
    [16, 'Let your belly soften.', 'Deixe a barriga amolecer.', 'Deja que el abdomen se afloje.'],
    [16, 'Let your legs and feet go heavy.', 'Deixe as pernas e os pés pesarem.', 'Deja que las piernas y los pies pesen.'],
    [30, 'Notice your whole body, loose and heavy. If you find any tension, let it go.', 'Repare no corpo inteiro, solto e pesado. Se encontrar alguma tensão, solte.', 'Nota todo el cuerpo, suelto y pesado. Si encuentras alguna tensión, suéltala.'],
    [10, "When you're ready, open your eyes and move slowly.", 'Quando quiser, abra os olhos e se mova devagar.', 'Cuando quieras, abre los ojos y muévete despacio.'],
  ] },
  { ate: 13, nome: ['A word to let go', 'Uma palavra para soltar', 'Una palabra para soltar'], min: 3, passos: [
    [8, "Relax your body the way you've practised.", 'Relaxe o corpo do jeito que você treinou.', 'Relaja el cuerpo como has practicado.'],
    [10, 'Now breathe slowly. Each time the air goes out, think the word: relax.', 'Agora respire devagar. Cada vez que o ar sair, pense a palavra: relaxa.', 'Ahora respira despacio. Cada vez que sale el aire, piensa la palabra: relaja.'],
    [5, 'Breathe in…', 'Puxe o ar…', 'Toma aire…'], [7, 'And out… relax.', 'E solte… relaxa.', 'Y suelta… relaja.'],
    [5, 'Breathe in…', 'Puxe o ar…', 'Toma aire…'], [7, 'And out… relax.', 'E solte… relaxa.', 'Y suelta… relaja.'],
    [5, 'Breathe in…', 'Puxe o ar…', 'Toma aire…'], [7, 'And out… relax.', 'E solte… relaxa.', 'Y suelta… relaja.'],
    [5, 'Breathe in…', 'Puxe o ar…', 'Toma aire…'], [7, 'And out… relax.', 'E solte… relaxa.', 'Y suelta… relaja.'],
    [8, 'Keep going at your own pace: in… and out, relax.', 'Continue no seu ritmo: puxe… e solte, relaxa.', 'Sigue a tu ritmo: toma aire… y suelta, relaja.'],
    [50, '', '', ''],
    [12, "You're linking the word to the feeling of letting go. Later, the word alone will help.", 'Você está ligando a palavra à sensação de soltar. Depois, a palavra sozinha vai ajudar.', 'Estás uniendo la palabra a la sensación de soltar. Después, la palabra sola va a ayudar.'],
  ] },
  { ate: Infinity, nome: ['Quick relaxation, in daily life', 'Relaxamento rápido, no dia a dia', 'Relajación rápida, en el día a día'], min: 1, passos: [
    [6, 'Quick relaxation, about 30 seconds.', 'Relaxamento rápido, uns 30 segundos.', 'Relajación rápida, unos 30 segundos.'],
    [7, 'Take a slow breath in…', 'Puxe o ar devagar…', 'Toma aire despacio…'],
    [9, 'And as it goes out, think relax and let your whole body go.', 'E, enquanto ele sai, pense relaxa e solte o corpo todo.', 'Y mientras sale, piensa relaja y suelta todo el cuerpo.'],
    [10, 'Look around and notice if any part is still tense. Let it go.', 'Olhe em volta e repare se alguma parte ainda está tensa. Solte.', 'Mira alrededor y nota si alguna parte sigue tensa. Suéltala.'],
    [14, 'Do this 15 to 20 times a day, each time you see a reminder you chose, like your phone clock.', 'Faça isso de 15 a 20 vezes por dia, cada vez que vir um lembrete que você escolheu, como o relógio do celular.', 'Hazlo de 15 a 20 veces al día, cada vez que veas un recordatorio que elegiste, como el reloj del teléfono.'],
    [10, 'And use it as soon as you notice anxiety starting.', 'E use assim que perceber a ansiedade começando.', 'Y úsalo en cuanto notes que empieza la ansiedad.'],
  ] },
];

/* perdão em 5 passos (REACH, Worthington): um por dia, para alguém ou para si */
const PASSOS_PERDAO = [
  { nome: ['Remember', 'Lembrar', 'Recordar'],
    outro: ['Remember the hurt, as a fact. What happened? Write it plainly, without insults and without blaming yourself.', 'Lembre a mágoa como um fato. O que aconteceu? Escreva de forma simples, sem xingar e sem se culpar.', 'Recuerda la herida como un hecho. ¿Qué pasó? Escríbelo de forma simple, sin insultos y sin culparte.'],
    eu: ['Remember what you did, as a fact. What happened, and who was hurt? Write it plainly, without insulting yourself.', 'Lembre o que você fez, como um fato. O que aconteceu, e quem se machucou? Escreva de forma simples, sem se xingar.', 'Recuerda lo que hiciste, como un hecho. ¿Qué pasó y quién salió herido? Escríbelo de forma simple, sin insultarte.'] },
  { nome: ['Understand', 'Compreender', 'Comprender'],
    outro: ['Try to imagine the other side. What might that person have been going through? Understanding is not excusing.', 'Tente imaginar o outro lado. O que essa pessoa podia estar vivendo? Compreender não é desculpar.', 'Intenta imaginar el otro lado. ¿Qué podía estar viviendo esa persona? Comprender no es excusar.'],
    eu: ['Look at who you were then. What did you know, and what were you going through?', 'Olhe para quem você era naquela hora. O que você sabia, e o que estava vivendo?', 'Mira a quien eras entonces. ¿Qué sabías y qué estabas viviendo?'] },
  { nome: ['A gift', 'Um presente', 'Un regalo'],
    outro: ['Remember a time you hurt someone and were forgiven. How did it feel to receive that?', 'Lembre uma vez em que você magoou alguém e foi perdoado. Como foi receber isso?', 'Recuerda una vez que heriste a alguien y te perdonaron. ¿Cómo se sintió recibir eso?'],
    eu: ['Remember a time you forgave someone you love. Could you offer yourself the same?', 'Lembre uma vez em que você perdoou alguém que ama. Você poderia oferecer o mesmo a si?', 'Recuerda una vez que perdonaste a alguien que quieres. ¿Podrías ofrecerte lo mismo?'] },
  { nome: ['Decide', 'Decidir', 'Decidir'],
    outro: ['If you are ready, write: I choose to forgive (name) for (what). Forgiving is a decision about your own heart. It is not forgetting, excusing, or going back to a harmful situation.', 'Se estiver pronto, escreva: eu escolho perdoar (nome) por (o quê). Perdoar é uma decisão sobre o seu coração. Não é esquecer, desculpar nem voltar para uma situação que faz mal.', 'Si estás listo, escribe: elijo perdonar a (nombre) por (qué). Perdonar es una decisión sobre tu propio corazón. No es olvidar, excusar ni volver a una situación que hace daño.'],
    eu: ['If you are ready, write: I choose to forgive myself for (what), and to make amends where I can.', 'Se estiver pronto, escreva: eu escolho me perdoar por (o quê), e reparar o que eu puder.', 'Si estás listo, escribe: elijo perdonarme por (qué), y reparar lo que pueda.'] },
  { nome: ['Hold on', 'Manter', 'Mantener'],
    outro: ['When the hurt comes back, it does not mean you did not forgive. Reread what you wrote. Feelings take longer than decisions. What will you remind yourself?', 'Quando a mágoa voltar, isso não quer dizer que você não perdoou. Releia o que escreveu. Sentimentos demoram mais que decisões. O que você vai lembrar a si?', 'Cuando el dolor vuelva, no significa que no perdonaste. Relee lo que escribiste. Los sentimientos tardan más que las decisiones. ¿Qué te vas a recordar?'],
    eu: ['When the guilt comes back, it does not mean you did not forgive yourself. Reread what you wrote. What will you remind yourself?', 'Quando a culpa voltar, isso não quer dizer que você não se perdoou. Releia o que escreveu. O que você vai lembrar a si?', 'Cuando la culpa vuelva, no significa que no te perdonaste. Relee lo que escribiste. ¿Qué te vas a recordar?'] },
];

const IDEIAS_ATIVIDADE = [
  ['A walk outside', 'Uma caminhada lá fora', 'Un paseo afuera'], ['Message or call someone', 'Mandar mensagem ou ligar para alguém', 'Escribir o llamar a alguien'],
  ['Cook something simple', 'Cozinhar algo simples', 'Cocinar algo simple'], ['Music you love', 'Uma música de que você gosta', 'Música que te encanta'],
  ['Tidy one small corner', 'Arrumar um cantinho', 'Ordenar un rincón'], ['Some sun on your skin', 'Um pouco de sol na pele', 'Un poco de sol en la piel'],
  ['A hobby, for 15 minutes', 'Um hobby, por 15 minutos', 'Un pasatiempo, 15 minutos'], ['Help someone with something small', 'Ajudar alguém em algo pequeno', 'Ayudar a alguien en algo pequeño'],
];
const AREAS_VALOR = [
  ['Family', 'Família', 'Familia'], ['Friends', 'Amigos', 'Amigos'], ['Health and body', 'Saúde e corpo', 'Salud y cuerpo'], ['Work or study', 'Trabalho ou estudo', 'Trabajo o estudio'],
  ['Faith or spirituality', 'Fé ou espiritualidade', 'Fe o espiritualidad'], ['Nature', 'Natureza', 'Naturaleza'], ['Creating something', 'Criar algo', 'Crear algo'], ['Helping others', 'Ajudar os outros', 'Ayudar a otros'],
];

const PRATICAS = {
  /* ----- pânico ----- */
  entenderPanico: {
    area: 'panico', tipo: 'guiada', min: 3, notas: ['prEntender'],
    nome: ['How panic works', 'Como o pânico funciona', 'Cómo funciona el pánico'],
    serve: ['Understand the panic circle, so the sensations stop looking like danger.', 'Entender o círculo do pânico, para as sensações deixarem de parecer perigo.', 'Entender el círculo del pánico, para que las sensaciones dejen de parecer peligro.'],
    porque: ['Panic grows when the mind reads normal body sensations as a catastrophe. Knowing the circle is the first step of the treatments that work for panic.', 'O pânico cresce quando a mente lê sensações normais do corpo como uma catástrofe. Conhecer esse círculo é o primeiro passo dos tratamentos que funcionam para o pânico.', 'El pánico crece cuando la mente lee sensaciones normales del cuerpo como una catástrofe. Conocer ese círculo es el primer paso de los tratamientos que funcionan.'],
    limite: ['Understanding alone rarely stops panic: the change comes from practising, in the next exercises.', 'Só entender raramente para o pânico: a mudança vem de praticar, nos próximos exercícios.', 'Solo entender rara vez detiene el pánico: el cambio viene de practicar, en los próximos ejercicios.'],
    passos: [
      [6, "Let's look at how a panic attack works.", 'Vamos entender como funciona uma crise de pânico.', 'Veamos cómo funciona un ataque de pánico.'],
      [9, "Your body has an alarm. It's there to protect you from danger.", 'O seu corpo tem um alarme. Ele existe para proteger você do perigo.', 'Tu cuerpo tiene una alarma. Está ahí para protegerte del peligro.'],
      [10, 'When it goes off, your heart speeds up and your breathing gets faster, to get you ready to act.', 'Quando ele dispara, o coração acelera e a respiração fica rápida, para você poder agir.', 'Cuando se dispara, el corazón se acelera y la respiración se hace rápida, para que puedas actuar.'],
      [10, "In panic, the alarm goes off when there's no danger in front of you.", 'No pânico, o alarme dispara sem haver perigo na sua frente.', 'En el pánico, la alarma se dispara sin que haya un peligro delante.'],
      [10, 'Then the mind reads the sensations as danger: something is wrong with me.', 'Aí a mente lê as sensações como perigo: tem algo errado comigo.', 'Entonces la mente lee las sensaciones como peligro: algo anda mal en mí.'],
      [10, 'That fear turns the alarm up, and the sensations grow. That is the panic circle.', 'Esse medo aumenta o alarme, e as sensações crescem. Esse é o círculo do pânico.', 'Ese miedo sube la alarma, y las sensaciones crecen. Ese es el círculo del pánico.'],
      [10, 'The sensations reach a peak within minutes, and then they come down on their own.', 'As sensações chegam a um pico em poucos minutos e depois descem sozinhas.', 'Las sensaciones llegan a un pico en pocos minutos y luego bajan solas.'],
      [12, 'What keeps panic going is the fear of the sensations, and the things we do to escape them.', 'O que mantém o pânico é o medo das sensações e o que a gente faz para fugir delas.', 'Lo que mantiene el pánico es el miedo a las sensaciones y lo que hacemos para escapar de ellas.'],
      [12, 'Like leaving places, checking your pulse, or always carrying something just in case.', 'Como sair dos lugares, checar o pulso ou levar sempre alguma coisa por garantia.', 'Como irse de los lugares, revisar el pulso o llevar siempre algo por si acaso.'],
      [12, 'These bring relief in the moment, but they teach the brain that the sensations were dangerous.', 'Isso alivia na hora, mas ensina ao cérebro que as sensações eram perigosas.', 'Eso alivia en el momento, pero le enseña al cerebro que las sensaciones eran peligrosas.'],
      [12, 'So the way out is to learn, little by little, that you can feel these sensations and get through them.', 'Por isso a saída é aprender, aos poucos, que você consegue sentir essas sensações e atravessá-las.', 'Por eso la salida es aprender, poco a poco, que puedes sentir estas sensaciones y atravesarlas.'],
      [12, "In the next days, you'll bring on some of them on purpose, for a short time.", 'Nos próximos dias, você vai provocar algumas delas de propósito, por pouco tempo.', 'En los próximos días, vas a provocar algunas a propósito, por poco tiempo.'],
      [14, "If a doctor has never checked your heart and lungs, it's worth doing it once.", 'Se um médico nunca examinou seu coração e seus pulmões, vale fazer isso uma vez.', 'Si un médico nunca revisó tu corazón y tus pulmones, vale la pena hacerlo una vez.'],
      [14, 'And if you ever feel a pain that is new or different from your usual panic, get medical help.', 'E se um dia sentir uma dor nova ou diferente do seu pânico de sempre, procure atendimento médico.', 'Y si algún día sientes un dolor nuevo o distinto de tu pánico de siempre, busca atención médica.'],
    ],
  },
  sensacoes: {
    area: 'panico', tipo: 'ie', min: 10, notas: ['prIE', 'prIEseg'],
    nome: ['Face the sensations', 'Encarar as sensações', 'Enfrentar las sensaciones'],
    serve: ['Bring on the body sensations of panic on purpose, for a short time, until they stop scaring you.', 'Provocar de propósito as sensações do pânico, por pouco tempo, até elas pararem de assustar.', 'Provocar a propósito las sensaciones del pánico, por poco tiempo, hasta que dejen de asustarte.'],
    porque: ['Each time you feel a sensation and nothing bad happens, the brain learns it is not a threat. This is called interoceptive exposure, the part of CBT that most predicted improvement in panic.', 'Cada vez que você sente uma sensação e nada de ruim acontece, o cérebro aprende que ela não é ameaça. Isso se chama exposição interoceptiva, a parte da TCC mais ligada à melhora no pânico.', 'Cada vez que sientes una sensación y no pasa nada malo, el cerebro aprende que no es una amenaza. Se llama exposición interoceptiva, la parte de la TCC más ligada a la mejoría en el pánico.'],
    limite: ['It works best with a therapist guiding you. Fear during the exercise is expected; feeling ill in another way is not, and is a reason to stop.', 'Funciona melhor com um terapeuta guiando. Sentir medo no exercício é esperado; passar mal de outro jeito não é, e é motivo para parar.', 'Funciona mejor con un terapeuta guiando. Sentir miedo en el ejercicio es esperable; sentirse mal de otra forma no, y es motivo para parar.'],
    como: [
      ['Pick the exercise at the top: it brings on sensations like yours.', 'Escolha o exercício do topo: ele provoca sensações parecidas com as suas.', 'Elige el ejercicio de arriba: provoca sensaciones parecidas a las tuyas.'],
      ['Do it for the whole time, without fighting the sensations and without anything to make you feel safer.', 'Faça pelo tempo todo, sem lutar contra as sensações e sem nada para se sentir mais seguro.', 'Hazlo todo el tiempo, sin luchar contra las sensaciones y sin nada para sentirte más seguro.'],
      ['Then sit and watch the sensations fade on their own.', 'Depois sente e observe as sensações sumirem sozinhas.', 'Luego siéntate y observa cómo las sensaciones se van solas.'],
    ],
  },
  escada: {
    area: 'panico', tipo: 'escada', min: 30, notas: ['prEscada'],
    nome: ['Go back to avoided places', 'Voltar aos lugares evitados', 'Volver a los lugares evitados'],
    serve: ['Get back the places and situations that panic took from you, one step at a time.', 'Recuperar os lugares e situações que o pânico tirou de você, um passo de cada vez.', 'Recuperar los lugares y situaciones que el pánico te quitó, un paso a la vez.'],
    porque: ['Avoiding a place keeps the fear of it alive. Staying there until the fear goes down teaches the brain the place can be handled.', 'Evitar um lugar mantém o medo dele vivo. Ficar lá até o medo baixar ensina ao cérebro que dá para encarar o lugar.', 'Evitar un lugar mantiene vivo el miedo. Quedarse allí hasta que el miedo baje le enseña al cerebro que se puede enfrentar.'],
    limite: ['Start low. If a step feels impossible, split it into smaller ones. With strong avoidance, a therapist helps a lot.', 'Comece por baixo. Se um passo parecer impossível, divida em passos menores. Com muita evitação, um terapeuta ajuda bastante.', 'Empieza por abajo. Si un paso parece imposible, divídelo en pasos más pequeños. Con mucha evitación, un terapeuta ayuda mucho.'],
    como: [
      ['Go, and stay until your fear has clearly gone down, or at least 20 minutes.', 'Vá e fique até o medo baixar bem, ou pelo menos 20 minutos.', 'Ve y quédate hasta que el miedo baje claramente, o al menos 20 minutos.'],
      ['Try not to use distractions or objects that make you feel safer.', 'Tente não usar distrações nem objetos que deixam você mais seguro.', 'Intenta no usar distracciones ni objetos que te hacen sentir más seguro.'],
      ['Repeat the same step several times this week before going up.', 'Repita o mesmo passo várias vezes nesta semana antes de subir.', 'Repite el mismo paso varias veces esta semana antes de subir.'],
      ['Feeling anxious during it is expected: that is how the learning happens.', 'Sentir ansiedade durante é esperado: é assim que o aprendizado acontece.', 'Sentir ansiedad durante es esperable: así ocurre el aprendizaje.'],
    ],
  },
  /* ----- preocupação ----- */
  adiar: {
    area: 'ansiedade', tipo: 'adiar', min: 15, notas: ['prAdiar', 'prMCT'],
    nome: ['Worry time', 'Hora da preocupação', 'Hora de preocuparse'],
    serve: ['Give worries and loops of thought a set time, so they take less of the rest of your day.', 'Dar às preocupações e aos ciclos de pensamento uma hora marcada, para tomarem menos do resto do dia.', 'Dar a las preocupaciones y a los bucles de pensamiento una hora fija, para que ocupen menos del resto del día.'],
    porque: ['Worry spreads to every place and hour. Postponing it to one time and place teaches that you can choose when to worry, and that worries can wait.', 'A preocupação se espalha por todo lugar e toda hora. Adiar para uma hora e um lugar ensina que você pode escolher quando se preocupar, e que as preocupações podem esperar.', 'La preocupación se extiende a todo lugar y hora. Posponerla a un momento y lugar enseña que puedes elegir cuándo preocuparte, y que las preocupaciones pueden esperar.'],
    limite: ['On its own the effect is small. It works better together with the other practices of your plan.', 'Sozinha, o efeito é pequeno. Funciona melhor junto com as outras práticas do seu plano.', 'Por sí sola, el efecto es pequeño. Funciona mejor junto con las otras prácticas de tu plan.'],
    como: [
      ['Pick a time each day for worry time, at least two hours before bed.', 'Escolha uma hora por dia para a hora da preocupação, pelo menos duas horas antes de dormir.', 'Elige una hora al día para preocuparte, al menos dos horas antes de dormir.'],
      ['During the day, when a worry or a loop starts, say to yourself: not now, at worry time. Park it here and go back to what you were doing.', 'Durante o dia, quando começar uma preocupação ou um ciclo, diga para si: agora não, na hora da preocupação. Estacione aqui e volte para o que estava fazendo.', 'Durante el día, cuando empiece una preocupación o un bucle, dite: ahora no, a la hora de preocuparme. Apárcala aquí y vuelve a lo que hacías.'],
      ["You're not pushing the thought away. You're only postponing the worrying.", 'Você não está empurrando o pensamento. Só está adiando a preocupação.', 'No estás empujando el pensamiento. Solo estás posponiendo la preocupación.'],
    ],
    passos: [
      [10, 'This is your worry time. For the next fifteen minutes, you can think about what you parked.', 'Esta é a sua hora da preocupação. Nos próximos quinze minutos, você pode pensar no que estacionou.', 'Esta es tu hora de preocuparte. En los próximos quince minutos, puedes pensar en lo que aparcaste.'],
      [12, 'Look at the first one. Is it still a worry now?', 'Olhe a primeira. Ela ainda preocupa agora?', 'Mira la primera. ¿Todavía te preocupa ahora?'],
      [14, 'If it is, ask: is there something I can do about it? If yes, decide one small step.', 'Se sim, pergunte: tem algo que eu possa fazer? Se tiver, decida um passo pequeno.', 'Si es así, pregúntate: ¿hay algo que pueda hacer? Si lo hay, decide un paso pequeño.'],
      [14, 'If there is nothing to do, notice the worry and let it be there, without needing to solve it.', 'Se não houver nada a fazer, perceba a preocupação e deixe que fique ali, sem precisar resolver.', 'Si no hay nada que hacer, nota la preocupación y deja que esté ahí, sin necesidad de resolverla.'],
      [180, '', '', ''],
      [10, 'Move on to the next one, the same way.', 'Passe para a próxima, do mesmo jeito.', 'Pasa a la siguiente, de la misma forma.'],
      [240, '', '', ''],
      [10, 'Keep going through the list, without hurry.', 'Continue pela lista, sem pressa.', 'Sigue con la lista, sin prisa.'],
      [300, '', '', ''],
      [12, "Time's up. Whatever is left can wait for tomorrow's worry time.", 'O tempo acabou. O que sobrou pode esperar a hora da preocupação de amanhã.', 'Se acabó el tiempo. Lo que quede puede esperar a la hora de mañana.'],
      [10, 'Now do something that needs your hands or your attention for a few minutes.', 'Agora faça algo que precise das suas mãos ou da sua atenção por alguns minutos.', 'Ahora haz algo que necesite tus manos o tu atención por unos minutos.'],
    ],
  },
  relaxar: {
    area: 'ansiedade', tipo: 'relaxar', min: 9, notas: ['prRelax'],
    nome: ['Applied relaxation', 'Relaxamento aplicado', 'Relajación aplicada'],
    serve: ['Learn to relax your body in seconds, and use it as soon as anxiety starts.', 'Aprender a relaxar o corpo em segundos e usar isso assim que a ansiedade começa.', 'Aprender a relajar el cuerpo en segundos y usarlo en cuanto empieza la ansiedad.'],
    porque: ['It goes in four stages, from tensing and releasing to a 30-second version linked to a word. The quick version is what you use in daily life, which is why it is called applied.', 'São quatro etapas, de contrair e soltar até uma versão de 30 segundos ligada a uma palavra. A versão rápida é a que você usa no dia a dia, por isso se chama aplicado.', 'Son cuatro etapas, de tensar y soltar hasta una versión de 30 segundos ligada a una palabra. La versión rápida es la que usas en el día a día; por eso se llama aplicada.'],
    limite: ['For worry it helps about as much as CBT. For panic attacks, facing the sensations works better than relaxing.', 'Para a preocupação, ajuda quase tanto quanto a TCC. Para crises de pânico, encarar as sensações funciona melhor que relaxar.', 'Para la preocupación, ayuda casi tanto como la TCC. Para los ataques de pánico, enfrentar las sensaciones funciona mejor que relajarse.'],
  },
  incerteza: {
    area: 'ansiedade', tipo: 'escrita', min: 5, notas: ['prIncerteza'],
    nome: ['An experiment with uncertainty', 'Um experimento com a incerteza', 'Un experimento con la incertidumbre'],
    serve: ['Test, in real life, what happens when you do something without being sure first.', 'Testar, na vida real, o que acontece quando você faz algo sem ter certeza antes.', 'Probar, en la vida real, qué pasa cuando haces algo sin estar seguro antes.'],
    porque: ['Checking, asking and researching bring relief, but they keep the need for certainty alive. Comparing what you predicted with what happened weakens the worry.', 'Checar, perguntar e pesquisar aliviam, mas mantêm viva a necessidade de certeza. Comparar o que você previu com o que aconteceu enfraquece a preocupação.', 'Revisar, preguntar e investigar alivian, pero mantienen viva la necesidad de certeza. Comparar lo que predijiste con lo que pasó debilita la preocupación.'],
    limite: ['Choose small experiments. Never test anything that could really hurt you or someone else.', 'Escolha experimentos pequenos. Nunca teste algo que possa machucar de verdade você ou alguém.', 'Elige experimentos pequeños. Nunca pruebes algo que pueda dañarte de verdad a ti o a otra persona.'],
    campos: [
      ['ritual', ['What do you usually do to feel sure? (check, ask, research, avoid…)', 'O que você costuma fazer para ter certeza? (checar, perguntar, pesquisar, evitar…)', '¿Qué sueles hacer para estar seguro? (revisar, preguntar, investigar, evitar…)'], 2],
      ['teste', ['Today, do one small thing without it. What will it be?', 'Hoje, faça uma coisa pequena sem isso. O que vai ser?', 'Hoy, haz una cosa pequeña sin eso. ¿Qué será?'], 2],
      ['previsao', ['What do you predict will happen? How bad, from 0 to 10?', 'O que você prevê que vai acontecer? Quão ruim, de 0 a 10?', '¿Qué predices que pasará? ¿Qué tan malo, de 0 a 10?'], 2],
      ['resultado', ['Afterwards: what happened? How bad was it, 0 to 10, and how did you cope?', 'Depois: o que aconteceu? Quão ruim foi, de 0 a 10, e como você lidou?', 'Después: ¿qué pasó? ¿Qué tan malo fue, de 0 a 10, y cómo lo manejaste?'], 3],
    ],
  },
  /* ----- pensamentos que andam em círculo ----- */
  att: {
    area: 'pensamentos', tipo: 'guiada', min: 10, notas: ['prATT', 'prMCT'], sons: true,
    nome: ['Attention training', 'Treino da atenção', 'Entrenamiento atencional'],
    serve: ['Strengthen your control over attention, so loops of thought pull you in less.', 'Fortalecer o controle da atenção, para os ciclos de pensamento puxarem você menos.', 'Fortalecer el control de la atención, para que los bucles de pensamiento te atrapen menos.'],
    porque: ['Rumination and worry hold attention on yourself. Moving attention between sounds, on purpose, trains the flexibility to step out. It comes from metacognitive therapy.', 'A ruminação e a preocupação prendem a atenção em você. Mover a atenção entre sons, de propósito, treina a flexibilidade de sair disso. Vem da terapia metacognitiva.', 'La rumiación y la preocupación atrapan la atención en ti. Mover la atención entre sonidos, a propósito, entrena la flexibilidad para salir. Viene de la terapia metacognitiva.'],
    limite: ['It is not relaxation and not a way to block thoughts. The studies are promising but small.', 'Não é relaxamento nem um jeito de bloquear pensamentos. Os estudos são promissores, mas pequenos.', 'No es relajación ni una forma de bloquear pensamientos. Los estudios son prometedores, pero pequeños.'],
  },
  distante: {
    area: 'pensamentos', tipo: 'guiada', min: 4, notas: ['prMCT'],
    nome: ['Watch thoughts pass', 'Ver os pensamentos passarem', 'Ver pasar los pensamientos'],
    serve: ['Notice a thought without getting into it, so it can pass on its own.', 'Perceber um pensamento sem entrar nele, para ele passar sozinho.', 'Notar un pensamiento sin meterte en él, para que pase solo.'],
    porque: ['Thoughts fade by themselves when we neither fight nor follow them. Practising with neutral images first makes it easier with worries. It is called detached mindfulness.', 'Pensamentos somem sozinhos quando a gente não luta nem vai atrás deles. Treinar primeiro com imagens neutras facilita fazer com preocupações. Isso se chama atenção desapegada.', 'Los pensamientos se van solos cuando no luchamos ni los seguimos. Practicar primero con imágenes neutras facilita hacerlo con preocupaciones. Se llama atención desapegada.'],
    limite: ['It is part of a larger therapy; on its own it has been studied less.', 'É parte de uma terapia maior; sozinha, foi menos estudada.', 'Es parte de una terapia más amplia; por sí sola se ha estudiado menos.'],
    passos: [
      [10, 'This is detached mindfulness: noticing a thought without getting into it.', 'Isto é atenção desapegada: perceber um pensamento sem entrar nele.', 'Esto es atención desapegada: notar un pensamiento sin meterte en él.'],
      [12, "You don't push the thought away, and you don't follow it. You just watch.", 'Você não empurra o pensamento para longe e também não vai atrás dele. Só observa.', 'No empujas el pensamiento lejos y tampoco lo sigues. Solo observas.'],
      [8, "Let's try. Imagine a tiger.", 'Vamos tentar. Imagine um tigre.', 'Probemos. Imagina un tigre.'],
      [12, "Don't try to move it or change it. Just watch what it does on its own.", 'Não tente mexer nele nem mudá-lo. Só observe o que ele faz sozinho.', 'No intentes moverlo ni cambiarlo. Solo mira lo que hace por su cuenta.'],
      [30, '', '', ''],
      [12, "Maybe it moves, maybe it fades. You didn't have to do anything.", 'Talvez ele se mexa, talvez suma. Você não precisou fazer nada.', 'Quizás se mueve, quizás se desvanece. No tuviste que hacer nada.'],
      [10, "Now I'll say some words. Just notice what your mind does with each one.", 'Agora vou dizer algumas palavras. Só repare no que a mente faz com cada uma.', 'Ahora voy a decir algunas palabras. Solo nota qué hace tu mente con cada una.'],
      [6, 'Apple.', 'Maçã.', 'Manzana.'], [6, 'Beach.', 'Praia.', 'Playa.'], [6, 'Birthday.', 'Aniversário.', 'Cumpleaños.'],
      [6, 'Bicycle.', 'Bicicleta.', 'Bicicleta.'], [6, 'Tree.', 'Árvore.', 'Árbol.'], [6, 'Rain.', 'Chuva.', 'Lluvia.'],
      [12, 'Thoughts came and went, without you doing anything. Worries can be treated the same way.', 'Pensamentos vieram e foram, sem você fazer nada. Preocupações podem ser tratadas do mesmo jeito.', 'Los pensamientos vinieron y se fueron, sin que hicieras nada. Las preocupaciones se pueden tratar igual.'],
      [12, 'Now think of a small worry. Notice it, like a car passing in the street.', 'Agora pense numa preocupação pequena. Perceba-a como um carro passando na rua.', 'Ahora piensa en una preocupación pequeña. Nótala como un auto que pasa por la calle.'],
      [10, "You don't have to get in the car. Let it pass.", 'Você não precisa entrar no carro. Deixe passar.', 'No tienes que subirte al auto. Déjalo pasar.'],
      [40, '', '', ''],
      [12, 'During the day, when a worry or a loop starts, you can do the same: see it, and let it pass.', 'Durante o dia, quando começar uma preocupação ou um ciclo, faça o mesmo: veja e deixe passar.', 'Durante el día, cuando empiece una preocupación o un bucle, haz lo mismo: mírala y déjala pasar.'],
    ],
  },
  concreto: {
    area: 'pensamentos', tipo: 'escrita', min: 7, notas: ['prConcreto'],
    nome: ['From "why" to "how"', 'Do "por quê" ao "como"', 'Del "por qué" al "cómo"'],
    serve: ['Get out of "why me?" loops by looking at what happened in concrete, step-by-step detail.', 'Sair dos ciclos de "por que comigo?" olhando para o que aconteceu de forma concreta, passo a passo.', 'Salir de los bucles de "¿por qué a mí?" mirando lo que pasó de forma concreta, paso a paso.'],
    porque: ['Abstract questions ("why am I like this?") feed rumination and make everything feel general. Concrete questions ("how did it happen, what is the next step?") lower it and point to action.', 'Perguntas abstratas ("por que eu sou assim?") alimentam a ruminação e fazem tudo parecer geral. Perguntas concretas ("como aconteceu, qual o próximo passo?") diminuem a ruminação e apontam para a ação.', 'Las preguntas abstractas ("¿por qué soy así?") alimentan la rumiación y hacen que todo parezca general. Las concretas ("¿cómo pasó, cuál es el siguiente paso?") la reducen y apuntan a la acción.'],
    limite: ['In the trial it was practised daily for weeks. One time helps a little; the habit is what changes rumination.', 'No estudo, foi treinado todo dia por semanas. Uma vez ajuda pouco; o hábito é o que muda a ruminação.', 'En el ensayo se practicó cada día durante semanas. Una vez ayuda poco; el hábito es lo que cambia la rumiación.'],
    campos: [
      ['fato', ['Pick one recent upsetting moment. What happened?', 'Escolha um momento recente que chateou você. O que aconteceu?', 'Elige un momento reciente que te molestó. ¿Qué pasó?'], 2],
      ['filme', ['Replay it like a film: where were you, what happened first, and then?', 'Repasse como um filme: onde você estava, o que aconteceu primeiro, e depois?', 'Repásalo como una película: ¿dónde estabas, qué pasó primero, y luego?'], 3],
      ['unico', ['What was specific to this moment, different from other times?', 'O que foi específico deste momento, diferente das outras vezes?', '¿Qué fue específico de este momento, distinto de otras veces?'], 2],
      ['virada', ['How did it unfold, step by step? Where could it have gone differently?', 'Como foi acontecendo, passo a passo? Onde poderia ter sido diferente?', '¿Cómo fue ocurriendo, paso a paso? ¿Dónde pudo haber sido distinto?'], 3],
      ['passo', ['What is one small, concrete thing you can do next?', 'Qual é uma coisa pequena e concreta que você pode fazer a seguir?', '¿Cuál es una cosa pequeña y concreta que puedes hacer a continuación?'], 2],
    ],
  },
  /* ----- ânimo ----- */
  ativacao: {
    area: 'animo', tipo: 'escrita', min: 3, notas: ['prAtivacao'], ideias: true,
    nome: ['One good thing today', 'Uma coisa boa hoje', 'Una cosa buena hoy'],
    serve: ['Plan one small activity that is pleasant or meaningful, and notice your mood before and after.', 'Planejar uma atividade pequena, agradável ou com sentido, e reparar no humor antes e depois.', 'Planificar una actividad pequeña, agradable o con sentido, y notar el ánimo antes y después.'],
    porque: ['Low mood makes us do less, and doing less lowers mood further. Doing small things on purpose, even without wanting to, breaks that circle. This is behavioural activation.', 'O humor baixo faz a gente fazer menos, e fazer menos baixa ainda mais o humor. Fazer coisas pequenas de propósito, mesmo sem vontade, quebra esse círculo. Isso é ativação comportamental.', 'El ánimo bajo nos hace hacer menos, y hacer menos baja aún más el ánimo. Hacer cosas pequeñas a propósito, aun sin ganas, rompe ese círculo. Es activación conductual.'],
    limite: ['Do it before you feel like it: motivation usually comes after acting. If low mood lasts for weeks, talk to a professional.', 'Faça antes de ter vontade: a motivação costuma vir depois de agir. Se o humor baixo durar semanas, converse com um profissional.', 'Hazlo antes de tener ganas: la motivación suele venir después de actuar. Si el ánimo bajo dura semanas, habla con un profesional.'],
    campos: [
      ['atividade', ['What will you do today? (10 to 30 minutes)', 'O que você vai fazer hoje? (10 a 30 minutos)', '¿Qué vas a hacer hoy? (10 a 30 minutos)'], 2],
      ['quando', ['When?', 'Quando?', '¿Cuándo?'], 1],
      ['depois', ['Afterwards: how was it? Mood before and after, 0 to 10.', 'Depois: como foi? Humor antes e depois, de 0 a 10.', 'Después: ¿cómo fue? Ánimo antes y después, de 0 a 10.'], 2],
    ],
  },
  mexer: {
    area: 'animo', tipo: 'link', min: 15, notas: ['prExercicio'], destino: 'treino',
    nome: ['Move for 15 minutes', 'Mexer o corpo por 15 minutos', 'Moverte 15 minutos'],
    serve: ['A brisk walk or a workout, to lower anxiety and lift mood.', 'Uma caminhada rápida ou um treino, para baixar a ansiedade e levantar o humor.', 'Una caminata rápida o un entrenamiento, para bajar la ansiedad y subir el ánimo.'],
    porque: ['Physical activity is among the best-studied ways to reduce anxiety and depression, and the effect shows within weeks.', 'A atividade física está entre os jeitos mais estudados de reduzir ansiedade e depressão, e o efeito aparece em poucas semanas.', 'La actividad física está entre las formas más estudiadas de reducir la ansiedad y la depresión, y el efecto aparece en pocas semanas.'],
    limite: ['If you have a health problem or have been inactive, start gently and ask your doctor what is right for you.', 'Se você tem algum problema de saúde ou está parado há tempo, comece devagar e pergunte ao seu médico o que é bom para você.', 'Si tienes algún problema de salud o llevas tiempo sin moverte, empieza suave y pregunta a tu médico qué es bueno para ti.'],
    como: [['Walk briskly outside, or use the Workout section with music you like.', 'Caminhe rápido lá fora, ou use a seção Treino com uma música de que goste.', 'Camina rápido afuera, o usa la sección Entrenamiento con música que te guste.']],
  },
  /* ----- paz interior e espírito ----- */
  autocompaixao: {
    area: 'espirito', tipo: 'guiada', min: 3, notas: ['prCompaixao'],
    nome: ['A kind pause', 'Uma pausa gentil', 'Una pausa amable'],
    serve: ['Treat yourself in a hard moment the way you would treat a good friend.', 'Tratar a si mesmo num momento difícil do jeito que trataria um bom amigo.', 'Tratarte en un momento difícil como tratarías a un buen amigo.'],
    porque: ['Self-criticism adds a second pain to the first and feeds rumination. Naming the pain, remembering others feel it too and offering yourself kindness lowers that load. It is the self-compassion break.', 'A autocrítica soma uma segunda dor à primeira e alimenta a ruminação. Dar nome à dor, lembrar que outras pessoas também sentem e oferecer gentileza a si diminuem esse peso. É a pausa da autocompaixão.', 'La autocrítica suma un segundo dolor al primero y alimenta la rumiación. Nombrar el dolor, recordar que otros también lo sienten y ofrecerte amabilidad baja ese peso. Es la pausa de autocompasión.'],
    limite: ['At first, being kind to yourself can feel strange or even bring sadness. That is common and usually eases with practice.', 'No começo, ser gentil consigo pode parecer estranho ou até trazer tristeza. Isso é comum e costuma melhorar com a prática.', 'Al principio, ser amable contigo puede sentirse raro o incluso traer tristeza. Es común y suele mejorar con la práctica.'],
    passos: [
      [10, "Think of something that's bothering you right now, something not too big.", 'Pense em algo que está incomodando você agora, algo não muito grande.', 'Piensa en algo que te molesta ahora, algo no demasiado grande.'],
      [12, 'Let yourself feel a little of it in your body.', 'Deixe-se sentir um pouco disso no corpo.', 'Permítete sentir un poco de eso en el cuerpo.'],
      [12, 'Now say to yourself: this is a hard moment. This hurts.', 'Agora diga para si: este é um momento difícil. Isso dói.', 'Ahora dite: este es un momento difícil. Esto duele.'],
      [14, "Hard moments are part of every life. Other people feel this too. It's not only me.", 'Momentos difíceis fazem parte de toda vida. Outras pessoas também sentem isso. Não acontece só comigo.', 'Los momentos difíciles son parte de toda vida. Otras personas también sienten esto. No me pasa solo a mí.'],
      [12, 'Place your hand on your chest, or wherever feels comforting. Feel its warmth.', 'Coloque a mão no peito, ou onde for reconfortante. Sinta o calor dela.', 'Pon la mano en el pecho, o donde te reconforte. Siente su calor.'],
      [14, 'Say to yourself: may I be kind to myself. May I give myself what I need.', 'Diga para si: que eu seja gentil comigo. Que eu me dê o que preciso.', 'Dite: que pueda ser amable conmigo. Que pueda darme lo que necesito.'],
      [14, "If those words don't fit, think of what you'd say to a good friend in your place, and say it to yourself.", 'Se essas palavras não combinarem, pense no que você diria a um bom amigo no seu lugar, e diga para si.', 'Si esas palabras no encajan, piensa en lo que le dirías a un buen amigo en tu lugar, y dítelo.'],
      [12, 'If you have faith, you can turn this into a prayer, in your own words.', 'Se você tem fé, pode transformar isso numa oração, com suas palavras.', 'Si tienes fe, puedes convertir esto en una oración, con tus palabras.', 'crer'],
      [20, '', '', ''],
      [8, 'Stay with that warmth for a moment.', 'Fique com esse calor por um momento.', 'Quédate con ese calor un momento.'],
    ],
  },
  perdao: {
    area: 'espirito', tipo: 'perdao', min: 7, notas: ['prPerdao', 'prPerdaoRev'],
    nome: ['Forgiveness in five steps', 'Perdão em cinco passos', 'Perdón en cinco pasos'],
    serve: ['Loosen a hurt or a guilt you carry, one step a day, toward someone or toward yourself.', 'Afrouxar uma mágoa ou uma culpa que você carrega, um passo por dia, com alguém ou consigo.', 'Aflojar una herida o una culpa que cargas, un paso al día, hacia alguien o hacia ti.'],
    porque: ['Holding a hurt keeps the mind returning to it. Forgiveness programs walk through remembering, understanding, deciding and holding on, and they reduce resentment, depression and anxiety.', 'Guardar uma mágoa faz a mente voltar a ela. Programas de perdão passam por lembrar, compreender, decidir e manter, e reduzem ressentimento, depressão e ansiedade.', 'Guardar una herida hace que la mente vuelva a ella. Los programas de perdón pasan por recordar, comprender, decidir y mantener, y reducen el rencor, la depresión y la ansiedad.'],
    limite: ['Forgiving is not reconciling and not staying in harm. If someone is hurting you now, forgiveness can wait: look for help first.', 'Perdoar não é reconciliar nem continuar no que faz mal. Se alguém está machucando você agora, o perdão pode esperar: procure ajuda primeiro.', 'Perdonar no es reconciliarse ni seguir en lo que hace daño. Si alguien te está lastimando ahora, el perdón puede esperar: busca ayuda primero.'],
  },
  valores: {
    area: 'espirito', tipo: 'escrita', min: 5, notas: ['prValores'], valores: true,
    nome: ['What matters, one small step', 'O que importa, um passo pequeno', 'Lo que importa, un paso pequeño'],
    serve: ['Reconnect with what gives your life meaning and take one small step toward it today.', 'Voltar a se ligar ao que dá sentido à sua vida e dar hoje um passo pequeno nessa direção.', 'Volver a conectar con lo que da sentido a tu vida y dar hoy un paso pequeño hacia ello.'],
    porque: ['When life feels empty or anxious, it shrinks around avoiding discomfort. Choosing actions by your values, even small ones, brings back direction and meaning.', 'Quando a vida parece vazia ou ansiosa, ela encolhe em volta de evitar o desconforto. Escolher ações pelos seus valores, mesmo pequenas, traz de volta direção e sentido.', 'Cuando la vida parece vacía o ansiosa, se encoge alrededor de evitar la incomodidad. Elegir acciones según tus valores, aunque pequeñas, devuelve dirección y sentido.'],
    limite: ['Values are directions, not goals to reach and tick off. Some days the step is tiny, and that counts.', 'Valores são direções, não metas para cumprir e riscar. Em alguns dias o passo é minúsculo, e isso conta.', 'Los valores son direcciones, no metas para cumplir y tachar. Algunos días el paso es diminuto, y eso cuenta.'],
    campos: [
      ['quem', ['In this area, what kind of person do you want to be?', 'Nessa área, que tipo de pessoa você quer ser?', 'En esta área, ¿qué tipo de persona quieres ser?'], 2],
      ['passo', ['One small step for today, 10 minutes or less:', 'Um passo pequeno para hoje, 10 minutos ou menos:', 'Un paso pequeño para hoy, 10 minutos o menos:'], 2],
    ],
  },
  oracao: {
    area: 'espirito', tipo: 'guiada', min: 8, notas: ['prFe', 'prMeditacao'],
    nome: ['Silent prayer or meditation', 'Oração ou meditação em silêncio', 'Oración o meditación en silencio'],
    serve: ['A few minutes of stillness with a word from your faith, or a word that means peace to you.', 'Alguns minutos de quietude com uma palavra da sua fé, ou uma palavra que signifique paz para você.', 'Unos minutos de quietud con una palabra de tu fe, o una palabra que signifique paz para ti.'],
    porque: ['Returning gently to one word trains attention to step out of thoughts, like meditation. For people of faith, including it in their care improves spiritual well-being.', 'Voltar com suavidade a uma palavra treina a atenção a sair dos pensamentos, como na meditação. Para pessoas de fé, incluir a fé no cuidado melhora o bem-estar espiritual.', 'Volver con suavidad a una palabra entrena la atención a salir de los pensamientos, como en la meditación. Para personas de fe, incluir la fe en su cuidado mejora el bienestar espiritual.'],
    limite: ['Science studies the effects on the person who practises, not anything beyond that. For anxiety, the evidence for word meditation alone is limited.', 'A ciência estuda os efeitos em quem pratica, não algo além disso. Para a ansiedade, a evidência da meditação com uma palavra, sozinha, é limitada.', 'La ciencia estudia los efectos en quien practica, no algo más allá. Para la ansiedad, la evidencia de la meditación con una palabra, por sí sola, es limitada.'],
    passos: [
      [10, 'Sit comfortably, with your back upright and your shoulders loose.', 'Sente-se de um jeito confortável, com as costas retas e os ombros soltos.', 'Siéntate cómodo, con la espalda recta y los hombros sueltos.'],
      [14, 'Choose a short word from your faith, like a name of God, peace, or love.', 'Escolha uma palavra curta da sua fé, como um nome de Deus, paz ou amor.', 'Elige una palabra corta de tu fe, como un nombre de Dios, paz o amor.', 'fe'],
      [14, "Say it gently inside, as a way of opening yourself to God's presence.", 'Diga a palavra por dentro, com suavidade, como um jeito de se abrir à presença de Deus.', 'Dila por dentro, con suavidad, como una forma de abrirte a la presencia de Dios.', 'fe'],
      [14, 'Choose a short word that means something sacred to you, like peace, light, or love.', 'Escolha uma palavra curta que signifique algo sagrado para você, como paz, luz ou amor.', 'Elige una palabra corta que signifique algo sagrado para ti, como paz, luz o amor.', 'esp'],
      [14, 'Say it gently inside, as a way of opening yourself to what is sacred for you.', 'Diga a palavra por dentro, com suavidade, como um jeito de se abrir ao que é sagrado para você.', 'Dila por dentro, con suavidad, como una forma de abrirte a lo que es sagrado para ti.', 'esp'],
      [14, 'Choose a short, simple word, like one, calm, or peace.', 'Escolha uma palavra curta e simples, como um, calma ou paz.', 'Elige una palabra corta y simple, como uno, calma o paz.', 'sem'],
      [14, 'Say it gently inside, each time the air goes out.', 'Diga a palavra por dentro, com suavidade, cada vez que o ar sair.', 'Dila por dentro, con suavidad, cada vez que sale el aire.', 'sem'],
      [12, "When thoughts come, don't fight them. Gently return to your word.", 'Quando vierem pensamentos, não lute com eles. Volte com suavidade para a sua palavra.', 'Cuando vengan pensamientos, no luches con ellos. Vuelve con suavidad a tu palabra.'],
      [60, '', '', ''],
      [8, "If you got lost in thought, that's part of it. Return to your word.", 'Se você se perdeu em pensamentos, isso faz parte. Volte para a sua palavra.', 'Si te perdiste en pensamientos, es parte de esto. Vuelve a tu palabra.'],
      [90, '', '', ''],
      [6, 'Return to your word, without hurry.', 'Volte para a sua palavra, sem pressa.', 'Vuelve a tu palabra, sin prisa.'],
      [120, '', '', ''],
      [8, 'Still with your word, notice your breath, coming and going.', 'Ainda com a sua palavra, perceba a respiração, indo e vindo.', 'Todavía con tu palabra, nota la respiración, que va y viene.'],
      [100, '', '', ''],
      [12, 'Now let go of the word and stay a moment in silence. You can end with a prayer of your own.', 'Agora solte a palavra e fique um momento em silêncio. Você pode terminar com uma oração sua.', 'Ahora suelta la palabra y quédate un momento en silencio. Puedes terminar con una oración tuya.', 'crer'],
      [10, 'Now let go of the word and stay a moment in silence.', 'Agora solte a palavra e fique um momento em silêncio.', 'Ahora suelta la palabra y quédate un momento en silencio.', 'sem'],
      [20, '', '', ''],
      [6, "When you're ready, open your eyes.", 'Quando quiser, abra os olhos.', 'Cuando quieras, abre los ojos.'],
    ],
  },
  gratidao: {
    area: 'espirito', tipo: 'escrita', min: 3, notas: ['prGratidao'],
    nome: ['Three good things', 'Três coisas boas', 'Tres cosas buenas'],
    serve: ['At night, write three things that went well today and why.', 'À noite, escrever três coisas que foram bem hoje e por quê.', 'Por la noche, escribir tres cosas que salieron bien hoy y por qué.'],
    porque: ['An anxious mind scans for threats and skips what went well. Writing the good things, and what made them happen, balances that a little.', 'A mente ansiosa procura ameaças e pula o que deu certo. Escrever as coisas boas, e o que fez elas acontecerem, equilibra isso um pouco.', 'La mente ansiosa busca amenazas y se salta lo que salió bien. Escribir las cosas buenas, y qué las hizo posibles, equilibra eso un poco.'],
    limite: ['For anxiety and low mood the effect is small. Keep it as a light extra, not as the main practice.', 'Para ansiedade e humor baixo, o efeito é pequeno. Use como um extra leve, não como a prática principal.', 'Para la ansiedad y el ánimo bajo, el efecto es pequeño. Úsalo como un extra ligero, no como la práctica principal.'],
    campos: [
      ['um', ['1. What went well, and why?', '1. O que foi bem, e por quê?', '1. ¿Qué salió bien, y por qué?'], 2],
      ['dois', ['2. What went well, and why?', '2. O que foi bem, e por quê?', '2. ¿Qué salió bien, y por qué?'], 2],
      ['tres', ['3. What went well, and why?', '3. O que foi bem, e por quê?', '3. ¿Qué salió bien, y por qué?'], 2],
    ],
  },
};
PRATICAS.att.passos = passosATT();
