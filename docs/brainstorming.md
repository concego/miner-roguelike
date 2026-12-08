# Brainstorming — Miner Roguelike

## Premissas confirmadas

- O jogo é um roguelike de campo minado.
- Não haverá minas literais. A terminologia deve usar conceitos como armadilhas ou bombas de energia.
- Encontrar uma armadilha não significa necessariamente que a run acabou.
- As consequências dependem do tipo e do nível da armadilha, além da profundidade atual.
- Armadilhas de dano puro causam dano ao jogador, mas uma única delas não causa dano suficiente para encerrar a run.
- Todos os assets do jogo devem ser gerados no código.
- Na primeira execução, o jogo deve permitir escolher entre inglês e português. A estrutura deve permitir adicionar outros idiomas caso os jogadores peçam.

## Fluxo de abertura e menus acordados

- Na primeira execução, apresentar a tela de seleção de idioma, com inglês e português disponíveis, e salvar a escolha nas preferências. Nas execuções seguintes, usar o idioma salvo; o jogador pode alterá-lo em **Opções > Idioma**.
- Após a seleção, levar o jogador ao menu inicial.
- O menu inicial terá as opções: **Novo jogo**, **Carregar jogo**, **Opções**, **Créditos** e **Sair**.
- **Opções** apresenta categorias separadas: **Áudio** e **Idioma**. Cada categoria abre sua própria tela de configurações, com retorno à lista de categorias.
- Em **Idioma**, o jogador poderá trocar o idioma selecionado.
- Em **Áudio**, o jogador poderá ajustar separadamente os volumes da música e dos efeitos sonoros.

## Fluxo de exploração e placa de runas acordados

- A profundidade conta os níveis concluídos: a primeira geração começa em profundidade **0**, e cada nível concluído aumenta a profundidade em **1**. A dificuldade deve crescer com a profundidade. O level 1 é o tutorial; o level 2 é um mapa regular, mas também **4×4**. O tamanho aumenta uma célula por lado a cada três profundidades: profundidades 0–2 usam 4×4; 3–5, 5×5; 6–8, 6×6; 9–11, 7×7; 12–14, 8×8; e 15 em diante, 9×9. O tamanho máximo inicial é 9×9.
- Todo mapa gerado deve ter exatamente uma saída. Poções de estamina e de vida devem ter chances altas de aparecer, sem excluir outras consumíveis; os percentuais exatos ainda não foram definidos e a regra de probabilidades ainda não está implementada.
- Não há bloqueios que impeçam o avanço do jogador pelo mapa. Ele pode tentar escavar diretamente até encontrar a saída, sem precisar explorar ou recolher outros conteúdos.
- Avançar dessa forma é permitido, mas a dificuldade aumenta nos níveis seguintes e o jogador deixa de obter os tesouros que não escavou.

- Para escavar uma célula, o jogador precisa se deslocar até ela no modo de exploração. Ao escavá-la, seu conteúdo é revelado e, quando aplicável, seu efeito é ativado; cada escavação avança um turno.
- Cada passo que o jogador dá pelo tabuleiro também avança um turno. A orientação do personagem acompanha a direção do seu movimento.
- O jogador usa um equipamento chamado **placa de runas**, com um efeito passivo e um ativo.
- **Efeito passivo:** depois que o jogador escava uma célula, a placa analisa as células à frente, à direita e à esquerda do personagem e informa apenas se há perigo entre as células analisadas; não identifica o tipo de perigo nem revela qual célula o contém. O triângulo de análise aponta sempre para a frente do personagem. A placa é a justificativa dentro do mundo para as pistas de proximidade do Campo Minado. Melhorias da placa aumentam a eficiência das informações que ela fornece.
- **Efeito ativo:** pode ser acionado sem escavar e usa a posição e a orientação atuais do personagem para analisar as células à frente, à direita e à esquerda. O triângulo aponta para a frente do personagem; a placa revela e marca o conteúdo dessas células, sem escavá-las nem ativar seus efeitos.
- Os usos do efeito ativo são limitados. A placa inicial tem apenas um uso, e os usos voltam quando o jogador finaliza um nível. O atalho P pode ativá-la sem alternar o modo de visualização, e o efeito tem feedback sonoro.
- A bússola aponta aproximadamente na direção da saída conforme o jogador se move pelo tabuleiro. O jogo começa sem bússola; quando o jogador a obtiver, poderá consultá-la no modo de visualização. Inicialmente, a indicação não é exata; melhorias tornam a direção indicada mais precisa.
- O jogador deve escavar até encontrar a saída do nível. Para sair da área, precisa concluir o level ou falhar nele.
- Se a vida do personagem chegar a zero, ele morre e a run termina. Ainda não foi decidido o que, entre os itens, recursos e progresso obtidos na run, permanece ou é perdido após a morte.
- Ao encontrar a saída, pode escolher voltar à guilda para vender os tesouros, fazer melhorias de equipamento e realizar outras atividades disponíveis.
- Se o jogador escolher continuar explorando após descobrir a saída, Espaço sobre a saída já escavada reabre as opções de saída. Isso é uma interação com a saída descoberta, não uma nova escavação, e não consome estamina nem turno nem restaura novamente os recursos. Outras células escavadas continuam sem permitir nova escavação.
- Se escolher continuar para o próximo nível, aplica-se um bônus à quantidade de moedas e ao valor dos tesouros nesse nível.

