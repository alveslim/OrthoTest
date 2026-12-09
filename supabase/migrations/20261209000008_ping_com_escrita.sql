-- O Supabase gratuito pausa o projeto com pouca atividade REAL no banco; o ping antigo (select 1) não bastou
-- (pausou de novo em 07/12). Agora o ping grava uma linha de "batimento" no banco.
CREATE TABLE IF NOT EXISTS public.heartbeat (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ultimo timestamptz NOT NULL DEFAULT now(),
  contagem bigint NOT NULL DEFAULT 0
);
ALTER TABLE public.heartbeat ENABLE ROW LEVEL SECURITY;  -- sem políticas: ninguém lê/escreve direto

CREATE OR REPLACE FUNCTION public.ping() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.heartbeat AS h (id) VALUES (1)
  ON CONFLICT (id) DO UPDATE SET ultimo = now(), contagem = h.contagem + 1;
  RETURN 1;
END $$;

REVOKE ALL ON FUNCTION public.ping() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ping() TO anon, authenticated;
