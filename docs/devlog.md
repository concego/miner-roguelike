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

- Criado o protótipo web inicial em Phaser/Vite e uma estrutura inicial de empacotamento Tauri para desktop e Android. Na revisão de 2026-12-02, a renderização do tabuleiro em Canvas foi substituída por gráficos SVG e uma grade DOM semântica sincronizada. O pacote contém o código-fonte e assets, mas ainda não foi configurado ou testado no computador do jogador.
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


## 2026-12-02 — Ajustes após o primeiro feedback do jogador

- Separadas as opções em categorias navegáveis **Idioma** e **Áudio**, cada uma em sua própria tela; os controles de volume e idioma não ficam mais soltos na tela raiz.
- Corrigido o crédito para atribuir o desenvolvimento à equipe **Euconcegojogar**, sem apresentar Anderson como líder/diretor.
- Substituída a renderização Canvas/Phaser do tabuleiro por ilustração SVG vetorial feita por código, com formas reutilizáveis para terreno, moedas, tesouros, consumíveis, saída, armadilhas, gelo e personagem. A camada SVG é decorativa e fica separada da grade DOM.
- Organizada a grade acessível com `role=grid`, linhas e células, posição ativa e descrições semânticas. O SVG não é a fonte única de informação; conteúdos revelados, coordenadas, estados e instruções continuam expostos no DOM. Ainda é necessário teste prático com leitor de tela e feedback visual de pessoas videntes.
- A tecla **P** ativa a placa de runas sem exigir modo de visualização; continua sem escavar ou gastar turno.
- Corrigido o reinício da música após avançar de level: se a faixa existente estiver pausada, agora é retomada. A música recebeu novas camadas de cordas, flauta e piano elétrico além das duas partes retrô originais.
- Incluídos efeitos próprios para navegação de foco, confirmação e cancelamento/retorno; criados sons diferentes para célula vazia, moedas, tesouro, consumível e saída. Mantidos efeitos separados das cinco armadilhas, passo e escavação.
- As 17 receitas do Genny estão em JSON e foram renderizadas em 17 WAVs; incluem os novos sons de menu/resultados. A avaliação de Anderson sobre a música e os efeitos dessa revisão continua pendente.
- Validação técnica desta revisão: sintaxe dos módulos JS, teste da cena SVG com DOM simulado (81 tiles e ícones da legenda), integridade de chaves de tradução/IDs/referências sonoras e metadados dos 17 WAVs. Ainda não houve build Vite no navegador, teste em execução, teste com leitor de tela, avaliação visual humana ou avaliação auditiva.
- Caminhos de reprodução do áudio usam a raiz do documento para servir os WAVs do diretório público, tanto em desenvolvimento quanto no pacote web/Tauri.
- As alterações são uma atualização do protótipo de teste, não uma release. Ainda exigem build no computador local, teste manual, validação de áudio, NVDA/TalkBack e revisão de acessibilidade/visual.


## 2026-12-02 — Tutorial compacto, resgate de estamina e consulta de efeitos

- A música do level e sua retomada foram testadas pelo jogador e consideradas agradáveis/corretas.
- O level 1 passou a usar um tabuleiro de tutorial aleatório 4×4, começando em célula segura (2,2), com uma armadilha de cada tipo, uma saída, duas células de moedas, um tesouro, um consumível de cada tipo (incluindo Poção de estamina) e três células vazias contando o início. Do level 2 em diante, permanece o tabuleiro aleatório 9×9 com a distribuição já usada nos testes anteriores. A distribuição reduzida do tutorial é provisória.
- Quando um passo ou escavação conclui deixando estamina em zero, a ação é resolvida e o jogador é enviado à guilda. Preserva-se metade, arredondada para baixo, do ouro ganho no level e metade, arredondada para baixo por tesouro, do valor de venda dos novos tesouros. Consumíveis são mantidos. Morte por saúde zero permanece independente.
- A consulta G passou a informar apenas ganhos de ouro e tesouros do level corrente; os valores de base acumulados da run não entram no anúncio. O contador se renova ao começar o próximo level.
- A primeira implementação da tecla D abriu uma tela separada de consulta de efeitos. Após a correção de Anderson, D agora anuncia o efeito do item/equipamento/melhoria atualmente em foco, sem abrir tela separada. No inventário associa-se ao consumível focado; na tela de equipamentos e na guilda, ao equipamento ou melhoria em foco. Removida a tela separada e adicionado aviso de uso contextual nas telas relevantes.
- Adicionado som próprio para ativação da placa de runas, em receita JSON Genny e WAV.
- Testes automatizados: 1.000 mapas tutorial e level 2 com dimensão/contagens/início seguro/Poção verificados; política matemática do resgate testada, incluindo isolamento de tesouro anterior; renderizador SVG verificado para o tabuleiro 4×4; sintaxe JavaScript, traduções, IDs e referências de áudio verificadas.
- Ainda não feito: build Vite completo, teste local após atualizar, validação manual das novas regras, leitor de tela, aparência da grade 4×4 e avaliação sonora do efeito da placa. Nenhuma release foi criada ou publicada.

