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

- Ao abrir o jogo, apresentar a tela de seleção de idioma, com inglês e português disponíveis, e salvar a escolha do jogador.
- Após a seleção, levar o jogador ao menu inicial.
- O menu inicial terá as opções: **Novo jogo**, **Carregar jogo**, **Opções**, **Créditos** e **Sair**.
- Em **Opções**, haverá inicialmente as seções **Áudio** e **Idioma**.
- Em **Idioma**, o jogador poderá trocar o idioma selecionado.
- Em **Áudio**, o jogador poderá ajustar separadamente os volumes da música e dos efeitos sonoros.

## Fluxo de exploração e placa de runas acordados

- Cada área (também chamada de level ou nível) é a fase/mapa do jogo: tem um tabuleiro gerado proceduralmente, com armadilhas, tesouros, moedas, consumíveis, células vazias e uma célula que esconde a saída, distribuídos aleatoriamente.
- Não há bloqueios que impeçam o avanço do jogador pelo mapa. Ele pode tentar escavar diretamente até encontrar a saída, sem precisar explorar ou recolher outros conteúdos.
- Avançar dessa forma é permitido, mas a dificuldade aumenta nos níveis seguintes e o jogador deixa de obter os tesouros que não escavou.

- Ao escavar uma célula, seu conteúdo é revelado e, quando aplicável, seu efeito é ativado; cada escavação avança um turno.
- Cada passo que o jogador dá pelo tabuleiro também avança um turno.
- O jogador usa um equipamento chamado **placa de runas**, com um efeito passivo e um ativo.
- **Efeito passivo:** para a placa funcionar, o jogador precisa escavar uma célula. Então ela analisa uma célula ao norte, uma a leste e uma a oeste da célula escavada e informa se há perigo próximo. A placa é a justificativa dentro do mundo para as pistas de proximidade do Campo Minado. Melhorias da placa aumentam a eficiência das informações que ela fornece.
- **Efeito ativo:** analisa da mesma forma três células — uma ao norte, uma a leste e uma a oeste da célula escolhida — sem exigir que o jogador escave essa célula. Além da análise de perigo, o uso ativo marca nas células o conteúdo encontrado.
- Os usos do efeito ativo são limitados. A placa inicial tem apenas um uso, e os usos voltam quando o jogador finaliza um nível.
- A bússola aponta aproximadamente na direção da saída conforme o jogador se move pelo tabuleiro. Inicialmente, a indicação não é exata; melhorias tornam a direção indicada mais precisa.
- O jogador deve escavar até encontrar a saída do nível. Para sair da área, precisa concluir o level ou falhar nele.
- Se a vida do personagem chegar a zero, ele morre e a run termina. Ainda não foi decidido o que, entre os itens, recursos e progresso obtidos na run, permanece ou é perdido após a morte.
- Ao encontrar a saída, pode escolher voltar à guilda para vender os tesouros, fazer melhorias de equipamento e realizar outras atividades disponíveis.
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
- No modo de visualização, o personagem não se move e não gasta estamina.

## Direção de interface e apresentação visual acordada

- Usar elementos DOM semânticos para textos, células, controles e demais informações que precisam ser acessíveis a leitores de tela; conteúdo essencial não deve depender de Canvas.
- Criar identidade visual própria com CSS, para que a interface do jogo não pareça uma página web convencional.
- Gerar ilustrações e elementos gráficos em SVG por código, priorizando formas, componentes e efeitos reutilizáveis em vez de desenhar cada elemento isoladamente.
- Revisar o resultado visual com capturas de tela e descrições concretas de composição, cor, contraste, hierarquia e espaçamento. A avaliação visual automatizada não substitui o feedback direto de pessoas que possam avaliar a aparência.
- Phaser e Tauri foram escolhidos como tecnologias do projeto. A implementação ainda não foi iniciada.

## Tecnologias acordadas

- **Phaser** será usado para desenvolver o jogo.
- **Tauri** será usado para empacotar as versões de aplicativo, incluindo os alvos planejados de Windows e Android.
- A versão web será executada diretamente no navegador.
- É aceitável aumentar o tamanho do ZIP de distribuição para incluir os componentes necessários ao funcionamento da versão Tauri.
- Esta é uma decisão tecnológica; ainda não há integração ou implementação no repositório.

## Direção de áudio acordada

- Criar as músicas e os efeitos sonoros como especificações JSON para o Genny e renderizá-los em arquivos WAV antes da distribuição do jogo.
- O jogo controla quando cada WAV começa, para, repete ou tem seu volume ajustado, conforme o estado e os eventos do jogo.
- O jogador não precisa ter Python nem Genny instalado: o jogo distribui e reproduz os arquivos de áudio já gerados.
- Não haverá falas sintetizadas no jogo; os textos serão apresentados para leitura pelo leitor de tela.
- Esta direção define o fluxo pretendido, mas ainda não houve integração, geração de assets nem teste de reprodução.

## Em aberto

- Quais são os alcances iniciais das áreas afetadas ou reveladas por cada tipo de armadilha e como esses alcances mudam com a profundidade?
- Como o nível da armadilha e a profundidade alteram dano, alcance, duração ou outros efeitos?
- Por quantos turnos o veneno causa dano, e como se define seu alcance?
- Qual é o dano causado pela bomba de fogo?
- Definir valores dos tesouros, consumíveis, equipamentos e upgrades; alguns nomes de itens já estão definidos.
- Qual é o raio inicial exato do círculo revelado pelo tremor, como ele se altera com a profundidade e qual é o dano reduzido em relação ao dano puro?
- Qual é o tema e a fantasia central do jogo?
- Após a morte e o fim da run, quais itens, recursos e progressos são mantidos ou perdidos?
- O que entra no escopo de “todos os assets”: gráficos, animações, áudio, interface e efeitos?
- Que tarefas o harness deve automatizar ou facilitar?

As perguntas são pontos para discussão, não decisões nem propostas já aprovadas.
