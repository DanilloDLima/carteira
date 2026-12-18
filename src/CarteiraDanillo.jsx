// ... existing code ...
const DEFAULT_ASSETS = [
  { ticker: 'ITSA4', nome: 'Itaúsa', classe: 'Ações', corretora: 'XP', qtd: 3, pm: 12.86, precoAtual: 12.86, dyAnual: 6.4, precoTeto: 14.0 },
  { ticker: 'MXRF11', nome: 'Maxi Renda', classe: 'FIIs', corretora: 'NuInvest', qtd: 10, pm: 9.8, precoAtual: 9.85, dyAnual: 11.8, precoTeto: 10.2 },
];

const DEFAULT_HISTORY = [
  { mes: '2026-10', patrimonio: 110, cdi: 101.1, ibov: 102.0, ipca: 100.4 },
  { mes: '2026-11', patrimonio: 118, cdi: 102.2, ibov: 104.5, ipca: 100.9 },
];

const DEFAULT_PROVENTOS = [
  { id: 'p-1', mes: '2026-12', ticker: 'MXRF11', tipo: 'Rendimento FII', valor: 11.0, status: 'Recebido' },
  { id: 'p-2', mes: '2027-01', ticker: 'ITSA4', tipo: 'JCP', valor: 4.5, status: 'Projetado' },
];
// ... existing code ...
export default function CarteiraDanillo() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'movimentacoes' | 'proventos-ir' | 'config'
  const [userId, setUserId] = useState(null);
  const [cloudStatus, setCloudStatus] = useState(
    hasFirebaseConfig ? 'Conectando...' : 'Local (sem env Firebase)'
  );
  const [toast, setToast] = useState(null);

  const [assets, setAssets] = useState(DEFAULT_ASSETS);
  const [transactions, setTransactions] = useState([]);
  const [history, setHistory] = useState(DEFAULT_HISTORY);
  const [proventos, setProventos] = useState(DEFAULT_PROVENTOS);
  const [selectedBroker, setSelectedBroker] = useState('TODAS'); // Etapa 5: Multi-carteira
  const [csvText, setCsvText] = useState('11/12/2026;COMPRA;ITSA4;3;12,86');
