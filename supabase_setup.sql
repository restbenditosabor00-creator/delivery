-- =====================================================================
-- SETUP COMPLETO DO BANCO DE DADOS - GAIFU (CLIENTES + WEB PUSH NATIVO)
-- Execute este script no SQL Editor do Supabase (projeto iddvpjcvmuprgcjfvqhd)
-- =====================================================================

-- 1. Garante colunas extras nas tabelas ja existentes
ALTER TABLE public.lojas
ADD COLUMN IF NOT EXISTS whatsapp TEXT,
ADD COLUMN IF NOT EXISTS suspensao_em TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS taxa_entrega NUMERIC(10,2) DEFAULT 7.00;

ALTER TABLE public.pedidos
ADD COLUMN IF NOT EXISTS troco_para NUMERIC(10,2);

-- 2. Tabela de Cadastro de Clientes (preenchimento automatico pelo WhatsApp)
CREATE TABLE IF NOT EXISTS public.clientes (
  whatsapp TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  endereco TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Tabela de Inscricoes Web Push (Clientes e Gestores)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('cliente', 'gestor', 'admin')),
  whatsapp TEXT,
  loja_id UUID REFERENCES public.lojas(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Historico de Notificacoes em Massa enviadas pelo Painel Master (ADM)
CREATE TABLE IF NOT EXISTS public.notificacoes_enviadas (
  id BIGSERIAL PRIMARY KEY,
  alvo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  enviados INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Permissoes para acesso via chave anon/authenticated
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.lojas TO anon, authenticated;
GRANT ALL ON TABLE public.produtos TO anon, authenticated;
GRANT ALL ON TABLE public.pedidos TO anon, authenticated;
GRANT ALL ON TABLE public.clientes TO anon, authenticated;
GRANT ALL ON TABLE public.push_subscriptions TO anon, authenticated;
GRANT ALL ON TABLE public.notificacoes_enviadas TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 6. Desativa RLS para funcionamento imediato
ALTER TABLE public.clientes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificacoes_enviadas DISABLE ROW LEVEL SECURITY;
