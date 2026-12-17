# Redefinição para tempo real — decisões de design (16/12/2026)

## O nome do jogo (decidido em 16/12/2026)

- O jogo se chama **RETRIEVERS** em inglês e **OS BUSCADORES** em
  português — deliberadamente NÃO é tradução literal: é o nome do
  ofício e da guilda em cada língua.
- As piadas oficiais do nome, para algum momento do jogo:
  - EN: "Yes, we are the Retrievers, and no, there are no dogs in
    the guild thus far."
  - PT: "Sim, nós somos os Buscadores, mas nossa busca não é bem
    espiritual, sabe?"

Registro da sessão de design de 16/12/2026, após a validação da arena em
tempo real no Tauri. Todas as decisões abaixo são do Anderson; onde um
padrão técnico foi assumido pelo assistente, está marcado como tal.
Isto substitui os conceitos de turno correspondentes do protótipo antigo
onde houver conflito.

Princípio permanente (correção do Anderson): o jogo é AUDIOVISUAL e
inclusivo — ele tem imagem e som, projetados juntos. O som nunca é o
jogo inteiro: é um dos canais, tão desenhado quanto o visual, para
quem enxerga e para quem não enxerga jogarem o mesmo jogo.

## Estado que motivou a redefinição

- A arena em tempo real (branch `feature/arena-tempo-real`) compilou via
  Tauri e abriu em janela desktop própria. Anderson validou jogando:
  combate lido pelo som funciona (passos, parede/caminho, anúncio de
  direção). Atacar o vazio para medir distância é técnica de spacing
  ("dar um confere"), não defeito.
- Cues de alcance separados e validados: runa aguda = inimigo no alcance
  E no arco à frente ("bate que pega"); som grave = inimigo no raio de
  contato, qualquer direção ("vai te encostar"). Um cue por significado.
- Ícones do Tauri, fonte do ícone e lockfiles (npm e Cargo) commitados
  pelo Anderson (`225225e`): o build é repetível.

## Conceito 1 — o custo do tempo

- Andar é grátis. Estamina cobra cavar e atacar.
- O resgate automático por estamina zerada MORRE como regra de sistema.
- No lugar: exaustão (consequência exata a calibrar: lento, sem
  cavar/atacar, vulnerável).
- O resgate vira ITEM comprável: um Truque do Armando (ver abaixo).
  Quando usado, tira o jogador de lá cobrando metade do lucro como
  pagamento. Punição automática vira decisão econômica.

## Conceito 2 — escavação (referência: minigame de escavação do Pokémon Reborn)

- Cavar ≠ bater: duas mecânicas, dois ritmos.
- Cavar = SEGURAR o Espaço sobre um ponto escavável (parede ou chão).
- O ponto escavável tem propriedades próprias, tipo HP/dureza: variação
  de quanto trabalho dá desenterrar cada coisa.
- A velocidade da escavação é governada pela EFICIÊNCIA da picareta.
- Pistas progressivas: conforme a cobertura sai, o jogo revela o que
  está enterrado aos poucos (no Reborn, o formato se desenha). Para
  quem joga ouvindo: sons de lasca que mudam conforme o material e o
  "descrever" ganhando detalhe em camadas.
- Golpe descuidado no item enterrado pode DANIFICÁ-LO: cavar rápido
  rende velocidade e risco; cavar em volta, com cuidado, extrai intacto.
  (Números finos — dano ao item, colapso de parede — a calibrar.)

## Conceito 3 — armadilhas em duas camadas

- Escondidas no ponto de escavação: as pistas progressivas também
  denunciam a armadilha; cavar com pressa dispara.
- Zonas no chão, depois de expostas: risco de posicionamento, lidas
  por aproximação (som/descrição), evitadas andando.

## Mapa de ações (escavação e combate)

- WASD/setas: andar. Ctrl direito: atacar (só combate).
- Espaço segurado: escavar — parede à frente ou chão sob os pés; o
  alvo é o ponto que está sendo mirado.
- Padrão técnico assumido pelo assistente (revisável): havendo parede
  escavável à frente E chão escavável embaixo, a parede tem prioridade.

