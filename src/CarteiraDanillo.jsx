import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Wallet,
  TrendingUp,
  DollarSign,
  Briefcase,
  Award,
  Save,
  PlusCircle,
  RefreshCw,
  Edit3,
  Trash2,
  X,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  CheckCircle2,
  Menu,
  PieChart as PieChartIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  collection
} from 'firebase/firestore';

// ============================================================================
// INICIALIZAÇÃO FIREBASE (OBRIGATÓRIO FORA DO COMPONENTE)
// ============================================================================
let app = null;
let auth = null;
let db = null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'carteira-danillo';

function resolveFirebaseConfig() {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
      return typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    } catch (err) {
      console.warn('__firebase_config inválido:', err);
    }
  }

  let env = {};
  try {
    env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  } catch (err) {
    env = {};
  }

  const fromEnv = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID
  };

  if (fromEnv.apiKey && fromEnv.projectId) {
    return fromEnv;
  }
  return null;
}

try {
  const firebaseConfig = resolveFirebaseConfig();
  if (firebaseConfig) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.warn('Firebase não inicializado neste ambiente:', err);
  app = null;
  auth = null;
  db = null;
}

// ============================================================================
// DADOS INICIAIS (SEED DA PLANILHA carteira-danillo.xlsx)
// ============================================================================
const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1xJdU2esAmU_uqw8Fc3LLp4uAyyzrAvYOgywYSP8ZA2A/edit?gid=1299918760#gid=1299918760';
const DEFAULT_SHEET_ID = '1xJdU2esAmU_uqw8Fc3LLp4uAyyzrAvYOgywYSP8ZA2A';
const DEFAULT_SHEET_GID = '1299918760';

const DEFAULT_FII_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1E5juBWv-81eVsTCFf3_-75ZPsB4yNJreGJTC1Fmrsu4/edit?gid=1832371345#gid=1832371345';
const DEFAULT_FII_SHEET_ID = '1E5juBWv-81eVsTCFf3_-75ZPsB4yNJreGJTC1Fmrsu4';
const DEFAULT_FII_SHEET_GID = '1832371345';

const INITIAL_SETTINGS = {
  usdBrl: 5.6657,
  usdFallback: 5.89,
  ipca12m: 0.0482,
  monthlyContribution: 2000,
  sheetUrl: DEFAULT_SHEET_URL,
  sheetGid: DEFAULT_SHEET_GID,
  fiiSheetUrl: DEFAULT_FII_SHEET_URL,
  fiiSheetGid: DEFAULT_FII_SHEET_GID,
  autoSyncSheet: true,
  targets: {
    'Tesouro Direto': 0.35,
    FIIs: 0.25,
    Ações: 0.25,
    'ETFs Internacionais': 0.15
  }
};

// Carteira consolidada inicia ZERADA (qtd: 0, custoTotalOriginal: 0, proventosOriginal: 0)
const INITIAL_ASSETS = [
  { id: 'BBSE3', ticker: 'BBSE3', classe: 'Ações', setor: 'Seguros', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 35.54, proventosOriginal: 0, roe: 0.6653, papeis: 1941400000, lucroProj: 8740000000, payout: 0.6969, dyExigido: 0.06 },
  { id: 'CXSE3', ticker: 'CXSE3', classe: 'Ações', setor: 'Seguros', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 18.71, proventosOriginal: 0, roe: 0.30, papeis: 3000000000, lucroProj: 4700000000, payout: 0.90, dyExigido: 0.06 },
  { id: 'ITSA4', ticker: 'ITSA4', classe: 'Ações', setor: 'Holdings / Bancos', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 12.67, proventosOriginal: 0, roe: 0.185, papeis: 11207032797, lucroProj: 18827815099, payout: 0.59, dyExigido: 0.06 },
  { id: 'BBAS3', ticker: 'BBAS3', classe: 'Ações', setor: 'Holdings / Bancos', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 15.17, proventosOriginal: 0, roe: 0.17, papeis: 5707552062, lucroProj: 10958499959, payout: 0.25, dyExigido: 0.06 },
  { id: 'TAEE11', ticker: 'TAEE11', classe: 'Ações', setor: 'Transmissão', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 38.97, proventosOriginal: 0, roe: 0.2369, papeis: 1033496721, lucroProj: 1340386699, payout: 1.0, dyExigido: 0.06 },
  { id: 'ISAE4', ticker: 'ISAE4', classe: 'Ações', setor: 'Transmissão', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 26.16, proventosOriginal: 0, roe: 0.161, papeis: 658883304, lucroProj: 1450000000, payout: 0.75, dyExigido: 0.06 },
  { id: 'SAPR4', ticker: 'SAPR4', classe: 'Ações', setor: 'Saneamento', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 6.65, proventosOriginal: 0, roe: 0.1325, papeis: 1511205519, lucroProj: 1750000000, payout: 0.35, dyExigido: 0.06 },
  { id: 'SBSP3', ticker: 'SBSP3', classe: 'Ações', setor: 'Saneamento', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 27.80, proventosOriginal: 0, roe: 0.16, papeis: 3506717977, lucroProj: 6171823640, payout: 0.50, dyExigido: 0.06 },
  { id: 'CPFE3', ticker: 'CPFE3', classe: 'Ações', setor: 'Energia Integrada', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 42.54, proventosOriginal: 0, roe: 0.25, papeis: 1152254440, lucroProj: 5500000000, payout: 0.75, dyExigido: 0.06 },
  { id: 'CMIG4', ticker: 'CMIG4', classe: 'Ações', setor: 'Energia Integrada', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 11.23, proventosOriginal: 0, roe: 0.17, papeis: 2861781895, lucroProj: 4541000000, payout: 0.50, dyExigido: 0.06 },
  { id: 'LEVE3', ticker: 'LEVE3', classe: 'Ações', setor: 'Outros', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 31.04, proventosOriginal: 0, roe: 0.38, papeis: 135539000, lucroProj: 633000000, payout: 0.63, dyExigido: 0.06 },
  { id: 'PSSA3', ticker: 'PSSA3', classe: 'Ações', setor: 'Outros', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 40.76, proventosOriginal: 0, roe: 0.17, papeis: 641740213, lucroProj: 3380000000, payout: 0.55, dyExigido: 0.06 },
  { id: 'HGBS11', ticker: 'HGBS11', classe: 'FIIs', setor: 'Shopping', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 16.69, proventosOriginal: 0 },
  { id: 'GARE11', ticker: 'GARE11', classe: 'FIIs', setor: 'Híbrido', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 7.54, proventosOriginal: 0 },
  { id: 'BTCI11', ticker: 'BTCI11', classe: 'FIIs', setor: 'Papel / CRI', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 7.30, proventosOriginal: 0 },
  { id: 'MXRF11', ticker: 'MXRF11', classe: 'FIIs', setor: 'Papel / CRI', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 8.31, proventosOriginal: 0 },
  { id: 'GGRC11', ticker: 'GGRC11', classe: 'FIIs', setor: 'Logística', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 7.96, proventosOriginal: 0 },
  { id: 'ALZR11', ticker: 'ALZR11', classe: 'FIIs', setor: 'Renda Urbana', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 9.40, proventosOriginal: 0 },
  { id: 'XPML11', ticker: 'XPML11', classe: 'FIIs', setor: 'Shopping', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 84.00, proventosOriginal: 0 },
  { id: 'VOO', ticker: 'VOO', classe: 'ETFs Internacionais', setor: 'S&P 500 (EUA)', moeda: 'USD', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 658.54, proventosOriginal: 0 },
  { id: 'SCHD', ticker: 'SCHD', classe: 'ETFs Internacionais', setor: 'Dividendos EUA', moeda: 'USD', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 33.62, proventosOriginal: 0 },
  { id: 'TD-SELIC', ticker: 'TD-SELIC', classe: 'Tesouro Direto', setor: 'Renda Fixa', moeda: 'BRL', qtd: 0, custoTotalOriginal: 0, cotacaoOriginal: 11.35, proventosOriginal: 0 }
];

