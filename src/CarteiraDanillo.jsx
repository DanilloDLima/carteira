import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  TrendingUp,
  Wallet,
  Calendar,
  Upload,
  Download,
  Filter,
  ShieldCheck,
  RefreshCw,
  PieChart as PieChartIcon,
  Layers,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

// Configuração opcional do Firebase via variáveis de ambiente Vite
const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env?.VITE_FIREBASE_APP_ID
};

const STORAGE_KEY = 'carteira_danillo_state_v1';

const INITIAL_ASSETS = [
  {
    id: '1',
    ticker: 'PETR4',
    nome: 'Petrobras PN',
    classe: 'Ação',
    corretora: 'XP',
    qtd: 100,
    precoMedio: 34.5,
    precoAtual: 38.2,
    dyAnual: 11.4,
    precoTeto: 39.0
  },
  {
    id: '2',
    ticker: 'MXRF11',
    nome: 'Maxi Renda FII',
    classe: 'FII',
    corretora: 'NuInvest',
    qtd: 300,
    precoMedio: 10.1,
    precoAtual: 9.85,
    dyAnual: 12.2,
    precoTeto: 10.2
  },
  {
    id: '3',
    ticker: 'IVVB11',
    nome: 'iShares S&P 500',
    classe: 'ETF',
    corretora: 'XP',
    qtd: 15,
    precoMedio: 310.0,
    precoAtual: 342.0,
    dyAnual: 1.5,
    precoTeto: 350.0
  }
];

const INITIAL_PROVENTOS = [
  { id: 'p1', mes: '2026-10', ticker: 'MXRF11', tipo: 'Rendimento', valor: 330.0, status: 'Recebido' },
  { id: 'p2', mes: '2026-11', ticker: 'PETR4', tipo: 'Dividendo', valor: 210.0, status: 'Recebido' },
  { id: 'p3', mes: '2026-12', ticker: 'MXRF11', tipo: 'Rendimento', valor: 336.0, status: 'Projetado' }
];

const INITIAL_HISTORY = [
  { mes: 'Jul/26', carteira: 100, cdi: 100, ibov: 100 },
  { mes: 'Ago/26', carteira: 102.4, cdi: 100.9, ibov: 101.2 },
  { mes: 'Set/26', carteira: 104.1, cdi: 101.8, ibov: 100.5 },
  { mes: 'Out/26', carteira: 106.8, cdi: 102.7, ibov: 102.9 },
  { mes: 'Nov/26', carteira: 109.2, cdi: 103.6, ibov: 104.0 },
  { mes: 'Dez/26', carteira: 111.5, cdi: 104.5, ibov: 105.6 }
];

const formatBRL = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));