## Conceito 4 — a saída (dungeon crawler clássico)

- A saída é um LUGAR que precisa ser achado.
- Ela pode estar: enterrada (escavar para revelar), trancada (precisa
  de chave) ou bloqueada (pedras/paredes removidas quebrando).

## Conceito 5 — quebrar × escavar

- Atacar (Ctrl direito) pedra, parede, caixote, barril etc. QUEBRA:
  abre caminho na hora, sem extração — o que estava enterrado se perde.
- Caixotes e barris são contêineres: quebrar é o jeito de abrir, e o
  conteúdo cai no chão.
- Escavar (Espaço) é o jeito lento e cuidadoso que preserva e informa.
- Dois verbos para o mesmo obstáculo: pressa ou patrimônio.

## Conceito 6 — inimigos e barulho (mescla de três modelos)

- Barulho É sistema: quebrar faz barulho alto e atrai inimigos num
  raio; escavar é discreto; passos, quase nada. Quebrar × escavar
  ganha a terceira dimensão: pressa, patrimônio e discrição.
- Inimigos territoriais: patrulham zonas e guardam pontos ricos.
- Andares com densidades diferentes: uns de exploração e leitura,
  outros com o combate como presença constante. Cada andar tem um
  temperamento.

## Armando, o Tatu (EN: Armando, the Armadillo)

- Quinto membro da guilda e LÍDER dela — e FUNDADOR: a guilda é dele.
  Mago aristocrata.
- Num mundo onde raças com traços de animais são normais, ele é
  peculiar pelo caminho inverso: virou meio-tatu numa tentativa falha
  de polimorfismo de uma bruxa — e leu o acidente como a oportunidade
  da vida dele. O mago é frágil por falta de treino físico; ele ganhou
  uma carapaça de brinde, que exibe com orgulho e mantém lustrosa.
- A bruxa NÃO tem importância pra ele: foi uma coisa que aconteceu,
  deveria ter sido ruim, não foi. A resposta dele foi invocar uma
  ilusão de um dragão pra pentelhar a vida dela — e seguir a vida
  dele, que incluiu fundar a guilda. Sem arco de vingança, sem trauma.
  Em algum momento do jogo ele comenta sobre ela, mas casualmente,
  como quem fala do tempo na mesa do café.
- A fundação: ele fundou a guilda SOZINHO, enquanto descobria as
  vantagens da nova forma. O raciocínio dele: se ele chegava onde as
  pessoas não conseguiam e lucrava com isso, dava pra ENSINAR outras
  pessoas a lucrarem também — até porque, honestamente, ele já é
  podre de rico. A guilda não nasce da necessidade dele de ganhar;
  nasce de ele poder bancar ensinar.
- Funções de jogo: treina o personagem, ensina skills, passa quests e
  vende pergaminhos — que ele chama de TRUQUES.
- O resgate é um Truque dele. Ele ensina, por exemplo, a desarmar
  armadilhas de origem mágica.
- Ensino distribuído: os outros membros também ensinam o que tem
  ligação com o ofício de cada um (Blake, o físico; Felix, o mágico;
  Wanda e Karha nas suas áreas).

## A guilda e o mundo

- Tese da guilda: seus membros são treinados para estar ONDE NINGUÉM
  QUER ESTAR — por motivos emocionais, financeiros, físicos etc.
  Campos de batalha pós-guerra, minas interditadas, ruínas esquecidas,
  florestas impenetráveis.
- Consequência estrutural: a mina é UM bioma entre vários, não o jogo
  inteiro. Cada tipo de lugar rejeitado é um ambiente com regras,
  riscos e temperamento próprios.
- Clientes: qualquer um que precise de um serviço inconveniente — um
  governante, um ricaço que só tem dinheiro e não consegue dar uma
  corridinha no jardim, um fazendeiro que conhece um desses lugares.
