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

## Modelo para novas entradas

### [Data] — [Resumo curto do erro]

- **Tarefa ou comando:**
- **Esperado:**
- **Observado:**
- **Causa confirmada ou hipótese:**
- **Correção aplicada:**
- **Como evitar a repetição:**