## 2026-12-02 — Feedback sobre dano e anúncios de armadilhas

- Anderson confirmou que o mapa 4×4 tem o tamanho certo para o tutorial.
- Foi solicitado aumentar o dano e anunciar o dano efetivamente sofrido por bombas e armadilhas que causam dano.
- Implementados anúncios numéricos para dano puro, fogo, tremor e cada turno de veneno, incluindo dano reduzido por armadura, dano limitado à saúde restante e dano evitado por imunidade. A fala também preserva o resultado do golpe fatal.
- Ajustados os valores-base provisórios: dano puro 18, fogo 14, tremor 10 e veneno 6 por turno. Gelo permanece sem dano inicial. Com 50 de vida no início, uma única armadilha não deve retirar a vida inteira; o jogador deve sentir incentivo a evitar ameaças. O dano escala +15% a cada três levels, limitado a 30 por aplicação, e a armadura continua reduzindo todo dano de armadilha, incluindo veneno. Valores aguardam playtest para calibração final.
- Sintaxe JavaScript e testes de tabuleiro, economia e SVG foram reexecutados; falta build local e teste de fala/reader com Anderson. Nenhuma publicação/release foi feita além do commit no repositório de teste.

## 2026-12-02 — A saída aparecia após escavações que não eram nela

- **Relato:** Anderson informou que o jogo oferecia a saída ao escavar qualquer lugar.
- **Causa encontrada no código:** ao escavar a célula de saída, o estado `state.exitFound` ficava verdadeiro. Se o jogador escolhesse “continuar explorando”, esse estado continuava na partida, e a condição da escavação seguinte voltava a abrir a escolha, mesmo quando a célula era de outro tipo.
- **Correção:** a escavação calcula `foundExitThisDig` a partir da célula que está sendo escavada naquele momento; a opção de saída só aparece para aquela ação. Removido o indicador persistente da run.
- **Verificação:** testes em 1.000 mapas confirmaram que há uma única célula de saída e só ela aciona o gatilho; verificações de sintaxe e suítes anteriores também passaram. O teste manual no navegador ainda está pendente.
- **Nenhuma release foi criada ou publicada.**


## 2026-12-02 — Marcação persistente e temporária das células do mapa

- **Pedido:** células escavadas permanecem marcadas e não podem ser escavadas de novo; saída descoberta permanece marcada; áreas reveladas pelo tremor ficam marcadas; áreas de efeito das demais armadilhas recebem marcação provisória enquanto ativas.
- **Implementação:** cada célula agora registra se foi escavada. A tentativa de escavar novamente é barrada antes de consumir estamina ou turno. A saída usa a mesma marcação persistente de escavada/descoberta e continua visível se o jogador permanecer no level.
- **Tremor:** além de revelar as células afetadas, deixa nelas uma marcação visual persistente e um estado anunciado ao percorrer o mapa.
- **Efeitos ativos:** células congeladas exibem marcação provisória até descongelarem; a área de veneno é marcada enquanto a zona de veneno existir. As marcas são limpas pelo próprio estado de efeito, sem persistência após o fim dele. Armadilhas de dano e fogo não mantêm um efeito de área depois da resolução imediata; fogo deixa as células queimadas/reveladas.
- **Acessibilidade:** a descrição das células informa quando já foram escavadas, reveladas pelo tremor ou estão em área ativa. A recusa de escavação repetida é anunciada em português e inglês.
- **Verificação:** sintaxe dos módulos e teste de regras de escavação, marcações e 1.000 mapas gerados passaram. Suítes existentes de saída, composição de mapas, resgate, SVG e dano também passaram. Teste manual no navegador e validação com leitor de tela continuam pendentes.
- **Nenhuma release foi criada ou publicada até este ponto do histórico.**

## 2026-12-02 — Releases iniciais

- Anderson informou que testou o estado atual e autorizou a criação das três releases iniciais.
- O repositório foi tornado público, conforme autorização de Anderson.
- Criadas `v0.1.0` (Distribuição), `v0.1.0-test` (Teste) e `v0.1.0-backup` (Backup). Todas partem do código do commit testado `455d0416b50851fb74267415f05a5fec5e91f982`.
- Para manter documentos internos fora dos arquivos de release, as três tags apontam para o snapshot `2c7769a80230b056e2f8fdf56b952a29781cd19d`: o mesmo README e diretório do protótipo, sem a pasta `docs/`. Esse commit de snapshot não foi colocado na branch `main`.
- Teste e Backup são releases marcadas como pré-lançamento; Distribuição é a release principal. O GitHub fornece arquivos-fonte ZIP/TAR; não há executáveis de Windows ou Android anexados.
- Os documentos internos continuam no repositório público e podem ser consultados na branch `main`; estão excluídos apenas dos snapshots/arquivos das releases. A política futura para avançar cada canal continua pendente.