- Modelo de contrato: o cliente quer UM item específico; todo o resto
  que for encontrado é da guilda ("Eu só quero o rastelo encantado; os
  outros tesouros que encontrarem — e eu sei que vão — ficam pra
  vocês."). O item-alvo é a quest; o excedente é o motor de ganância
  e de risco de cada descida.

## Biomas: conjunto aberto

- Os biomas são VÁRIOS — pode ser praticamente qualquer coisa. Não
  há uma lista fechada: qualquer lugar onde ninguém quer estar pode
  virar missão (os exemplos dados — campo de batalha pós-guerra, mina
  interditada, ruína esquecida, floresta impenetrável — são instâncias,
  não o catálogo).
- Consequência de design: bioma não é um mapa desenhado à mão, é uma
  COMPOSIÇÃO dos sistemas que já existem — materiais de escavação com
  durezas e sons próprios, famílias de armadilhas (físicas/mágicas),
  temperamento e densidade de inimigos, regras de saída. Lugar novo =
  combinação nova do kit.
- KIT INICIAL (decidido): mina, campo de batalha e ruínas. A floresta
  impenetrável e outros lugares entram depois, pelo mesmo kit.
- O TUTORIAL é numa mina, e a mina é também o PRIMEIRO bioma jogável:
  é onde o jogador aprende escavar, quebrar, ler pistas e lutar.
- FÓRMULA BASE de todo bioma (invariante): algo para ESCAVAR,
  contêineres/obstáculos para QUEBRAR, coisas para ABRIR e interagir,
  ARMADILHAS e INIMIGOS. O que muda de um bioma pra outro é a mistura,
  os materiais e o temperamento — nunca o vocabulário de verbos do
  jogador.
- COMPOSIÇÃO = fórmula + RESKIN por encaixe: cada função tem a roupa
  do lugar. O contêiner quebrável que na mina é barril ou caixote,
  num castelo é um vaso, e assim por diante — mesma função, outra
  forma (e outros materiais, sons e resistências coerentes com ela).
- RESKINS do kit inicial (do Anderson):
  - MINA: rocha quebrável, caixa, barril, parede.
  - CAMPO DE BATALHA: destroços, carroça, tenda, esconderijo,
    caixote.
  - RUÍNA: vaso, urna, caixote, escombros, restos.
  - Há repetições entre biomas, e um conjunto UNIVERSAL que pode
    existir em todos: caixas, caixotes, baús.

## Missões: geradas e fixas

- As missões se classificam em SERVIÇOS (os contratos gerados, o
  ganha-pão) e CAMPANHA (as missões fixas, feitas à mão, que
  carregam a lore do mundo).
- Os biomas dos serviços vêm ALEATORIAMENTE, com uma regra
  anti-repetição: no máximo DUAS incidências seguidas do mesmo
  bioma — a próxima sorteada deve variar. Para liberar a missão
  de campanha de um bioma, é preciso primeiro vir (e jogar) um
  serviço naquele bioma. Ex.: é preciso vir um serviço na floresta
  para poder jogar a missão do dragão na floresta. A campanha não é
  um menu linear: ela é destravada pelo trabalho comum.
- Exemplo canônico — a floresta da bruxa: uma missão fixa na floresta
  onde a bruxa mora. Explorando, o jogador dá de cara com o dragão
  correndo atrás dela. O jogador não sabe que ele é inofensivo; o
  personagem também não; a bruxa, menos ainda. O encontro se joga
  como um dragão de verdade.
- Ao voltar à guilda, o Armando abre o diálogo (texto do Anderson):
  "Ah, você viu o dragão? Bonito né? Garanto que para alguém que não
  fosse ciente da situação ele pareceria desconfortavelmente
  perigoso, mas cá entre nós, um segredo, é uma ilusão que deixei
  para a bruxa se divertir. Eu poderia ter empregado violência, de
  fato, mas acredito que assim é mais, engenhoso."
- Ou seja: a ilusão continua lá, anos depois, ainda perseguindo a
  bruxa. A "vingança" do Armando é uma peça pregada eterna — e o
  jogador a viveu por dentro antes de saber.

## A guilda como área navegável

- A guilda deixa de ser um menu gigante e vira uma ÁREA NAVEGÁVEL:
  o jogador anda pela sede (mesmo motor da mina), fala com os
  personagens nos seus postos e acessa o que precisa andando.
- ENTER é a tecla universal de interação: conversa, confirma coisas,
  abre baús, portas etc.
- Depósito pessoal na sede, em duas peças: o COFRE guarda dinheiro;
  o BAÚ guarda suprimentos e itens. O que está guardado está a salvo.

## Consequência da morte (indefinida no jogo antigo; definida agora)

- Morreu ("foi de base"), perde o que está CARREGADO no inventário
  (itens e dinheiro não guardados).
- O que está EQUIPADO fica (picareta, traje e o que estiver equipado).
- O que está no cofre/baú está safe — daí o hábito que o jogo ensina:
  guardar dinheiro e suprimentos antes de descer.
- O Truque de resgate do Armando é o seguro contra esse desfecho:
  sair antes, pagando metade do lucro, em vez de perder a carga toda.

## Save e o ritmo da missão (bancar ou seguir)

- O jogo SALVA SOZINHO ao visitar a guilda. Não há save manual nem
  save no meio da missão.
- Uma missão é um mapa de vários níveis. A cada mudança de nível, o
  jogador PODE voltar à guilda (salva, guarda, se reequipa) — ou
  seguir sem salvar.
- Seguir sem salvar AUMENTA A QUALIDADE DO LOOT dos níveis seguintes,
  mas acumula risco: o que não foi bancado na guilda está em jogo
  (e a morte cobra a carga do inventário, como definido acima).
- A decisão recorrente do jogo é: bancar o que já ganhou ou apostar
  mais um nível pela qualidade do que vem?

## Características do personagem e crescimento

- Ficha base — Corpo: Vida, Estamina, Velocidade de movimento.
  Ofício: Eficiência de escavação, Dano de ataque, Defesa (o traje).
  Carga: Mochila.
- Mochila inicial: 8 espaços (a antiga, 5, era apertada demais).
  TESOUROS ocupam espaço no inventário: carregar tesouro compete com
  carregar suprimento, e é aí que mora a decisão de campo.
- Karha ensina AVALIAR: com a skill, o jogador avalia o tesouro na
  hora, ainda na mina, e decide se vale o espaço ou se é melhor
  procurar outro. Sem ela, o valor de um tesouro só se descobre na
  guilda — a skill transforma triagem em decisão informada.
- Crescimento HÍBRIDO, em duas moedas: o personagem precisa de
  EXPERIÊNCIA para poder aprender e de DINHEIRO para pagar para
  aprender. XP (ganho nas missões) destrava a elegibilidade; moedas
  pagam quem ensina — sempre alguém da guilda, cada um na sua área
  (Armando, skills e o mágico dele; Blake, o físico; Felix, o mágico
  de equipamento; Wanda e Karha nas suas). Sem as duas moedas, não
  aprende: experiência sem dinheiro não paga o mestre, dinheiro sem
  experiência não tem o que ser ensinado ainda.

## Avatares: diferenciação além do visual

- Os 4 avatares (raposa, humano, anão, canário) têm UM traço-
  assinatura cada — ênfase de estilo, nunca escadinha de atributos
  (nada de "escolha certa"):
  - RAPOSA — Ouvido fino: passos e sons de inimigos audíveis de
    mais longe.
  - ANÃO — Braço de pedra: mais força de escavação contra rocha e
    parede.
  - CANÁRIO — Sentido de perigo: aviso prévio de armadilha escondida
    e de ar ruim (o canário da mina, neste mundo, é uma pessoa).
  - HUMANO — Versátil: aprende skills com desconto de XP.

## O protagonista

- A clássica história do aventureiro que era "abusado demais pra ser
  um cidadão comum, e pouco épico pra ser um herói". Soube da guilda —
  os caras que fazem o trabalho sujo, mas não são vistos como os
  sujeitos sobre quem as pessoas cantam — e entrou pra ela.
- Vale como arquétipo de fundo de qualquer personagem criado pelo
  jogador: nem cidadão, nem herói — gente da guilda.

## Números v1 — escavação (aprovado)

- Fórmula: tempo = dureza do alvo ÷ força de escavação.
- Picareta inicial sem treino: força 10/s. Treino/melhoria: +25% por
  nível.
- Dureza do alvo padrão por faixa de profundidade: 40, 60, 90, 135
  (+50% por faixa).
- Sensação-alvo: no nível certo, ~4,0s por ponto padrão; uma faixa
  atrás, 6,0s; duas faixas atrás, 9,0s (soft gate); acima do alvo,
  acelera abaixo de 4s.

## Números v1 — combate (aprovado)

- Proporções da arena (validadas jogando), escala ajustada: dano 1
  com picareta era pouco; a proporção ficou, os valores subiram.
- Dano do golpe base: 10. Inimigo básico (Slime): 30 de vida =
  3 golpes. Vida do jogador: 100. Dano de contato do básico: 12 =
  aguentar ~8 encostadas. Ritmo do golpe: 0,35s.
- A arena mantém os valores dela até a fatia de integração, quando
  passa a usar esta escala.

## Números v1 — energia (provisório: validar jogando)

- Total: 100. Cavar: 5/s (ponto padrão de 4s = 20; cinco pontos com
  a barra cheia). Golpe: 4 por golpe. Recuperação: parado, 12/s após
  1,5s sem gastar. Exausto a 0: sem cavar/atacar e lento até voltar
  a 30 (o segundo fôlego).
- Status: bom no papel; a palavra final é do teste jogado, como tudo
  neste projeto.

## Números v1 — economia (aprovado)

- Âncoras do Anderson: "profundidade" é o nome da DIFICULDADE do
  mapa (a progressão não é vertical); um nível comum, sem tesouros
  raros nem modificadores excepcionais, rende 20–40 moedas. Melhorias
  e equipamentos novos são compra PLANEJADA: nem troco, nem moagem
  eterna — e quem conhece combinações boas anda mais rápido.
- Derivados: consumível básico 10–15; melhorias por nível 60 / 120 /
  220 / 380; skill nova 80–150 (mais o XP de elegibilidade); Truque
  comum 40–100; Truque de resgate 150; equipamento novo 250–500.
  Missão comum (3–5 níveis) rende ~90–180 em loot vendido, mais o
  pagamento do contrato.

## Skills: núcleo fixo + gerador com gramática

- Cada membro tem SKILLS-NÚCLEO fixas, escritas à mão — a identidade
  de quem ensina (Avaliar, da Karha; desarmar armadilhas mágicas, do
  Armando). Essas se assinam, não se geram.
- Fora do núcleo, um GERADOR compõe skills a partir de peças
  aprovadas do domínio de cada membro: verbo do jogo + alvo +
  condição + magnitude sorteada dentro de faixa balanceada.
- Regra de ouro: o gerador nunca inventa vocabulário novo — só
  combina o que já existe no jogo. Assim toda skill gerada é
  balanceável (peças têm custo e faixa conhecidos) e jogável pelo som.
- O modelo casa com o estoque rotativo (a oferta de ensino muda a
  cada visita) e com a reserva (dá pra reservar a skill gerada
  perfeita pra sua build).
- Tamanho sob controle: NÃO há uma gramática por personagem. Há UMA
  gramática compartilhada (verbos, alvos, condições e magnitudes
  globais) e cada membro tem só um FILTRO DE DOMÍNIO, de uma linha —
  que pode crescer com o tempo:
  - Blake (metal/força): golpear, quebrar, empurrar, resistir ·
    inimigos, obstáculos, metal.
  - Wanda (ervas/cuidado): coletar, regenerar, resistir ·
    ingredientes, vida, energia, venenos.
  - Felix (invenção/sentidos): enxergar, detectar, abrir ·
    escuridão, mecanismos, contêineres.
  - Karha (valor): avaliar, carregar, negociar · tesouros, mochila,
    preços.
  - Armando (ilusão/magia): atrair, desarmar, enganar · inimigos,
    armadilhas mágicas, atenção.
- O gerador é camada posterior: as skills-núcleo sustentam a
  primeira versão jogável sozinhas.

## Skills-núcleo dos membros (uma assinatura de cada)

- KARHA — AVALIAR: avaliar um tesouro em campo, sem ter que levá-lo
  à guilda.
- WANDA — COLETAR: coletar ervas e outros ingredientes nos locais
  onde fizerem sentido. Consumir ingredientes crus equivale a buffs
  de efeito REDUZIDO (ex.: regeneração de energia) — a versão de
  campo, mais fraca, do que a Wanda prepara direito.
- BLAKE — ATAQUE PODEROSO: +30% do dano da arma equipada, com chance
  de empurrar o inimigo para trás.
- FELIX — OLHO DE GATO: enxergar no escuro sem usar fonte de luz.
  (Implica o sistema de escuridão: há lugares escuros, e fonte de
  luz é um recurso — a menos que se tenha os olhos dele.)
- ARMANDO — OURO DE TOLO: cria no chão algo brilhante e sem valor,
  que ATRAI inimigos por um tempo. Isca e distração: conversa direto
  com o sistema de barulho/atenção dos inimigos.

## Truques do Armando — primeiros da lista

Pergaminhos de uso único. A RÉGUA dos Truques (correção do Anderson):
truque é utilidade ESTREITA, de um alvo só — nunca um interruptor que
desliga um sistema inteiro (nada de desligar o barulho, a exploração
ou o risco de cavar), e nunca a skill de outro membro em versão
alugada. Os três abaixo são a prateleira por enquanto:

- IDENTIFICAR: revela detalhes sobre itens mágicos.
- RESGATE: leva de volta à guilda ao custo de metade do lucro
  (o seguro já definido no Conceito 1, agora com nome e prateleira).
- FANTASMA: permite atravessar um obstáculo sem quebrá-lo — sem
  barulho, sem perder o que houver nele, sem deixar caminho aberto.

## Energia (ex-estamina)

- "Estamina" passa a se chamar ENERGIA: um recurso só, que cobre
  habilidades físicas E mágicas. Os números v1 da tabela abaixo
  valem para energia, sem mudança de valores.

## Lojas dos NPCs: estoque rotativo e reserva

- A cada visita à guilda, o inventário à venda dos NPCs é NOVO
  (estoque rotativo): voltar à sede é também ver o que chegou.
- Exceção: o jogador pode pedir para RESERVAR um item — reservado,
  ele espera em vez de girar com o estoque. Manter a reserva custa
  TAXA de 10% do preço do item a cada duas visitas à guilda ("uma
  babaquice controlada", nas palavras do Anderson); não pagou no
  marco, a reserva cai e o item volta a girar.
- Limite: UMA reserva por vez. "Já tamo sendo gente boa."

## Tutorial — parte 1: as boas-vindas (roteiro do Anderson)

- Pós-criação do personagem: o personagem está na guilda. Armando se
  apresenta, apresenta os demais e dá as boas-vindas; os demais
  também cumprimentam o jogador, cada um na sua voz:
- WANDA: acolhedora — recebe o jogador como se fosse da família.
- BLAKE: forte e animado — diz que o que o metal puder fazer, ele
  aprende para ajudar a guilda.
- KARHA: faz um trocadilho — diz que vê um futuro BRILHANTE para o
  jogador.
- FELIX: diz que os gatos podem ser curiosos porque têm muitas vidas,
  mas que o jogador pode ser curioso porque as invenções dele vão
  ajudar. (Traço felino confirmado no Felix.)
- (Continuação do roteiro vem do Anderson em seguida.)

## Tutorial — parte 2: a mina de treinamento

- Armando anuncia que vai levar o jogador à mina de treinamento, e o
  tutorial começa nela.
- Ele entrega ao jogador UMA poção de vida e UMA de estamina.
- Armando acompanha por mensagens diretas ao jogador, instruindo
  passo a passo ("aperte Espaço para cavar", etc.).
- PRIMEIRO NÍVEL: só escavar até achar a saída — sem paredes e sem
  inimigos ainda. Uma mecânica por vez, na ordem do jogo.

## Tutorial — parte 3: risco, recompensa e o segundo mapa

- Depois da saída do nível 1, Armando explica "as peças que a sorte
  prega": quanto mais risco se corre, melhor tende a ser a
  recompensa — mas um bom BUSCADOR sabe quando não querer arriscar
  as suas. (Buscador é o nome de quem faz esse ofício: é o que o
  jogador é.) É a aula do bancar-ou-seguir, dada como filosofia antes
  de virar sistema.
- SEGUNDO MAPA: entram paredes, obstáculos e contêineres — tanto os
  quebráveis quanto os interativos. Os verbos quebrar e abrir se
  apresentam aqui.

## Tutorial — parte 4: o exame (mapa final)

- Armando avisa que o jogador precisará de fibra para encarar o
  poderoso guardião do tesouro — que, no caso, é algo INVOCADO pelo
  Felix que nem o próprio Felix sabe o que é: o último não resistiu
  à empolgação do último aventureiro. (O Felix tentou explicar que
  um Buscador não é bem um aventureiro, mas enfim...)
- O jogador explora o local: um REMIX dos tutoriais anteriores,
  desta vez SEM pausa para explicação — é o exame.
- No fim: uma SLIME GRANDE (o "guardião"), um BAÚ e uma CHAVE para
  abrir a porta de saída — combate, interação e saída trancada,
  juntos, sem ninguém segurando a mão.
- Ao concluir, Armando volta para a guilda e explica os sistemas:
  upgrades, skills, lojas etc. Os meta-sistemas são ensinados DEPOIS
  do exame de campo, na sede.

## Números v1 — skills e Truques (aprovado)

- Energia das skills-núcleo: Avaliar 3 por uso; Coletar 5 por coleta;
  Ataque Poderoso 12 por golpe; Olho de Gato 8 para ativar + 1/s
  enquanto ativo; Ouro de Tolo 20 por conjuração.
- Preços dos Truques: Identificar 40; Fantasma 80; Resgate 150.

## Fatia 1 VALIDADA jogando (16/12/2026, noite) — regras finais da mina de treinamento

- ESCAVAÇÃO POR TOQUE (não segurar): um aperto de Espaço começa a
  cavar o spot e o processo continua sozinho; outro aperto, ou andar,
  interrompe. Motivo: segurar a tecla inunda o NVDA de input repetido
  e o anúncio do resultado não é lido. O progresso parcial PERSISTE
  na célula (buraco pela metade continua pela metade ao retomar).
- O nível é ESPAÇO ABERTO com ÁREAS ESCAVÁVEIS delimitadas (não um
  maciço sólido — isso virava moagem). A área se anuncia nos dois
  canais: destaque visual e passo com som de terra ao pisar; um
  farfalhar curto confirma a célula escavável ao entrar nela.
- PAREDE NÃO DESLIZA: bateu, parou nos dois eixos; o jogador vira e
  segue. (Deslize desmontava o mapa mental de quem lê pelo som.)
- ACHOU, ANUNCIA; NÃO ACHOU, SILÊNCIO: se a escavação render alguma
  coisa, o jogo anuncia o achado; se não render, a AUSÊNCIA de
  mensagem é a informação — nada de "você não achou nada" repetido.
- Saída revelada tem farol sonoro (bip curto periódico, espacializado)
  para ser reencontrada pelo ouvido. Chão já escavado tem passo oco
  próprio. Todos os sons novos nascem de receitas Genny próprias —
  NUNCA distorcer/repitchear WAV já gerado (regra do projeto).
- Com isso, o tutorial do Armando (mina de treinamento, nível 1)
  está CONCLUÍDO e validado. Próxima fatia natural: o mapa 2 do
  tutorial (paredes, obstáculos e contêineres quebráveis/interativos).

## Pendentes (só implementação — o design fechou)

- A CAMADA VISUAL é parte do jogo, não enfeite: os círculos da arena
  são só teste. A integração inclui arte de verdade para avatares,
  personagens, cenários dos biomas e a guilda — o jogo se vê tão bem
  quanto se ouve (princípio audiovisual registrado no topo).

- (As calibragens finas — exaustão, dano ao item enterrado, colapso
  de parede, raios — nascem com os valores v1 deste documento e se
  ajustam jogando.)