## Escavação, tesouros e melhorias acordados

- Ao escavar uma célula sem armadilha, o jogador pode encontrar tesouros ou consumíveis.
- Tesouros incluem moedas e objetos que possam ser vendidos.
- Os consumíveis incluem poções e elixires com efeitos definidos abaixo.

### Consumíveis definidos

- **Poção de estamina:** recupera estamina; quantidade ainda a definir.
- **Elixir da salamandra:** concede imunidade ao fogo por 3 turnos.
- **Elixir do urso:** permite escavar uma célula congelada.
- **Elixir do cavalo:** concede imunidade ao veneno por 3 turnos.
- Ao concluir uma área, o jogador pode vender os tesouros e investir o valor obtido em melhorias de equipamento.
- A lista de tesouros, consumíveis e melhorias ainda não está fechada.

## Equipamentos e categorias de upgrade acordados

### Equipamentos definidos até o momento

- **Mochila:** define a capacidade do inventário.
- **Traje de minerador:** oferece proteção contra armadilhas e afeta a vida do personagem.
- **Picareta:** afeta o consumo de estamina ao escavar.

A lista de equipamentos pode ser ampliada futuramente.

- Os equipamentos poderão oferecer proteção contra armadilhas, reduzindo o dano recebido ou a duração dos efeitos; aumentar a capacidade do inventário; ou melhorar a eficiência do gasto de estamina.
- As categorias de upgrade inicialmente consideradas são: aumentar o nível da placa de runas; melhorar a bússola que ajuda a encontrar a saída, tornando suas indicações mais exatas conforme o nível; aprimorar aspectos individuais dos equipamentos; e aumentar a vida ou a estamina máximas do personagem.
- Essas categorias não fecham o sistema: outras possibilidades podem ser acrescentadas futuramente.

## Recursos iniciais do jogador acordados

- A ficha do jogador terá **vida** e **estamina** como recursos principais.
- Valores iniciais para teste: **50 de vida** e **50 de estamina**. Esses valores poderão ser ajustados conforme os testes.
- Cada escavação e cada passo pelo mapa consome **1 ponto de estamina**.
- Equipamentos e consumíveis poderão aplicar modificadores a esses recursos ou conceder outros efeitos.
- Se o jogo incluir combate, será necessário reavaliar e ampliar a ficha do jogador; atributos adicionais ainda não foram definidos.
- A existência e o formato do combate continuam em aberto.

## Tipos de armadilha iniciais

- A profundidade do nível pode alterar o alcance ou a quantidade de células afetadas pelos efeitos de área das armadilhas, incluindo congelamento, veneno, fogo e tremor. Os valores e a progressão específicos ainda serão definidos.

- **Dano puro:** causa dano ao jogador. Uma única armadilha desse tipo não causa dano suficiente para encerrar a run.
- **Bomba de gelo:** congela as células em volta por uma quantidade de turnos que depende do nível da armadilha. Enquanto estiver congelada, uma célula não pode ser escavada.
- **Bomba de veneno:** causa dano por turno e afeta a área em volta. O jogador precisa sair do alcance para parar de receber dano.
- **Bomba de fogo:** causa dano ao jogador e revela as células em volta. O conteúdo das células atingidas é anulado: armadilhas queimadas não afetam o jogador, e bônus em células queimadas são perdidos.
- **Tremor:** causa dano reduzido e revela inicialmente um círculo de células em torno da armadilha; o alcance pode mudar conforme aumenta a profundidade do nível.

