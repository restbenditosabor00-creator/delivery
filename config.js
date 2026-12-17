// config.js - Configuracao central do Supabase, PWA e Web Push Nativo do gaifu
const SUPABASE_URL = 'https://iddvpjcvmuprgcjfvqhd.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlkZHZwamN2bXVwcmdjamZ2cWhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MTk2NTIsImV4cCI6MjExMjA5NTY1Mn0.idjZ3cKMerTQs-8FEpYZzBkJXsqLD_xdZ-QfHAxs0g8';

// Chave publica VAPID para Web Push Nativo no Supabase
const VAPID_PUBLIC_KEY = 'BJLZRdf1tITn2re-riNkjLMFtBhoXtCtUTLessoXX6HocetSSGiuFt_V9xnS3V5prkjA3qYCGpcOLFVg47oIQ44';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Dados fixos para a Guia de Pagamento dos 10%
const PLATAFORMA_CONFIG = {
  nomeApp: 'gaifu',
  percentualComissao: 0.10,
  chavePix: '11468810456',
  beneficiario: 'José Rivaldo Florencio da Silva',
  taxaEntregaPadrao: 7.00
};

// Dicionario de status (usado no Cliente e no Gestor)
const STATUS_MAP = {
  novo: { label: 'Novos Pedidos', cor: 'bg-amber-100 text-amber-800', msg: 'Recebemos seu pedido! Aguardando avaliação do estabelecimento.' },
  aprovado: { label: 'Aprovado pelo estabelecimento', cor: 'bg-blue-100 text-blue-800', msg: 'Seu pedido foi APROVADO pelo estabelecimento!' },
  preparando: { label: 'Em preparação', cor: 'bg-indigo-100 text-indigo-800', msg: 'Seu pedido já está EM PREPARAÇÃO na cozinha.' },
  em_rota: { label: 'Em rota de entrega', cor: 'bg-sky-100 text-sky-800', msg: 'Saiu! Seu pedido está EM ROTA DE ENTREGA.' },
  entregue: { label: 'Entregue', cor: 'bg-emerald-100 text-emerald-800', msg: 'Pedido ENTREGUE! Obrigado pela preferência.' },
  cancelado: { label: 'Cancelado', cor: 'bg-red-100 text-red-800', msg: 'Infelizmente seu pedido foi CANCELADO. Entre em contato para mais detalhes.' }
};

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Converte a chave publica VAPID (Base64 URL-safe) para Uint8Array exigido pelo PushManager
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

// Registra o Service Worker do PWA
async function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch (e) {
    console.warn('Erro ao registrar Service Worker:', e);
    return null;
  }
}

// Solicita permissao e salva a inscricao Web Push no Supabase (com tratamento de erros)
async function ativarPushNativo({ tipo = 'cliente', whatsapp = null, loja_id = null } = {}) {
  try {
    if (!('Notification' in window)) {
      return { ok: false, motivo: 'Este navegador não suporta notificações. No iPhone, instale pelo Safari (Adicionar à Tela de Início).' };
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      return { ok: false, motivo: 'Service Worker ou Push indisponível neste aparelho.' };
    }

    // 1. Pede a permissao imediatamente dentro do clique do usuario
    const permissao = await Notification.requestPermission();
    if (permissao !== 'granted') {
      return { ok: false, motivo: 'Permissão não concedida (status: ' + permissao + '). Verifique nas Configurações do celular em Aplicativos - Chrome/gaifu - Notificações.' };
    }

    // 2. Garante que o sw.js esta registrado (evita travar esperando ready)
    let reg = await navigator.serviceWorker.getRegistration('/sw.js');
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js');
    }
    await navigator.serviceWorker.ready;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
    }

    const subJson = sub.toJSON();
    if (!subJson || !subJson.keys || !subJson.keys.p256dh || !subJson.keys.auth) {
      return { ok: false, motivo: 'Não foi possível ler as chaves da inscrição push do navegador.' };
    }

    const payload = {
      endpoint: subJson.endpoint,
      p256dh: subJson.keys.p256dh,
      auth: subJson.keys.auth,
      tipo: tipo,
      whatsapp: whatsapp ? String(whatsapp).replace(/\D/g, '') : null,
      loja_id: loja_id || null,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabaseClient
      .from('push_subscriptions')
      .upsert([payload], { onConflict: 'endpoint' });

    if (error) {
      return { ok: false, motivo: 'Erro ao salvar no Supabase: ' + error.message };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, motivo: 'Erro ao ativar: ' + (err?.message || String(err)) };
  }
}

// Atualiza silenciosamente o vinculo da inscricao push (caso ja tenha permissao)
async function sincronizarPushSilencioso(dados) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    await ativarPushNativo(dados);
  } catch (e) {}
}

// Chama a Edge Function "send-push" no Supabase para disparar notificacoes reais
async function dispararPushEdge(payload) {
  try {
    const { data, error } = await supabaseClient.functions.invoke('send-push', { body: payload });
    if (error) {
      console.warn('Aviso Edge Function send-push:', error.message);
      return { ok: false, erro: error.message };
    }
    return data || { ok: true };
  } catch (e) {
    console.warn('Falha ao acionar send-push:', e);
    return { ok: false, erro: String(e) };
  }
}

// Registra o Service Worker automaticamente ao carregar qualquer pagina
window.addEventListener('load', () => {
  registrarServiceWorker();
});
