# Devlog — Miner Roguelike

Registro cronológico do que foi definido, implementado e validado durante o desenvolvimento. Distinguir decisões de design, implementação, testes, publicação e validação manual; não marcar algo como implementado ou validado sem evidência correspondente.

## 2026-11-30 — Início do projeto

- Criado o repositório privado `miner-roguelike`.
- Registradas as premissas iniciais: roguelike inspirado em Campo Minado, sem minas literais; encontrar uma armadilha não encerra necessariamente a run; todos os assets serão gerados no código.
- Definida a variação dos efeitos de armadilha conforme o tipo, o nível e a profundidade.
- Registradas as ideias iniciais de armadilhas: dano puro, gelo, veneno, fogo e tremor.
- Criados documentos para o brainstorming, as instruções de trabalho e o registro de erros.
- Não há implementação de jogo nem testes registrados até o momento.


## 2026-12-01 — Primeiro protótipo jogável (implementação)

- Criado o protótipo web em Phaser/Vite, com estrutura inicial de empacotamento Tauri para desktop e Android. O pacote contém o código-fonte e assets, mas ainda não foi configurado ou testado no computador do jogador.
- Implementadas telas de seleção inicial de idioma, menu principal, opções de idioma/volumes, créditos, pausa, inventário e consulta de equipamentos. Idioma e volumes são salvos nas preferências locais; o salvamento/carregamento de runs ainda não foi implementado e “Carregar jogo” permanece indisponível no teste.
- Implementado tabuleiro aleatório 9×9: posição inicial central segura; 2 ocorrências de cada tipo das cinco armadilhas, uma saída, cinco células de moedas, três tesouros, quatro consumíveis e 58 células vazias por mapa. Não há padrões fixos de mapas neste protótipo.
- Implementados movimento com orientação conforme a direção do último passo, escavação apenas na posição do jogador, custo inicial de um ponto de estamina por passo/escavação, estado de visualização sem movimento, placa passiva/ativa e recarga ativa por nível. A placa ativa marca as três células à frente, à direita e à esquerda, sem escavá-las.
- Implementados efeitos de armadilhas de dano puro, gelo, veneno, fogo e tremor; coleta de moedas/tesouros/consumíveis, saída de nível, guilda, venda de tesouros e primeiros upgrades candidatos. Os valores seguem a base provisória de testes do brainstorming; não estão balanceados por playtest.
- Geradas pelo Genny, a partir de receitas JSON incluídas no projeto, nove WAVs para passos, escavação, coleta, os cinco tipos de armadilha e música do level. Música do menu e da guilda continua fora do primeiro recorte.

### Validação técnica realizada

- Conferida a sintaxe dos módulos JavaScript com Node.js 22.15.0; sem erros de sintaxe.
- Executadas 1.000 gerações de tabuleiro por código: verificadas dimensão, contagens, célula inicial segura, existência de saída, geometria do triângulo orientado e limite de progressão do dano.
- Conferidos seletores DOM estáticos, chaves de tradução para português/inglês, referências de efeitos sonoros, receitas JSON e configurações JSON.
- As nove receitas do Genny foram renderizadas para WAV; durações e taxas de amostragem verificadas com ffprobe.
- **Ainda não validado:** build Vite de produção, execução local no CMD, build Tauri/Android, funcionamento visual em navegador real, testes com leitor de tela NVDA/TalkBack e playtest manual. A geração de som foi renderizada, mas a mixagem/audibilidade não foi aprovada por teste auditivo.
- Nenhuma release de teste, backup ou distribuição foi criada ou publicada.