## Alternância entre exploração e visualização

- Na versão para PC, a tecla **Tab** alterna entre os modos de exploração e visualização.
- Na versão para celular, um botão executa a mesma alternância.
- O modo de exploração permite mover o personagem pelo tabuleiro; para escavar uma célula, o jogador precisa andar até ela.
- O modo de visualização serve para observar o tabuleiro; o personagem não se move e não gasta estamina. A placa de runas pode ser consultada em qualquer modo; a bússola, se obtida, continua sendo consultada no modo de visualização.

## Controles de PC acordados

- Somente **I** abre o inventário de consumíveis. As teclas **C**, **G**, **H** e **L** apenas consultam/anunciam informações; não abrem inventários nem menus.

- **Espaço:** escava a célula onde o personagem está.
- **Setas:** no modo de exploração, movem o personagem; no modo de visualização, percorrem o mapa sem mover o personagem. Em menus, **Seta para cima/baixo** navega pelas opções.
- **Enter:** confirma a opção selecionada em menus; com o inventário aberto, usa o consumível selecionado.
- **Esc:** retorna ao menu anterior; durante a partida, abre o menu de pausa com as opções **Opções**, **Continuar** e **Sair**.
- **Tab:** alterna entre exploração e visualização.
- **P:** ativa a placa de runas em qualquer modo para revelar e marcar o conteúdo das três células no triângulo à frente, à direita e à esquerda do personagem; não escava nem ativa os efeitos das células. A ativação tem efeito sonoro próprio.
- **N:** no modo de visualização, consulta a bússola, caso o jogador já a tenha obtido.
- **I:** abre o inventário de consumíveis.
- **C:** consulta a coordenada atual.
- **G:** anuncia somente o ouro e os tesouros obtidos no level atual, incluindo o valor de venda dos tesouros; não anuncia o saldo acumulado de outros levels.
- **H:** consulta a saúde e a estamina atuais.
- **L:** consulta o level atual.
- **E:** abre um menu de consulta que mostra os equipamentos e upgrades atuais; não permite alterá-los.
- **D:** anuncia o efeito do consumível, equipamento ou melhoria que estiver selecionado/em foco; não abre uma tela separada. No inventário, descreve o consumível focado; na tela de equipamentos ou na guilda, descreve o equipamento ou melhoria focados.

## Direção de interface e apresentação visual acordada

- Gerar o tabuleiro visual com SVG por código e manter uma grade DOM semântica sincronizada para interação e leitura por tecnologias assistivas. Textos, estados, controles e informações essenciais devem estar disponíveis sem depender de interpretação visual do SVG.
- Criar identidade visual própria com CSS, para que a interface do jogo não pareça uma página web convencional.
- Gerar ilustrações e elementos gráficos do jogo em SVG por código, priorizando formas, componentes e efeitos reutilizáveis em vez de desenhar cada elemento isoladamente.
- Revisar o resultado visual com capturas de tela e descrições concretas de composição, cor, contraste, hierarquia e espaçamento. A avaliação visual automatizada não substitui o feedback direto de pessoas que possam avaliar a aparência.
- A experiência deve oferecer o mesmo conteúdo e as mesmas mecânicas a jogadores cegos e videntes. Cor não pode ser o único sinal de um estado visual; ícones e estados do tabuleiro também têm descrições semânticas na camada DOM. O teste manual com leitor de tela e a avaliação visual de pessoas videntes continuam necessários.

## Tecnologias acordadas

- **SVG gerado em tempo de execução** compõe os gráficos do tabuleiro, sem depender de um Canvas para a informação ou apresentação gráfica principal.
- **Tauri** será usado para empacotar as versões de aplicativo, incluindo os alvos planejados de Windows e Android. A base de empacotamento continua planejada, mas ainda não foi compilada ou testada.
- A versão web será executada diretamente no navegador.
- É aceitável aumentar o tamanho do ZIP de distribuição para incluir os componentes necessários ao funcionamento da versão Tauri.
- A renderização visual inicial com Phaser/Canvas foi substituída por SVG para cumprir a decisão visual e preservar um tabuleiro visualmente atraente, separado da grade semântica acessível.

## Direção de áudio acordada