const INVESTIDOR10_SEED_TRANSACTIONS = [
  { id: 'i10_tx_td', date: '2026-12-10', ticker: 'TD-SELIC', classe: 'Tesouro Direto', moeda: 'BRL', operacao: 'COMPRA', qtd: 53, price: 11.32, total: 599.96 },
  { id: 'i10_tx_xpml11', date: '2026-12-11', ticker: 'XPML11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 1, price: 87.50, total: 87.50 },
  { id: 'i10_tx_hgbs11', date: '2026-12-11', ticker: 'HGBS11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 5, price: 17.25, total: 86.25 },
  { id: 'i10_tx_alzr11', date: '2026-12-11', ticker: 'ALZR11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 10, price: 9.80, total: 98.00 },
  { id: 'i10_tx_btci11', date: '2026-12-11', ticker: 'BTCI11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 13, price: 7.70, total: 100.10 },
  { id: 'i10_tx_mxrf11', date: '2026-12-11', ticker: 'MXRF11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 11, price: 8.60, total: 94.60 },
  { id: 'i10_tx_gare11', date: '2026-12-11', ticker: 'GARE11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 12, price: 8.10, total: 97.20 },
  { id: 'i10_tx_ggrc11', date: '2026-12-11', ticker: 'GGRC11', classe: 'FIIs', moeda: 'BRL', operacao: 'COMPRA', qtd: 12, price: 8.10, total: 97.20 },
  { id: 'i10_tx_bbse3', date: '2026-12-11', ticker: 'BBSE3', classe: 'Ações', moeda: 'BRL', operacao: 'COMPRA', qtd: 1, price: 35.49, total: 35.49 },
  { id: 'i10_tx_cmig4', date: '2026-12-11', ticker: 'CMIG4', classe: 'Ações', moeda: 'BRL', operacao: 'COMPRA', qtd: 3, price: 11.03, total: 33.09 },
  { id: 'i10_tx_sapr4', date: '2026-12-11', ticker: 'SAPR4', classe: 'Ações', moeda: 'BRL', operacao: 'COMPRA', qtd: 6, price: 6.45, total: 38.70 },
  { id: 'i10_tx_taee11', date: '2026-12-11', ticker: 'TAEE11', classe: 'Ações', moeda: 'BRL', operacao: 'COMPRA', qtd: 1, price: 38.93, total: 38.93 },
  { id: 'i10_tx_itsa4', date: '2026-12-11', ticker: 'ITSA4', classe: 'Ações', moeda: 'BRL', operacao: 'COMPRA', qtd: 3, price: 12.86, total: 38.58 },
  { id: 'i10_tx_voo', date: '2026-12-11', ticker: 'VOO', classe: 'ETFs Internacionais', moeda: 'USD', operacao: 'COMPRA', qtd: 0.06229, price: 646.25, total: 40.25 },
  { id: 'i10_tx_schd', date: '2026-12-11', ticker: 'SCHD', classe: 'ETFs Internacionais', moeda: 'USD', operacao: 'COMPRA', qtd: 0.78479, price: 34.20, total: 26.84 }
];

const INVESTIDOR10_PRICE_OVERRIDES = {
  SAPR4: 6.65,
  TAEE11: 38.97,
  ITSA4: 12.67,
  BBSE3: 35.54,
  CMIG4: 11.23,
  GGRC11: 7.96,
  BTCI11: 7.30,
  ALZR11: 9.40,
  MXRF11: 8.31,
  GARE11: 7.54,
  XPML11: 84.00,
  HGBS11: 16.69,
  VOO: 658.54,
  SCHD: 33.62,
  'TD-SELIC': 11.35
};

const CLASS_COLORS = {
  'Tesouro Direto': '#3b82f6',
  FIIs: '#10b981',
  Ações: '#f59e0b',
  'ETFs Internacionais': '#a855f7'
};

// ============================================================================
// FORMATADORES E UTILITÁRIOS
// ============================================================================
const fmtBRL = (val) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

const fmtUSD = (val) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(val) || 0);

const fmtPct = (val, digits = 2) =>
  `${((Number(val) || 0) * 100).toFixed(digits).replace('.', ',')}%`;

const fmtNum = (val, digits = 2) =>
  new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(Number(val) || 0);

function extractSpreadsheetIdAndGid(url, fallbackGid = DEFAULT_SHEET_GID) {
  if (!url) return { id: DEFAULT_SHEET_ID, gid: fallbackGid };
  const idMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  const gidMatch = url.match(/[?#&]gid=([0-9]+)/);
  return {
    id: idMatch ? idMatch[1] : DEFAULT_SHEET_ID,
    gid: gidMatch ? gidMatch[1] : fallbackGid
  };
}

function parseBRLNumber(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw)
    .replace(/R\$/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
    .replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function parseUSDNumber(raw) {
  if (raw === null || raw === undefined) return NaN;
  const str = String(raw).replace(/\$/g, '').replace(/\s+/g, '');
  if (str.includes(',') && !str.includes('.')) {
    const num = parseFloat(str.replace(',', '.'));
    return Number.isFinite(num) ? num : NaN;
  }
  const num = parseFloat(str.replace(/,/g, ''));
  return Number.isFinite(num) ? num : NaN;
}

function parsePercentDecimal(raw) {
  const num = parseBRLNumber(raw);
  if (!Number.isFinite(num)) return NaN;
  return String(raw).includes('%') || num > 1 ? num / 100 : num;
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if ((ch === ',' || ch === '\t' || ch === ';') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseSheetDataToMap(text) {
  const map = {};
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    const cols = parseCsvLine(line);
    if (cols.length >= 3) {
      const ticker = cols[0].replace(/"/g, '').trim().toUpperCase();
      if (!ticker || ticker === 'TICKER') continue;
      const cotacaoVal = cols.length >= 2 ? parseBRLNumber(cols[1]) : NaN;
      const lucroVal = parseBRLNumber(cols[2]);
      const papeisVal = cols.length >= 4 ? parseBRLNumber(cols[3]) : NaN;
      const payoutVal = cols.length >= 6 ? parsePercentDecimal(cols[5]) : NaN;

      if (
        Number.isFinite(lucroVal) ||
        Number.isFinite(papeisVal) ||
        Number.isFinite(payoutVal) ||
        Number.isFinite(cotacaoVal)
      ) {
        map[ticker] = {
          ...(Number.isFinite(cotacaoVal) && cotacaoVal > 0 ? { cotacaoOriginal: cotacaoVal } : {}),
          ...(Number.isFinite(lucroVal) && lucroVal > 0 ? { lucroProj: lucroVal } : {}),
          ...(Number.isFinite(papeisVal) && papeisVal > 0 ? { papeis: papeisVal } : {}),
          ...(Number.isFinite(payoutVal) && payoutVal >= 0 ? { payout: payoutVal } : {})
        };
      }
    }
  }
  return map;
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [assets, setAssets] = useState(INITIAL_ASSETS);
  const [transactions, setTransactions] = useState([]);
  const [dividends, setDividends] = useState([]);

  const [toast, setToast] = useState(null);
  const [editingStock, setEditingStock] = useState(null);
  const [editingSimpleAsset, setEditingSimpleAsset] = useState(null);
  const [showNewAssetModal, setShowNewAssetModal] = useState(false);
  const [showPasteCsvModal, setShowPasteCsvModal] = useState(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState(null);
  const [pasteCsvText, setPasteCsvText] = useState('');
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [syncingFx, setSyncingFx] = useState(false);
  const [syncingIpca, setSyncingIpca] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [lastFxSyncAt, setLastFxSyncAt] = useState(null);
  const [lastIpcaSyncAt, setLastIpcaSyncAt] = useState(null);
  const [sectorFilter, setSectorFilter] = useState('TODOS');
  const [etfTotalUsdInput, setEtfTotalUsdInput] = useState('');

  const [newAssetForm, setNewAssetForm] = useState({
    ticker: '',
    classe: 'Ações',
    setor: 'Outros'
  });

  const [buyForm, setBuyForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    ticker: 'LEVE3',
    operacao: 'COMPRA',
    qtd: '',
    price: ''
  });
  const [editingTxId, setEditingTxId] = useState(null);

  const [divForm, setDivForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    ticker: 'BBSE3',
    amount: '',
    tipo: 'Dividendo'
  });
  const [editingDivId, setEditingDivId] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Autenticação Firebase
  useEffect(() => {
    if (!auth) return;
    let cancelled = false;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.warn('Erro na autenticação:', err);
        if (db && !cancelled) {
          showToast('Verifique as regras/Auth do banco na nuvem para salvar dados.', 'warning');
        }
      }
    };
    initAuth();

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (!cancelled) setUser(nextUser);
        },
        (err) => {
          console.warn('Erro no listener de auth:', err);
        }
      );
    } catch (err) {
      console.warn('Falha ao registrar onAuthStateChanged:', err);
    }
    return () => {
      cancelled = true;
      try {
        unsubscribe();
      } catch (err) {
        // ignora
      }
    };
  }, [showToast]);

  // Listeners Firestore
  useEffect(() => {
    if (!user || !db) return;

    const unsubs = [];
    try {
      unsubs.push(
        onSnapshot(
          doc(db, 'artifacts', appId, 'users', user.uid, 'state', 'settings'),
          (snap) => {
            if (snap.exists()) setSettings((prev) => ({ ...prev, ...snap.data() }));
          },
          (err) => console.warn('Erro settings:', err)
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'artifacts', appId, 'users', user.uid, 'state', 'assets'),
          (snap) => {
            if (snap.exists() && Array.isArray(snap.data().items)) {
              setAssets(snap.data().items);
            }
          },
          (err) => console.warn('Erro assets:', err)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'),
          (snap) => {
            const list = [];
            snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
            list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            setTransactions(list);
          },
          (err) => console.warn('Erro transactions:', err)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'artifacts', appId, 'users', user.uid, 'dividends'),
          (snap) => {
            const list = [];
            snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
            list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            setDividends(list);
          },
          (err) => console.warn('Erro dividends:', err)
        )
      );
    } catch (err) {
      console.warn('Falha ao iniciar listeners do Firestore:', err);
    }

    return () => {
      for (const fn of unsubs) {
        try {
          fn();
        } catch (err) {
          // ignora
        }
      }
    };
  }, [user]);

  const saveStateDoc = async (docName, payload, msg) => {
    if (db && user) {
      try {
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'state', docName), payload);
      } catch (err) {
        console.warn(`Erro ao salvar ${docName}:`, err);
      }
    }
    if (msg) showToast(msg, 'success');
  };

  const usdRate = Number(settings.usdBrl) || Number(settings.usdFallback) || 5.6657;
  const ipca12m = Number(settings.ipca12m) || 0.0482;

  const fetchLiveUsdBrl = useCallback(async (silent = false) => {
    setSyncingFx(true);
    try {
      let rate = NaN;

      // Fonte 1: ExchangeRate-API pública (sem chave)
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          rate = Number(data?.rates?.BRL);
        }
      } catch (err) {
        // Fallback abaixo
      }

      // Fonte 2: Frankfurter API (BCE)
      if (!Number.isFinite(rate) || rate <= 0) {
        const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=BRL', {
          cache: 'no-store'
        });
        if (res.ok) {
          const data = await res.json();
          rate = Number(data?.rates?.BRL);
        }
      }

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error('Cotação USD/BRL indisponível');
      }

      const roundedRate = Number(rate.toFixed(4));
      setLastFxSyncAt(new Date().toLocaleTimeString('pt-BR'));

      setSettings((prev) => {
        const updated = { ...prev, usdBrl: roundedRate };
        if (db && user) {
          setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'state', 'settings'), updated).catch(
            (err) => console.warn('Erro ao salvar câmbio:', err)
          );
        }
        return updated;
      });

      if (!silent) {
        showToast(`USD/BRL atualizado ao vivo: R$ ${roundedRate.toFixed(4)}`, 'success');
      }
    } catch (err) {
      if (!silent) {
        showToast('Não foi possível puxar USD/BRL ao vivo. Mantendo valor atual.', 'warning');
      }
    } finally {
      setSyncingFx(false);
    }
  }, [showToast, user]);

  // Busca USD/BRL ao vivo ao abrir e a cada 5 minutos (quando autoSyncSheet estiver ativo)
  useEffect(() => {
    if (typeof fetch === 'function') {
      fetchLiveUsdBrl(true);
    }
    if (!settings.autoSyncSheet) return;
    const interval = setInterval(() => {
      if (typeof fetch === 'function') {
        fetchLiveUsdBrl(true);
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchLiveUsdBrl, settings.autoSyncSheet]);

  const fetchLiveIpca12m = useCallback(async (silent = false) => {
    setSyncingIpca(true);
    try {
      // SGS 433: IPCA mensal (%) - Banco Central do Brasil
      const res = await fetch(
        'https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json',
        { cache: 'no-store' }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        throw new Error('Série IPCA vazia');
      }

      let acumulado = 1;
      for (const item of rows) {
        const mensalPct = parseFloat(String(item?.valor ?? '').replace(',', '.'));
        if (Number.isFinite(mensalPct)) {
          acumulado *= 1 + mensalPct / 100;
        }
      }

      const ipcaDecimal = acumulado - 1;
      if (!Number.isFinite(ipcaDecimal) || ipcaDecimal <= 0) {
        throw new Error('Cálculo IPCA inválido');
      }

      const roundedIpca = Number(ipcaDecimal.toFixed(4));
      setLastIpcaSyncAt(new Date().toLocaleTimeString('pt-BR'));

      setSettings((prev) => {
        const updated = { ...prev, ipca12m: roundedIpca };
        if (db && user) {
          setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'state', 'settings'), updated).catch(
            (err) => console.warn('Erro ao salvar IPCA:', err)
          );
        }
        return updated;
      });

      if (!silent) {
        showToast(`IPCA 12m atualizado ao vivo (BCB): ${(roundedIpca * 100).toFixed(2)}%`, 'success');
      }
    } catch (err) {
      if (!silent) {
        showToast('Não foi possível puxar o IPCA ao vivo. Mantendo valor atual.', 'warning');
      }
    } finally {
      setSyncingIpca(false);
    }
  }, [showToast, user]);

  // Busca IPCA 12m ao vivo ao abrir e a cada 12 horas
  useEffect(() => {
    if (typeof fetch === 'function') {
      fetchLiveIpca12m(true);
    }
    if (!settings.autoSyncSheet) return;
    const interval = setInterval(() => {
      if (typeof fetch === 'function') {
        fetchLiveIpca12m(true);
      }
    }, 12 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchLiveIpca12m, settings.autoSyncSheet]);

  // ============================================================================
  // CÁLCULO DE AÇÕES (GORDON IPCA+ & SELEÇÃO 6)
  // ============================================================================
  const stockRanking = useMemo(() => {
    const acoes = assets.filter((a) => a.classe === 'Ações');
    const calc = acoes.map((a) => {
      const cot = Number(a.cotacaoOriginal) || 0;
      const papeis = Number(a.papeis) || 1;
      const lucroProj = Number(a.lucroProj) || 0;
      const payout = Number(a.payout) || 0;
      const dyExigido = Number(a.dyExigido) || 0.06;
      const roe = Number(a.roe) || 0;

      const lpa = papeis > 0 ? lucroProj / papeis : 0;
      const dpa = lpa * payout;
      const dyProj = cot > 0 ? dpa / cot : 0;
      const precoTeto = dyExigido > 0 ? dpa / dyExigido : 0;
      const margemSeg = cot > 0 ? (precoTeto - cot) / cot : -1;
      const crescEsp = roe * (1 - payout);
      const rendNominal = crescEsp + dyProj;
      const rendReal = (1 + rendNominal) / (1 + ipca12m) - 1;
      const crescReal = (1 + crescEsp) / (1 + ipca12m) - 1;
      const gordonIpca = (1 + dyProj) * (1 + crescReal) - 1;
      const elegivel = margemSeg > 0;

      return {
        ...a,
        lpa,
        dpa,
        dyProj,
        precoTeto,
        margemSeg,
        crescEsp,
        rendReal,
        gordonIpca,
        elegivel
      };
    });

    calc.sort((a, b) => {
      const diff = b.margemSeg - a.margemSeg;
      if (Math.abs(diff) > 0.000001) return diff;
      return b.gordonIpca - a.gordonIpca;
    });

    // Seleção 6: até 1 por setor, 2 apenas em Outros
    const sectorCount = {};
    const selecionadasSet = new Set();
    for (const item of calc) {
      if (!item.elegivel) continue;
      if (selecionadasSet.size >= 6) break;
      const sec = item.setor || 'Outros';
      const maxForSec = sec === 'Outros' ? 2 : 1;
      const current = sectorCount[sec] || 0;
      if (current < maxForSec) {
        sectorCount[sec] = current + 1;
        selecionadasSet.add(item.id);
      }
    }

    return calc.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      isSelecao6: selecionadasSet.has(item.id)
    }));
  }, [assets, ipca12m]);

  const selecao6 = useMemo(() => stockRanking.filter((s) => s.isSelecao6), [stockRanking]);

  const availableSectors = useMemo(() => {
    const set = new Set(stockRanking.map((s) => s.setor || 'Outros'));
    return ['TODOS', ...Array.from(set).sort()];
  }, [stockRanking]);

  const filteredStockRanking = useMemo(() => {
    if (sectorFilter === 'TODOS') return stockRanking;
    return stockRanking.filter((s) => (s.setor || 'Outros') === sectorFilter);
  }, [stockRanking, sectorFilter]);

  // ============================================================================
  // CARTEIRA CONSOLIDADA EM R$
  // ============================================================================
  const consolidatedPortfolio = useMemo(() => {
    const selicAnnualRate = 0.1075;
    const businessDaysPerYear = 252;
    const dailySelicRate = Math.pow(1 + selicAnnualRate, 1 / businessDaysPerYear) - 1;

    const countBusinessDaysBetween = (startDateStr, endDateStr = new Date()) => {
      if (!startDateStr) return 0;
      const start = new Date(`${startDateStr}T00:00:00`);
      const end =
        endDateStr instanceof Date
          ? new Date(endDateStr.getFullYear(), endDateStr.getMonth(), endDateStr.getDate())
          : new Date(`${endDateStr}T00:00:00`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return 0;
      }
      let days = 0;
      const cursor = new Date(start.getTime());
      while (cursor < end) {
        cursor.setDate(cursor.getDate() + 1);
        const dow = cursor.getDay();
        if (dow !== 0 && dow !== 6) days++;
      }
      return days;
    };

    const treasuryMarketByTicker = {};
    const txByTicker = {};
    for (const tx of transactions) {
      if (!tx?.ticker) continue;
      if (!txByTicker[tx.ticker]) txByTicker[tx.ticker] = [];
      txByTicker[tx.ticker].push(tx);
    }

    for (const asset of assets) {
      if (asset.classe !== 'Tesouro Direto') continue;
      const list = [...(txByTicker[asset.ticker] || [])].sort((a, b) =>
        (a.date || '').localeCompare(b.date || '')
      );
      let balance = 0;
      for (const tx of list) {
        const op = tx.operacao || 'COMPRA';
        const amount = (Number(tx.qtd) || 0) * (Number(tx.price) || 0);
        if (op === 'VENDA') {
          balance = Math.max(0, balance - amount);
        } else {
          const du = countBusinessDaysBetween(tx.date);
          const accrued = amount * Math.pow(1 + dailySelicRate, du);
          balance += accrued;
        }
      }
      treasuryMarketByTicker[asset.ticker] = balance;
    }

    const items = assets.map((a) => {
      const fx = a.moeda === 'USD' ? usdRate : 1;
      const qtd = Number(a.qtd) || 0;
      const custoBRL = (Number(a.custoTotalOriginal) || 0) * fx;
      const isTreasury = a.classe === 'Tesouro Direto';
      const treasuryAccruedBRL = treasuryMarketByTicker[a.ticker] || 0;
      const cotacaoBRL = isTreasury
        ? qtd > 0 && treasuryAccruedBRL > 0
          ? treasuryAccruedBRL / qtd
          : custoBRL > 0 && qtd > 0
          ? custoBRL / qtd
          : (Number(a.cotacaoOriginal) || 0) * fx
        : (Number(a.cotacaoOriginal) || 0) * fx;
      const valorMercadoBRL = isTreasury
        ? qtd > 0
          ? Math.max(custoBRL, treasuryAccruedBRL || custoBRL)
          : 0
        : qtd * cotacaoBRL;
      const pmBRL = qtd > 0 ? custoBRL / qtd : 0;
      const resultadoBRL = valorMercadoBRL - custoBRL;
      const resultadoPct = custoBRL > 0 ? resultadoBRL / custoBRL : 0;
      const proventosBRL = (Number(a.proventosOriginal) || 0) * fx;

      return {
        ...a,
        qtd,
        custoBRL,
        pmBRL,
        cotacaoBRL,
        valorMercadoBRL,
        resultadoBRL,
        resultadoPct,
        proventosBRL
      };
    });

    const totalValorMercado = items.reduce((s, i) => s + i.valorMercadoBRL, 0);
    const totalCusto = items.reduce((s, i) => s + i.custoBRL, 0);
    const totalResultado = totalValorMercado - totalCusto;
    const totalResultadoPct = totalCusto > 0 ? totalResultado / totalCusto : 0;
    const totalProventos = items.reduce((s, i) => s + i.proventosBRL, 0);
    const retornoTotalBRL = totalResultado + totalProventos;
    const retornoTotalPct = totalCusto > 0 ? retornoTotalBRL / totalCusto : 0;

    const withWeight = items.map((i) => ({
      ...i,
      peso: totalValorMercado > 0 ? i.valorMercadoBRL / totalValorMercado : 0
    }));

    const byClassMap = {};
    for (const cls of Object.keys(CLASS_COLORS)) {
      byClassMap[cls] = 0;
    }
    for (const item of withWeight) {
      byClassMap[item.classe] = (byClassMap[item.classe] || 0) + item.valorMercadoBRL;
    }
    const byClassChart = Object.keys(CLASS_COLORS).map((cls) => ({
      name: cls,
      value: byClassMap[cls] || 0,
      color: CLASS_COLORS[cls],
      targetPct: (settings.targets?.[cls] || 0) * 100,
      currentPct: totalValorMercado > 0 ? ((byClassMap[cls] || 0) / totalValorMercado) * 100 : 0
    }));

    return {
      items: withWeight,
      totalValorMercado,
      totalCusto,
      totalResultado,
      totalResultadoPct,
      totalProventos,
      retornoTotalBRL,
      retornoTotalPct,
      byClassChart
    };
  }, [assets, transactions, usdRate, settings.targets]);

  // Rentabilidade consolidada por classe (Ações, FIIs, ETFs Internacionais, Tesouro Direto)
  const byClassPerformance = useMemo(() => {
    const classes = Object.keys(CLASS_COLORS);
    const map = {};
    for (const cls of classes) {
      map[cls] = {
        classe: cls,
        color: CLASS_COLORS[cls],
        qtdAtivos: 0,
        custoBRL: 0,
        valorMercadoBRL: 0,
        proventosBRL: 0,
        resultadoBRL: 0,
        resultadoPct: 0,
        retornoTotalBRL: 0,
        retornoTotalPct: 0
      };
    }

    for (const item of consolidatedPortfolio.items) {
      if (item.qtd <= 0 && item.custoBRL <= 0 && item.proventosBRL <= 0) continue;
      const bucket = map[item.classe];
      if (!bucket) continue;
      bucket.qtdAtivos += item.qtd > 0 ? 1 : 0;
      bucket.custoBRL += item.custoBRL;
      bucket.valorMercadoBRL += item.valorMercadoBRL;
      bucket.proventosBRL += item.proventosBRL;
    }

    return classes.map((cls) => {
      const b = map[cls];
      b.resultadoBRL = b.valorMercadoBRL - b.custoBRL;
      b.resultadoPct = b.custoBRL > 0 ? b.resultadoBRL / b.custoBRL : 0;
      b.retornoTotalBRL = b.resultadoBRL + b.proventosBRL;
      b.retornoTotalPct = b.custoBRL > 0 ? b.retornoTotalBRL / b.custoBRL : 0;
      return b;
    });
  }, [consolidatedPortfolio.items]);

  // Projeção automática de proventos (anual e mensal estimados em R$)
  const dividendProjection = useMemo(() => {
    const stockDpaByTicker = new Map(stockRanking.map((s) => [s.ticker, s.dpa]));
    const selicAnnualRate = 0.1075; // Taxa Selic anual de referência (base 252 dias úteis)
    const businessDaysPerYear = 252;
    const businessDaysPerMonth = 21; // ~5 dias úteis/semana (sem sáb/dom)
    const dailySelicRate = Math.pow(1 + selicAnnualRate, 1 / businessDaysPerYear) - 1;
    const treasuryAnnualEffectiveRate = Math.pow(1 + dailySelicRate, businessDaysPerMonth * 12) - 1;

    const defaultYieldByClass = {
      Ações: 0.06,
      FIIs: 0.095,
      'ETFs Internacionais': 0.02,
      'Tesouro Direto': treasuryAnnualEffectiveRate
    };

    const rows = consolidatedPortfolio.items
      .filter((item) => item.qtd > 0)
      .map((item) => {
        const fx = item.moeda === 'USD' ? usdRate : 1;
        let annualBRL = 0;
        let basis = 'DY est.';

        if (item.classe === 'Ações') {
          const dpa = Number(stockDpaByTicker.get(item.ticker)) || 0;
          if (dpa > 0) {
            annualBRL = item.qtd * dpa * fx;
            basis = 'DPA proj.';
          } else {
            annualBRL = item.valorMercadoBRL * defaultYieldByClass.Ações;
          }
        } else if (item.classe === 'Tesouro Direto') {
          // Rendimento composto apenas em dias úteis (seg-sex, 252 d.u./ano)
          annualBRL = item.valorMercadoBRL * treasuryAnnualEffectiveRate;
          basis = 'Selic 252 d.u.';
        } else {
          const yieldRate = defaultYieldByClass[item.classe] ?? 0.05;
          annualBRL = item.valorMercadoBRL * yieldRate;
        }

        const monthlyBRL = annualBRL / 12;
        const yieldOnMarket = item.valorMercadoBRL > 0 ? annualBRL / item.valorMercadoBRL : 0;

        return {
          id: item.id,
          ticker: item.ticker,
          classe: item.classe,
          qtd: item.qtd,
          valorMercadoBRL: item.valorMercadoBRL,
          annualBRL,
          monthlyBRL,
          yieldOnMarket,
          basis
        };
      })
      .sort((a, b) => b.annualBRL - a.annualBRL);

    const totalAnnualBRL = rows.reduce((sum, r) => sum + r.annualBRL, 0);
    const totalMonthlyBRL = totalAnnualBRL / 12;
    const portfolioYieldPct =
      consolidatedPortfolio.totalValorMercado > 0
        ? totalAnnualBRL / consolidatedPortfolio.totalValorMercado
        : 0;

    return {
      rows,
      totalAnnualBRL,
      totalMonthlyBRL,
      portfolioYieldPct
    };
  }, [consolidatedPortfolio, stockRanking, usdRate]);

  const fetchSheetLucroMap = useCallback(async () => {
    const { id } = extractSpreadsheetIdAndGid(
      settings.sheetUrl || DEFAULT_SHEET_URL,
      settings.sheetGid || DEFAULT_SHEET_GID
    );
    // Usa o endpoint gviz especificando a aba "2026"
    const csvUrl = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=2026`;
    const res = await fetch(csvUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    return parseSheetDataToMap(text);
  }, [settings.sheetUrl, settings.sheetGid]);

  // Busca cotações dos FIIs na aba Aportes (linhas 23 a 28: Col A = TICKER, Col D = Cotação)
  const fetchFiiSheetMap = useCallback(async () => {
    const { id } = extractSpreadsheetIdAndGid(
      settings.fiiSheetUrl || DEFAULT_FII_SHEET_URL,
      settings.fiiSheetGid || DEFAULT_FII_SHEET_GID
    );
    const csvUrl = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=Aportes&range=A23:D28`;
    const res = await fetch(csvUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const map = {};
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const cols = parseCsvLine(line);
      if (cols.length >= 4) {
        const ticker = cols[0].replace(/"/g, '').trim().toUpperCase();
        const cotacaoVal = parseBRLNumber(cols[3]);
        if (ticker && ticker !== 'TICKER' && Number.isFinite(cotacaoVal) && cotacaoVal > 0) {
          map[ticker] = { cotacaoOriginal: cotacaoVal };
        }
      }
    }
    return map;
  }, [settings.fiiSheetUrl, settings.fiiSheetGid]);

  // Busca cotações dos ETFs Internacionais em USD na aba ETFs (A1:B2: Col A = TICKER, Col B = Preço USD)
  const fetchEtfSheetMap = useCallback(async () => {
    const { id } = extractSpreadsheetIdAndGid(
      settings.fiiSheetUrl || DEFAULT_FII_SHEET_URL,
      settings.fiiSheetGid || DEFAULT_FII_SHEET_GID
    );
    const csvUrl = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=ETFs&range=A1:B20`;
    const res = await fetch(csvUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const map = {};
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const cols = parseCsvLine(line);
      if (cols.length >= 2) {
        const ticker = cols[0].replace(/"/g, '').trim().toUpperCase();
        const cotacaoVal = parseUSDNumber(cols[1]);
        if (ticker && ticker !== 'TICKER' && Number.isFinite(cotacaoVal) && cotacaoVal > 0) {
          map[ticker] = { cotacaoOriginal: cotacaoVal };
        }
      }
    }
    return map;
  }, [settings.fiiSheetUrl, settings.fiiSheetGid]);

  const handleSyncSheetBatch = useCallback(async (silent = false) => {
    setSyncingSheet(true);
    try {
      const [acaoResult, fiiResult, etfResult] = await Promise.allSettled([
        fetchSheetLucroMap(),
        fetchFiiSheetMap(),
        fetchEtfSheetMap()
      ]);

      const acaoMap = acaoResult.status === 'fulfilled' ? acaoResult.value : {};
      const fiiMap = fiiResult.status === 'fulfilled' ? fiiResult.value : {};
      const etfMap = etfResult.status === 'fulfilled' ? etfResult.value : {};

      if (
        Object.keys(acaoMap).length === 0 &&
        Object.keys(fiiMap).length === 0 &&
        Object.keys(etfMap).length === 0
      ) {
        throw new Error('Sem dados válidos');
      }

      let updatedCount = 0;
      const updatedAssets = assets.map((a) => {
        if (a.classe === 'FIIs' && fiiMap[a.ticker]) {
          const row = fiiMap[a.ticker];
          if (row.cotacaoOriginal !== undefined && Number(a.cotacaoOriginal) !== row.cotacaoOriginal) {
            updatedCount++;
            return { ...a, cotacaoOriginal: row.cotacaoOriginal };
          }
          return a;
        }
        if (a.classe === 'ETFs Internacionais' && etfMap[a.ticker]) {
          const row = etfMap[a.ticker];
          if (row.cotacaoOriginal !== undefined && Number(a.cotacaoOriginal) !== row.cotacaoOriginal) {
            updatedCount++;
            return { ...a, cotacaoOriginal: row.cotacaoOriginal };
          }
          return a;
        }
        const row = acaoMap[a.ticker];
        if (!row) return a;
        const patch = {};
        if (row.cotacaoOriginal !== undefined && Number(a.cotacaoOriginal) !== row.cotacaoOriginal) {
          patch.cotacaoOriginal = row.cotacaoOriginal;
        }
        if (row.lucroProj !== undefined && Number(a.lucroProj) !== row.lucroProj) {
          patch.lucroProj = row.lucroProj;
        }
        if (row.papeis !== undefined && Number(a.papeis) !== row.papeis) {
          patch.papeis = row.papeis;
        }
        if (row.payout !== undefined && Number(a.payout) !== row.payout) {
          patch.payout = row.payout;
        }
        if (Object.keys(patch).length > 0) {
          updatedCount++;
          return { ...a, ...patch };
        }
        return a;
      });
      setLastSyncAt(new Date().toLocaleTimeString('pt-BR'));
      if (updatedCount > 0) {
        setAssets(updatedAssets);
        await saveStateDoc(
          'assets',
          { items: updatedAssets },
          silent
            ? `Auto-sync: ${updatedCount} ativo(s) atualizado(s) (Ações + FIIs + ETFs)!`
            : `${updatedCount} ativo(s) atualizados das planilhas (Ações + FIIs + ETFs)!`
        );
      } else if (!silent) {
        showToast('Planilhas (Ações + FIIs + ETFs) já estão 100% sincronizadas!', 'success');
      }
    } catch (err) {
      if (!silent) {
        showToast('Bloqueio de CORS ou planilha privada. Use "Colar CSV/TSV".', 'warning');
        setShowPasteCsvModal(true);
      }
    } finally {
      setSyncingSheet(false);
    }
  }, [assets, fetchSheetLucroMap, fetchFiiSheetMap, fetchEtfSheetMap, showToast]);

  const handlePullSingleFromSheet = async () => {
    if (!editingStock) return;
    setSyncingSheet(true);
    try {
      const map = await fetchSheetLucroMap();
      const row = map[editingStock.ticker];
      if (!row) {
        showToast(`Ticker ${editingStock.ticker} não encontrado na aba 2026.`, 'warning');
        return;
      }
      setEditingStock((prev) => ({
        ...prev,
        ...(row.cotacaoOriginal !== undefined ? { cotacaoOriginal: row.cotacaoOriginal } : {}),
        ...(row.lucroProj !== undefined ? { lucroProj: row.lucroProj } : {}),
        ...(row.papeis !== undefined ? { papeis: row.papeis } : {}),
        ...(row.payout !== undefined ? { payout: row.payout } : {})
      }));
      showToast(`Dados de ${editingStock.ticker} puxados da aba 2026!`, 'success');
    } catch (err) {
      showToast('Erro ao acessar a planilha (CORS). Use "Colar CSV/TSV".', 'warning');
    } finally {
      setSyncingSheet(false);
    }
  };

  const handleSaveStockEdit = async () => {
    if (!editingStock) return;
    const updatedAssets = assets.map((a) =>
      a.id === editingStock.id
        ? {
            ...a,
            cotacaoOriginal: parseFloat(editingStock.cotacaoOriginal) || 0,
            roe: parseFloat(editingStock.roe) || 0,
            lucroProj: parseFloat(editingStock.lucroProj) || 0,
            papeis: parseFloat(editingStock.papeis) || 0,
            payout: parseFloat(editingStock.payout) || 0,
            dyExigido: parseFloat(editingStock.dyExigido) || 0.06
          }
        : a
    );
    setAssets(updatedAssets);
    const ticker = editingStock.ticker;
    setEditingStock(null);
    await saveStateDoc('assets', { items: updatedAssets }, `Parâmetros de ${ticker} atualizados!`);
  };

  const handleSaveSimpleAssetEdit = async () => {
    if (!editingSimpleAsset) return;
    const updatedAssets = assets.map((a) =>
      a.id === editingSimpleAsset.id
        ? {
            ...a,
            setor: editingSimpleAsset.setor.trim() || a.setor,
            cotacaoOriginal: parseFloat(editingSimpleAsset.cotacaoOriginal) || 0
          }
        : a
    );
    setAssets(updatedAssets);
    const ticker = editingSimpleAsset.ticker;
    setEditingSimpleAsset(null);
    await saveStateDoc('assets', { items: updatedAssets }, `Cotação de ${ticker} atualizada!`);
  };

  const handleApplyPastedCsv = async () => {
    const map = parseSheetDataToMap(pasteCsvText);
    if (Object.keys(map).length === 0) {
      showToast('Não foi possível identificar TICKER (col A) e dados da aba 2026.', 'error');
      return;
    }
    let updatedCount = 0;
    const updatedAssets = assets.map((a) => {
      const row = map[a.ticker];
      if (!row) return a;
      updatedCount++;
      return { ...a, ...row };
    });
    setAssets(updatedAssets);
    setShowPasteCsvModal(false);
    setPasteCsvText('');
    await saveStateDoc('assets', { items: updatedAssets }, `${updatedCount} ativo(s) atualizados via CSV!`);
  };

  const handleCreateNewAsset = async (e) => {
    e.preventDefault();
    const ticker = newAssetForm.ticker.trim().toUpperCase();
    if (!ticker) return showToast('Informe o Ticker do ativo.', 'error');
    if (assets.some((a) => a.ticker === ticker)) {
      return showToast(`O ativo ${ticker} já existe.`, 'warning');
    }
    const isETF = newAssetForm.classe === 'ETFs Internacionais';
    let sheetData = {};
    if (newAssetForm.classe === 'Ações') {
      try {
        const map = await fetchSheetLucroMap();
        if (map[ticker]) sheetData = map[ticker];
      } catch (err) {
        // Silencioso caso CORS bloqueie; usuário pode sincronizar depois
      }
    }
    const novo = {
      id: ticker,
      ticker,
      classe: newAssetForm.classe,
      setor: newAssetForm.setor.trim() || 'Outros',
      moeda: isETF ? 'USD' : 'BRL',
      qtd: 0,
      custoTotalOriginal: 0,
      cotacaoOriginal: sheetData.cotacaoOriginal || 0,
      proventosOriginal: 0,
      ...(newAssetForm.classe === 'Ações'
        ? {
            roe: 0,
            papeis: sheetData.papeis || 0,
            lucroProj: sheetData.lucroProj || 0,
            payout: sheetData.payout || 0,
            dyExigido: 0.06
          }
        : {})
    };
    const updatedAssets = [...assets, novo];
    setAssets(updatedAssets);
    setShowNewAssetModal(false);
    setNewAssetForm({
      ticker: '',
      classe: 'Ações',
      setor: 'Outros'
    });
    await saveStateDoc(
      'assets',
      { items: updatedAssets },
      Object.keys(sheetData).length > 0
        ? `Ativo ${ticker} cadastrado com dados da aba 2026!`
        : `Ativo ${ticker} cadastrado!`
    );
  };

  const handleResetPortfolio = async () => {
    const zeroedAssets = assets.map((a) => ({
      ...a,
      qtd: 0,
      custoTotalOriginal: 0,
      proventosOriginal: 0
    }));
    setAssets(zeroedAssets);
    setTransactions([]);
    setDividends([]);
    if (db && user) {
      try {
        for (const t of transactions) {
          await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', t.id));
        }
        for (const d of dividends) {
          await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'dividends', d.id));
        }
      } catch (err) {
        console.warn('Erro ao limpar histórico:', err);
      }
    }
    await saveStateDoc('assets', { items: zeroedAssets }, 'Carteira zerada com sucesso!');
    setShowResetConfirmModal(false);
  };

  const handleDeleteAsset = async () => {
    if (!assetToDelete) return;
    const ticker = assetToDelete.ticker;
    const updatedAssets = assets.filter((a) => a.id !== assetToDelete.id);
    setAssets(updatedAssets);
    setAssetToDelete(null);
    await saveStateDoc('assets', { items: updatedAssets }, `Ativo ${ticker} removido!`);
  };

  // Recalcula quantidade, custo total e proventos de todos os ativos a partir do histórico
  const recomputeAssetsFromHistory = useCallback((baseAssets, txList, divList) => {
    const map = {};
    for (const a of baseAssets) {
      map[a.ticker] = {
        ...a,
        qtd: 0,
        custoTotalOriginal: 0,
        proventosOriginal: 0
      };
    }

    // Ordena transações da mais antiga para a mais recente para cálculo correto do PM
    const sortedTx = [...txList].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    for (const tx of sortedTx) {
      const target = map[tx.ticker];
      if (!target) continue;
      const qtd = Number(tx.qtd) || 0;
      const price = Number(tx.price) || 0;
      const op = tx.operacao || 'COMPRA';
      if (op === 'VENDA') {
        const pmAtual = target.qtd > 0 ? target.custoTotalOriginal / target.qtd : 0;
        const novaQtd = Math.max(0, target.qtd - qtd);
        target.qtd = novaQtd;
        target.custoTotalOriginal = Math.max(0, novaQtd * pmAtual);
      } else {
        target.qtd += qtd;
        target.custoTotalOriginal += qtd * price;
      }
    }

    for (const d of divList) {
      const target = map[d.ticker];
      if (!target) continue;
      target.proventosOriginal += Number(d.amount) || 0;
    }

    return baseAssets.map((a) => map[a.ticker] || a);
  }, []);

  const handleAddBuy = async (e) => {
    e.preventDefault();
    const qtd = parseFloat(buyForm.qtd);
    const price = parseFloat(buyForm.price);
    if (!buyForm.ticker || !qtd || qtd <= 0 || !price || price <= 0) {
      return showToast('Preencha quantidade e preço válidos.', 'error');
    }
    const targetAsset = assets.find((a) => a.ticker === buyForm.ticker);
    if (!targetAsset) return;
    const op = buyForm.operacao === 'VENDA' ? 'VENDA' : 'COMPRA';
    const total = qtd * price;

    const txId = editingTxId || `tx_${Date.now()}`;
    const newTx = {
      id: txId,
      date: buyForm.date,
      ticker: targetAsset.ticker,
      classe: targetAsset.classe,
      moeda: targetAsset.moeda,
      operacao: op,
      qtd,
      price,
      total
    };

    const nextTxList = editingTxId
      ? transactions.map((t) => (t.id === editingTxId ? newTx : t))
      : [newTx, ...transactions];
    nextTxList.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const updatedAssets = recomputeAssetsFromHistory(assets, nextTxList, dividends);
    setAssets(updatedAssets);
    setTransactions(nextTxList);
    setBuyForm({
      date: new Date().toISOString().slice(0, 10),
      ticker: targetAsset.ticker,
      operacao: 'COMPRA',
      qtd: '',
      price: ''
    });
    const wasEditing = Boolean(editingTxId);
    setEditingTxId(null);

    if (db && user) {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', txId), newTx);
    }
    await saveStateDoc(
      'assets',
      { items: updatedAssets },
      wasEditing
        ? `Ordem de ${targetAsset.ticker} atualizada!`
        : `${op === 'VENDA' ? 'Venda' : 'Compra'} de ${targetAsset.ticker} registrada!`
    );
  };

  const handleEditTx = (tx) => {
    setEditingTxId(tx.id);
    setBuyForm({
      date: tx.date || new Date().toISOString().slice(0, 10),
      ticker: tx.ticker,
      operacao: tx.operacao || 'COMPRA',
      qtd: String(tx.qtd),
      price: String(tx.price)
    });
  };

  const handleDeleteTx = async (tx) => {
    const nextTxList = transactions.filter((t) => t.id !== tx.id);
    const updatedAssets = recomputeAssetsFromHistory(assets, nextTxList, dividends);
    setTransactions(nextTxList);
    setAssets(updatedAssets);
    if (editingTxId === tx.id) {
      setEditingTxId(null);
      setBuyForm({
        date: new Date().toISOString().slice(0, 10),
        ticker: assets[0]?.ticker || 'LEVE3',
        operacao: 'COMPRA',
        qtd: '',
        price: ''
      });
    }
    if (db && user) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', tx.id));
      } catch (err) {
        console.warn('Erro ao deletar ordem:', err);
      }
    }
    await saveStateDoc('assets', { items: updatedAssets }, `Ordem de ${tx.ticker} removida!`);
  };

  const handleAddDividend = async (e) => {
    e.preventDefault();
    const amount = parseFloat(divForm.amount);
    if (!divForm.ticker || !amount || amount <= 0) {
      return showToast('Informe um valor válido.', 'error');
    }
    const targetAsset = assets.find((a) => a.ticker === divForm.ticker);
    if (!targetAsset) return;
    const divId = editingDivId || `div_${Date.now()}`;
    const newDiv = {
      id: divId,
      date: divForm.date,
      ticker: targetAsset.ticker,
      moeda: targetAsset.moeda,
      amount,
      tipo: divForm.tipo
    };

    const nextDivList = editingDivId
      ? dividends.map((d) => (d.id === editingDivId ? newDiv : d))
      : [newDiv, ...dividends];
    nextDivList.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const updatedAssets = recomputeAssetsFromHistory(assets, transactions, nextDivList);
    setAssets(updatedAssets);
    setDividends(nextDivList);
    setDivForm({
      date: new Date().toISOString().slice(0, 10),
      ticker: targetAsset.ticker,
      amount: '',
      tipo: 'Dividendo'
    });
    const wasEditing = Boolean(editingDivId);
    setEditingDivId(null);

    if (db && user) {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'dividends', divId), newDiv);
    }
    await saveStateDoc(
      'assets',
      { items: updatedAssets },
      wasEditing
        ? `Provento de ${targetAsset.ticker} atualizado!`
        : `Provento de ${targetAsset.ticker} registrado!`
    );
  };

  const handleEditDiv = (d) => {
    setEditingDivId(d.id);
    setDivForm({
      date: d.date || new Date().toISOString().slice(0, 10),
      ticker: d.ticker,
      amount: String(d.amount),
      tipo: d.tipo || 'Dividendo'
    });
  };

  const handleDeleteDiv = async (d) => {
    const nextDivList = dividends.filter((item) => item.id !== d.id);
    const updatedAssets = recomputeAssetsFromHistory(assets, transactions, nextDivList);
    setDividends(nextDivList);
    setAssets(updatedAssets);
    if (editingDivId === d.id) {
      setEditingDivId(null);
      setDivForm({
        date: new Date().toISOString().slice(0, 10),
        ticker: assets[0]?.ticker || 'BBSE3',
        amount: '',
        tipo: 'Dividendo'
      });
    }
    if (db && user) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'dividends', d.id));
      } catch (err) {
        console.warn('Erro ao deletar provento:', err);
      }
    }
    await saveStateDoc('assets', { items: updatedAssets }, `Provento de ${d.ticker} removido!`);
  };

  const handleImportInvestidor10Snapshot = async () => {
    const baseCatalog = [...assets];
    if (!baseCatalog.some((a) => a.ticker === 'XPML11')) {
      baseCatalog.push({
        id: 'XPML11',
        ticker: 'XPML11',
        classe: 'FIIs',
        setor: 'Shopping',
        moeda: 'BRL',
        qtd: 0,
        custoTotalOriginal: 0,
        cotacaoOriginal: 84.00,
        proventosOriginal: 0
      });
    }

    const withPrices = baseCatalog.map((a) =>
      INVESTIDOR10_PRICE_OVERRIDES[a.ticker] !== undefined
        ? { ...a, cotacaoOriginal: INVESTIDOR10_PRICE_OVERRIDES[a.ticker] }
        : a
    );

    const nextTxList = [...INVESTIDOR10_SEED_TRANSACTIONS].sort((a, b) =>
      (b.date || '').localeCompare(a.date || '')
    );
    const recomputed = recomputeAssetsFromHistory(withPrices, nextTxList, dividends);

    setAssets(recomputed);
    setTransactions(nextTxList);

    if (db && user) {
      try {
        for (const tx of nextTxList) {
          await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', tx.id), tx);
        }
      } catch (err) {
        console.warn('Erro ao salvar ordens importadas:', err);
      }
    }
    await saveStateDoc(
      'assets',
      { items: recomputed },
      'Carteira do Investidor10 importada (15 ordens + cotações atuais)!'
    );
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Consolidado', icon: Wallet },
    { id: 'acoes', label: 'Terminal de Ações', icon: TrendingUp },
    { id: 'aportes', label: 'Plano de Aportes', icon: DollarSign },
    { id: 'lancamentos', label: 'Compras & Proventos', icon: Briefcase },
    { id: 'config', label: 'Dólar & Config', icon: Save }
  ];

  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#0b101b] text-slate-100 flex flex-col lg:flex-row font-sans">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-2.5 text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : toast.type === 'warning'
              ? 'bg-amber-950/90 border-amber-500/40 text-amber-200'
              : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Modal: Editar Ação */}
      {editingStock && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-700 rounded-2xl w-full max-w-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-400" />
                Editar Parâmetros — {editingStock.ticker}
              </h3>
              <button onClick={() => setEditingStock(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="text-slate-400 block mb-1.5">Cotação Atual (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingStock.cotacaoOriginal}
                  onChange={(e) => setEditingStock({ ...editingStock, cotacaoOriginal: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1.5">ROE (ex: 0.185 = 18,5%)</label>
                <input
                  type="number"
                  step="0.0001"
                  value={editingStock.roe}
                  onChange={(e) => setEditingStock({ ...editingStock, roe: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-400">Lucro Projetado (R$)</label>
                  <button
                    type="button"
                    disabled={syncingSheet}
                    onClick={handlePullSingleFromSheet}
                    className="text-xs px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
                    Puxar da Planilha
                  </button>
                </div>
                <input
                  type="number"
                  step="1000000"
                  value={editingStock.lucroProj}
                  onChange={(e) => setEditingStock({ ...editingStock, lucroProj: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white font-mono focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1.5">Nº de Papéis</label>
                <input
                  type="number"
                  value={editingStock.papeis}
                  onChange={(e) => setEditingStock({ ...editingStock, papeis: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1.5">Payout (ex: 0.59 = 59%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingStock.payout}
                  onChange={(e) => setEditingStock({ ...editingStock, payout: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1.5">DY Exigido (ex: 0.06 = 6%)</label>
                <input
                  type="number"
                  step="0.005"
                  value={editingStock.dyExigido}
                  onChange={(e) => setEditingStock({ ...editingStock, dyExigido: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setEditingStock(null)}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveStockEdit}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar FII / ETF */}
      {editingSimpleAsset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-400" />
                Editar {editingSimpleAsset.ticker} ({editingSimpleAsset.moeda})
              </h3>
              <button onClick={() => setEditingSimpleAsset(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="text-slate-400 block mb-1.5">
                  Cotação Atual ({editingSimpleAsset.moeda === 'USD' ? 'USD' : 'R$'})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editingSimpleAsset.cotacaoOriginal}
                  onChange={(e) =>
                    setEditingSimpleAsset({ ...editingSimpleAsset, cotacaoOriginal: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white font-mono focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1.5">Setor</label>
                <input
                  type="text"
                  value={editingSimpleAsset.setor}
                  onChange={(e) => setEditingSimpleAsset({ ...editingSimpleAsset, setor: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setEditingSimpleAsset(null)}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveSimpleAssetEdit}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: + Novo Ativo */}
      {showNewAssetModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNewAsset}
            className="bg-[#111827] border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-400" />
                Cadastrar Novo Ativo
              </h3>
              <button type="button" onClick={() => setShowNewAssetModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Para ações, <strong>Cotação (B)</strong>, <strong>Lucro Projetado (C)</strong>, <strong>Nº de Papéis (D)</strong> e <strong>Payout (F)</strong> são puxados automaticamente da aba <strong>2026</strong>. O ROE pode ser editado depois.
            </p>
            <div className="space-y-4 text-sm">
              <div>
                <label className="text-slate-400 block mb-1">Ticker *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: ABCB4, MXRF11, IVV"
                  value={newAssetForm.ticker}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, ticker: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white font-mono uppercase focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Classe</label>
                <select
                  value={newAssetForm.classe}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, classe: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                >
                  <option value="Ações">Ação</option>
                  <option value="FIIs">FII</option>
                  <option value="ETFs Internacionais">ETF Internacional (USD)</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Setor</label>
                <input
                  type="text"
                  placeholder="Ex: Bancos, Logística, S&P 500"
                  value={newAssetForm.setor}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, setor: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowNewAssetModal(false)}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                Cadastrar Ativo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Colar CSV/TSV */}
      {showPasteCsvModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-700 rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Colar CSV / TSV da Planilha (Col A = Ticker, Col C = Lucro)
              </h3>
              <button onClick={() => setShowPasteCsvModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Copie as linhas da sua planilha (ex: <code className="text-cyan-300">LEVE3    ...    R$ 633.000.000,00</code>) e cole abaixo:
            </p>
            <textarea
              rows={8}
              value={pasteCsvText}
              onChange={(e) => setPasteCsvText(e.target.value)}
              placeholder="LEVE3,31.04,R$ 633.000.000,00"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs font-mono text-white focus:border-cyan-500 outline-none"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowPasteCsvModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
              >
                Fechar
              </button>
              <button
                onClick={handleApplyPastedCsv}
                className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold"
              >
                Atualizar Lucro Projetado
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Zerar Carteira */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-rose-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-400" />
              Confirmar Zerar Carteira
            </h3>
            <p className="text-sm text-slate-300">
              Tem certeza que deseja zerar todas as posições, custos, compras e proventos registrados?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowResetConfirmModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleResetPortfolio}
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Sim, Zerar Tudo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Deletar Ativo */}
      {assetToDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-rose-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-400" />
              Remover Ativo — {assetToDelete.ticker}
            </h3>
            <p className="text-sm text-slate-300">
              Tem certeza que deseja deletar <strong>{assetToDelete.ticker}</strong> ({assetToDelete.classe}) do Terminal?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setAssetToDelete(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteAsset}
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Sim, Deletar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Mobile */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3.5 bg-[#0f1623] border-b border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-white">Carteira Danillo</h1>
          <p className="text-[11px] text-slate-400">Equity Terminal</p>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-lg bg-slate-800 text-slate-200"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0f1623] border-b border-slate-800 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-[#0f1623] border-r border-slate-800/80 p-5 shrink-0">
        <div className="mb-8 px-2">
          <h1 className="text-xl font-bold text-white tracking-tight">Carteira Danillo</h1>
          <p className="text-xs text-slate-400 mt-1">Equity Terminal • Gordon IPCA+</p>
        </div>
        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 px-5 py-6 sm:px-8 lg:px-10 overflow-y-auto">
        <div className="max-w-[1600px] mx-auto space-y-6">
          {/* Topo */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Terminal de Investimentos • Dados consolidados em R$ e USD
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="px-3.5 py-2 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 font-mono">
                USD/BRL: <strong className="text-amber-400">{usdRate.toFixed(4)}</strong>
              </span>
              <span className="px-3.5 py-2 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 font-mono">
                IPCA: <strong className="text-cyan-400">{fmtPct(ipca12m)}</strong>
              </span>
            </div>
          </div>

          {/* 1. DASHBOARD CONSOLIDADO */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
                    <span>Patrimônio Total</span>
                    <Wallet className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-3xl font-bold text-white font-mono mt-2.5">
                    {fmtBRL(consolidatedPortfolio.totalValorMercado)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">Consolidado com câmbio atual</p>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
                    <span>Capital Investido</span>
                    <Briefcase className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="text-3xl font-bold text-white font-mono mt-2.5">
                    {fmtBRL(consolidatedPortfolio.totalCusto)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">Custo total de aquisição</p>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
                    <span>Resultado (R$ e %)</span>
                    {consolidatedPortfolio.totalResultado >= 0 ? (
                      <ArrowUpRight className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <ArrowDownRight className="w-5 h-5 text-rose-400" />
                    )}
                  </div>
                  <div
                    className={`text-3xl font-bold font-mono mt-2.5 ${
                      consolidatedPortfolio.totalResultado >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {fmtBRL(consolidatedPortfolio.totalResultado)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 font-mono">
                    {fmtPct(consolidatedPortfolio.totalResultadoPct)} sobre custo
                  </p>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
                    <span>Proventos Acumulados</span>
                    <Award className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="text-3xl font-bold text-amber-400 font-mono mt-2.5">
                    {fmtBRL(consolidatedPortfolio.totalProventos)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">Dividendos, JCP e rendimentos</p>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
                    <span>Retorno Total</span>
                    <TrendingUp className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div
                    className={`text-3xl font-bold font-mono mt-2.5 ${
                      consolidatedPortfolio.retornoTotalBRL >= 0 ? 'text-cyan-400' : 'text-rose-400'
                    }`}
                  >
                    {fmtBRL(consolidatedPortfolio.retornoTotalBRL)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 font-mono">
                    {fmtPct(consolidatedPortfolio.retornoTotalPct)} (Resultado + Proventos)
                  </p>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase">
                    <span>Câmbio USD/BRL</span>
                    <DollarSign className="w-5 h-5 text-purple-400" />
                  </div>
                  <div className="text-3xl font-bold text-white font-mono mt-2.5">
                    R$ {usdRate.toFixed(4)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    Cotação ao vivo (com atualização automática)
                  </p>
                </div>
              </div>

              {/* Projeção Automática de Proventos */}
              <div className="bg-[#111827] border border-amber-500/25 rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-white text-base flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" />
                      Projeção Automática de Proventos
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Estimativa baseada na sua posição atual: DPA projetado (Ações), Selic 252 d.u. (TD, sem sáb/dom) e premissas conservadoras (FIIs 9,5%, ETFs 2%).
                    </p>
                  </div>
                  <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 self-start sm:self-auto">
                    DY Est.: {fmtPct(dividendProjection.portfolioYieldPct)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                    <div className="text-xs uppercase text-slate-400 font-medium">Renda Mensal Estimada</div>
                    <div className="text-2xl font-bold text-amber-400 font-mono mt-1.5">
                      {fmtBRL(dividendProjection.totalMonthlyBRL)}
                    </div>
                  </div>
                  <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                    <div className="text-xs uppercase text-slate-400 font-medium">Renda Anual Estimada</div>
                    <div className="text-2xl font-bold text-white font-mono mt-1.5">
                      {fmtBRL(dividendProjection.totalAnnualBRL)}
                    </div>
                  </div>
                  <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                    <div className="text-xs uppercase text-slate-400 font-medium">Ativos Projetados</div>
                    <div className="text-2xl font-bold text-cyan-400 font-mono mt-1.5">
                      {dividendProjection.rows.length}
                    </div>
                  </div>
                </div>

                {dividendProjection.rows.length > 0 && (
                  <div className="overflow-x-auto border border-slate-800/80 rounded-xl">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-xs">
                        <tr>
                          <th className="px-4 py-3">Ativo</th>
                          <th className="px-4 py-3">Classe</th>
                          <th className="px-4 py-3 text-center">Base</th>
                          <th className="px-4 py-3 text-right">Mercado (R$)</th>
                          <th className="px-4 py-3 text-right">DY Est.</th>
                          <th className="px-4 py-3 text-right">Mensal Est.</th>
                          <th className="px-4 py-3 text-right">Anual Est.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 font-mono">
                        {dividendProjection.rows.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-bold text-white font-sans">{row.ticker}</td>
                            <td className="px-4 py-3 text-slate-300 font-sans">{row.classe}</td>
                            <td className="px-4 py-3 text-center font-sans">
                              <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-800 text-slate-300 border border-slate-700">
                                {row.basis}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right text-slate-300">{fmtBRL(row.valorMercadoBRL)}</td>
                            <td className="px-4 py-3 text-right text-cyan-400">{fmtPct(row.yieldOnMarket)}</td>
                            <td className="px-4 py-3 text-right text-amber-400 font-semibold">
                              {fmtBRL(row.monthlyBRL)}
                            </td>
                            <td className="px-4 py-3 text-right text-white font-semibold">
                              {fmtBRL(row.annualBRL)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Gráficos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <h3 className="font-semibold text-white text-base mb-4 flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-emerald-400" />
                    Alocação Atual por Classe
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={consolidatedPortfolio.byClassChart}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={3}
                        >
                          {consolidatedPortfolio.byClassChart.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => fmtBRL(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6">
                  <h3 className="font-semibold text-white text-base mb-4">
                    Atual (%) vs Meta (%)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={consolidatedPortfolio.byClassChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="currentPct" name="Atual %" fill="#10b981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="targetPct" name="Meta %" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Tabela Consolidada */}
              <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-800">
                  <h3 className="font-semibold text-white text-base">Rentabilidade por Classe</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Comparativo de custo, valor de mercado, ganho de capital e retorno total (com proventos) em R$.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/70 text-slate-400 uppercase tracking-wider text-xs">
                      <tr>
                        <th className="px-4 py-3.5">Classe</th>
                        <th className="px-4 py-3.5 text-center">Ativos</th>
                        <th className="px-4 py-3.5 text-right">Custo (R$)</th>
                        <th className="px-4 py-3.5 text-right">Mercado (R$)</th>
                        <th className="px-4 py-3.5 text-right">Ganho Capital</th>
                        <th className="px-4 py-3.5 text-right">Proventos</th>
                        <th className="px-4 py-3.5 text-right">Retorno Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 font-mono">
                      {byClassPerformance.map((row) => (
                        <tr key={row.classe} className="hover:bg-slate-800/40">
                          <td className="px-4 py-3.5 font-bold text-white font-sans flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: row.color }}
                            />
                            {row.classe}
                          </td>
                          <td className="px-4 py-3.5 text-center text-slate-300">{row.qtdAtivos}</td>
                          <td className="px-4 py-3.5 text-right text-slate-300">{fmtBRL(row.custoBRL)}</td>
                          <td className="px-4 py-3.5 text-right text-white font-semibold">{fmtBRL(row.valorMercadoBRL)}</td>
                          <td
                            className={`px-4 py-3.5 text-right font-semibold ${
                              row.resultadoBRL >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {fmtBRL(row.resultadoBRL)}
                            <div className="text-[11px] opacity-80">{fmtPct(row.resultadoPct)}</div>
                          </td>
                          <td className="px-4 py-3.5 text-right text-amber-400">{fmtBRL(row.proventosBRL)}</td>
                          <td
                            className={`px-4 py-3.5 text-right font-bold ${
                              row.retornoTotalBRL >= 0 ? 'text-cyan-400' : 'text-rose-400'
                            }`}
                          >
                            {fmtBRL(row.retornoTotalBRL)}
                            <div className="text-[11px] opacity-80">{fmtPct(row.retornoTotalPct)}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-white text-base">Carteira Consolidada (em R$)</h3>
                    <span className="text-xs text-slate-400">
                      {consolidatedPortfolio.items.filter((i) => i.qtd > 0).length} ativos em posição
                    </span>
                  </div>
                  <button
                    onClick={() => setShowResetConfirmModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Zerar Carteira
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/70 text-slate-400 uppercase tracking-wider text-xs">
                      <tr>
                        <th className="px-4 py-3.5">Ativo</th>
                        <th className="px-4 py-3.5">Classe</th>
                        <th className="px-4 py-3.5">Setor</th>
                        <th className="px-4 py-3.5 text-right">Qtd</th>
                        <th className="px-4 py-3.5 text-right">Custo (R$)</th>
                        <th className="px-4 py-3.5 text-right">PM (R$)</th>
                        <th className="px-4 py-3.5 text-right">Cotação (R$)</th>
                        <th className="px-4 py-3.5 text-right">Mercado (R$)</th>
                        <th className="px-4 py-3.5 text-right">Resultado</th>
                        <th className="px-4 py-3.5 text-right">Peso</th>
                        <th className="px-4 py-3.5 text-right">Proventos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 font-mono">
                      {consolidatedPortfolio.items.filter((i) => i.qtd > 0).length === 0 && (
                        <tr>
                          <td colSpan={11} className="px-6 py-10 text-center text-slate-400 font-sans text-sm">
                            Sua carteira consolidada está zerada. Registre compras na aba{' '}
                            <button
                              onClick={() => setActiveTab('lancamentos')}
                              className="text-emerald-400 hover:underline font-semibold"
                            >
                              Compras & Proventos
                            </button>{' '}
                            para começar.
                          </td>
                        </tr>
                      )}
                      {consolidatedPortfolio.items
                        .filter((i) => i.qtd > 0)
                        .sort((a, b) => b.valorMercadoBRL - a.valorMercadoBRL)
                        .map((item) => (
                          <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="px-4 py-3.5 font-bold text-white font-sans">
                              {item.ticker}
                              {item.moeda === 'USD' && (
                                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                  USD
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 font-sans text-slate-300">{item.classe}</td>
                            <td className="px-4 py-3.5 font-sans text-slate-400">{item.setor}</td>
                            <td className="px-4 py-3.5 text-right text-slate-200">
                              {fmtNum(item.qtd, item.moeda === 'USD' ? 2 : 0)}
                            </td>
                            <td className="px-4 py-3.5 text-right text-slate-300">{fmtBRL(item.custoBRL)}</td>
                            <td className="px-4 py-3.5 text-right text-slate-300">{fmtBRL(item.pmBRL)}</td>
                            <td className="px-4 py-3.5 text-right text-white">{fmtBRL(item.cotacaoBRL)}</td>
                            <td className="px-4 py-3.5 text-right font-semibold text-white">{fmtBRL(item.valorMercadoBRL)}</td>
                            <td
                              className={`px-4 py-3.5 text-right font-semibold ${
                                item.resultadoBRL >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {fmtBRL(item.resultadoBRL)}
                              <div className="text-[11px] opacity-80">{fmtPct(item.resultadoPct)}</div>
                            </td>
                            <td className="px-4 py-3.5 text-right text-slate-300">{fmtPct(item.peso, 1)}</td>
                            <td className="px-4 py-3.5 text-right text-amber-400">{fmtBRL(item.proventosBRL)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. TERMINAL DE AÇÕES */}
          {activeTab === 'acoes' && (
            <div className="space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-white text-base">
                    Parâmetros Globais — Metodologia Gordon IPCA+
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Ranking por Margem de Segurança (desempate por Gordon IPCA+). Seleção 6: até 1 por setor (máx. 2 em Outros).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setShowNewAssetModal(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                  >
                    <PlusCircle className="w-4 h-4" />
                    + Novo Ativo
                  </button>
                  <button
                    disabled={syncingSheet}
                    onClick={() => handleSyncSheetBatch(false)}
                    className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-sm font-semibold text-cyan-300 flex items-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncingSheet ? 'animate-spin' : ''}`} />
                    Sincronizar Planilha (Aba 2026)
                  </button>
                  <button
                    onClick={() => {
                      const next = !settings.autoSyncSheet;
                      const updated = { ...settings, autoSyncSheet: next };
                      setSettings(updated);
                      saveStateDoc(
                        'settings',
                        updated,
                        next ? 'Auto-sync ativado (a cada 5 min)!' : 'Auto-sync pausado.'
                      );
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                      settings.autoSyncSheet
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    Auto-sync: {settings.autoSyncSheet ? 'ON' : 'OFF'}
                  </button>
                  {lastSyncAt && (
                    <span className="text-[11px] text-slate-400 font-mono">
                      Última sync: {lastSyncAt}
                    </span>
                  )}
                  <button
                    onClick={() => setShowPasteCsvModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300"
                  >
                    Colar CSV/TSV
                  </button>
                </div>
              </div>

              {/* Filtro por Setor */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400 uppercase font-semibold mr-1">Filtrar Setor:</span>
                {availableSectors.map((sec) => (
                  <button
                    key={sec}
                    onClick={() => setSectorFilter(sec)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      sectorFilter === sec
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>

              {/* Cards Seleção 6 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {selecao6.map((st, idx) => (
                  <div
                    key={st.id}
                    className="bg-[#111827] border border-emerald-500/30 rounded-2xl p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-emerald-400 font-semibold">#{idx + 1} Seleção 6</span>
                      <span className="text-[11px] text-slate-400">{st.setor}</span>
                    </div>
                    <div className="text-xl font-bold text-white mt-1">{st.ticker}</div>
                    <div className="mt-2 text-xs font-mono space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cotação:</span>
                        <span className="text-white">{fmtBRL(st.cotacaoOriginal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Margem:</span>
                        <span className="text-emerald-400 font-bold">{fmtPct(st.margemSeg)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Gordon:</span>
                        <span className="text-cyan-400">{fmtPct(st.gordonIpca)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabela Completa de Ações */}
              <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/80 text-slate-400 uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3.5">#</th>
                        <th className="px-4 py-3.5">Ativo</th>
                        <th className="px-4 py-3.5">Setor</th>
                        <th className="px-4 py-3.5 text-right">Cotação</th>
                        <th className="px-4 py-3.5 text-right">LPA Proj.</th>
                        <th className="px-4 py-3.5 text-right">DPA Proj.</th>
                        <th className="px-4 py-3.5 text-right">DY Proj.</th>
                        <th className="px-4 py-3.5 text-right">Preço Teto</th>
                        <th className="px-4 py-3.5 text-right">Margem</th>
                        <th className="px-4 py-3.5 text-right">Rend. Real</th>
                        <th className="px-4 py-3.5 text-right">Gordon IPCA+</th>
                        <th className="px-4 py-3.5 text-center">Status</th>
                        <th className="px-4 py-3.5 text-center">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 font-mono">
                      {filteredStockRanking.map((st) => (
                        <tr
                          key={st.id}
                          className={`hover:bg-slate-800/40 ${st.isSelecao6 ? 'bg-emerald-500/5' : ''}`}
                        >
                          <td className="px-4 py-3.5 text-slate-400">{st.rank}</td>
                          <td className="px-4 py-3.5 font-bold text-white font-sans">{st.ticker}</td>
                          <td className="px-4 py-3.5 font-sans text-slate-400">{st.setor}</td>
                          <td className="px-4 py-3.5 text-right text-white">{fmtBRL(st.cotacaoOriginal)}</td>
                          <td className="px-4 py-3.5 text-right text-slate-300">{fmtBRL(st.lpa)}</td>
                          <td className="px-4 py-3.5 text-right text-slate-300">{fmtBRL(st.dpa)}</td>
                          <td className="px-4 py-3.5 text-right text-amber-400">{fmtPct(st.dyProj)}</td>
                          <td className="px-4 py-3.5 text-right text-white font-semibold">{fmtBRL(st.precoTeto)}</td>
                          <td
                            className={`px-4 py-3.5 text-right font-bold ${
                              st.margemSeg > 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {fmtPct(st.margemSeg)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-slate-300">{fmtPct(st.rendReal)}</td>
                          <td className="px-4 py-3.5 text-right text-cyan-400 font-semibold">{fmtPct(st.gordonIpca)}</td>
                          <td className="px-4 py-3.5 text-center font-sans">
                            {st.isSelecao6 ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                Seleção 6
                              </span>
                            ) : st.elegivel ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                Elegível
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                Margem Neg.
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setEditingStock({ ...st })}
                                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                                title="Editar"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setAssetToDelete(st)}
                                className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                                title="Deletar ativo"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* FIIs e ETFs Internacionais */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <h4 className="font-semibold text-white">FIIs Monitorados (R$)</h4>
                    <span className="text-xs text-slate-400">
                      {assets.filter((a) => a.classe === 'FIIs').length} ativo(s)
                    </span>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/70 text-slate-400 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Ticker</th>
                        <th className="px-4 py-3">Setor</th>
                        <th className="px-4 py-3 text-right">Cotação</th>
                        <th className="px-4 py-3 text-center">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 font-mono">
                      {assets
                        .filter((a) => a.classe === 'FIIs')
                        .map((f) => (
                          <tr key={f.id} className="hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-bold text-white font-sans">{f.ticker}</td>
                            <td className="px-4 py-3 text-slate-400 font-sans">{f.setor}</td>
                            <td className="px-4 py-3 text-right text-emerald-400">{fmtBRL(f.cotacaoOriginal)}</td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => setAssetToDelete(f)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                                  title="Deletar FII"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <h4 className="font-semibold text-white">ETFs Internacionais (USD)</h4>
                    <span className="text-xs text-slate-400">
                      {assets.filter((a) => a.classe === 'ETFs Internacionais').length} ativo(s)
                    </span>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/70 text-slate-400 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Ticker</th>
                        <th className="px-4 py-3">Setor</th>
                        <th className="px-4 py-3 text-right">USD</th>
                        <th className="px-4 py-3 text-right">Em R$</th>
                        <th className="px-4 py-3 text-center">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 font-mono">
                      {assets
                        .filter((a) => a.classe === 'ETFs Internacionais')
                        .map((e) => (
                          <tr key={e.id} className="hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-bold text-white font-sans">{e.ticker}</td>
                            <td className="px-4 py-3 text-slate-400 font-sans">{e.setor}</td>
                            <td className="px-4 py-3 text-right text-purple-300">{fmtUSD(e.cotacaoOriginal)}</td>
                            <td className="px-4 py-3 text-right text-white">{fmtBRL((Number(e.cotacaoOriginal) || 0) * usdRate)}</td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => setAssetToDelete(e)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                                  title="Deletar ETF"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. PLANO DE APORTES */}
          {activeTab === 'aportes' && (() => {
            const aporteTotal = Number(settings.monthlyContribution) || 0;
            const orcAcoesBase = aporteTotal * (settings.targets?.['Ações'] || 0.25);
            const orcFiisBase = aporteTotal * (settings.targets?.['FIIs'] || 0.25);
            const orcEtfsBase = aporteTotal * (settings.targets?.['ETFs Internacionais'] || 0.15);
            const orcTesouroBase = aporteTotal * (settings.targets?.['Tesouro Direto'] || 0.35);

            // Função que distribui o orçamento de forma equilibrada entre os ativos do bloco
            // e tenta usar o máximo possível do saldo dentro do próprio bloco
            const allocateBalancedBlock = (list, budget) => {
              if (!list.length || budget <= 0) {
                return { rows: [], totalQtd: 0, totalUsado: 0, leftover: budget };
              }
              const targetPerAsset = budget / list.length;
              const rows = list.map((item) => {
                const cot = Number(item.cotacaoOriginal) || 0;
                const qtd = cot > 0 ? Math.floor(targetPerAsset / cot) : 0;
                const usado = qtd * cot;
                return {
                  ...item,
                  pesoBloco: 1 / list.length,
                  reservado: targetPerAsset,
                  cot,
                  qtd,
                  usado
                };
              });

              let usedSum = rows.reduce((s, r) => s + r.usado, 0);
              let leftover = Math.max(0, budget - usedSum);

              // Segunda passada: aloca o saldo restante comprando cotas extras
              // sempre priorizando o ativo com MENOR valor usado para manter o bloco equilibrado
              let safety = 0;
              while (safety < 500) {
                safety++;
                const candidates = rows.filter((r) => r.cot > 0 && r.cot <= leftover + 0.0001);
                if (candidates.length === 0) break;
                candidates.sort((a, b) => a.usado - b.usado || a.cot - b.cot);
                const pick = candidates[0];
                pick.qtd += 1;
                pick.usado += pick.cot;
                leftover = Math.max(0, leftover - pick.cot);
              }

              const totalQtd = rows.reduce((s, r) => s + r.qtd, 0);
              const totalUsado = rows.reduce((s, r) => s + r.usado, 0);

              // Calcula saldo residual de cada linha após a alocação
              let runningSaldo = leftover;
              const finalRows = rows.map((r, idx) => ({
                ...r,
                saldo: idx === rows.length - 1 ? runningSaldo : Math.max(0, r.reservado - r.usado)
              }));

              return { rows: finalRows, totalQtd, totalUsado, leftover };
            };

            const fiisList = assets.filter((a) => a.classe === 'FIIs');
            const fiiAlloc = allocateBalancedBlock(fiisList, orcFiisBase);
            const acaoAlloc = allocateBalancedBlock(selecao6, orcAcoesBase);

            const etfsList = assets.filter((a) => a.classe === 'ETFs Internacionais');
            const defaultTotalUsd = usdRate > 0 ? orcEtfsBase / usdRate : 0;
            const hasManualUsd = etfTotalUsdInput.trim() !== '';
            const normalizedUsdText = etfTotalUsdInput.replace(',', '.');
            const totalUsdToAllocate = hasManualUsd
              ? Math.max(0, parseFloat(normalizedUsdText) || 0)
              : defaultTotalUsd;

            const etfCustomWeights = { VOO: 0.6, SCHD: 0.4 };
            const hasCustomPair =
              etfsList.length === 2 &&
              etfsList.every((e) => etfCustomWeights[e.ticker] !== undefined);

            const etfsPlan = etfsList.map((e) => {
              const pesoBloco = hasCustomPair
                ? etfCustomWeights[e.ticker]
                : etfsList.length > 0
                ? 1 / etfsList.length
                : 0;
              const valorBRL = orcEtfsBase * pesoBloco;
              const valorUSD = totalUsdToAllocate * pesoBloco;
              const cotUSD = Number(e.cotacaoOriginal) || 0;
              const cotBRL = cotUSD * usdRate;
              const qtdFrac = cotUSD > 0 ? valorUSD / cotUSD : 0;
              return { ...e, pesoBloco, valorBRL, valorUSD, cotUSD, cotBRL, qtdFrac };
            });

            const totalSobras = fiiAlloc.leftover + acaoAlloc.leftover;
            const tesouroFinal = orcTesouroBase + totalSobras;

            return (
              <div className="space-y-6">
                <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-white text-base">Plano de Aportes Mensais</h3>
                    <p className="text-xs text-slate-400">
                      O orçamento é dividido de forma equilibrada e reaproveita o saldo dentro do próprio bloco (priorizando quem recebeu menos). Só o que não couber em nenhuma cota vai para o Tesouro Direto.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">R$</span>
                    <input
                      type="number"
                      value={settings.monthlyContribution}
                      onChange={(e) =>
                        setSettings({ ...settings, monthlyContribution: parseFloat(e.target.value) || 0 })
                      }
                      className="w-36 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 font-mono text-white"
                    />
                    <button
                      onClick={() => saveStateDoc('settings', settings, 'Aporte mensal salvo!')}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                    >
                      Salvar
                    </button>
                  </div>
                </div>

                {/* Distribuição por Classe */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-[#111827] border border-blue-500/30 rounded-2xl p-5">
                    <div className="text-xs uppercase text-slate-400 font-semibold">Tesouro Direto (c/ sobras)</div>
                    <div className="text-2xl font-bold text-white font-mono mt-2">{fmtBRL(tesouroFinal)}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Base: {fmtBRL(orcTesouroBase)} • Sobras: {fmtBRL(totalSobras)}
                    </div>
                  </div>
                  <div className="bg-[#111827] border border-emerald-500/30 rounded-2xl p-5">
                    <div className="text-xs uppercase text-slate-400 font-semibold">FIIs</div>
                    <div className="text-2xl font-bold text-white font-mono mt-2">{fmtBRL(orcFiisBase)}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Usado: {fmtBRL(fiiAlloc.totalUsado)} • Sobra: {fmtBRL(fiiAlloc.leftover)}
                    </div>
                  </div>
                  <div className="bg-[#111827] border border-amber-500/30 rounded-2xl p-5">
                    <div className="text-xs uppercase text-slate-400 font-semibold">Ações</div>
                    <div className="text-2xl font-bold text-white font-mono mt-2">{fmtBRL(orcAcoesBase)}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Usado: {fmtBRL(acaoAlloc.totalUsado)} • Sobra: {fmtBRL(acaoAlloc.leftover)}
                    </div>
                  </div>
                  <div className="bg-[#111827] border border-purple-500/30 rounded-2xl p-5">
                    <div className="text-xs uppercase text-slate-400 font-semibold">ETFs Internacionais</div>
                    <div className="text-2xl font-bold text-white font-mono mt-2">{fmtBRL(orcEtfsBase)}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Meta: {fmtPct(settings.targets?.['ETFs Internacionais'] || 0.15, 0)} ({fmtUSD(orcEtfsBase / usdRate)})
                    </div>
                  </div>
                </div>

                {/* Tabela Ações — Seleção 6 */}
                <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <h4 className="font-semibold text-white">Ações — Seleção 6 (Equilibrado)</h4>
                    <span className="text-xs text-amber-400 font-mono">
                      Orçamento: {fmtBRL(orcAcoesBase)} • Usado: {fmtBRL(acaoAlloc.totalUsado)}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-900/70 text-slate-400 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3">Ticker</th>
                          <th className="px-4 py-3">Setor</th>
                          <th className="px-4 py-3 text-right">Peso do bloco</th>
                          <th className="px-4 py-3 text-right">Alvo inicial</th>
                          <th className="px-4 py-3 text-right">Cotação atual</th>
                          <th className="px-4 py-3 text-right">Qtd. cotas</th>
                          <th className="px-4 py-3 text-right">Valor usado (R$)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 font-mono">
                        {acaoAlloc.rows.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-6 text-center text-slate-400 font-sans">
                              Nenhuma ação elegível na Seleção 6.
                            </td>
                          </tr>
                        ) : (
                          acaoAlloc.rows.map((st) => (
                            <tr key={st.id} className="hover:bg-slate-800/40">
                              <td className="px-4 py-3 font-bold text-white font-sans">{st.ticker}</td>
                              <td className="px-4 py-3 text-slate-400 font-sans">{st.setor}</td>
                              <td className="px-4 py-3 text-right text-slate-300">{fmtPct(st.pesoBloco)}</td>
                              <td className="px-4 py-3 text-right text-slate-400">{fmtBRL(st.reservado)}</td>
                              <td className="px-4 py-3 text-right text-white">{fmtBRL(st.cot)}</td>
                              <td className="px-4 py-3 text-right text-emerald-400 font-bold">{st.qtd}</td>
                              <td className="px-4 py-3 text-right text-white">{fmtBRL(st.usado)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      {acaoAlloc.rows.length > 0 && (
                        <tfoot className="bg-slate-900/90 font-mono text-sm font-bold border-t border-slate-700">
                          <tr>
                            <td colSpan={5} className="px-4 py-3 text-white font-sans">
                              TOTAL AÇÕES <span className="text-xs font-normal text-slate-400">(Sobra p/ Tesouro: {fmtBRL(acaoAlloc.leftover)})</span>
                            </td>
                            <td className="px-4 py-3 text-right text-emerald-400">{acaoAlloc.totalQtd}</td>
                            <td className="px-4 py-3 text-right text-white">{fmtBRL(acaoAlloc.totalUsado)}</td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>

                {/* Tabela FIIs */}
                <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <h4 className="font-semibold text-white">FIIs — {fiiAlloc.rows.length} fundos (Equilibrado)</h4>
                    <span className="text-xs text-emerald-400 font-mono">
                      Orçamento: {fmtBRL(orcFiisBase)} • Usado: {fmtBRL(fiiAlloc.totalUsado)}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-900/70 text-slate-400 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3">Ticker</th>
                          <th className="px-4 py-3 text-right">Peso do bloco</th>
                          <th className="px-4 py-3 text-right">Alvo inicial</th>
                          <th className="px-4 py-3 text-right">Cotação atual</th>
                          <th className="px-4 py-3 text-right">Qtd. cotas</th>
                          <th className="px-4 py-3 text-right">Valor usado (R$)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 font-mono">
                        {fiiAlloc.rows.map((f) => (
                          <tr key={f.id} className="hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-bold text-white font-sans">{f.ticker}</td>
                            <td className="px-4 py-3 text-right text-slate-300">{fmtPct(f.pesoBloco)}</td>
                            <td className="px-4 py-3 text-right text-slate-400">{fmtBRL(f.reservado)}</td>
                            <td className="px-4 py-3 text-right text-white">{fmtBRL(f.cot)}</td>
                            <td className="px-4 py-3 text-right text-emerald-400 font-bold">{f.qtd}</td>
                            <td className="px-4 py-3 text-right text-white">{fmtBRL(f.usado)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-900/90 font-mono text-sm font-bold border-t border-slate-700">
                        <tr>
                          <td colSpan={4} className="px-4 py-3 text-white font-sans">
                            TOTAL FIIs <span className="text-xs font-normal text-slate-400">(Sobra p/ Tesouro: {fmtBRL(fiiAlloc.leftover)})</span>
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-400">{fiiAlloc.totalQtd}</td>
                          <td className="px-4 py-3 text-right text-white">{fmtBRL(fiiAlloc.totalUsado)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Tabela ETFs Internacionais & Tesouro Direto */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                    <div className="p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <h4 className="font-semibold text-white">ETFs Internacionais (Fração)</h4>
                        <div className="flex items-center gap-1.5 bg-slate-900 border border-purple-500/40 rounded-lg px-2.5 py-1">
                          <span className="text-[11px] text-purple-300 font-semibold">USD:</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={etfTotalUsdInput}
                            onChange={(ev) => {
                              const cleaned = ev.target.value.replace(/[^0-9.,]/g, '');
                              setEtfTotalUsdInput(cleaned);
                            }}
                            placeholder="ex: 50"
                            aria-label="Valor total em USD para rateio de ETFs"
                            className="w-20 bg-transparent text-right text-purple-200 font-mono text-xs outline-none [appearance:textfield]"
                          />
                        </div>
                      </div>
                      <span className="text-xs text-purple-300 font-mono">
                        {hasCustomPair ? '60% VOO / 40% SCHD' : `Orçamento: ${fmtBRL(orcEtfsBase)}`}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-900/70 text-slate-400 text-xs uppercase">
                          <tr>
                            <th className="px-4 py-3">Ticker</th>
                            <th className="px-4 py-3 text-right">Peso</th>
                            <th className="px-4 py-3 text-right">Cotação USD</th>
                            <th className="px-4 py-3 text-right">Qtd. (frac.)</th>
                            <th className="px-4 py-3 text-right">Valor USD</th>
                            <th className="px-4 py-3 text-right">Valor (R$)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70 font-mono">
                          {etfsPlan.map((e) => (
                            <tr key={e.id} className="hover:bg-slate-800/40">
                              <td className="px-4 py-3 font-bold text-white font-sans">{e.ticker}</td>
                              <td className="px-4 py-3 text-right text-slate-300">{fmtPct(e.pesoBloco, 0)}</td>
                              <td className="px-4 py-3 text-right text-purple-300">{fmtUSD(e.cotUSD)}</td>
                              <td className="px-4 py-3 text-right text-emerald-400 font-bold">{fmtNum(e.qtdFrac, 4)}</td>
                              <td className="px-4 py-3 text-right text-purple-200">{fmtUSD(e.valorUSD)}</td>
                              <td className="px-4 py-3 text-right text-white">{fmtBRL(e.valorBRL)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-900/90 font-mono text-sm font-bold border-t border-slate-700">
                          <tr>
                            <td colSpan={4} className="px-4 py-3 text-white font-sans">TOTAL ETFs</td>
                            <td className="px-4 py-3 text-right text-purple-300">
                              {fmtUSD(etfsPlan.reduce((s, item) => s + item.valorUSD, 0))}
                            </td>
                            <td className="px-4 py-3 text-right text-white">
                              {fmtBRL(orcEtfsBase)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  <div className="bg-[#111827] border border-blue-500/30 rounded-2xl overflow-hidden flex flex-col justify-between">
                    <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                      <h4 className="font-semibold text-white">Tesouro Direto (Renda Fixa)</h4>
                      <span className="text-xs text-blue-400 font-mono">TD-SELIC</span>
                    </div>
                    <div className="p-5 space-y-3 text-sm font-mono">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Orçamento base ({fmtPct(settings.targets?.['Tesouro Direto'] || 0.35, 0)})</span>
                        <span className="text-white">{fmtBRL(orcTesouroBase)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Sobra de Ações</span>
                        <span className="text-amber-400">+ {fmtBRL(acaoAlloc.leftover)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Sobra de FIIs</span>
                        <span className="text-emerald-400">+ {fmtBRL(fiiAlloc.leftover)}</span>
                      </div>
                      <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                        <span className="text-white font-sans font-bold">TOTAL TESOURO DIRETO</span>
                        <span className="text-2xl font-bold text-blue-400">{fmtBRL(tesouroFinal)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 4. COMPRAS & PROVENTOS */}
          {activeTab === 'lancamentos' && (
            <div className="space-y-4">
              <div className="bg-[#111827] border border-cyan-500/25 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Importar Snapshot do Investidor10</h3>
                  <p className="text-xs text-slate-400">
                    Carrega os 15 lançamentos das capturas (Ações, FIIs com XPML11, ETFs e Tesouro Reserva 2036) e atualiza as cotações atuais.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleImportInvestidor10Snapshot}
                  className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Importar Carteira (Investidor10)
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleAddBuy} className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">
                    {editingTxId ? 'Editar Ordem' : 'Registrar Compra / Venda'}
                  </h3>
                  {editingTxId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTxId(null);
                        setBuyForm({
                          date: new Date().toISOString().slice(0, 10),
                          ticker: assets[0]?.ticker || 'LEVE3',
                          operacao: 'COMPRA',
                          qtd: '',
                          price: ''
                        });
                      }}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Cancelar edição
                    </button>
                  )}
                </div>

                {/* Seletor Compra / Venda */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setBuyForm({ ...buyForm, operacao: 'COMPRA' })}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      buyForm.operacao === 'COMPRA'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    COMPRA
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyForm({ ...buyForm, operacao: 'VENDA' })}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      buyForm.operacao === 'VENDA'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    VENDA
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-slate-400 block mb-1">Data</label>
                    <input
                      type="date"
                      value={buyForm.date}
                      onChange={(e) => setBuyForm({ ...buyForm, date: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Ativo</label>
                    <select
                      value={buyForm.ticker}
                      onChange={(e) => setBuyForm({ ...buyForm, ticker: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    >
                      {assets.map((a) => (
                        <option key={a.id} value={a.ticker}>
                          {a.ticker} ({a.classe} - {a.moeda})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Quantidade</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={buyForm.qtd}
                      onChange={(e) => setBuyForm({ ...buyForm, qtd: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Preço Unitário</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={buyForm.price}
                      onChange={(e) => setBuyForm({ ...buyForm, price: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className={`w-full py-2.5 rounded-xl text-white text-sm font-semibold transition ${
                    buyForm.operacao === 'VENDA'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  {editingTxId
                    ? 'Atualizar Ordem'
                    : buyForm.operacao === 'VENDA'
                    ? 'Salvar Venda'
                    : 'Salvar Compra'}
                </button>
                <div className="pt-4 border-t border-slate-800 space-y-2 max-h-72 overflow-y-auto">
                  {transactions.length === 0 && (
                    <p className="text-xs text-slate-500 text-center">Nenhuma ordem registrada.</p>
                  )}
                  {transactions.map((t) => {
                    const isSell = t.operacao === 'VENDA';
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 text-xs bg-slate-900/60 p-2.5 rounded-lg font-mono border border-slate-800/80"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-sans ${
                                isSell
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              {isSell ? 'VENDA' : 'COMPRA'}
                            </span>
                            <span className="text-slate-400">{t.date}</span>
                            <strong className="text-white">{t.ticker}</strong>
                          </div>
                          <div className={`mt-1 ${isSell ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {t.qtd} x {t.moeda === 'USD' ? fmtUSD(t.price) : fmtBRL(t.price)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditTx(t)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                            title="Editar"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTx(t)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                            title="Deletar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </form>

              <form onSubmit={handleAddDividend} className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">
                    {editingDivId ? 'Editar Provento' : 'Registrar Provento'}
                  </h3>
                  {editingDivId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDivId(null);
                        setDivForm({
                          date: new Date().toISOString().slice(0, 10),
                          ticker: assets[0]?.ticker || 'BBSE3',
                          amount: '',
                          tipo: 'Dividendo'
                        });
                      }}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Cancelar edição
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-slate-400 block mb-1">Data</label>
                    <input
                      type="date"
                      value={divForm.date}
                      onChange={(e) => setDivForm({ ...divForm, date: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Ativo</label>
                    <select
                      value={divForm.ticker}
                      onChange={(e) => setDivForm({ ...divForm, ticker: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    >
                      {assets.map((a) => (
                        <option key={a.id} value={a.ticker}>
                          {a.ticker} ({a.moeda})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Tipo</label>
                    <select
                      value={divForm.tipo}
                      onChange={(e) => setDivForm({ ...divForm, tipo: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    >
                      <option value="Dividendo">Dividendo</option>
                      <option value="JCP">JCP</option>
                      <option value="Rendimento FII">Rendimento FII</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Valor Líquido</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={divForm.amount}
                      onChange={(e) => setDivForm({ ...divForm, amount: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold"
                >
                  {editingDivId ? 'Atualizar Provento' : 'Salvar Provento'}
                </button>
                <div className="pt-4 border-t border-slate-800 space-y-2 max-h-72 overflow-y-auto">
                  {dividends.length === 0 && (
                    <p className="text-xs text-slate-500 text-center">Nenhum provento registrado.</p>
                  )}
                  {dividends.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 text-xs bg-slate-900/60 p-2.5 rounded-lg font-mono border border-slate-800/80"
                    >
                      <div className="min-w-0">
                        <span className="text-slate-400">{d.date}</span>{' '}
                        <strong className="text-white">{d.ticker}</strong>{' '}
                        <span className="text-slate-400 font-sans">({d.tipo})</span>
                        <div className="text-amber-400 mt-0.5">
                          {d.moeda === 'USD' ? fmtUSD(d.amount) : fmtBRL(d.amount)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditDiv(d)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                          title="Editar"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDiv(d)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                          title="Deletar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </form>
            </div>
            </div>
          )}

          {/* 5. DÓLAR & CONFIG */}
          {activeTab === 'config' && (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white">Configurações Gerais & Planilha</h3>
                  <p className="text-xs mt-1 font-mono">
                    Banco em nuvem:{' '}
                    {db && user ? (
                      <span className="text-emerald-400">Conectado (salva entre deploys)</span>
                    ) : db ? (
                      <span className="text-amber-400">Autenticando...</span>
                    ) : (
                      <span className="text-rose-400">Não configurado (adicione VITE_FIREBASE_* na Vercel)</span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncingFx}
                    onClick={() => fetchLiveUsdBrl(false)}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingFx ? 'animate-spin' : ''}`} />
                    Puxar USD/BRL ao vivo
                  </button>
                  <button
                    type="button"
                    disabled={syncingIpca}
                    onClick={() => fetchLiveIpca12m(false)}
                    className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingIpca ? 'animate-spin' : ''}`} />
                    Puxar IPCA 12m ao vivo
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-400">Câmbio USD/BRL</label>
                    {lastFxSyncAt && (
                      <span className="text-[11px] text-emerald-400 font-mono">Ao vivo: {lastFxSyncAt}</span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="0.0001"
                    value={settings.usdBrl}
                    onChange={(e) => setSettings({ ...settings, usdBrl: parseFloat(e.target.value) || 5.6657 })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 font-mono text-amber-400"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-400">IPCA 12 meses (decimal)</label>
                    {lastIpcaSyncAt && (
                      <span className="text-[11px] text-emerald-400 font-mono">BCB: {lastIpcaSyncAt}</span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="0.0001"
                    value={settings.ipca12m}
                    onChange={(e) => setSettings({ ...settings, ipca12m: parseFloat(e.target.value) || 0.0482 })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 font-mono text-cyan-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">URL da Planilha Google Sheets (Lucro Projetado)</label>
                <input
                  type="text"
                  value={settings.sheetUrl || DEFAULT_SHEET_URL}
                  onChange={(e) => setSettings({ ...settings, sheetUrl: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">GID da Aba</label>
                <input
                  type="text"
                  value={settings.sheetGid || DEFAULT_SHEET_GID}
                  onChange={(e) => setSettings({ ...settings, sheetGid: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">URL da Planilha de FIIs e ETFs (Aba Aportes A23:D28 e Aba ETFs A1:B20)</label>
                <input
                  type="text"
                  value={settings.fiiSheetUrl || DEFAULT_FII_SHEET_URL}
                  onChange={(e) => setSettings({ ...settings, fiiSheetUrl: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => saveStateDoc('settings', settings, 'Configurações salvas!')}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                >
                  Salvar Configurações
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirmModal(true)}
                  className="flex-1 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Zerar Carteira Consolidada
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}