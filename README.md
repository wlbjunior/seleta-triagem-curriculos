# Seleta Triagem Curriculos

Crie o app **Seleta — Triagem de Currículos com IA**, painel de recrutamento da empresa fictícia **Cajueiro Logística Ltda** (Fortaleza/CE). Todo o texto da interface em português do Brasil. Visual profissional, limpo, tons de verde-petróleo e areia, tipografia legível; nada de emojis. Use Lovable Cloud (banco + autenticação).

CONTEXTO: o app é o sistema de registro de uma automação n8n. O n8n recebe candidaturas (formulário público e envio pelo próprio app), chama uma IA que lê o currículo e dá notas por critério da vaga, aplica regras e grava tudo AQUI por uma rota HTTP de integração. O recrutador usa o app para ver a fila, o parecer da IA, a trilha de auditoria e tomar a decisão final (a IA nunca reprova sozinha).

## 1. Banco (crie com RLS; usuários autenticados = recrutadores podem ler tudo e atualizar só os campos de decisão)
- **vagas**: id uuid, codigo text unique (ex. VAG-ANL-DADOS), titulo, area, local (cidade/UF), uf char(2), modalidade (presencial|hibrido|remoto), senioridade, descricao text, requisitos jsonb (lista de {criterio text, peso int 1-3, obrigatorio bool}), corte_entrevista int default 75, corte_banco int default 50, recrutador_nome, recrutador_email, status (aberta|fechada) default aberta, created_at.
- **candidaturas**: id uuid, codigo text unique gerado por sequência (CAND-0001…), vaga_id fk nullable, vaga_codigo text, canal (formulario|app|email), nome, email, telefone, cep, cidade, uf, linkedin, texto_curriculo text, arquivo_nome text, consentimento_lgpd bool, status text default 'recebida' (recebida|em_analise|incompleta|duplicada|triada|erro|entrevista|banco_talentos|nao_seguir), rota_sugerida text (entrevista|revisao_humana|banco_talentos|null), score int, criterios jsonb, perfil jsonb, resumo_ia text, pontos_fortes text[], lacunas text[], perguntas_entrevista text[], alertas text[], motivos text[], prioridade text (baixa|media|alta), confianca numeric, duplicada_de uuid, n8n_execution_id text, decisao_humana text, justificativa text, decidido_por text, decidido_em timestamptz, created_at, updated_at.
- **eventos** (trilha de auditoria, só inserção — sem update/delete para ninguém): id, candidatura_id nullable, etapa, tipo (info|sucesso|alerta|erro|decisao), origem (n8n|humano|app), mensagem, dados jsonb, execution_id text, created_at.
- **ia_execucoes**: id, candidatura_id, modelo, entrada_resumo, saida jsonb, latencia_ms int, sucesso bool, erro text, created_at.
- **erros_execucao**: id, n8n_execution_id, workflow, no, mensagem, candidatura_id nullable, resolvido bool default false, created_at.
- **notificacoes**: id, candidatura_id, destinatario, titulo, mensagem, prioridade, lida bool default false, created_at.
- **integracao_segredos** (nome text pk, valor text): RLS ligada e NENHUMA policy — só o servidor lê. Eu mesmo vou inserir as linhas 'chave_integracao' e 'n8n_webhook_url'.
Seed de 3 vagas abertas (recrutador_nome 'Equipe de Recrutamento', recrutador_email 'recrutamento@cajueiro-demo.com'):
1. VAG-ANL-DADOS — Analista de Dados Pleno — Tecnologia — Fortaleza/CE — híbrido. Requisitos: SQL avançado (3, obrigatório); Experiência de 2+ anos com análise de dados (3, obrigatório); Python ou R (2); Power BI ou outra ferramenta de visualização (2); Estatística aplicada (1); Inglês para leitura técnica (1).
2. VAG-SUP-LOG — Supervisor(a) de Operações Logísticas — Operações — Fortaleza/CE — presencial. Requisitos: 3+ anos em armazém ou centro de distribuição (3, obrigatório); Liderança de equipes operacionais (3, obrigatório); Sistemas WMS (2); Gestão por indicadores (OTIF, acuracidade de estoque) (2); Excel intermediário (1); CNH categoria B (1).
3. VAG-ATD-SAC — Atendente de SAC — Atendimento — Fortaleza/CE — presencial. Requisitos: Ensino médio completo (2, obrigatório); Experiência com atendimento ao cliente (2); Boa comunicação escrita (2); Ferramentas de CRM ou help desk (1); Disponibilidade para escala de turnos (1).