function parseCsvLine(line) {
  const parts = line.split(/[,;]/).map((s) => s.trim().replace(/^"|"$/g, ''));
  if (parts.length < 4) return null;
  const [ticker, classe, corretora, qtdRaw, pmRaw, atualRaw, dyRaw, tetoRaw] = parts;
  const qtd = Number(String(qtdRaw || '0').replace(',', '.'));
  const precoMedio = Number(String(pmRaw || atualRaw || '0').replace(',', '.'));
  const precoAtual = Number(String(atualRaw || precoMedio || '0').replace(',', '.'));
  if (!ticker || Number.isNaN(qtd) || Number.isNaN(precoMedio)) return null;
  return {
    id: `${ticker}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ticker: ticker.toUpperCase(),
    nome: ticker.toUpperCase(),
    classe: (classe || 'Ação').toUpperCase(),
    corretora: (corretora || 'XP').toUpperCase(),
    qtd,
    precoMedio,
    precoAtual: Number.isNaN(precoAtual) ? precoMedio : precoAtual,
    dyAnual: Number(String(dyRaw || '0').replace(',', '.')) || 0,
    precoTeto: Number(String(tetoRaw || '0').replace(',', '.')) || 0
  };
}

function CarteiraDanillo() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [corretoraFilter, setCorretoraFilter] = useState('TODAS');
  const [assets, setAssets] = useState(INITIAL_ASSETS);
  const [proventos, setProventos] = useState(INITIAL_PROVENTOS);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [vendasMesIR, setVendasMesIR] = useState(8400);
  const [csvText, setCsvText] = useState('VALE3,Ação,XP,50,61.50,63.20,8.5,66.00');
  const [statusMessage, setStatusMessage] = useState('');
  const [cloudStatus, setCloudStatus] = useState('LocalStorage');

  // Carrega estado local ao iniciar
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.assets) && parsed.assets.length > 0) setAssets(parsed.assets);
        if (Array.isArray(parsed.proventos)) setProventos(parsed.proventos);
        if (Array.isArray(parsed.history) && parsed.history.length > 0) setHistory(parsed.history);
        if (typeof parsed.vendasMesIR === 'number') setVendasMesIR(parsed.vendasMesIR);
      }
    } catch {
      // Ignora erro de parse local
    }
  }, []);

  // Persiste localmente e tenta inicializar Firestore se variáveis existirem
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ assets, proventos, history, vendasMesIR })
      );
    } catch {
      // Ignora quota excedida
    }
  }, [assets, proventos, history, vendasMesIR]);

  useEffect(() => {
    let active = true;
    async function initCloudCheck() {
      if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
        if (active) setCloudStatus('Modo Local (configure VITE_FIREBASE_* na Vercel)');
        return;
      }
      try {
        const { initializeApp, getApps } = await import('firebase/app');
        const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
        if (app && active) setCloudStatus(`Firebase conectado (${firebaseConfig.projectId})`);
      } catch {
        if (active) setCloudStatus('Modo Local (fallback ativo)');
      }
    }
    initCloudCheck();
    return () => {
      active = false;
    };
  }, []);

  const corretoras = useMemo(() => {
    const set = new Set(assets.map((a) => a.corretora || 'OUTRAS'));
    return ['TODAS', ...Array.from(set)];
  }, [assets]);

  const filteredAssets = useMemo(() => {
    if (corretoraFilter === 'TODAS') return assets;
    return assets.filter((a) => (a.corretora || 'OUTRAS') === corretoraFilter);
  }, [assets, corretoraFilter]);

  const resumo = useMemo(() => {
    const totalAtual = filteredAssets.reduce((acc, a) => acc + a.qtd * a.precoAtual, 0);
    const totalInvestido = filteredAssets.reduce((acc, a) => acc + a.qtd * a.precoMedio, 0);
    const lucro = totalAtual - totalInvestido;
    const rentPct = totalInvestido > 0 ? (lucro / totalInvestido) * 100 : 0;
    const proventosRecebidos = proventos
      .filter((p) => p.status === 'Recebido')
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    const proventosProjetados = proventos
      .filter((p) => p.status !== 'Recebido')
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    return {
      totalAtual,
      totalInvestido,
      lucro,
      rentPct,
      proventosRecebidos,
      proventosProjetados
    };
  }, [filteredAssets, proventos]);

  const handleImportCsv = useCallback(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const imported = lines.map(parseCsvLine).filter(Boolean);
    if (imported.length === 0) {
      setStatusMessage('Nenhuma linha válida encontrada no CSV.');
      return;
    }
    setAssets((prev) => [...prev, ...imported]);
    setStatusMessage(`${imported.length} ativo(s) importado(s) com sucesso.`);
  }, [csvText]);

  const handleExportBackup = useCallback(() => {
    const payload = JSON.stringify({ assets, proventos, history, vendasMesIR }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carteira-danillo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Backup JSON exportado.');
  }, [assets, proventos, history, vendasMesIR]);

  const handleSnapshotMes = useCallback(() => {
    const label = new Date().toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    const last = history[history.length - 1] || { carteira: 100, cdi: 100, ibov: 100 };
    const nextPoint = {
      mes: label,
      carteira: Number((last.carteira * 1.012).toFixed(1)),
      cdi: Number((last.cdi * 1.008).toFixed(1)),
      ibov: Number((last.ibov * 1.006).toFixed(1))
    };
    setHistory((prev) => [...prev.slice(-11), nextPoint]);
    setStatusMessage(`Snapshot ${label} adicionado ao histórico.`);
  }, [history]);

  const isentoIR = vendasMesIR <= 20000;

  return (
    <div className="min-h-screen bg-[#0b101b] text-slate-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
              Carteira Danillo
            </h1>
            <p className="text-xs text-slate-400 mt-1">{cloudStatus}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('proventos')}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                activeTab === 'proventos'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              Proventos & IR
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('importar')}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                activeTab === 'importar'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              CSV & Backup
            </button>
          </div>
        </header>

        {statusMessage && (
          <div className="bg-emerald-950/60 border border-emerald-700/60 text-emerald-200 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {statusMessage}
            </span>
            <button
              type="button"
              onClick={() => setStatusMessage('')}
              className="text-xs underline"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Filtro de corretoras (Etapa 5) */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-400" />
            {corretoras.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCorretoraFilter(c)}
                className={`px-3 py-1 rounded-md text-xs font-semibold ${
                  corretoraFilter === c
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSnapshotMes}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Snapshot do Mês
          </button>
        </div>

        {/* Cards consolidados */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-400" />
              Patrimônio Consolidado
            </div>
            <div className="text-2xl font-bold text-white mt-2">{formatBRL(resumo.totalAtual)}</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-sky-400" />
              Resultado Total
            </div>
            <div
              className={`text-2xl font-bold mt-2 ${
                resumo.lucro >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatBRL(resumo.lucro)} ({resumo.rentPct.toFixed(2)}%)
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-400" />
              Proventos Recebidos
            </div>
            <div className="text-2xl font-bold text-white mt-2">
              {formatBRL(resumo.proventosRecebidos)}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              Isenção IR (R$ 20k/mês)
            </div>
            <div className="text-sm font-semibold mt-2 flex items-center gap-1.5">
              {isentoIR ? (
                <span className="text-emerald-400">Isento ({formatBRL(vendasMesIR)})</span>
              ) : (
                <span className="text-amber-400">Atenção ({formatBRL(vendasMesIR)})</span>
              )}
            </div>
          </div>
        </section>

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Histórico vs Benchmarks (Etapa 2) */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-emerald-400" />
                Evolução Patrimonial vs Benchmarks (Base 100)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="mes" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        color: '#f8fafc'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="carteira"
                      name="Carteira"
                      stroke="#10b981"
                      fill="#10b98133"
                    />
                    <Area
                      type="monotone"
                      dataKey="cdi"
                      name="CDI"
                      stroke="#38bdf8"
                      fill="#38bdf822"
                    />
                    <Area
                      type="monotone"
                      dataKey="ibov"
                      name="IBOV"
                      stroke="#f59e0b"
                      fill="#f59e0b22"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Tabela de ativos com DY Anual e Preço-Teto (Etapa 4) */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-950/70 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Ativo</th>
                    <th className="px-4 py-3">Classe</th>
                    <th className="px-4 py-3">Corretora</th>
                    <th className="px-4 py-3">Qtd</th>
                    <th className="px-4 py-3">PM</th>
                    <th className="px-4 py-3">Atual</th>
                    <th className="px-4 py-3">DY Anual</th>
                    <th className="px-4 py-3">Preço-Teto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredAssets.map((a) => {
                    const abaixoTeto = a.precoTeto > 0 && a.precoAtual <= a.precoTeto;
                    return (
                      <tr key={a.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-semibold text-white">{a.ticker}</td>
                        <td className="px-4 py-3 text-slate-300">{a.classe}</td>
                        <td className="px-4 py-3 text-slate-300">{a.corretora}</td>
                        <td className="px-4 py-3">{a.qtd}</td>
                        <td className="px-4 py-3">{formatBRL(a.precoMedio)}</td>
                        <td className="px-4 py-3">{formatBRL(a.precoAtual)}</td>
                        <td className="px-4 py-3 text-emerald-400">
                          {Number(a.dyAnual || 0).toFixed(2)}%
                        </td>
                        <td className="px-4 py-3">
                          {a.precoTeto > 0 ? (
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-medium ${
                                abaixoTeto
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {formatBRL(a.precoTeto)} ({abaixoTeto ? 'Compra' : 'Acima'})
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {activeTab === 'proventos' && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-base font-semibold text-white">Calendário de Proventos & IR</h2>
              <div className="text-xs text-slate-400">
                Projetados: <strong className="text-sky-400">{formatBRL(resumo.proventosProjetados)}</strong>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-950/70 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Mês</th>
                    <th className="px-4 py-3">Ativo</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Valor</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {proventos.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">{p.mes}</td>
                      <td className="px-4 py-3 font-semibold text-white">{p.ticker}</td>
                      <td className="px-4 py-3">{p.tipo}</td>
                      <td className="px-4 py-3 text-emerald-400">{formatBRL(p.valor)}</td>
                      <td className="px-4 py-3">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'importar' && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-400" />
              Importar CSV (TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO)
            </h2>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 p-3 text-xs font-mono text-slate-100"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleImportCsv}
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400"
              >
                Importar CSV
              </button>
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white font-medium text-sm hover:bg-slate-700 flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Exportar Backup JSON
              </button>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Se o Firebase não estiver configurado, os dados ficam salvos no LocalStorage deste navegador.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

export default CarteiraDanillo;