- As músicas e os efeitos sonoros devem manter um estilo retrô.
- Criar as músicas e os efeitos sonoros como especificações JSON para o Genny e renderizá-los em arquivos WAV antes da distribuição do jogo.
- O jogo controla quando cada WAV começa, para, repete ou tem seu volume ajustado, conforme o estado e os eventos do jogo.
- O plano completo prevê uma faixa musical para cada contexto: menu inicial, níveis e guilda (onde ocorrem as melhorias). Uma faixa por contexto é suficiente.
- Para o primeiro teste, incluir a música do level; a música do menu inicial será acrescentada depois.
- Todas as ações e todos os eventos do jogo devem ter sons correspondentes, para que o áudio acompanhe a interação e o estado da partida. Navegação entre opções, confirmação e voltar/cancelar devem ter sons próprios; resultados da escavação (célula vazia, moedas, tesouro, consumível e saída) também devem ser distinguíveis entre si.
- Para o primeiro teste, preparar sons para passos, coleta, cada tipo de armadilha incluído, escavação, resultados de escavação e ações básicas dos menus; os demais sons serão adicionados conforme os eventos entrarem no jogo.
- O jogador não precisa ter Python nem Genny instalado: o jogo distribui e reproduz os arquivos de áudio já gerados.
- Não haverá falas sintetizadas no jogo; os textos serão apresentados para leitura pelo leitor de tela.
- As receitas e os WAVs do primeiro protótipo foram gerados e estão integrados. Ainda faltam teste auditivo do jogador e validação da mixagem; a música de menu e guilda continua pendente.

## Resgate ao zerar estamina

- Quando a estamina chega a zero após concluir um passo ou uma escavação, o jogador é resgatado para a guilda em vez de morrer por falta de estamina.
- O resgate preserva metade (arredondada para baixo) do ouro obtido no level e reduz pela metade (arredondada para baixo, por tesouro) o valor de venda dos novos tesouros. Consumíveis coletados não são cortados pelo resgate.
- O atalho **G** acompanha apenas os ganhos do level corrente; ao iniciar outro level, seu contador começa novamente.
- A perda de saúde até zero continua sendo uma condição independente que encerra a run.

## Base inicial de balanceamento para testes

Os valores abaixo são a base aprovada para os primeiros testes de jogabilidade, não números finais. Devem ser revistos conforme os resultados dos testes.

### Geração do primeiro tabuleiro de teste

### Configuração atual do tutorial compacto

- Os levels 1–3 usam grade **4×4**; apenas o level 1 é o tutorial. O segundo mapa é uma geração regular de 4×4. Depois, o tabuleiro cresce conforme a profundidade acordada até 9×9. A posição inicial é segura e os conteúdos são embaralhados.
- Nos mapas compactos atuais abaixo de 9×9, a composição mantém uma armadilha de cada tipo, uma saída, duas células de moedas, um tesouro e um consumível de cada tipo inicial; as células restantes ficam vazias, incluindo a posição inicial segura. A Poção de estamina fica presente nesta configuração. A chance alta de poções de vida/estamina é uma regra de design ainda pendente de implementação e de percentuais.

- Ao chegar ao tamanho máximo, o tabuleiro tem **9×9 células**, com o jogador iniciando no centro em uma célula vazia e segura.
- A posição da saída e dos conteúdos é sorteada novamente para cada mapa; não há mapas predefinidos ou padrões fixos.
- A composição de teste do mapa 9×9 é: **2** armadilhas de dano puro, **2** bombas de gelo, **2** bombas de veneno, **2** bombas de fogo, **2** tremores, **1** saída, **5** células de moedas, **3** tesouros, **4** consumíveis (um de cada tipo inicial) e **58** células vazias, incluindo a posição inicial segura.
- Se a estamina chegar a zero, o jogador não pode andar nem escavar; ainda pode usar uma Poção de estamina, se tiver uma.
- Esses são parâmetros para o primeiro teste; poderão ser revistos depois de jogarmos.

### Ritmo e recursos

