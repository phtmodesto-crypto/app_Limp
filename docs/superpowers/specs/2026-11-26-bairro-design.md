# Bairro do candidato e filtro Local aproximado

Data: 26/11/2026 · Aprovado pelo responsável pelo sistema na conversa.

## Por quê
O RH quer filtrar candidatos pelo bairro onde moram, junto com a cidade
(ex.: "Serra feu rosa"), sem precisar escrever exatamente como o candidato escreveu.

## O que muda
- **Formulário (Dados pessoais):** campo "Bairro" obrigatório, texto livre, igual ao
  campo Cidade, logo acima da linha Cidade/Estado.
- **Painel, caixa Local (a mesma de hoje):** cada palavra digitada é procurada na
  cidade, no bairro e no estado do candidato, em qualquer ordem. Busca sempre
  aproximada:
  - ignora maiúsculas, acentos, pontuação/hífen e conectivos (de, da, do, das, dos, e);
  - "/" funciona como separador ("Feu Rosa/ES");
  - palavras de até 3 letras precisam estar certas (ou ser início de palavra);
  - 4 a 7 letras aceitam 1 letra diferente; 8 ou mais aceitam 2;
  - palavras grudadas ou separadas ("feurosa" × "feu rosa") também casam.
- **Onde o bairro aparece:** revisão antes de enviar, detalhe do candidato, coluna
  Local da lista ("Feu Rosa · Serra/ES"), Excel (coluna Bairro), mensagem do Telegram.
- **Candidaturas antigas:** ficam sem bairro ("—") e continuam aparecendo nos filtros
  por cidade/estado.

## Não-objetivos
- Lista fechada de bairros, autocompletar ou busca por proximidade/distância.
- Corrigir os dados de cidade já gravados.

## Restrições
- Banco: nova coluna `bairro` (texto, opcional) na tabela `Candidatura`, criada no
  Supabase antes do deploy. Adicionar a coluna não afeta o código em produção.
- A API aceita candidatura sem bairro durante a transição (quem abriu o formulário
  antes do deploy não pode ser bloqueado no envio); o formulário novo exige o bairro.
- Sem extensões novas no Postgres: a tolerância a erros é calculada no servidor do site.

## Abordagens consideradas
1. **Tolerância calculada no site (escolhida):** agrupa os locais distintos
   (cidade, bairro, estado) e compara as palavras com regras de distância de edição.
   Sem mudanças no Supabase além da coluna; regras fáceis de ajustar.
2. **Extensão pg_trgm do Postgres:** similaridade no banco; exige habilitar extensão
   e é mais difícil de calibrar para palavras curtas.
3. **Só maiúsculas/acentos/ordem, sem erro de digitação:** não atende "sempre a mais
   aproximada".

## Decisões deixadas para quem implementa
- Estrutura interna do código de busca e testes.
- Texto exato de placeholders e rótulos.