// ... existing code ...
          try {
            const snap = await getDoc(doc(db, 'carteiras', user.uid));
            if (snap.exists()) {
              const data = snap.data();
              if (Array.isArray(data.assets)) setAssets(data.assets);
              if (Array.isArray(data.transactions)) setTransactions(data.transactions);
              if (Array.isArray(data.history) && data.history.length) setHistory(data.history);
              if (Array.isArray(data.proventos)) setProventos(data.proventos);
            }
          } catch (err) {
// ... existing code ...
  const persistCloud = async (nextAssets, nextTransactions, nextHistory, nextProventos = proventos) => {
    if (!db || !userId) return;
    try {
      await setDoc(
        doc(db, 'carteiras', userId),
        {
          assets: nextAssets,
          transactions: nextTransactions,
          history: nextHistory,
          proventos: nextProventos,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setCloudStatus('Conectado');
    } catch (err) {
// ... existing code ...
  // Etapa 5: Lista dinâmica de corretoras + filtro
  const brokers = useMemo(() => {
    const set = new Set(['TODAS']);
    assets.forEach((a) => {
      if (a.corretora) set.add(a.corretora);
    });
    return Array.from(set);
  }, [assets]);

  const filteredAssets = useMemo(() => {
    if (selectedBroker === 'TODAS') return assets;
    return assets.filter((a) => (a.corretora || 'B3') === selectedBroker);
  }, [assets, selectedBroker]);

  const totalPatrimonio = useMemo(
    () => filteredAssets.reduce((acc, a) => acc + (Number(a.qtd) || 0) * (Number(a.precoAtual || a.pm) || 0), 0),
    [filteredAssets]
  );

  // Etapa 3: Resumo de IR (vendas no mês e isenção de R$ 20.000 em ações)
  const irSummary = useMemo(() => {
    const vendasMes = transactions
      .filter((t) => t.tipo === 'VENDA')
      .reduce((acc, t) => acc + (Number(t.qtd) || 0) * (Number(t.valor) || 0), 0);
    const isentoAcoes = vendasMes <= 20000;
    const recebidoTotal = proventos
      .filter((p) => p.status === 'Recebido')
      .reduce((acc, p) => acc + (Number(p.valor) || 0), 0);
    const projetadoTotal = proventos
      .filter((p) => p.status !== 'Recebido')
      .reduce((acc, p) => acc + (Number(p.valor) || 0), 0);
    return { vendasMes, isentoAcoes, recebidoTotal, projetadoTotal };
  }, [transactions, proventos]);
// ... existing code ...
  const handleExportJson = () => {
    const payload = { version: 2, exportedAt: new Date().toISOString(), assets, transactions, history, proventos };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
// ... existing code ...
  const handleRestoreJson = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const nextAssets = Array.isArray(data.assets) ? data.assets : assets;
      const nextTransactions = Array.isArray(data.transactions) ? data.transactions : transactions;
      const nextHistory = Array.isArray(data.history) ? data.history : history;
      const nextProventos = Array.isArray(data.proventos) ? data.proventos : proventos;
      setAssets(nextAssets);
      setTransactions(nextTransactions);
      setHistory(nextHistory);
      setProventos(nextProventos);
      await persistCloud(nextAssets, nextTransactions, nextHistory, nextProventos);
      showToast('Backup JSON restaurado.');
    } catch {
// ... existing code ...
          <nav className="flex flex-wrap gap-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
              { id: 'movimentacoes', label: 'Compras & CSV', icon: Calendar },
              { id: 'proventos-ir', label: 'Proventos & IR', icon: TrendingUp },
              { id: 'config', label: 'Backup & Config', icon: Wallet },
            ].map(({ id, label, icon: Icon }) => (
// ... existing code ...
        {activeTab === 'dashboard' && (
          <section className="space-y-6">
            {/* Etapa 5: Filtro por Corretora */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase text-slate-400 mr-1">Corretora:</span>
              {brokers.map((broker) => (
                <button
                  key={broker}
                  onClick={() => setSelectedBroker(broker)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                    selectedBroker === broker
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {broker}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
// ... existing code ...
            {/* Tabela Consolidada + Etapa 4 (DY Real & Preço-Teto) */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Ticker</th>
                    <th className="py-3 px-4">Classe / Corretora</th>
                    <th className="py-3 px-4 text-right">Qtd</th>
                    <th className="py-3 px-4 text-right">PM</th>
                    <th className="py-3 px-4 text-right">DY Anual</th>
                    <th className="py-3 px-4 text-right">Preço-Teto</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredAssets.map((a) => {
                    const precoRef = Number(a.precoAtual || a.pm) || 0;
                    const teto = Number(a.precoTeto || 0);
                    const abaixoTeto = teto > 0 && precoRef <= teto;
                    return (
                      <tr key={a.ticker}>
                        <td className="py-3 px-4 font-semibold text-white">{a.ticker}</td>
                        <td className="py-3 px-4 text-slate-300">
                          {a.classe} · <span className="text-slate-400">{a.corretora || 'B3'}</span>
                        </td>
                        <td className="py-3 px-4 text-right">{a.qtd}</td>
                        <td className="py-3 px-4 text-right">{formatBRL(a.pm)}</td>
                        <td className="py-3 px-4 text-right text-sky-300">
                          {Number(a.dyAnual || 0).toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right">
                          {teto > 0 ? (
                            <span className={abaixoTeto ? 'text-emerald-300 font-medium' : 'text-amber-300'}>
                              {formatBRL(teto)} {abaixoTeto ? '(Compra)' : '(Acima)'}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-emerald-300">
                          {formatBRL(a.qtd * precoRef)}
                        </td>
                      </tr>
                    );
                  })}
// ... existing code ...
        {activeTab === 'proventos-ir' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Proventos Recebidos</p>
                <p className="text-2xl font-bold text-emerald-300 mt-1">{formatBRL(irSummary.recebidoTotal)}</p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Proventos Projetados</p>
                <p className="text-2xl font-bold text-sky-300 mt-1">{formatBRL(irSummary.projetadoTotal)}</p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Vendas / Isenção IR (R$ 20k)</p>
                <p className="text-2xl font-bold text-white mt-1">{formatBRL(irSummary.vendasMes)}</p>
                <p className="text-xs mt-1 text-slate-400">
                  Status: {irSummary.isentoAcoes ? 'Isento no mês' : 'Atenção: apurar ganho'}
                </p>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Mês</th>
                    <th className="py-3 px-4">Ticker</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {proventos.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 text-slate-300">{p.mes}</td>
                      <td className="py-3 px-4 font-semibold text-white">{p.ticker}</td>
                      <td className="py-3 px-4 text-slate-300">{p.tipo}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            p.status === 'Recebido'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-emerald-300">
                        {formatBRL(p.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
// ... existing code ...