## 2026-12-06 — Progressão de tamanho dos mapas

- **Pedido:** adicionar um segundo mapa 4×4 após o tutorial, de acordo com a progressão de tamanho definida por profundidade.
- **Regra registrada:** profundidade começa em 0 no tutorial e representa níveis concluídos; a cada três profundidades, o lado do mapa aumenta em uma célula, começando em 4×4 e chegando a 9×9 na profundidade 15; o tamanho fica limitado a 9×9. Assim, os níveis 1–3 têm 4×4, 4–6 têm 5×5, 7–9 têm 6×6, 10–12 têm 7×7, 13–15 têm 8×8 e 16 em diante têm 9×9.
- **Implementação:** adicionado `boardSizeForDepth`; o gerador atribui a cada mapa a profundidade `level - 1`. Os mapas abaixo de 9×9 usam composição compacta compatível com a grade; o mapa 9×9 mantém a composição padrão. O tutorial continua exclusivo do level 1; o level 2 é um mapa regular de 4×4. Toda geração mantém exatamente uma saída e posição inicial segura.
- **Verificação automatizada:** 3.000 mapas em 30 profundidades, progressão de tamanho, saída única, posição inicial segura e contagens de armadilhas/consumíveis.
- **Pendente:** probabilidades altas para poções de vida e estamina não foram aplicadas, porque os percentuais seguem indefinidos; no protótipo atual há apenas Poção de estamina na composição compacta. Build e teste manual desta alteração ainda pendentes. Nenhuma release foi atualizada.


## 2026-12-06 — Reabrir as opções de uma saída já descoberta

- **Relato de teste de Anderson:** depois de encontrar a saída e escolher continuar explorando, não havia como voltar a ela e avançar mais tarde.
- **Causa confirmada:** a política correta bloqueia escavação repetida, inclusive na saída, mas o atalho Espaço tratava uma saída já escavada como qualquer outra célula já escavada e não oferecia uma interação alternativa.
- **Correção:** Espaço sobre a saída descoberta reabre as opções de voltar à guilda, avançar ou continuar explorando. Isso não marca a célula como escavada novamente, não gasta estamina nem turno. A reabertura tampouco restaura saúde/estamina ou usos da placa; a restauração permanece apenas no primeiro encontro da saída. Outras células escavadas continuam bloqueadas.
- **Verificação automatizada:** teste cobre saída escondida/descoberta, bloqueio de nova escavação, ativação sem custo e preservação dos recursos ao reabrir. Build e novo teste manual de Anderson ainda pendentes. Nenhuma release foi atualizada.


## 2026-12-06 — Guilda organizada por personagens e serviços

- **Relato de teste de Anderson:** ao voltar à guilda, os consumíveis não apareciam; os serviços estavam em uma lista única, sem personagens, diálogos ou separação por função.
- **Correção de estrutura:** a tela da guilda agora abre uma lista de quatro personagens. Cada seleção exibe o personagem, sua fala e somente o serviço correspondente. Esc fecha o serviço e retorna à lista de personagens. Acessibilidade inclui headings, navegação por botões e fala do diálogo.
- **Wanda:** estoque ilimitado de Poção de vida (20), Poção de estamina (20), Elixir da salamandra (15), Elixir do cavalo (15) e Elixir do urso (10). Compras respeitam ouro e capacidade do inventário e são inseridas no inventário como consumíveis. Implementado o uso da Poção de vida, que recupera até 20 pontos.
- **Blake:** melhorias de mochila, traje, picareta, saúde máxima e estamina máxima. **Felix:** melhorias da placa de runas e bússola. Os custos de cada trilha continuam em 40/80/140 moedas por nível.
- **Kara:** informa quantidade e valor dos tesouros e permite trocar todos por ouro; não oferece uma ação vazia quando o inventário não contém tesouros.
- **Verificações:** sintaxe JavaScript, IDs únicos/estrutura HTML e testes da lista de preços, compra repetida (estoque ilimitado), bloqueio por falta de ouro/capacidade e presença dos quatro serviços/diálogos em pt-BR e inglês passaram. Não foi executado build Vite nem novo teste manual no navegador; não atualizar releases.


## 2026-12-06 — Validação manual da guilda por Anderson

