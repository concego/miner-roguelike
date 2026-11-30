# Miner Roguelike

Um roguelike inspirado em Campo Minado, com armadilhas cujos efeitos variam conforme o tipo, o nível e a profundidade. O jogo não usa minas literais.

## Como funciona

Ao encontrar uma armadilha, o jogador pode sofrer efeitos diferentes; encontrar uma delas não encerra necessariamente a run. Entre os tipos definidos inicialmente estão armadilhas de dano puro, bomba de gelo, bomba de veneno, bomba de fogo e tremor.

## Características definidas

- Armadilhas de dano puro causam dano, mas uma única armadilha desse tipo não pode encerrar a run.
- A bomba de gelo congela células próximas por turnos, impedindo que sejam escavadas enquanto congeladas.
- A bomba de veneno causa dano por turno em uma área; o jogador precisa sair do alcance para parar o dano.
- A bomba de fogo causa dano, revela células próximas e anula o conteúdo atingido. Armadilhas queimadas não afetam o jogador e bônus em células queimadas são perdidos.
- O tremor causa dano reduzido e revela um círculo em torno da armadilha.
- Os assets do jogo serão gerados no código.

## Tecnologias

O jogo será desenvolvido com **Phaser**. **Tauri** será usado para empacotar as versões de aplicativo para Windows e Android; a versão web será executada diretamente no navegador.

## Desenvolvimento

O projeto está em fase inicial de definição. As mecânicas e os detalhes ainda em discussão não são decisões finais. O devlog e os documentos internos de desenvolvimento não fazem parte da apresentação pública nem dos pacotes de distribuição.

## Créditos e agradecimentos

O jogo é desenvolvido por Anderson e sua equipe, **Euconcegojogar**.

Agradecemos a **Oriol Gómez Sentís**, criador do [Genny](https://github.com/ogomez92/genny), ferramenta que pretendemos usar para criar as receitas e gerar músicas e efeitos sonoros do jogo.

Agradecemos também a **Riad Assoum**, criador do [Arcadelux](https://github.com/riadassoum/Arcadelux). Ao conhecer o Arcadelux, Anderson ouviu o Genny em ação e isso motivou a investigação da ferramenta para este projeto.
