import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Upload,
  TrendingUp,
  Calendar,
  Wallet,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

// Configuração segura via variáveis de ambiente (VITE_FIREBASE_*)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const hasFirebaseConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let db = null;
let auth = null;

try {
  if (hasFirebaseConfig) {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (error) {
  console.error('Falha ao inicializar Firebase:', error);
}

const DEFAULT_ASSETS = [
  { ticker: 'ITSA4', nome: 'Itaúsa', classe: 'Ações', qtd: 3, pm: 12.86, precoAtual: 12.86 },
  { ticker: 'MXRF11', nome: 'Maxi Renda', classe: 'FIIs', qtd: 10, pm: 9.8, precoAtual: 9.85 },
];

const DEFAULT_HISTORY = [
  { mes: '2026-10', patrimonio: 110, cdi: 101.1, ibov: 102.0, ipca: 100.4 },
  { mes: '2026-11', patrimonio: 118, cdi: 102.2, ibov: 104.5, ipca: 100.9 },
];

function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0);
}

// Parser simples para CSV da B3 / Investidor10: DATA;TIPO;TICKER;QTD;PRECO_OU_VALOR
function parseB3Csv(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items = [];
  for (const line of lines) {
    const sep = line.includes(';') ? ';' : ',';
    const parts = line.split(sep).map((p) => p.trim());
    if (parts.length < 4) continue;

    const [data, tipoRaw, tickerRaw, qtdRaw, valorRaw] = parts;
    const tipo = (tipoRaw || '').toUpperCase();
    const ticker = (tickerRaw || '').toUpperCase();
    const qtd = Number(String(qtdRaw || '0').replace(',', '.'));
    const valor = Number(String(valorRaw || '0').replace(',', '.'));

    if (!ticker || Number.isNaN(qtd)) continue;
    items.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      data: data || new Date().toLocaleDateString('pt-BR'),
      tipo,
      ticker,
      qtd,
      valor: Number.isNaN(valor) ? 0 : valor,
    });
  }
  return items;
}

