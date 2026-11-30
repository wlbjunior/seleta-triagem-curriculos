
CREATE SEQUENCE public.candidaturas_codigo_seq;

CREATE TABLE public.vagas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE,
  titulo text NOT NULL,
  area text,
  local text,
  uf char(2),
  modalidade text NOT NULL DEFAULT 'presencial' CHECK (modalidade IN ('presencial','hibrido','remoto')),
  senioridade text,
  descricao text,
  requisitos jsonb NOT NULL DEFAULT '[]'::jsonb,
  corte_entrevista int NOT NULL DEFAULT 75,
  corte_banco int NOT NULL DEFAULT 50,
  recrutador_nome text,
  recrutador_email text,
  status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','fechada')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.vagas TO authenticated;
GRANT ALL ON public.vagas TO service_role;
ALTER TABLE public.vagas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recrutadores leem vagas" ON public.vagas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Recrutadores criam vagas" ON public.vagas FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Recrutadores editam vagas" ON public.vagas FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.candidaturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE DEFAULT ('CAND-' || lpad(nextval('public.candidaturas_codigo_seq')::text, 4, '0')),
  vaga_id uuid REFERENCES public.vagas(id) ON DELETE SET NULL,
  vaga_codigo text,
  canal text NOT NULL DEFAULT 'formulario' CHECK (canal IN ('formulario','app','email')),
  nome text NOT NULL,
  email text NOT NULL,
  telefone text, cep text, cidade text, uf text, linkedin text,
  texto_curriculo text, arquivo_nome text,
  consentimento_lgpd boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'recebida' CHECK (status IN ('recebida','em_analise','incompleta','duplicada','triada','erro','entrevista','banco_talentos','nao_seguir')),
  rota_sugerida text CHECK (rota_sugerida IN ('entrevista','revisao_humana','banco_talentos')),
  score int, criterios jsonb, perfil jsonb, resumo_ia text,
  pontos_fortes text[], lacunas text[], perguntas_entrevista text[], alertas text[], motivos text[],
  prioridade text CHECK (prioridade IN ('baixa','media','alta')),
  confianca numeric,
  duplicada_de uuid REFERENCES public.candidaturas(id) ON DELETE SET NULL,
  n8n_execution_id text,
  decisao_humana text, justificativa text, decidido_por text, decidido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER SEQUENCE public.candidaturas_codigo_seq OWNED BY public.candidaturas.codigo;
CREATE INDEX candidaturas_vaga_id_idx ON public.candidaturas (vaga_id);
CREATE INDEX candidaturas_email_idx ON public.candidaturas (lower(email), vaga_id);
CREATE INDEX candidaturas_duplicada_de_idx ON public.candidaturas (duplicada_de);
CREATE INDEX candidaturas_created_idx ON public.candidaturas (created_at desc);
GRANT SELECT ON public.candidaturas TO authenticated;
GRANT UPDATE (status, decisao_humana, justificativa, decidido_por, decidido_em, updated_at) ON public.candidaturas TO authenticated;
GRANT ALL ON public.candidaturas TO service_role;
GRANT USAGE ON SEQUENCE public.candidaturas_codigo_seq TO service_role;
ALTER TABLE public.candidaturas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recrutadores leem candidaturas" ON public.candidaturas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Recrutadores decidem candidaturas" ON public.candidaturas FOR UPDATE TO authenticated USING (true) WITH CHECK (status IN ('entrevista','banco_talentos','nao_seguir') AND decisao_humana IS NOT NULL);

CREATE TABLE public.eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidatura_id uuid REFERENCES public.candidaturas(id) ON DELETE SET NULL,
  etapa text NOT NULL,
  tipo text NOT NULL DEFAULT 'info' CHECK (tipo IN ('info','sucesso','alerta','erro','decisao')),
  origem text NOT NULL DEFAULT 'n8n' CHECK (origem IN ('n8n','humano','app')),
  mensagem text,
  dados jsonb,
  execution_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX eventos_candidatura_idx ON public.eventos (candidatura_id, created_at desc);
CREATE INDEX eventos_created_idx ON public.eventos (created_at desc);
GRANT SELECT, INSERT ON public.eventos TO authenticated;
GRANT SELECT, INSERT ON public.eventos TO service_role;
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recrutadores leem eventos" ON public.eventos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Recrutadores registram decisoes" ON public.eventos FOR INSERT TO authenticated WITH CHECK (origem = 'humano' AND tipo = 'decisao');

CREATE OR REPLACE FUNCTION public.eventos_somente_insercao()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'A trilha de auditoria não permite alteração ou exclusão';
END;
$$;
CREATE TRIGGER eventos_bloqueia_alteracao BEFORE UPDATE OR DELETE ON public.eventos
FOR EACH ROW EXECUTE FUNCTION public.eventos_somente_insercao();

CREATE TABLE public.ia_execucoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidatura_id uuid REFERENCES public.candidaturas(id) ON DELETE SET NULL,
  modelo text, entrada_resumo text, saida jsonb, latencia_ms int,
  sucesso boolean NOT NULL DEFAULT true, erro text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ia_execucoes_candidatura_idx ON public.ia_execucoes (candidatura_id, created_at desc);
