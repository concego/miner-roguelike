# Brainstorming — Miner Roguelike

## Premissas confirmadas

- O jogo é um roguelike de campo minado.
- Não haverá minas literais. A terminologia deve usar conceitos como armadilhas ou bombas de energia.
- Encontrar uma armadilha não significa necessariamente que a run acabou.
- As consequências dependem do tipo e do nível da armadilha, além da profundidade atual.
- Armadilhas de dano puro causam dano ao jogador, mas uma única delas não causa dano suficiente para encerrar a run.
- Todos os assets do jogo devem ser gerados no código.

## Tipos de armadilha iniciais

- **Dano puro:** causa dano ao jogador. Uma única armadilha desse tipo não causa dano suficiente para encerrar a run.
- **Bomba de gelo:** congela as células em volta por uma quantidade de turnos que depende do nível da armadilha. Enquanto estiver congelada, uma célula não pode ser escavada.
- **Bomba de veneno:** causa dano por turno e afeta a área em volta. O jogador precisa sair do alcance para parar de receber dano.
- **Bomba de fogo:** causa dano e revela as células em volta, mas queima o conteúdo revelado, sejam outras armadilhas ou coisas benignas.
- **Tremor:** causa dano reduzido e revela um círculo em torno da armadilha.

## Em aberto

- Quais são os alcances das áreas afetadas e reveladas por cada tipo de armadilha?
- Como o nível da armadilha e a profundidade alteram dano, alcance, duração ou outros efeitos?
- Por quantos turnos o veneno causa dano, e como se define seu alcance?
- O que acontece com conteúdos queimados pela bomba de fogo? Eles são destruídos ou seus efeitos são ativados?
- Como se calcula o círculo revelado pelo tremor e o dano reduzido em relação ao dano puro?
- Qual é o tema e a fantasia central do jogo?
- Qual é o objetivo de uma run e como o jogador progride entre áreas?
- O que entra no escopo de “todos os assets”: gráficos, animações, áudio, interface e efeitos?
- Quais são a plataforma, a tecnologia e os requisitos de acessibilidade?
- Que tarefas o harness deve automatizar ou facilitar?

As perguntas são pontos para discussão, não decisões nem propostas já aprovadas.
