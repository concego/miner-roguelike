# Retrievers (Os Buscadores)

> Anteriormente "Miner Roguelike" — renomeado em 16/12/2026, junto
> com a redefinição do jogo para tempo real (ver
> `docs/redefinicao-tempo-real.md`).

Um roguelike de exploração e escavação inspirado na tensão de Campo Minado — sem minas literais. Descubra o que existe sob cada célula, administre saúde e estamina, sobreviva às armadilhas e encontre a saída antes de arriscar mais.

O jogo está em **fase de protótipo jogável**. As regras, o balanceamento e a apresentação continuam em desenvolvimento.

## Como jogar

Cada level tem um tabuleiro com células de conteúdo desconhecido. Mover-se e escavar consomem estamina. Ao escavar, você pode encontrar moedas, tesouros, consumíveis, uma saída ou uma armadilha. Células já escavadas não podem ser escavadas novamente.

A profundidade começa em zero e aumenta a cada level concluído. O tutorial usa um tabuleiro aleatório de 4×4; os levels seguintes crescem de tamanho a cada três pontos de profundidade: levels 1 a 3 usam 4×4; 4 a 6, 5×5; 7 a 9, 6×6; 10 a 12, 7×7; 13 a 15, 8×8; a partir do level 16, 9×9. Cada mapa tem uma saída. Ao descobri-la, você pode voltar à guilda, avançar ou continuar explorando; se continuar, pressione Espaço sobre a saída descoberta para abrir essas opções novamente.

Se a estamina acabar durante a exploração, o personagem é resgatado: metade, arredondada para baixo, do ouro e do valor dos tesouros obtidos naquele level é preservada; consumíveis são mantidos. Se a saúde chegar a zero, a run termina.

## Criação de personagem

Ao selecionar **Novo jogo**, o jogador escolhe um nome, um gênero (feminino ou masculino) e um avatar. Há quatro opções, cada uma com uma versão visual correspondente ao gênero selecionado e uma descrição: raposa humanoide aventureira, humano de aparência confiante, anão destemido e canário humanoide curioso e cauteloso. O nome e o avatar acompanham o personagem durante a run.

Os retratos do protótipo são ilustrações vetoriais SVG geradas pelo próprio jogo.

## A guilda

Ao voltar à guilda, escolha um personagem para ver seu retrato, descrição, diálogo e serviço:

- **Wanda, a andarilha:** vende consumíveis. No protótipo, o estoque é ilimitado: Poção de vida (20 moedas), Poção de estamina (20), Elixir da salamandra (15), Elixir do cavalo (15) e Elixir do urso (10). A Poção de vida recupera até 20 pontos; os demais itens têm seus efeitos próprios.
- **Blake, o ferreiro:** oferece melhorias de mochila, traje, picareta, saúde máxima e estamina máxima.
- **Felix, o curioso:** oferece melhorias mágicas da placa de runas e da bússola.
- **Karha, a esperta:** troca os tesouros carregados por moedas pelo valor indicado.

Os preços de consumíveis e as melhorias com custos de 40, 80 e 140 moedas são valores de teste, sujeitos a balanceamento. Compras também dependem do ouro e dos espaços disponíveis no inventário.

## Armadilhas e recursos

Há cinco tipos de armadilha, com efeitos diferentes:

- **Dano puro:** causa dano direto.
- **Gelo:** congela células próximas por alguns turnos, impedindo que sejam escavadas enquanto congeladas.
- **Veneno:** contamina uma área e causa dano por turno enquanto o personagem estiver ao alcance.
- **Fogo:** causa dano, revela células próximas e queima o conteúdo atingido.
- **Tremor:** causa dano e revela um círculo ao redor da armadilha.

Também há moedas, tesouros e consumíveis. A placa de runas revela o conteúdo de células à frente e nas laterais; a bússola, quando encontrada, indica aproximadamente a direção da saída. Os danos e demais números de jogo são provisórios e podem mudar conforme os testes.

## Controles no teclado

- **Setas:** mover-se no modo de exploração; percorrer células no modo de visualização.
- **Tab:** alternar entre exploração e visualização.
- **Espaço:** escavar a célula ocupada no modo de exploração; sobre uma saída já descoberta, reabrir as opções de saída.
- **P:** usar a placa de runas, sem escavar nem gastar turno.
- **N:** consultar a bússola, quando encontrada.
- **I:** abrir o inventário.
- **E:** abrir equipamentos e melhorias.
- **D:** ouvir o efeito do item ou melhoria em foco nas telas pertinentes.
- **C:** consultar coordenadas; **G:** consultar os ganhos do level atual; **H:** consultar saúde e estamina; **L:** consultar o level.
- **Esc:** voltar ou fechar a tela atual; dentro de um serviço da guilda, voltar à lista de personagens.

A versão web também oferece controles na interface. O idioma pode ser escolhido entre português do Brasil e inglês nas opções.

## Acessibilidade e apresentação

O tabuleiro visual é desenhado com SVG gerado pelo jogo. A interação e as descrições das células usam uma grade DOM semântica, separada da ilustração, com estados anunciados por texto em vez de depender apenas da cor. A intenção é oferecer as mesmas informações e mecânicas a jogadores cegos e videntes.

A acessibilidade com leitores de tela, a apresentação visual e os efeitos sonoros ainda precisam de validação prática mais ampla. O projeto está em desenvolvimento e não declara essas avaliações como concluídas.

## Executar o protótipo web

É necessário ter Node.js e npm instalados. No Prompt de Comando ou terminal:

1. Entre na pasta `prototype`.
2. Instale as dependências com `npm install`.
3. Inicie o servidor de desenvolvimento com `npm run dev`.
4. Abra no navegador o endereço local informado pelo Vite.

Para gerar uma compilação web de produção, use `npm run build` dentro de `prototype`.

O protótipo atual é executado no navegador. Empacotamento com Tauri para Windows e Android está planejado, mas ainda não faz parte desta versão.

## Releases

As releases contêm o código-fonte do protótipo, não instaladores:

- [Distribuição — v0.1.0](https://github.com/concego/miner-roguelike/releases/tag/v0.1.0)
- [Teste — v0.1.0-test](https://github.com/concego/miner-roguelike/releases/tag/v0.1.0-test)
- [Backup — v0.1.0-backup](https://github.com/concego/miner-roguelike/releases/tag/v0.1.0-backup)

## Créditos

Desenvolvido pela equipe **Euconcegojogar**.

- [Genny](https://github.com/ogomez92/genny), criado por Oriol Gómez Sentís, é usado para produzir receitas de áudio e arquivos de som.
- [Arcadelux](https://github.com/riadassoum/Arcadelux), criado por Riad Assoum, apresentou o Genny em ação e motivou a investigação da ferramenta para este projeto.

## Licença

Este projeto é distribuído sob a [licença MIT](LICENSE).


### Aparência dos personagens da guilda

- **Wanda:** humana de meia-idade, com túnica e aparência de druida.
- **Blake:** urso castanho humanoide, com avental de ferreiro e martelo; transmite determinação.
- **Felix:** gato alaranjado humanoide, com robes de mago e cartola.
- **Karha:** corvo humanoide, energética e sempre atenta a objetos brilhantes; usa acessórios reluzentes.