GRANT SELECT ON public.ia_execucoes TO authenticated;
GRANT ALL ON public.ia_execucoes TO service_role;
ALTER TABLE public.ia_execucoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recrutadores leem chamadas IA" ON public.ia_execucoes FOR SELECT TO authenticated USING (true);

CREATE TABLE public.erros_execucao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  n8n_execution_id text, workflow text, no text, mensagem text,
  candidatura_id uuid REFERENCES public.candidaturas(id) ON DELETE SET NULL,
  resolvido boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX erros_execucao_candidatura_idx ON public.erros_execucao (candidatura_id);
GRANT SELECT ON public.erros_execucao TO authenticated;
GRANT UPDATE (resolvido) ON public.erros_execucao TO authenticated;
GRANT ALL ON public.erros_execucao TO service_role;
ALTER TABLE public.erros_execucao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recrutadores leem erros" ON public.erros_execucao FOR SELECT TO authenticated USING (true);
CREATE POLICY "Recrutadores resolvem erros" ON public.erros_execucao FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidatura_id uuid REFERENCES public.candidaturas(id) ON DELETE SET NULL,
  destinatario text, titulo text NOT NULL, mensagem text,
  prioridade text DEFAULT 'media',
  lida boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notificacoes_candidatura_idx ON public.notificacoes (candidatura_id);
CREATE INDEX notificacoes_lida_idx ON public.notificacoes (lida, created_at desc);
GRANT SELECT ON public.notificacoes TO authenticated;
GRANT UPDATE (lida) ON public.notificacoes TO authenticated;
GRANT ALL ON public.notificacoes TO service_role;
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recrutadores leem notificacoes" ON public.notificacoes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Recrutadores marcam notificacoes" ON public.notificacoes FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.integracao_segredos (
  nome text PRIMARY KEY,
  valor text NOT NULL
);
GRANT ALL ON public.integracao_segredos TO service_role;
ALTER TABLE public.integracao_segredos ENABLE ROW LEVEL SECURITY;

ALTER PUBLICATION supabase_realtime ADD TABLE public.candidaturas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notificacoes;

INSERT INTO public.vagas (codigo, titulo, area, local, uf, modalidade, senioridade, descricao, requisitos, recrutador_nome, recrutador_email) VALUES
('VAG-ANL-DADOS','Analista de Dados Pleno','Tecnologia','Fortaleza/CE','CE','hibrido','Pleno',
 'Responsável por estruturar bases, construir análises e painéis que apoiem as decisões operacionais e comerciais da Cajueiro Logística.',
 '[{"criterio":"SQL avançado","peso":3,"obrigatorio":true},{"criterio":"Experiência de 2+ anos com análise de dados","peso":3,"obrigatorio":true},{"criterio":"Python ou R","peso":2,"obrigatorio":false},{"criterio":"Power BI ou outra ferramenta de visualização","peso":2,"obrigatorio":false},{"criterio":"Estatística aplicada","peso":1,"obrigatorio":false},{"criterio":"Inglês para leitura técnica","peso":1,"obrigatorio":false}]',
 'Equipe de Recrutamento','recrutamento@cajueiro-demo.com'),
('VAG-SUP-LOG','Supervisor(a) de Operações Logísticas','Operações','Fortaleza/CE','CE','presencial','Supervisão',
 'Coordenar equipes de recebimento, armazenagem e expedição no centro de distribuição, garantindo metas de nível de serviço e segurança.',
 '[{"criterio":"3+ anos em armazém ou centro de distribuição","peso":3,"obrigatorio":true},{"criterio":"Liderança de equipes operacionais","peso":3,"obrigatorio":true},{"criterio":"Sistemas WMS","peso":2,"obrigatorio":false},{"criterio":"Gestão por indicadores (OTIF, acuracidade de estoque)","peso":2,"obrigatorio":false},{"criterio":"Excel intermediário","peso":1,"obrigatorio":false},{"criterio":"CNH categoria B","peso":1,"obrigatorio":false}]',
 'Equipe de Recrutamento','recrutamento@cajueiro-demo.com'),
('VAG-ATD-SAC','Atendente de SAC','Atendimento','Fortaleza/CE','CE','presencial','Júnior',
 'Atender clientes por telefone, e-mail e chat, registrando ocorrências e acompanhando entregas até a resolução.',
 '[{"criterio":"Ensino médio completo","peso":2,"obrigatorio":true},{"criterio":"Experiência com atendimento ao cliente","peso":2,"obrigatorio":false},{"criterio":"Boa comunicação escrita","peso":2,"obrigatorio":false},{"criterio":"Ferramentas de CRM ou help desk","peso":1,"obrigatorio":false},{"criterio":"Disponibilidade para escala de turnos","peso":1,"obrigatorio":false}]',
 'Equipe de Recrutamento','recrutamento@cajueiro-demo.com');
