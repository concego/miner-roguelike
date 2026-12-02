# Instruções de trabalho do harness

Estas regras orientam o trabalho no repositório e nos testes locais do Miner Roguelike.

## Decisões e escopo

- Não tome decisões de projeto, implementação, fluxo de trabalho ou ferramentas sem consultar Anderson e receber sua concordância.
- Faça somente o que foi pedido. Não crie arquivos, funcionalidades, testes, automações ou mudanças adicionais sem solicitação.
- Se identificar uma solução possivelmente mais eficiente do que a proposta, explique a alternativa e discuta-a com Anderson antes de mudar o fluxo ou implementá-la.
- Mantenha as decisões em aberto até Anderson defini-las explicitamente.

## Documentação e releases

- O `README.md` é a apresentação pública do jogo: descrição, tecnologias usadas, características e funcionamento. Não o use como documento interno de desenvolvimento.
- Mantenha o devlog e os demais documentos internos do harness fora das releases e dos pacotes de distribuição.
- O projeto terá três releases distintas, com estas finalidades:
  - **Distribuição:** versão destinada ao público.
  - **Teste:** versão de trabalho para implementar e testar funcionalidades novas que possam oferecer risco ao código.
  - **Backup:** reset seguro para recuperação caso algo dê errado.
- Não misture as finalidades dessas três releases. Releases do GitHub usam tags `vX.Y.Z` para Distribuição, `vX.Y.Z-test` para Teste e `vX.Y.Z-backup` para Backup.
- Cada release deve apontar para um snapshot de código que preserve o estado de teste escolhido, mas exclua a pasta `docs/`, destinada a documentos internos. A branch principal pode manter a documentação interna; ela não deve entrar nos arquivos-fonte ZIP/TAR das releases.
- A primeira criação usou o mesmo código testado como base para as três finalidades; Teste e Backup são marcadas como pré-lançamentos, e Distribuição como a release principal. Releases iniciais são de código-fonte, sem binários instaláveis.
- A política de quando avançar a Distribuição, atualizar o Backup e sincronizar os canais continua pendente de decisão explícita de Anderson.

## Testes locais e CMD

- Os testes locais serão executados principalmente pelo Prompt de Comando do Windows (CMD) via CLI.
- Quando uma tarefa exigir execução local, forneça o comando exato necessário para Anderson executar.
- Escreva os comandos para o CMD, respeitando sua sintaxe e limitações; não envie sintaxe de PowerShell como se fosse compatível com CMD.
- Envie um comando por vez, em bloco de código separado. Não encadeie comandos, a menos que isso seja necessário e tenha sido discutido.
- Confira cuidadosamente aspas, caracteres especiais, caminhos, variáveis e operadores antes de apresentar um comando.
- Não afirme que um comando foi executado nem que um teste passou sem ter evidência do resultado. Aguarde a saída e analise-a antes de orientar o próximo passo.

## Registro de erros

- Registre erros observados e confirmados em `docs/registro-de-erros.md`, com causa e prevenção quando forem conhecidas.
- Separe fatos observados de hipóteses. Não registre uma causa como confirmada sem evidência; marque-a como desconhecida ou hipótese.
- Consulte os registros relevantes antes de repetir tarefas ou comandos sujeitos a erros já documentados.