export default function CarteiraDanillo() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'movimentacoes' | 'config'
  const [userId, setUserId] = useState(null);
  const [cloudStatus, setCloudStatus] = useState(
    hasFirebaseConfig ? 'Conectando...' : 'Local (sem env Firebase)'
  );
  const [toast, setToast] = useState(null);

  const [assets, setAssets] = useState(DEFAULT_ASSETS);
  const [transactions, setTransactions] = useState([]);
  const [history, setHistory] = useState(DEFAULT_HISTORY);
  const [csvText, setCsvText] = useState('11/12/2026;COMPRA;ITSA4;3;12,86');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => setToast(null), 3500);
  };

  // Autenticação anônima + carregamento inicial do Firestore
  useEffect(() => {
    if (!auth || !db) return;

    let unsub = () => {};
    try {
      unsub = onAuthStateChanged(auth, async (user) => {
        if (user) {
          setUserId(user.uid);
          setCloudStatus('Conectado');
          try {
            const snap = await getDoc(doc(db, 'carteiras', user.uid));
            if (snap.exists()) {
              const data = snap.data();
              if (Array.isArray(data.assets)) setAssets(data.assets);
              if (Array.isArray(data.transactions)) setTransactions(data.transactions);
              if (Array.isArray(data.history) && data.history.length) setHistory(data.history);
            }
          } catch (err) {
            console.error('Erro ao ler Firestore:', err);
            setCloudStatus('Erro de leitura');
          }
        } else {
          try {
            await signInAnonymously(auth);
          } catch (err) {
            console.error('Erro no login anônimo:', err);
            setCloudStatus('Auth pendente');
          }
        }
      });
    } catch (err) {
      console.error('Erro no listener de auth:', err);
      setCloudStatus('Erro de auth');
    }

    return () => unsub();
  }, []);

  const persistCloud = async (nextAssets, nextTransactions, nextHistory) => {
    if (!db || !userId) return;
    try {
      await setDoc(
        doc(db, 'carteiras', userId),
        {
          assets: nextAssets,
          transactions: nextTransactions,
          history: nextHistory,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setCloudStatus('Conectado');
    } catch (err) {
      console.error('Erro ao salvar no Firestore:', err);
      setCloudStatus('Erro ao salvar');
    }
  };

  const totalPatrimonio = useMemo(
    () => assets.reduce((acc, a) => acc + (Number(a.qtd) || 0) * (Number(a.precoAtual || a.pm) || 0), 0),
    [assets]
  );

  // Etapa 1: Importar CSV B3 / Investidor10
  const handleImportCsv = async () => {
    const parsed = parseB3Csv(csvText);
    if (!parsed.length) {
      showToast('Nenhuma linha válida encontrada no CSV.', 'error');
      return;
    }

    const nextTransactions = [...parsed, ...transactions];
    const map = new Map(assets.map((a) => [a.ticker, { ...a }]));

    for (const item of parsed) {
      const current = map.get(item.ticker) || {
        ticker: item.ticker,
        nome: item.ticker,
        classe: item.ticker.endsWith('11') ? 'FIIs' : 'Ações',
        qtd: 0,
        pm: item.valor || 0,
        precoAtual: item.valor || 0,
      };

      if (item.tipo === 'COMPRA') {
        const totalQtd = current.qtd + item.qtd;
        const totalCusto = current.qtd * current.pm + item.qtd * item.valor;
        current.qtd = totalQtd;
        current.pm = totalQtd > 0 ? totalCusto / totalQtd : current.pm;
        current.precoAtual = item.valor || current.precoAtual;
      } else if (item.tipo === 'VENDA') {
        current.qtd = Math.max(0, current.qtd - item.qtd);
      }
      map.set(item.ticker, current);
    }

    const nextAssets = Array.from(map.values());
    setTransactions(nextTransactions);
    setAssets(nextAssets);
    await persistCloud(nextAssets, nextTransactions, history);
    showToast(`${parsed.length} movimentação(ões) importada(s).`);
  };

  // Etapa 1: Exportar / Restaurar JSON
  const handleExportJson = () => {
    const payload = { version: 1, exportedAt: new Date().toISOString(), assets, transactions, history };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `carteira-danillo-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado.');
  };

  const handleRestoreJson = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const nextAssets = Array.isArray(data.assets) ? data.assets : assets;
      const nextTransactions = Array.isArray(data.transactions) ? data.transactions : transactions;
      const nextHistory = Array.isArray(data.history) ? data.history : history;
      setAssets(nextAssets);
      setTransactions(nextTransactions);
      setHistory(nextHistory);
      await persistCloud(nextAssets, nextTransactions, nextHistory);
      showToast('Backup JSON restaurado.');
    } catch {
      showToast('Arquivo JSON inválido.', 'error');
    }
  };

  const handleResetWallet = async () => {
    setAssets([]);
    setTransactions([]);
    await persistCloud([], [], history);
    showToast('Carteira zerada.');
  };

  // Etapa 2: Salvar Snapshot do Mês
  const handleSaveSnapshot = async () => {
    const mesAtual = new Date().toISOString().slice(0, 7);
    const base = history[history.length - 1] || { cdi: 100, ibov: 100, ipca: 100 };
    const novoPonto = {
      mes: mesAtual,
      patrimonio: Number(totalPatrimonio.toFixed(2)),
      cdi: Number((base.cdi * 1.009).toFixed(2)),
      ibov: Number((base.ibov * 1.012).toFixed(2)),
      ipca: Number((base.ipca * 1.004).toFixed(2)),
    };

    const filtered = history.filter((h) => h.mes !== mesAtual);
    const nextHistory = [...filtered, novoPonto];
    setHistory(nextHistory);
    await persistCloud(assets, transactions, nextHistory);
    showToast(`Snapshot de ${mesAtual} salvo.`);
  };

  return (
    <div className="min-h-screen bg-[#0b101b] text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Carteira Danillo</h1>
            <p className="text-sm text-slate-400">
              Banco em nuvem: <span className="text-emerald-400 font-medium">{cloudStatus}</span>
            </p>
          </div>
          <nav className="flex flex-wrap gap-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
              { id: 'movimentacoes', label: 'Compras & CSV', icon: Calendar },
              { id: 'config', label: 'Backup & Config', icon: Wallet },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border transition ${
                  activeTab === id
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </nav>
        </header>

        {toast && (
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm ${
              toast.type === 'error'
                ? 'bg-rose-950/70 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Patrimônio Consolidado</p>
                <p className="text-2xl font-bold text-white mt-1">{formatBRL(totalPatrimonio)}</p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Ativos na Carteira</p>
                <p className="text-2xl font-bold text-white mt-1">{assets.length}</p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Movimentações</p>
                <p className="text-2xl font-bold text-white mt-1">{transactions.length}</p>
              </div>
            </div>

            {/* Tabela Consolidada */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Ticker</th>
                    <th className="py-3 px-4">Classe</th>
                    <th className="py-3 px-4 text-right">Qtd</th>
                    <th className="py-3 px-4 text-right">PM</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {assets.map((a) => (
                    <tr key={a.ticker}>
                      <td className="py-3 px-4 font-semibold text-white">{a.ticker}</td>
                      <td className="py-3 px-4 text-slate-300">{a.classe}</td>
                      <td className="py-3 px-4 text-right">{a.qtd}</td>
                      <td className="py-3 px-4 text-right">{formatBRL(a.pm)}</td>
                      <td className="py-3 px-4 text-right font-medium text-emerald-300">
                        {formatBRL(a.qtd * (a.precoAtual || a.pm))}
                      </td>
                    </tr>
                  ))}
                  {!assets.length && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        Nenhum ativo na carteira. Importe um CSV ou restaure um backup JSON.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Etapa 2: Histórico & Benchmarks */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Histórico de Patrimônio vs Benchmarks (CDI / IBOV / IPCA)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Salve o snapshot mensal para acompanhar a evolução ao longo do tempo.
                  </p>
                </div>
                <button
                  onClick={handleSaveSnapshot}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition"
                >
                  <RefreshCw className="w-4 h-4" />
                  Salvar Snapshot do Mês
                </button>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="mes" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        color: '#f8fafc',
                      }}
                    />
                    <Line type="monotone" dataKey="patrimonio" name="Patrimônio" stroke="#34d399" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="cdi" name="CDI Ref." stroke="#38bdf8" strokeWidth={1.8} />
                    <Line type="monotone" dataKey="ibov" name="IBOV Ref." stroke="#f59e0b" strokeWidth={1.8} />
                    <Line type="monotone" dataKey="ipca" name="IPCA Ref." stroke="#a78bfa" strokeWidth={1.8} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'movimentacoes' && (
          <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-lg font-semibold text-white">Importar CSV B3 / Investidor10</h2>
            <p className="text-xs text-slate-400">
              Formato por linha: <code className="text-slate-200">DATA;TIPO;TICKER;QTD;PRECO</code> (ex.:{' '}
              <code className="text-slate-200">11/12/2026;COMPRA;ITSA4;3;12,86</code>)
            </p>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 p-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={handleImportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition"
            >
              <Upload className="w-4 h-4" />
              Importar Movimentações
            </button>
          </section>
        )}

        {activeTab === 'config' && (
          <section className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-lg font-semibold text-white">Backup & Restauração JSON</h2>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-medium hover:bg-slate-700"
              >
                <Download className="w-4 h-4" />
                Exportar JSON
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-medium hover:bg-slate-700 cursor-pointer">
                <Upload className="w-4 h-4" />
                Restaurar JSON
                <input type="file" accept="application/json" onChange={handleRestoreJson} className="hidden" />
              </label>

              <button
                onClick={handleResetWallet}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-950/70 border border-rose-500/40 text-rose-200 text-sm font-medium hover:bg-rose-900/70"
              >
                <Trash2 className="w-4 h-4" />
                Zerar Carteira
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}