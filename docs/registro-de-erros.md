# Registro de erros

Use este documento como base de consulta para evitar que erros conhecidos se repitam. Registre problemas observados durante o trabalho no projeto e nos testes locais.

Não invente dados que não foram observados. Se a causa ainda não estiver comprovada, indique “desconhecida” ou registre-a explicitamente como hipótese.

## Entradas

### 2026-12-01 — Build Vite não pôde ser verificado neste ambiente

- **Tarefa ou comando:** executar o build de produção do protótipo com Vite usando Node.js 22.15.0 e 20.19.0.
- **Esperado:** Vite concluir a compilação e gerar a pasta de distribuição web.
- **Observado:** o processo Node encerrou antes de concluir o build com `RangeError: WebAssembly.instantiate(): Out of memory: Cannot allocate Wasm memory for new instance`. A causa subjacente não foi confirmada. A sintaxe JavaScript passou, mas isso não substitui o build.
- **Causa confirmada ou hipótese:** desconhecida; o erro foi observado ao iniciar a execução do bundler neste ambiente.
- **Correção aplicada:** nenhuma correção de produto; foi preservada a distinção entre validação estática e build. O build precisa ser tentado no CMD do ambiente local.
- **Como evitar a repetição:** não declarar o build aprovado com base na checagem de sintaxe; executar `npm run build` localmente e registrar o resultado.

### 2026-12-01 — Instalação padrão das dependências do Genny excedeu o espaço disponível

- **Tarefa ou comando:** instalar o pacote Genny e dependências para renderizar as receitas de áudio.
- **Esperado:** instalar dependências e renderizar os WAVs.
- **Observado:** a tentativa de instalação no ambiente de trabalho excedeu o limite de espaço disponível e foi interrompida durante downloads de NumPy/SciPy. Os WAVs foram posteriormente renderizados após preparar as dependências de forma temporária, sem concluir a instalação do Genny como ferramenta permanente.
- **Causa confirmada ou hipótese:** limite de espaço do ambiente atingido durante a instalação; não é uma falha do Genny nem dos arquivos do projeto.
- **Correção aplicada:** dependências temporárias foram usadas apenas para a renderização e os arquivos de áudio resultantes foram verificados.
- **Como evitar a repetição:** para geração futura, evitar instalações duplicadas no workspace; usar ambiente temporário e não incluir Python/Genny no pacote entregue ao jogador.

### 2026-12-02 — Build de produção não concluiu no ambiente de trabalho

- **Tarefa ou comando:** instalar dependências do protótipo e executar o build Vite de produção após a atualização.
- **Esperado:** concluir a instalação local temporária e depois executar o build de produção para verificar a nova renderização SVG.
- **Observado:** o processo do ambiente foi encerrado com código 137 durante a sequência `npm install && npm run build`; a saída terminou após indicar a instalação de dependências e não apresentou resultado do Vite. Portanto, não há confirmação de que o build tenha começado nem de que a aplicação compile.
- **Causa confirmada ou hipótese:** desconhecida; o encerramento foi observado no ambiente de trabalho, não no computador de Anderson.
- **Correção aplicada:** limpeza dos artefatos temporários; a atualização não será descrita como build aprovado. A validação disponível limita-se às verificações de sintaxe, renderizador SVG em DOM simulado, traduções, referências de interface/áudio e inspeção de WAVs.
- **Como evitar a repetição:** executar `npm run build` no ambiente local após atualizar as dependências; registrar a saída antes de afirmar que compilou.

## Modelo para novas entradas

### [Data] — [Resumo curto do erro]

- **Tarefa ou comando:**
- **Esperado:**
- **Observado:**
- **Causa confirmada ou hipótese:**
- **Correção aplicada:**
- **Como evitar a repetição:**

### 2026-12-06 — Saída descoberta não podia ser ativada novamente

- **Tarefa ou comando:** teste manual do fluxo da saída; escolher continuar explorando e depois tentar avançar pelo mesmo level.
- **Esperado:** a saída descoberta permanece acessível para voltar à guilda ou avançar quando o jogador decidir.
- **Observado:** como células escavadas são bloqueadas, Espaço na saída já descoberta era recusado junto com as outras células, deixando sem opção de avançar depois.
- **Causa confirmada ou hipótese:** confirmada no código: a validação de célula já escavada retornava antes de qualquer tratamento específico da saída.
- **Correção aplicada:** Espaço sobre a saída descoberta abre novamente as opções, sem reescavar, consumir estamina/turno ou restaurar recursos outra vez.
- **Como evitar a repetição:** ao bloquear novas escavações, manter explícita a ação contextual para interagir com uma saída já descoberta. Cobrir esse caso com teste separado de “já escavada”, custos de ação e persistência de recursos.