- **Evidência:** após atualizar o clone para o commit `89594544b5004f9af29b17a08fb78cbfc5db4db3`, Anderson testou o fluxo da guilda e informou: “Perfeito, tudo funciona como deveria”.
- Isso valida o teste manual por Anderson da mudança de guilda descrita na entrada anterior: menu por personagem, apresentação dos diálogos e serviços, estoque de consumíveis da Wanda e transações dos demais personagens.
- O feedback foi usado para autorizar a atualização do README e das releases de Distribuição e Backup. A release Teste não será alterada. A compilação Vite não foi executada por nós nesta etapa; não há afirmação adicional sobre build ou validação independente de leitor de tela.


## 2026-12-06 — Criação de personagem e retratos SVG

- **Pedido:** Novo jogo deve abrir criação breve de personagem com nome, gênero e escolha entre avatares com descrição e variantes femininas/masculinas; também foram especificadas as aparências dos quatro NPCs e a alteração de Kara para Karha.
- **Fluxo implementado:** Novo jogo abre um formulário antes de gerar o tutorial. Nome é obrigatório (máximo 24 caracteres). Gênero oferece Feminino ou Masculino. A lista apresenta raposa, humano, anão e canário com retrato SVG e descrição; trocar gênero redesenha todas as variantes. Nome, gênero e avatar são guardados no estado e preservados ao avançar de level; o perfil aparece no cabeçalho de jogo.
- **Retratos:** módulo `character-art.js` cria ilustrações vetoriais em runtime para as oito combinações de avatar e gênero e para Wanda, Blake, Felix e Karha. Os retratos são acompanhados de texto/nomes acessíveis; aparência importante também está descrita no menu e no serviço do NPC.
- **NPCs:** Karha substitui Kara na lista de serviços; foram aplicadas as descrições visuais especificadas por Anderson.
- **Verificação estática/automatizada:** sintaxe dos módulos; construção SVG simulada para oito variantes e quatro NPCs; integração do formulário, validação do nome, fluxo inicial, persistência do perfil entre levels e traduções pt-BR/inglês; verificação de IDs HTML e remoção das chaves antigas de Kara.
- **Pendente após implementação:** build Vite e validação prática com leitor de tela/visual. O teste manual da criação de personagem e da guilda foi concluído por Anderson em 2026-12-07; ver entrada de validação abaixo. Nenhuma release foi atualizada.


## 2026-12-07 — Validação manual da criação de personagem e da guilda

- **Criação:** Anderson testou o fluxo e confirmou que “a criação funciona certinha”.
- **Guilda:** após executar e testar a versão atualizada, Anderson confirmou: “a guilda funciona”.
- Esses relatos contam como validação manual real do jogador para os fluxos de criação e guilda implementados no commit `0e26efdf42986f13021eba4294f35ae402a0b42c`. Nenhum problema foi relatado.
- Build Vite e validação prática independente com leitor de tela/visual permanecem sem confirmação. Nenhuma release foi atualizada.

## 16/12/2026 — Arena em tempo real validada e redefinição de conceitos

- Na madrugada, a fatia isolada de arena compilou via Tauri e abriu em
  janela desktop própria (branch `feature/arena-tempo-real`; main
  intocada). Anderson validou jogando: combate em tempo real lido pelo
  som funciona. O navegador foi descartado como contêiner de teste
  (Ctrl+W fechava a página no meio da luta).
- Cues de alcance separados a pedido dele e validados: ataque (runa,
  alcance + arco) × perigo (grave, raio de contato).
- Anderson commitou ícones do Tauri, fonte do ícone e lockfiles
  (`225225e`).
- Sessão de design: redefinição dos conceitos de turno para tempo
  real, novo personagem (Armando, o Tatu, líder da guilda) e a tese da
  guilda. Registro completo em `docs/redefinicao-tempo-real.md`.
- Fechamento da sessão de design (16/12, tarde): todas as tabelas de
  números v1 aprovadas (escavação, combate, energia, economia, skills
  e Truques); pendente apenas a integração da arena ao jogo principal.
  O documento `docs/redefinicao-tempo-real.md` é a referência.

- Fatia 1 (áudio): cinco receitas Genny novas aguardando renderização do Anderson no PC dele — exit-beacon, exit-found, diggable-cue, step-earth e step-dug. Regra reafirmada por ele: som novo se gera no Genny desde o começo; nunca distorcer WAV já gerado.

- Fatia 1 (mina de treinamento) VALIDADA pelo Anderson jogando: escavação por toque (um aperto começa, outro para — segurar a tecla impedia o NVDA de ler o resultado), áreas escaváveis em nível aberto, parede sem deslize, farol da saída por bip, e a regra "achou anuncia, não achou é silêncio". Tutorial do Armando concluído.