- O personagem começa com **50 de vida máxima** e **50 de estamina máxima**.
- Cada escavação e cada passo consome **1 ponto de estamina**.
- A estamina é restaurada ao concluir cada nível.
- **Veneno no primeiro protótipo (regra provisória):** a área contaminada permanece na célula da armadilha e causa dano em cada turno em que o jogador estiver dentro do alcance; sair interrompe o dano enquanto estiver fora, e voltar à área volta a expô-lo. A persistência e os valores ainda precisam ser validados em teste.
- Como meta inicial de ritmo, o caminho direto até a saída deve exigir aproximadamente **25–30 ações**; explorar tesouros ou reposicionar-se pode acrescentar cerca de **10–15 ações**.
- A **Poção de estamina** recupera **20 pontos**.

### Valores-base das armadilhas

- **Dano puro:** base provisória de **18 de dano**.
- **Bomba de gelo:** congela as células afetadas por **2 turnos**, sem dano inicial.
- **Bomba de veneno:** base provisória de **6 de dano por turno** enquanto o jogador permanecer dentro do alcance; a armadura reduz esse dano.
- **Bomba de fogo:** base provisória de **14 de dano**, revela as células afetadas e anula o conteúdo delas.
- **Tremor:** base provisória de **10 de dano** e revela as células afetadas.
- Os valores de dano foram elevados para que, diante dos **50 pontos de vida iniciais**, encontrar perigos tenha custo relevante e incentive evitá-los. A armadura continua reduzindo o dano e pode chegar a 30%; melhorias de vida máxima dão mais margem de sobrevivência. Todos esses números continuam sujeitos a revisão após playtest.
- Para os efeitos de área iniciais, usar como hipótese de teste um alcance de **1 célula**. Numa grade quadrada, considerar inicialmente as quatro células ortogonais vizinhas; diagonais e geometria definitiva ainda devem ser validadas.

### Progressão dos efeitos por profundidade

- Como base de teste, aumentar o dano em **15% a cada 3 níveis**, arredondando para cima.
- Como base de teste, aumentar o alcance em **1 célula a cada 5 níveis**.
- Limitar inicialmente o dano de uma única armadilha a **30**, preservando a regra de que uma armadilha de dano puro não encerra a run sozinha.
- Ainda precisa ser testado se o nível próprio da armadilha acrescentará outro modificador além da profundidade.

### Equipamentos e melhorias

- **Mochila:** capacidade inicial de **5 espaços**; cada melhoria acrescenta **2 espaços**.
- **Traje de minerador:** cada melhoria reduz em **10%** o dano de armadilha recebido, até o máximo inicial de **30%** de redução.
- **Picareta:** custo-base de **1 estamina** por ação; melhoria candidata torna gratuita uma a cada **5ª**, depois **4ª** e **3ª** escavação. O efeito aplica-se a escavações; não altera o custo dos passos.
- **Placa de runas:** começa com **1 uso ativo por nível**, recarregado ao concluir o nível. Como melhoria informativa candidata, passar de indicar apenas presença de perigo a indicar quantas das três células analisadas são perigosas.
- **Bússola:** começa indicando uma direção aproximada; melhorias reduzem sua margem de erro, ainda sem escala numérica definida.
- Melhorias de vida máxima acrescentam **10 pontos**; melhorias de estamina máxima acrescentam **10 pontos**.

### Economia de teste

- Moedas encontradas diretamente: **3–8 por célula**.
- Tesouro comum: venda por **10–15 moedas**; incomum: **25–35**; raro: **60–80**.
- Custos candidatos dos upgrades: **40 / 80 / 140 moedas** por nível de melhoria.
- Alvo inicial de balanceamento: exploração cuidadosa deve render em média uma melhoria a cada **1–2 níveis**.
- Bônus candidato por avançar: **+10%** na quantidade de moedas e no valor dos tesouros de cada nível subsequente.

## Em aberto

- Validar nos testes a geometria e os alcances provisórios das áreas afetadas ou reveladas pelas armadilhas, e como esses alcances mudam com a profundidade.
- Definir se o nível próprio da armadilha altera dano, alcance, duração ou outros efeitos além da profundidade.
- Testar o dano por turno do veneno e definir por quantos turnos ele persiste se o jogador sair do alcance e retornar.

- Revisar e ajustar por testes os valores provisórios de tesouros, consumíveis, equipamentos e upgrades registrados na base de balanceamento.
- Validar raio, progressão por profundidade e dano do tremor em testes.
- Novos valores-base provisórios definidos para teste após considerar 50 pontos de vida iniciais e melhorias de saúde/armadura: dano puro 18, fogo 14, tremor 10 e veneno 6 por turno. Gelo continua sem dano inicial. Evitar perigos deve ser uma decisão relevante; avaliar esses valores em playtest antes de fixá-los.
- Definir o tema e a fantasia central do jogo.
- Após a morte e o fim da run, quais itens, recursos e progressos são mantidos ou perdidos?
- Definir o que entra no escopo de “todos os assets”: gráficos, animações, áudio, interface e efeitos.
- Que tarefas o harness deve automatizar ou facilitar?

