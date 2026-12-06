// config.js - Configuração central do Supabase e da Plataforma
const SUPABASE_URL = 'https://iddvpjcvmuprgcjfvqhd.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlkZHZwamN2bXVwcmdjamZ2cWhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MTk2NTIsImV4cCI6MjExMjA5NTY1Mn0.idjZ3cKMerTQs-8FEpYZzBkJXsqLD_xdZ-QfHAxs0g8';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Dados fixos para a Guia de Pagamento dos 10%
const PLATAFORMA_CONFIG = {
  percentualComissao: 0.10,
  chavePix: '11468810456',
  beneficiario: 'José Rivaldo Florencio da Silva',
  taxaEntregaPadrao: 7.00
};

// Dicionário de status (usado tanto no Cliente quanto no Gestor)
const STATUS_MAP = {
  novo: { label: 'Novos Pedidos', cor: 'bg-amber-100 text-amber-800', msg: 'Recebemos seu pedido! Aguardando avaliação do estabelecimento.' },
  aprovado: { label: 'Aprovado pelo estabelecimento', cor: 'bg-blue-100 text-blue-800', msg: 'Seu pedido foi APROVADO pelo estabelecimento!' },
  preparando: { label: 'Em preparação', cor: 'bg-indigo-100 text-indigo-800', msg: 'Seu pedido já está EM PREPARAÇÃO na cozinha.' },
  embalando: { label: 'Embalando', cor: 'bg-purple-100 text-purple-800', msg: 'Seu pedido está pronto e está sendo EMBALADO.' },
  em_rota: { label: 'Em rota de entrega', cor: 'bg-sky-100 text-sky-800', msg: 'Saiu! Seu pedido está EM ROTA DE ENTREGA.' },
  entregue: { label: 'Entregue', cor: 'bg-emerald-100 text-emerald-800', msg: 'Pedido ENTREGUE! Obrigado pela preferência.' },
  cancelado: { label: 'Cancelado', cor: 'bg-red-100 text-red-800', msg: 'Infelizmente seu pedido foi CANCELADO. Entre em contato para mais detalhes.' }
};

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}