## 2. Rota de integração (o mais importante)
Endpoint público **POST /api/integracao** (rota de servidor, fora da autenticação de usuário), corpo JSON `{acao, ...}`. Exige o cabeçalho **x-seleta-key** igual ao valor de integracao_segredos.chave_integracao (comparação em tempo constante); senão 401 `{ok:false, erro:'nao_autorizado'}`. Usa a service role só no servidor. Respostas sempre JSON `{ok:true,...}` ou `{ok:false, erro}` com 400 para dados inválidos. Ações:
- `criar_candidatura` {canal, nome, email, telefone, cep, linkedin, vaga_codigo, texto_curriculo, arquivo_nome, consentimento_lgpd, n8n_execution_id} → cria (vaga_id resolvido pelo codigo, pode ficar null) e responde {ok, id, codigo}.
- `contexto` {candidatura_id, email, vaga_codigo} → {ok, vaga: {codigo,titulo,area,local,uf,modalidade,senioridade,descricao,requisitos,corte_entrevista,corte_banco,recrutador_nome,recrutador_email,status} ou null, duplicada: {id,codigo,status,created_at} ou null}. Duplicada = outra candidatura com o mesmo e-mail (sem diferenciar maiúsculas) para a mesma vaga nos últimos 180 dias, excluindo a própria e as de status incompleta.
- `atualizar_candidatura` {candidatura_id, campos:{...}} → atualiza só campos de uma lista permitida (status, rota_sugerida, score, criterios, perfil, resumo_ia, pontos_fortes, lacunas, perguntas_entrevista, alertas, motivos, prioridade, confianca, cidade, uf, duplicada_de, n8n_execution_id) e grava updated_at.
- `evento` {candidatura_id, etapa, tipo, origem, mensagem, dados, execution_id} → insere em eventos.
- `ia_execucao` {candidatura_id, modelo, entrada_resumo, saida, latencia_ms, sucesso, erro} → insere.
- `notificar` {candidatura_id, destinatario, titulo, mensagem, prioridade} → insere em notificacoes.
- `registrar_erro` {n8n_execution_id, workflow, no, mensagem, candidatura_id} → insere em erros_execucao e, se houver candidatura_id, põe a candidatura em status 'erro' e grava um evento tipo erro.
- `pendentes_sla` {} → {ok, itens:[{id,codigo,nome,vaga_titulo,status,rota_sugerida,horas_em_fila,recrutador_email}]} com as candidaturas status 'triada' (aguardando decisão humana) e as de status 'erro', com horas desde updated_at.
Valide tipos (uuid, tamanhos máximos: texto_curriculo 20.000 caracteres) e nunca devolva stack trace.

## 3. Telas (login obrigatório; e-mail e senha; sem cadastro público)
- **Painel**: cartões (recebidas hoje, aguardando decisão, encaminhadas para entrevista, erros abertos, score médio), gráfico de candidaturas por rota sugerida e por vaga, últimas 10 execuções (eventos com execution_id).
- **Candidaturas**: tabela filtrável por vaga, status, rota sugerida e busca por nome/código; colunas código, nome, vaga, score (barra colorida), rota sugerida (badge), status, alertas (contagem), recebida em. Atualização em tempo real (realtime) quando o n8n grava.
- **Detalhe da candidatura**: dados de contato; parecer da IA (resumo, pontos fortes, lacunas, perguntas sugeridas para entrevista, alertas); tabela de critérios com nota 0–5, peso, obrigatório e a evidência citada; score final e os motivos da rota; currículo original recolhido num acordeão; linha do tempo de eventos com origem e execution_id; histórico de chamadas à IA (modelo, latência, sucesso). Bloco **Decisão do recrutador**: botões "Chamar para entrevista", "Banco de talentos", "Não seguir" (este exige justificativa de no mínimo 15 caracteres). Ao decidir: atualiza status, decisao_humana, justificativa, decidido_por (e-mail do usuário), decidido_em e grava evento origem 'humano' tipo 'decisao'. Mostre o aviso: "A IA sugere; a decisão final é sempre de uma pessoa (LGPD, art. 20)."
- **Nova candidatura** (recebida por e-mail): formulário com nome, e-mail, telefone, CEP, vaga (select das abertas), LinkedIn, texto do currículo (textarea) e consentimento. Ao enviar, uma função de servidor faz POST para a URL em integracao_segredos.n8n_webhook_url com o cabeçalho x-seleta-key e o corpo {canal:'email', nome, email, telefone, cep, linkedin, vaga_codigo, texto_curriculo, consentimento_lgpd}. Mostra "Enviado para a automação — acompanhe em Candidaturas" ou o erro devolvido.
- **Vagas**: lista e edição de vagas, incluindo os requisitos (critério, peso 1–3, obrigatório) e os cortes de score.
- **Execuções e erros**: aba Eventos (todos, filtráveis por tipo/etapa), aba Chamadas à IA, aba Erros (marcar como resolvido).
- Sininho no topo com notificações não lidas.

Crie também um usuário de demonstração: recrutador@seleta-demo.com / SeletaDemo2026! (já confirmado).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://seleta-triagem-curriculos.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/774ffbad-0550-43fe-b93b-f7082be6f3b2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