As perguntas são pontos para discussão, não decisões nem propostas já aprovadas.


## Guilda e personagens

- Após concluir um level, o jogador pode voltar à guilda e escolher entre quatro personagens; cada pessoa tem seu próprio diálogo e tela de serviços. A moeda usada em compras e trocas é o ouro acumulado pelo jogador.
- **Wanda, a andarilha:** vende consumíveis em estoque ilimitado no teste inicial: Poção de vida (20 moedas), Poção de estamina (20), Elixir da salamandra (15), Elixir do cavalo (15) e Elixir do urso (10). A compra ocupa um espaço de inventário; os efeitos já usados no protótipo permanecem, e a Poção de vida recupera até 20 pontos.
- **Blake, o ferreiro:** vende melhorias de mochila, traje, picareta, saúde máxima e estamina máxima. Custos provisórios: 40/80/140 moedas por nível individual de melhoria.
- **Felix, o curioso:** vende as melhorias mágicas da placa de runas e da bússola, com custos provisórios de 40/80/140 moedas por nível individual.
- **Karha, a esperta:** recebe os tesouros carregados pelo jogador e os troca por ouro pelo valor registrado em cada item.
- Esses números e o estoque ilimitado são parâmetros de teste, não balanceamento final.


## Criação de personagem e identidade visual da guilda

- Ao acionar Novo jogo, antes de gerar o primeiro level, o jogador define um nome, escolhe gênero feminino ou masculino e seleciona um avatar. O nome é obrigatório; o avatar escolhido deve ter retrato e descrição correspondentes ao gênero selecionado.
- Quatro linhas de avatar: raposa humanoide aventureira (mochila, roupa leve, cores vivas); humano de aparência arrojada e confiante; anão destemido de fantasia épica; canário humanoide curioso e cauteloso. Cada um tem versão masculina e feminina.
- O perfil criado acompanha o jogador nos próximos levels. Os retratos do protótipo são vetoriais SVG gerados em runtime; devem continuar decorativos, com nome, gênero, avatar e descrição também disponíveis textualmente.
- NPCs da guilda: Wanda é humana de meia-idade com túnica e aparência de druida; Blake é um urso castanho humanoide com avental e martelo, de aparência determinada; Felix é um gato alaranjado humanoide com robes de mago e cartola; Karha (nome atualizado de Kara) é uma corvo humanoide energética, atenta a objetos brilhantes e usando acessórios reluzentes.
- Cada serviço da guilda apresenta retrato, descrição visual e diálogo do NPC, além da navegação acessível já definida.


## Combate e melhorias da picareta — ideias para discussão futura

**Status: conceitos aprovados para registrar e considerar depois; não implementados e ainda sem valores, fórmulas ou balanceamento definidos.**

- A picareta é equipamento fixo, usado essencialmente para minerar, e também é a arma padrão quando o jogador não definiu/equipou outra arma de combate. A picareta não ocupa espaço do inventário.
- Armas alternativas de combate podem ocupar um espaço do inventário. Carregar uma é uma escolha estratégica, trocando capacidade para outros itens por propriedades diferentes de combate.
- O jogador pode especializar a picareta com melhorias de combate, para investir em sua arma padrão em vez de carregar uma arma extra. Essas propriedades de combate formam uma trilha conceitualmente distinta das melhorias de mineração da picareta já existentes.
- Propriedades candidatas para melhorias de combate da picareta: **Dano** (aumenta o poder dos golpes); **Eficiência** (reduz a estamina gasta por golpe); **Impacto** (chance de desequilibrar ou interromper um inimigo); **Perfuração** (ignora/reduz parte da defesa do alvo). Anderson aprovou esses pontos para consideração futura.
- Ainda não decidido: operação detalhada de cada propriedade, valores e custos, se e como cada arma alternativa modifica essas propriedades, uso da picareta contra obstáculos, combate e atributos complementares. Não implementar antes de discussão e aprovação das regras específicas.
