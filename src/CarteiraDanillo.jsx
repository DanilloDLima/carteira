import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCustomToken,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Wallet,
  Briefcase,
  TrendingUp,
  Minus,
  RefreshCw,
  Plus,
  Trash2,
  Edit3,
  Save,
  Download,
  Upload,
  LogIn,
  LogOut,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  PieChart as PieChartIcon,
  BarChart3,
  Calendar,
  DollarSign,
  Landmark,
  Calculator,
  FileSpreadsheet,
  Settings,
  Layers,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff,
  Sparkles,
  Info,
  X,
  Clock,
  Target,
  Percent,
  Activity,
  Menu,
  Cloud,
  CloudOff,
  Scale,
  ArrowUpDown,
  Lock,
  Receipt,
  Globe,
  Building2,
  Check,
  ClipboardCopy,
  Camera,
  Filter,
  Link2,
  Shield
} from 'lucide-react';
import {
  ResponsiveContainer,
  Area,
  Line,
  BarChart,
  Bar,
  ComposedChart,
  PieChart as RePieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';

// ============================================================================
// 1. AMBIENTE & INICIALIZAÇÃO SEGURA DO FIREBASE
// ============================================================================

/**
 * Lê variáveis de ambiente do Vite sem quebrar em runtimes que não expõem import.meta.
 */
function readRuntimeEnv() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      return import.meta.env;
    }
  } catch (err) {
    // Ignora caso não exista suporte a import.meta
  }
  return {};
}

const RUNTIME_ENV = readRuntimeEnv();

/**
 * Monta a configuração do Firebase usando variáveis VITE_FIREBASE_*
 * ou eventual __firebase_config global injetado em preview.
 */
function resolveFirebaseConfig() {
  try {
    if (typeof __firebase_config !== 'undefined' && __firebase_config) {
      return typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    }
  } catch (err) {
    console.warn('Falha ao ler __firebase_config:', err);
  }

  const config = {
    apiKey: RUNTIME_ENV.VITE_FIREBASE_API_KEY || '',
    authDomain: RUNTIME_ENV.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: RUNTIME_ENV.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: RUNTIME_ENV.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: RUNTIME_ENV.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: RUNTIME_ENV.VITE_FIREBASE_APP_ID || ''
  };

  if (config.apiKey && config.projectId && config.appId) {
    return config;
  }
  return null;
}

const FIREBASE_CONFIG = resolveFirebaseConfig();
const APP_ID =
  (typeof __app_id !== 'undefined' && __app_id) ||
  RUNTIME_ENV.VITE_APP_ID ||
  'carteira-danillo';

let firebaseApp = null;
let auth = null;
let db = null;

if (FIREBASE_CONFIG) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
  } catch (err) {
    console.warn('Erro ao inicializar Firebase:', err);
    firebaseApp = null;
    auth = null;
    db = null;
  }
}

// ============================================================================
// 2. CONSTANTES, CORES & ESTADOS INICIAIS
// ============================================================================

const STORAGE_PREFIX = 'carteira_danillo_v3';
const LEGACY_KEYS = [
  'cd_settings',
  'cd_assets',
  'cd_transactions',
  'cd_dividends',
  'cd_snapshots',
  'carteira_settings',
  'carteira_assets',
  'carteira_transactions',
  'carteira_dividends',
  'carteira_snapshots'
];

const DEFAULT_BROKER = 'ITAU';
const ASSET_CLASSES = ['AÇÃO', 'FII', 'ETF', 'BDR', 'STOCK', 'REIT', 'RENDA FIXA', 'TESOURO RESERVA', 'CRIPTO'];
const BROKER_SUGGESTIONS = ['ITAU', 'XP', 'NuInvest', 'Inter', 'BTG', 'Rico', 'Clear', 'Avenue', 'Nomad', 'Binance'];
const USD_CLASSES = new Set(['STOCK', 'REIT', 'CRIPTO']);
const MONTH_NAMES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// Listas auxiliares para classificação automática precisa de tickers terminados em 11 ou ETFs EUA
const KNOWN_BR_UNITS = new Set([
  'TAEE11', 'SAPR11', 'KLBN11', 'SANB11', 'BPAC11', 'ENGI11', 'ALUP11',
  'IGTI11', 'RNEW11', 'TIET11', 'BRBI11', 'AURE11', 'SULA11', 'BIDI11'
]);
const KNOWN_BR_ETFS = new Set([
  'BOVA11', 'IVVB11', 'SMAL11', 'HASH11', 'DIVO11', 'WRLD11', 'NASD11',
  'SPXI11', 'GOLD11', 'IMAB11', 'B5P211', 'LFTS11', 'FIXA11', 'XINA11',
  'TECK11', 'FIND11', 'MATB11', 'PIBB11', 'BRAX11', 'ECOO11', 'BOVV11',
  'BOVB11', 'NDIV11'
]);
const KNOWN_US_ETFS = new Set([
  'VOO', 'SCHD', 'VT', 'VTI', 'QQQ', 'QQQM', 'SPY', 'IVV', 'VNQ', 'VXUS',
  'JEPI', 'JEPQ', 'SGOV', 'BND', 'SHV', 'VYM', 'VIG', 'XLF', 'XLK', 'SMH',
  'SOXX', 'BIL', 'TLT', 'GLD', 'IAU'
]);

const CLASS_COLORS = {
  'AÇÃO': '#10b981',
  'FII': '#38bdf8',
  'ETF': '#8b5cf6',
  'BDR': '#06b6d4',
  'STOCK': '#f59e0b',
  'REIT': '#ec4899',
  'RENDA FIXA': '#14b8a6',
  'TESOURO RESERVA': '#0ea5e9',
  'CRIPTO': '#f97316'
};

const BROKER_COLORS = [
  '#10b981',
  '#38bdf8',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#f97316',
  '#6366f1'
];

const DEFAULT_TARGETS = {
  'AÇÃO': 25,
  'FII': 25,
  'ETF': 15,
  'BDR': 0,
  'STOCK': 0,
  'REIT': 0,
  'RENDA FIXA': 35,
  'TESOURO RESERVA': 0,
  'CRIPTO': 0
};

const DEFAULT_SHEET_CONFIG = {
  sheet1Id: '1E5juBWv-81eVsTCFf3_-75ZPsB4yNJreGJTC1Fmrsu4',
  sheet1FiisTab: 'Aportes',
  sheet1EtfsTab: 'ETFs',
  sheet2Id: '1xJdU2esAmU_uqw8Fc3LLp4uAyyzrAvYOgywYSP8ZA2A',
  sheet2AcoesTab: '2026'
};

const DEFAULT_ETFS_INT = [
  { id: 'etf-voo', ticker: 'VOO', peso: 60, cotacaoUsd: 540, dy: 1.3 },
  { id: 'etf-schd', ticker: 'SCHD', peso: 40, cotacaoUsd: 28, dy: 3.5 }
];

const CLASS_LABELS = {
  'AÇÃO': 'AÇÃO',
  'FII': 'FII',
  'ETF': 'ETF Int. (VOO/SCHD)',
  'BDR': 'BDR',
  'STOCK': 'STOCK',
  'REIT': 'REIT',
  'RENDA FIXA': 'RENDA FIXA / TESOURO',
  'TESOURO RESERVA': 'TESOURO RESERVA',
  'CRIPTO': 'CRIPTO'
};

const INITIAL_SETTINGS = {
  defaultBroker: DEFAULT_BROKER,
  usdBrl: 5.75,
  ipca12m: 4.5,
  selicAnual: 12.25,
  cdiAnual: 12.15,
  ibov12m: 8.5,
  dyExigidoBazin: 6.0,
  dyAlvoFii: 9.5,
  spreadRealGordon: 6.5,
  maxGRealGordon: 3.0,
  maxAcoesAporte: 6,
  msMinAcoes: 0,
  dyMinAcoes: '',
  gordonMinAcoes: 6.5,
  criterioRankingAcoes: 'bazin_proj',
  exigirGordonNoRanking: false,
  exigirRoeNoRanking: false,
  diversificarSetorAcoes: true,
  rateioAcoesModo: 'igual',
  usarDyGlobalAcoes: true,
  maxFiisAporte: 6,
  msMinFiis: '',
  dyMinFiis: '',
  pvpMaxFiis: '',
  rateioFiisModo: 'igual',
  usarDyGlobalFiis: true,
  sobrasParaRf: true,
  etfsIntFracionado: true,
  etfsIntConfig: DEFAULT_ETFS_INT,
  autoSyncSheets: true,
  ...DEFAULT_SHEET_CONFIG,
  autoSnapshotOnOpen: false,
  targets: DEFAULT_TARGETS,
  lastUsdUpdate: '',
  lastIpcaUpdate: ''
};

// Dados fictícios opcionais (carregados SOMENTE se o usuário clicar em "Carregar Exemplo")
const DEMO_ASSETS = [
  { id: 'demo-1', ticker: 'PETR4', classe: 'AÇÃO', corretora: 'ITAU', qtd: 20, pm: 34.5, atual: 38.2, dy: 10.2, teto: 41.0, moeda: 'BRL', setor: 'Petróleo' },
  { id: 'demo-2', ticker: 'BBAS3', classe: 'AÇÃO', corretora: 'ITAU', qtd: 25, pm: 25.1, atual: 26.8, dy: 9.6, teto: 32.0, moeda: 'BRL', setor: 'Bancos' },
  { id: 'demo-3', ticker: 'XPML11', classe: 'FII', corretora: 'ITAU', qtd: 6, pm: 108.0, atual: 104.5, dy: 10.5, teto: 122.0, moeda: 'BRL', setor: 'Shopping' },
  { id: 'demo-4', ticker: 'MXRF11', classe: 'FII', corretora: 'ITAU', qtd: 50, pm: 10.1, atual: 9.75, dy: 12.3, teto: 10.9, moeda: 'BRL', setor: 'Papel' },
  { id: 'demo-5', ticker: 'VOO', classe: 'ETF', corretora: 'Avenue', qtd: 0.25, pm: 510.0, atual: 540.0, dy: 1.3, teto: 0, moeda: 'USD', setor: 'S&P 500' },
  { id: 'demo-6', ticker: 'SCHD', classe: 'ETF', corretora: 'Avenue', qtd: 2.0, pm: 26.5, atual: 28.0, dy: 3.5, teto: 0, moeda: 'USD', setor: 'Dividendos EUA' }
];

const DEMO_BONDS = [
  { id: 'demo-b1', nome: 'Tesouro IPCA+ 2035', tipo: 'IPCA+', isReserva: false, corretora: 'ITAU', dataAplicacao: '2025-03-10', vencimento: '2035-05-15', valorAplicado: 2500, taxa: 6.45 },
  { id: 'demo-b2', nome: 'Tesouro Reserva (Selic 2029)', tipo: 'RESERVA', isReserva: true, corretora: 'ITAU', dataAplicacao: '2025-08-05', vencimento: '2029-03-01', valorAplicado: 1500, taxa: 0.1 }
];

const DEMO_VALUATION = [
  { id: 'demo-v1', ticker: 'BBAS3', setor: 'Bancos', cotacao: 26.8, lucroProj: 37000, papeis: 5730, payout: 0.4, roe: 0.2, dyExigido: '' },
  { id: 'demo-v2', ticker: 'ITSA4', setor: 'Bancos', cotacao: 10.6, lucroProj: 14800, papeis: 10328, payout: 0.55, roe: 0.17, dyExigido: '' },
  { id: 'demo-v3', ticker: 'BBSE3', setor: 'Seguros', cotacao: 35.5, lucroProj: 8200, papeis: 1940, payout: 0.85, roe: 0.72, dyExigido: '' },
  { id: 'demo-v4', ticker: 'CXSE3', setor: 'Seguros', cotacao: 15.2, lucroProj: 3950, papeis: 3000, payout: 0.9, roe: 0.3, dyExigido: '' },
  { id: 'demo-v5', ticker: 'TAEE11', setor: 'Energia', cotacao: 34.9, lucroProj: 1450, papeis: 344.5, payout: 0.78, roe: 0.21, dyExigido: '' },
  { id: 'demo-v6', ticker: 'EGIE3', setor: 'Energia', cotacao: 41.2, lucroProj: 3300, papeis: 815.9, payout: 0.65, roe: 0.27, dyExigido: '' },
  { id: 'demo-v7', ticker: 'PETR4', setor: 'Petróleo', cotacao: 38.2, lucroProj: 112000, papeis: 12888, payout: 0.45, roe: 0.28, dyExigido: '' },
  { id: 'demo-v8', ticker: 'SAPR11', setor: 'Saneamento', cotacao: 28.4, lucroProj: 1650, papeis: 302.2, payout: 0.35, roe: 0.16, dyExigido: '' },
  { id: 'demo-v9', ticker: 'KLBN11', setor: 'Papel & Cel.', cotacao: 21.8, lucroProj: 2800, papeis: 1228, payout: 0.5, roe: 0.18, dyExigido: '' },
  { id: 'demo-v10', ticker: 'VALE3', setor: 'Mineração', cotacao: 60.5, lucroProj: 46000, papeis: 4269, payout: 0.45, roe: 0.22, dyExigido: '' },
  { id: 'demo-v11', ticker: 'VIVT3', setor: 'Telecom', cotacao: 51.0, lucroProj: 5500, papeis: 1652, payout: 0.8, roe: 0.08, dyExigido: '' },
  { id: 'demo-v12', ticker: 'WEGE3', setor: 'Industriais', cotacao: 52.3, lucroProj: 6400, papeis: 4197, payout: 0.5, roe: 0.31, dyExigido: '' }
];

const DEMO_FIIS = [
  { id: 'demo-f1', ticker: 'XPML11', segmento: 'Shopping', cotacao: 104.5, divMensalProj: 0.92, dyAlvo: '', pvp: 0.93 },
  { id: 'demo-f2', ticker: 'XPLG11', segmento: 'Logística', cotacao: 98.2, divMensalProj: 0.78, dyAlvo: '', pvp: 0.89 },
  { id: 'demo-f3', ticker: 'MXRF11', segmento: 'Papel', cotacao: 9.75, divMensalProj: 0.1, dyAlvo: '', pvp: 1.02 },
  { id: 'demo-f4', ticker: 'BTCI11', segmento: 'Papel', cotacao: 9.1, divMensalProj: 0.095, dyAlvo: '', pvp: 0.9 },
  { id: 'demo-f5', ticker: 'GARE11', segmento: 'Renda Urbana', cotacao: 8.85, divMensalProj: 0.092, dyAlvo: '', pvp: 0.95 },
  { id: 'demo-f6', ticker: 'GGRC11', segmento: 'Logística', cotacao: 10.2, divMensalProj: 0.098, dyAlvo: '', pvp: 0.9 }
];

// Feriados nacionais fixos (MM-DD) para cálculo aproximado de dias úteis no Tesouro
const FIXED_BR_HOLIDAYS = new Set([
  '01-01',
  '04-21',
  '05-01',
  '09-07',
  '10-12',
  '11-02',
  '11-15',
  '11-20',
  '12-25'
]);

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, shortLabel: 'Geral' },
  { id: 'tesouro', label: 'Tesouro & RF', icon: Landmark, shortLabel: 'RF' },
  { id: 'valuation', label: 'Valuation & Gordon', icon: Calculator, shortLabel: 'Gordon' },
  { id: 'transacoes', label: 'Compras & Ordens', icon: Receipt, shortLabel: 'Ordens' },
  { id: 'proventos', label: 'Proventos & IR', icon: Calendar, shortLabel: 'Proventos' },
  { id: 'csv', label: 'CSV & Backup', icon: FileSpreadsheet, shortLabel: 'Backup' },
  { id: 'config', label: 'Dólar & Config', icon: Settings, shortLabel: 'Config' }
];

// ============================================================================
// 3. FUNÇÕES UTILITÁRIAS PURAS (FINANÇAS, DATAS, INTEGRAÇÃO CRUZADA, PARSERS)
// ============================================================================

function generateId(prefix = 'id') {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch (err) {
    // fallback abaixo
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function safeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function makePositionKey(ticker, corretora) {
  return `${String(ticker || '').trim().toUpperCase()}|${String(corretora || DEFAULT_BROKER).trim().toUpperCase()}`;
}

/**
 * Classifica automaticamente um ticker em AÇÃO, FII, ETF ou BDR e define moeda.
 */
function inferAssetInfoFromTicker(rawTicker, etfsConfig = []) {
  const t = String(rawTicker || '').trim().toUpperCase();
  if (!t) return null;
  if (KNOWN_BR_UNITS.has(t)) return { classe: 'AÇÃO', moeda: 'BRL', confident: true };
  if (KNOWN_BR_ETFS.has(t)) return { classe: 'ETF', moeda: 'BRL', confident: true };
  if (/^[A-Z]{4}(32|33|34|35)$/.test(t)) return { classe: 'BDR', moeda: 'BRL', confident: true };
  if (/^[A-Z]{4}11[A-Z]?$/.test(t)) return { classe: 'FII', moeda: 'BRL', confident: true };
  if (/^[A-Z]{4}(3|4|5|6)$/.test(t)) return { classe: 'AÇÃO', moeda: 'BRL', confident: true };
  const inEtfCfg = (etfsConfig || []).some((e) => String(e.ticker || '').toUpperCase() === t);
  if (inEtfCfg || KNOWN_US_ETFS.has(t)) return { classe: 'ETF', moeda: 'USD', confident: true };
  if (/^[A-Z]{2,5}$/.test(t)) return { classe: 'ETF', moeda: 'USD', confident: false };
  return null;
}

function isCompleteTickerForAutoLookup(rawTicker, etfsConfig = []) {
  const t = String(rawTicker || '').trim().toUpperCase();
  if (!t) return false;
  if (/^[A-Z]{4}(3|4|5|6|11|32|33|34|35)$/.test(t)) return true;
  if (/^[A-Z]{4}11[A-Z]$/.test(t)) return true;
  if (KNOWN_US_ETFS.has(t)) return true;
  if ((etfsConfig || []).some((e) => String(e.ticker || '').toUpperCase() === t)) return true;
  return false;
}

/**
 * Converte números em qualquer padrão: BR ("1.234,56"), US ("1,234.56"),
 * moeda, %, notação científica e sufixos (bi/mi/mil).
 */
function parseLocaleNumber(val, fallback = 0, options = {}) {
  const { integerHint = false } = options;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (val === null || val === undefined) return fallback;

  let s = String(val).trim();
  if (
    !s ||
    s === '-' ||
    s === '—' ||
    s === '–' ||
    /^(n\/?a|#n\/?a|#ref!|#value!|#div\/0!|#erro|#error|null|undefined)$/i.test(s)
  ) {
    return fallback;
  }

  let isNegative = false;
  if (/^\(.*\)$/.test(s)) {
    isNegative = true;
    s = s.slice(1, -1).trim();
  }

  const hasBrlPrefix = /R\$|BRL/i.test(s);

  s = s
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u00a0\u202f\u2009\s]+/g, ' ')
    .trim();

  let multiplier = 1;
  const suffixMatch = s.match(/\s*(bilh[oõ]es?|bi|bn|milh[oõ]es?|mi|mn|mil|[kmb])\s*$/i);
  if (suffixMatch) {
    const unit = suffixMatch[1].toLowerCase();
    const before = s.slice(0, suffixMatch.index).trim();
    if (/\d/.test(before)) {
      if (unit.startsWith('bi') || unit === 'bn' || unit === 'b') multiplier = 1e9;
      else if (unit.startsWith('mi') || unit === 'mn' || unit === 'm') multiplier = 1e6;
      else if (unit === 'mil' || unit === 'k') multiplier = 1e3;
      s = before;
    }
  }

  s = s
    .replace(/R\$|US\$|USD|BRL|EUR|GBP|[$€£%]/gi, '')
    .replace(/[\s\u00a0\u202f\u2009]/g, '');

  if (!s) return fallback;

  if (s.startsWith('-')) {
    isNegative = !isNegative;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }

  s = s.replace(/[^0-9.,eE+-]/g, '');
  if (!s || !/\d/.test(s)) return fallback;

  let exponentPart = '';
  const sciMatch = s.match(/^([^eE]+)([eE][+-]?\d+)$/);
  if (sciMatch) {
    s = sciMatch[1];
    exponentPart = sciMatch[2];
  }

  const dotCount = (s.match(/\./g) || []).length;
  const commaCount = (s.match(/,/g) || []).length;

  if (dotCount > 0 && commaCount > 0) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(/,/g, '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (dotCount > 1) {
    s = s.replace(/\./g, '');
  } else if (commaCount > 1) {
    s = s.replace(/,/g, '');
  } else if (dotCount === 1) {
    if ((integerHint || hasBrlPrefix) && !exponentPart && multiplier === 1 && /^\d{1,3}\.\d{3}$/.test(s)) {
      s = s.replace('.', '');
    }
  } else if (commaCount === 1) {
    if (integerHint && !exponentPart && multiplier === 1 && /^\d{1,3},\d{3}$/.test(s)) {
      s = s.replace(',', '');
    } else {
      s = s.replace(',', '.');
    }
  }

  const n = Number(`${isNegative ? '-' : ''}${s}${exponentPart}`) * multiplier;
  return Number.isFinite(n) ? n : fallback;
}

function formatNumForInput(val, maxDecimals = 6) {
  if (val === '' || val === null || val === undefined) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return '';
    if (Math.abs(val) >= 1e9 || Number.isInteger(val)) {
      return String(Math.round(val) === val ? val : Number(val.toFixed(maxDecimals)));
    }
    return String(Number(val.toFixed(maxDecimals))).replace('.', ',');
  }
  return String(val);
}

function formatCompactBRL(val, mask = false) {
  if (mask) return '•••';
  const n = safeNum(val, 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(1).replace('.', ',')}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1).replace('.', ',')}k`;
  return `${sign}${abs.toFixed(0)}`;
}

function formatBRL(val, mask = false) {
  if (mask) return 'R$ •••••';
  return safeNum(val, 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatSignedBRL(val, mask = false) {
  if (mask) return 'R$ •••••';
  const n = safeNum(val, 0);
  if (Math.abs(n) <= 0.005) return 'R$ 0,00';
  const abs = Math.abs(n).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
  return n > 0 ? `+${abs}` : `-${abs}`;
}

function formatUSD(val, mask = false) {
  if (mask) return 'US$ ••••';
  return `US$ ${safeNum(val, 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatPct(val, showSign = true) {
  const n = safeNum(val, 0);
  if (Math.abs(n) <= 0.005) return '0,00%';
  const abs = Math.abs(n).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (!showSign) return `${n < 0 ? '-' : ''}${abs}%`;
  return n > 0 ? `+${abs}%` : `-${abs}%`;
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function getMonthKey(dateStr) {
  const d = parseLocalDate(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatDateBR(dateStr) {
  if (!dateStr) return '—';
  return parseLocalDate(dateStr).toLocaleDateString('pt-BR');
}

function formatMonthLabel(monthKey) {
  if (!monthKey) return '';
  const [y, m] = String(monthKey).split('-');
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return y ? `${MONTH_NAMES_PT[idx]}/${String(y).slice(2)}` : MONTH_NAMES_PT[idx];
}

function countBusinessDays(startStr, endStr) {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  if (end <= start) return 0;
  let count = 0;
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  cur.setDate(cur.getDate() + 1);
  let iter = 0;
  while (cur <= end && iter < 20000) {
    const dow = cur.getDay();
    if (dow !== 0 && dow !== 6) {
      const mmdd = `${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      if (!FIXED_BR_HOLIDAYS.has(mmdd)) count += 1;
    }
    cur.setDate(cur.getDate() + 1);
    iter += 1;
  }
  return count;
}

function computeBondMetrics(bond, settings) {
  const principal = Math.max(0, safeNum(bond.valorAplicado, 0));
  const taxa = safeNum(bond.taxa, 0);
  const tipo = String(bond.tipo || 'IPCA+').toUpperCase();
  const today = getTodayISO();
  const startDate = bond.dataAplicacao || today;
  const start = parseLocalDate(startDate);
  const now = parseLocalDate(today);
  const diasCorridos = Math.max(0, Math.floor((now - start) / 86400000));
  const diasUteis = countBusinessDays(startDate, today);

  const ipca = safeNum(settings?.ipca12m, 4.5) / 100;
  const selic = safeNum(settings?.selicAnual, 12.25) / 100;
  const cdi = safeNum(settings?.cdiAnual, 12.15) / 100;

  let taxaEfetivaAnual = 0;
  if (tipo === 'IPCA+') {
    taxaEfetivaAnual = (1 + ipca) * (1 + taxa / 100) - 1;
  } else if (tipo === 'SELIC' || tipo === 'RESERVA' || tipo === 'TESOURO RESERVA') {
    taxaEfetivaAnual = (1 + selic) * (1 + taxa / 100) - 1;
  } else if (tipo === 'CDI' || tipo === 'LCI/LCA') {
    taxaEfetivaAnual = taxa > 20 ? cdi * (taxa / 100) : taxa / 100;
  } else {
    taxaEfetivaAnual = taxa / 100;
  }

  const isReserva = tipo === 'RESERVA' || tipo === 'TESOURO RESERVA' || Boolean(bond.isReserva);
  const fator = Math.pow(1 + Math.max(-0.5, taxaEfetivaAnual), diasUteis / 252);
  const valorBruto = principal * fator;
  const rendimentoBruto = Math.max(0, valorBruto - principal);

  const isentoIR = tipo === 'LCI/LCA' || tipo === 'LCI' || tipo === 'LCA' || Boolean(bond.isentoIR);
  let aliquotaIR = 0;
  if (!isentoIR) {
    if (diasCorridos <= 180) aliquotaIR = 0.225;
    else if (diasCorridos <= 360) aliquotaIR = 0.2;
    else if (diasCorridos <= 720) aliquotaIR = 0.175;
    else aliquotaIR = 0.15;
  }

  const valorIR = rendimentoBruto * aliquotaIR;
  const valorLiquido = valorBruto - valorIR;
  const rendimentoLiquido = valorLiquido - principal;
  const rentabLiquidaPct = principal > 0 ? (rendimentoLiquido / principal) * 100 : 0;

  return {
    isReserva,
    diasCorridos,
    diasUteis,
    taxaEfetivaPct: taxaEfetivaAnual * 100,
    valorBruto,
    rendimentoBruto,
    isentoIR,
    aliquotaIRPct: aliquotaIR * 100,
    valorIR,
    valorLiquido,
    rendimentoLiquido,
    rentabLiquidaPct
  };
}

function parseOptionalRatio(raw) {
  if (raw === '' || raw === null || raw === undefined) return '';
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return '';
    return Number((raw > 1.5 ? raw / 100 : raw).toFixed(6));
  }
  const s = String(raw).trim();
  if (!s || s === '-' || s === '—' || /^n\/?a$/i.test(s)) return '';
  let n = parseLocaleNumber(s, NaN);
  if (!Number.isFinite(n)) return '';
  if (s.includes('%') || n > 1.5) n /= 100;
  return Number(n.toFixed(6));
}

function parseOptionalNumber(raw, options = {}) {
  if (raw === '' || raw === null || raw === undefined) return '';
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : '';
  const s = String(raw).trim();
  if (!s || s === '-' || s === '—' || /^n\/?a$/i.test(s)) return '';
  const n = parseLocaleNumber(s, NaN, options);
  return Number.isFinite(n) ? n : '';
}

function computeGordonValuation(item, settings) {
  const cot = parseLocaleNumber(item.cotacao, 0);
  const lucroProj = parseLocaleNumber(item.lucroProj, 0);
  const papeis = parseLocaleNumber(item.papeis, 0, { integerHint: true });
  const payoutParsed = parseOptionalRatio(item.payout);
  const payout = Math.min(Math.max(payoutParsed !== '' ? payoutParsed : 0, 0), 1.5);
  const roeParsed = parseOptionalRatio(item.roe);
  const hasRoe = roeParsed !== '' && Number.isFinite(Number(roeParsed));
  const roe = hasRoe ? Number(roeParsed) : null;

  const ipca = parseLocaleNumber(settings.ipca12m, 4.5) / 100;
  const globalDyPct = Math.max(parseLocaleNumber(settings.dyExigidoBazin, 6.0), 0.1);
  const useGlobalDy = settings.usarDyGlobalAcoes !== false;
  const itemDyParsed = parseOptionalNumber(item.dyExigido);
  const usandoDyGlobal = useGlobalDy || itemDyParsed === '' || itemDyParsed <= 0;
  const dyExigidoPct = usandoDyGlobal ? globalDyPct : itemDyParsed;
  const dyExigido = Math.max(dyExigidoPct / 100, 0.001);
  const kReal = Math.max(parseLocaleNumber(settings.spreadRealGordon, 6.5) / 100, 0.01);
  const gRealCap = Math.max(parseLocaleNumber(settings.maxGRealGordon, 3.0) / 100, 0);

  const papeisSuspeito =
    (papeis <= 0 && lucroProj > 0) || (papeis === 1 && lucroProj > 1000000);

  const lpa = !papeisSuspeito && papeis > 0 ? lucroProj / papeis : 0;
  const dpa = lpa * payout;
  const dyProj = cot > 0 && dpa > 0 ? dpa / cot : 0;

  const precoTetoBazin = !papeisSuspeito && dpa > 0 ? dpa / dyExigido : 0;
  const margemBazin = cot > 0 && precoTetoBazin > 0 ? (precoTetoBazin - cot) / cot : 0;

  let crescNominal = null;
  let rendNominal = null;
  let rendReal = null;
  let crescRealBruto = null;
  let gRealTravado = null;
  let gordonIpcaSheet = null;
  let precoGordonReal = null;
  let margemGordon = null;
  let gordonValido = false;

  if (!papeisSuspeito && hasRoe && roe !== null) {
    crescNominal = Math.max(0, roe * Math.max(0, 1 - payout));
    rendNominal = crescNominal + dyProj;
    rendReal = (1 + rendNominal) / (1 + ipca) - 1;
    crescRealBruto = (1 + crescNominal) / (1 + ipca) - 1;
    gRealTravado = Math.min(Math.max(crescRealBruto, 0), gRealCap);

    gordonIpcaSheet = (1 + dyProj) * (1 + crescRealBruto) - 1;

    const spreadLiquido = kReal - gRealTravado;
    gordonValido = dpa > 0 && spreadLiquido > 0.005;
    if (gordonValido) {
      precoGordonReal = (dpa * (1 + gRealTravado)) / spreadLiquido;
      margemGordon = cot > 0 ? (precoGordonReal - cot) / cot : null;
    }
  }

  const tetoConservador =
    precoGordonReal && precoTetoBazin > 0
      ? Math.min(precoTetoBazin, precoGordonReal)
      : precoTetoBazin;
  const margemConservadora =
    cot > 0 && tetoConservador > 0 ? (tetoConservador - cot) / cot : 0;

  const gordonMinParsed = parseOptionalNumber(settings.gordonMinAcoes);
  const gordonMinPct = gordonMinParsed !== '' ? gordonMinParsed : kReal * 100;
  const passaFiltroGordon =
    !papeisSuspeito && hasRoe && gordonIpcaSheet !== null
      ? gordonIpcaSheet * 100 >= gordonMinPct
      : false;

  let verdict = 'NEUTRO';
  if (papeisSuspeito) {
    verdict = 'CONFERIR PAPÉIS';
  } else if (precoTetoBazin <= 0) {
    verdict = 'SEM TETO';
  } else if (margemBazin >= 0.2 && (!hasRoe || passaFiltroGordon)) {
    verdict = 'FORTE COMPRA';
  } else if (margemBazin >= 0) {
    verdict = 'COMPRA';
  } else if (margemBazin < -0.1) {
    verdict = 'ACIMA DO TETO';
  }

  return {
    papeisSuspeito,
    usandoDyGlobal,
    hasRoe,
    lpa,
    dpa,
    dyProjPct: dyProj * 100,
    dyExigidoUsadoPct: dyExigidoPct,
    precoTetoBazin,
    margemBazinPct: margemBazin * 100,
    crescNominalPct: crescNominal !== null ? crescNominal * 100 : null,
    rendNominalPct: rendNominal !== null ? rendNominal * 100 : null,
    rendRealPct: rendReal !== null ? rendReal * 100 : null,
    crescRealBrutoPct: crescRealBruto !== null ? crescRealBruto * 100 : null,
    gRealTravadoPct: gRealTravado !== null ? gRealTravado * 100 : null,
    gordonIpcaSheetPct: gordonIpcaSheet !== null ? gordonIpcaSheet * 100 : null,
    passaFiltroGordon,
    precoGordonReal,
    margemGordonPct: margemGordon !== null ? margemGordon * 100 : null,
    tetoConservador,
    margemConservadoraPct: margemConservadora * 100,
    retornoRealEsperadoPct: rendReal !== null ? rendReal * 100 : null,
    gordonValido,
    verdict
  };
}

function computeFiiValuation(item, settings) {
  const cot = parseLocaleNumber(item.cotacao, 0);
  const divMensal = parseLocaleNumber(item.divMensalProj, 0);
  const divAnual = divMensal * 12;
  const globalDyAlvoPct = Math.max(parseLocaleNumber(settings.dyAlvoFii, 9.5), 0.1);
  const useGlobalDy = settings.usarDyGlobalFiis !== false;
  const customDyParsed = parseOptionalNumber(item.dyAlvo);
  const hasCustomDyAlvo = !useGlobalDy && customDyParsed !== '' && customDyParsed > 0;
  const dyAlvoPct = hasCustomDyAlvo ? customDyParsed : globalDyAlvoPct;
  const pvpParsed = parseOptionalNumber(item.pvp);
  const hasPvp = pvpParsed !== '';
  const pvpVal = hasPvp ? pvpParsed : null;
  const dyProjPct = cot > 0 ? (divAnual / cot) * 100 : 0;
  const precoTeto = dyAlvoPct > 0 && divAnual > 0 ? divAnual / (dyAlvoPct / 100) : 0;
  const margemPct = cot > 0 && precoTeto > 0 ? ((precoTeto - cot) / cot) * 100 : 0;
  const elegivel = cot > 0 && precoTeto > 0 && cot <= precoTeto;
  return {
    divAnual,
    hasCustomDyAlvo,
    dyAlvoPct,
    dyProjPct,
    hasPvp,
    pvpVal,
    precoTeto,
    margemPct,
    elegivel,
    verdict: elegivel ? 'COMPRA' : 'ACIMA DO TETO'
  };
}

/**
 * Resolve dados vivos cruzados (Single Source of Truth entre Dashboard e Valuation).
 * Toda vez que um ticker existe em Valuation Ações, Valuation FIIs ou Config ETFs,
 * o Dashboard herda automaticamente cotação atual, DY projetado, preço-teto e setor.
 */
function enrichAssetsWithLiveValuation(assetList, valStockList, valFiiList, etfsConfigList, curSettings) {
  const rate = safeNum(curSettings?.usdBrl, 5.75);
  const stockMap = new Map();
  (valStockList || []).forEach((item) => {
    const tk = String(item.ticker || '').trim().toUpperCase();
    if (!tk) return;
    stockMap.set(tk, { ...item, calc: item.calc || computeGordonValuation(item, curSettings) });
  });

  const fiiMap = new Map();
  (valFiiList || []).forEach((item) => {
    const tk = String(item.ticker || '').trim().toUpperCase();
    if (!tk) return;
    fiiMap.set(tk, { ...item, calc: item.calc || computeFiiValuation(item, curSettings) });
  });

  const etfMap = new Map();
  (etfsConfigList || []).forEach((item) => {
    const tk = String(item.ticker || '').trim().toUpperCase();
    if (!tk) return;
    etfMap.set(tk, item);
  });

  return (assetList || []).map((a) => {
    const tk = String(a.ticker || '').trim().toUpperCase();
    const qtd = safeNum(a.qtd, 0);
    const pm = safeNum(a.pm, 0);
    const rawAtual = safeNum(a.atual, pm);
    const rawDy = safeNum(a.dy, 0);
    const rawTeto = safeNum(a.teto, 0);
    const rawSetor = String(a.setor || '').trim();
    const moeda = a.moeda || (USD_CLASSES.has(a.classe) ? 'USD' : 'BRL');

    const valStock = stockMap.get(tk);
    const valFii = fiiMap.get(tk);
    const etfCfg = etfMap.get(tk);

    let atual = rawAtual;
    let dy = rawDy;
    let teto = rawTeto;
    let setor = rawSetor;
    let linkedSource = null;
    let isLivePrice = false;
    let targetValTab = null;

    if ((a.classe === 'FII' && valFii) || (!valStock && valFii)) {
      if (safeNum(valFii.cotacao, 0) > 0) {
        atual = safeNum(valFii.cotacao, 0);
        isLivePrice = true;
      }
      if (safeNum(valFii.calc?.dyProjPct, 0) > 0) {
        dy = safeNum(valFii.calc.dyProjPct, 0);
      }
      if (safeNum(valFii.calc?.precoTeto, 0) > 0) {
        teto = safeNum(valFii.calc.precoTeto, 0);
      }
      if (valFii.segmento && valFii.segmento !== 'FII') {
        setor = valFii.segmento;
      } else if (!setor && valFii.segmento) {
        setor = valFii.segmento;
      }
      linkedSource = 'Valuation FIIs';
      targetValTab = 'fiis';
    } else if (((a.classe === 'AÇÃO' || a.classe === 'BDR') && valStock) || (valStock && !valFii)) {
      if (safeNum(valStock.cotacao, 0) > 0) {
        atual = safeNum(valStock.cotacao, 0);
        isLivePrice = true;
      }
      if (safeNum(valStock.calc?.dyProjPct, 0) > 0) {
        dy = safeNum(valStock.calc.dyProjPct, 0);
      }
      if (safeNum(valStock.calc?.precoTetoBazin, 0) > 0) {
        teto = safeNum(valStock.calc.precoTetoBazin, 0);
      }
      if (valStock.setor && valStock.setor !== 'Geral') {
        setor = valStock.setor;
      } else if (!setor && valStock.setor) {
        setor = valStock.setor;
      }
      linkedSource = 'Valuation Ações';
      targetValTab = 'acoes';
    } else if (etfCfg && moeda === 'USD' && safeNum(etfCfg.cotacaoUsd, 0) > 0) {
      atual = safeNum(etfCfg.cotacaoUsd, 0);
      isLivePrice = true;
      if (safeNum(etfCfg.dy, 0) > 0) dy = safeNum(etfCfg.dy, 0);
      if (!setor) setor = 'ETF Internacional';
      linkedSource = 'Config ETFs';
      targetValTab = 'etfs';
    }

    const mult = moeda === 'USD' ? rate : 1;
    const custoBRL = qtd * pm * mult;
    const valorBRL = qtd * atual * mult;
    const lucroBRL = valorBRL - custoBRL;
    const rentabPct = custoBRL > 0 ? (lucroBRL / custoBRL) * 100 : 0;
    const rendaAnualBRL = valorBRL * (dy / 100);
    let statusTeto = 'NEUTRO';
    if (teto > 0 && atual > 0) {
      statusTeto = atual <= teto ? 'COMPRA' : 'ACIMA';
    }
    const precoIgualPm = !isLivePrice && Math.abs(atual - pm) <= 0.0001 && pm > 0;

    return {
      ...a,
      ticker: tk,
      qtd,
      pm,
      atual,
      dy,
      teto,
      moeda,
      setor,
      linkedSource,
      isLivePrice,
      precoIgualPm,
      targetValTab,
      custoBRL,
      valorBRL,
      lucroBRL,
      rentabPct,
      rendaAnualBRL,
      statusTeto
    };
  });
}

/**
 * Recalcula quantidade e preço médio de uma posição (ticker + corretora)
 * reproduzindo cronologicamente todas as ordens daquela chave.
 */
function recomputePositionForKey(key, txList, existingAsset, defaultBroker = DEFAULT_BROKER) {
  const matching = (txList || [])
    .map((tx, idx) => ({ tx, idx }))
    .filter(({ tx }) => makePositionKey(tx.ticker, tx.corretora) === key);

  if (matching.length === 0) {
    return null;
  }

  matching.sort((a, b) => {
    const dc = String(a.tx.data || '').localeCompare(String(b.tx.data || ''));
    if (dc !== 0) return dc;
    if (a.tx.tipo !== b.tx.tipo) return a.tx.tipo === 'COMPRA' ? -1 : 1;
    return a.idx - b.idx;
  });

  let qtd = 0;
  let totalCost = 0;
  let lastPrice = 0;
  const sampleTx = matching[matching.length - 1].tx;
  let classe = existingAsset?.classe || sampleTx.classe || 'AÇÃO';
  const ticker = String(sampleTx.ticker || existingAsset?.ticker || '').trim().toUpperCase();
  const corretora = String(sampleTx.corretora || existingAsset?.corretora || defaultBroker).trim() || defaultBroker;

  for (const { tx } of matching) {
    const q = Math.max(0, safeNum(tx.qtd, 0));
    const p = Math.max(0, safeNum(tx.preco, 0));
    const fees = Math.max(0, safeNum(tx.taxas, 0));
    if (q <= 0) continue;
    lastPrice = p;
    if (tx.classe) classe = tx.classe;
    if (tx.tipo === 'COMPRA') {
      totalCost += q * p + fees;
      qtd += q;
    } else if (tx.tipo === 'VENDA') {
      if (qtd > 0) {
        const avg = totalCost / qtd;
        const sold = Math.min(q, qtd);
        totalCost = Math.max(0, totalCost - avg * sold);
        qtd = Math.max(0, qtd - sold);
      }
    }
  }

  if (qtd <= 0.00001) {
    return null;
  }

  const pm = totalCost / qtd;
  const moeda = existingAsset?.moeda || (USD_CLASSES.has(classe) ? 'USD' : 'BRL');
  const atualFallback =
    existingAsset && safeNum(existingAsset.atual, 0) > 0
      ? safeNum(existingAsset.atual, 0)
      : lastPrice || pm;

  return {
    ...(existingAsset || {}),
    id: existingAsset?.id || generateId('ast'),
    ticker,
    classe,
    corretora,
    qtd: Number(qtd.toFixed(6)),
    pm: Number(pm.toFixed(4)),
    atual: atualFallback,
    dy: safeNum(existingAsset?.dy, 0),
    teto: safeNum(existingAsset?.teto, 0),
    moeda,
    setor: existingAsset?.setor || ''
  };
}

function extractGoogleSheetId(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return m ? m[1] : s;
}

function detectDelimiter(text) {
  const firstLine = String(text || '')
    .split(/\r?\n/)
    .find((l) => l.trim().length > 0) || '';
  let inQuotes = false;
  let tabs = 0;
  let semis = 0;
  let commas = 0;
  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === '\t') tabs += 1;
      else if (ch === ';') semis += 1;
      else if (ch === ',') commas += 1;
    }
  }
  if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
  if (semis >= commas && semis > 0) return ';';
  return ',';
}

function parseDelimitedMatrix(text, forcedSep = null) {
  const src = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!src.trim()) return [];
  const sep = forcedSep || detectDelimiter(src);
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    const next = src[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === sep) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

function extractCellText(cell) {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'string' || typeof cell === 'number') return String(cell).trim();
  if (cell.f !== undefined && cell.f !== null && cell.f !== '') return String(cell.f).trim();
  if (cell.v !== undefined && cell.v !== null) return String(cell.v).trim();
  return String(cell.raw || '').trim();
}

function extractCellNumber(cell, fallback = 0, options = {}) {
  if (cell === null || cell === undefined) return fallback;
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : fallback;
  if (typeof cell === 'string') return parseLocaleNumber(cell, fallback, options);
  if (typeof cell.v === 'number' && Number.isFinite(cell.v)) return cell.v;
  const str = cell.f || cell.raw || (cell.v !== null && cell.v !== undefined ? String(cell.v) : '');
  return parseLocaleNumber(str, fallback, options);
}

function extractCellRatio(cell) {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'number' || typeof cell === 'string') return parseOptionalRatio(cell);
  if (typeof cell.v === 'number' && Number.isFinite(cell.v)) {
    const fmt = String(cell.f || '');
    if (fmt.includes('%')) return Number(cell.v.toFixed(6));
    return cell.v > 1.5 ? Number((cell.v / 100).toFixed(6)) : Number(cell.v.toFixed(6));
  }
  const str = cell.f || cell.raw || (cell.v !== null && cell.v !== undefined ? String(cell.v) : '');
  return parseOptionalRatio(str);
}

function extractCellPercentPoints(cell) {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'object' && typeof cell.v === 'number' && Number.isFinite(cell.v)) {
    const fmt = String(cell.f || '');
    if (fmt.includes('%')) return Number((cell.v * 100).toFixed(2));
    if (cell.v > 0 && cell.v < 1) return Number((cell.v * 100).toFixed(2));
    return Number(cell.v.toFixed(2));
  }
  const str = extractCellText(cell);
  const n = parseOptionalNumber(str);
  if (n === '') return '';
  if (str.includes('%')) return Number(n.toFixed(2));
  return n > 0 && n < 1 ? Number((n * 100).toFixed(2)) : Number(n.toFixed(2));
}

function extractCellOptionalNumber(cell, options = {}) {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'object' && typeof cell.v === 'number' && Number.isFinite(cell.v)) return cell.v;
  return parseOptionalNumber(extractCellText(cell), options);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  if (typeof fetch !== 'function') {
    throw new Error('fetch indisponível neste ambiente');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function queryGoogleSheetGviz(sheetIdOrUrl, sheetName, tqQuery = '') {
  const sheetId = extractGoogleSheetId(sheetIdOrUrl);
  if (!sheetId) throw new Error('ID da planilha vazio');
  const encTab = encodeURIComponent(String(sheetName || '').trim());
  const encTq = tqQuery ? `&tq=${encodeURIComponent(tqQuery)}` : '';

  const parsePayload = (payload) => {
    if (!payload || payload.status === 'error') {
      const msg =
        payload?.errors?.[0]?.detailed_message ||
        payload?.errors?.[0]?.message ||
        'Aba não encontrada ou planilha sem acesso público';
      throw new Error(msg);
    }
    const table = payload.table || {};
    const headers = (table.cols || []).map((c) => String(c?.label || '').trim());
    const colIds = (table.cols || []).map((c) => String(c?.id || '').trim().toUpperCase());
    const rows = (table.rows || []).map((r) =>
      (r?.c || []).map((cell) => {
        if (!cell) return { v: null, f: '', raw: '' };
        const hasV = cell.v !== undefined && cell.v !== null;
        const f = cell.f !== undefined && cell.f !== null ? String(cell.f).trim() : '';
        const raw = typeof cell.v === 'number' ? String(cell.v) : f || (hasV ? String(cell.v).trim() : '');
        return { v: hasV ? cell.v : null, f, raw };
      })
    );
    return { headers, colIds, rows };
  };

  try {
    const jsonUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encTab}${encTq}`;
    const res = await fetchWithTimeout(jsonUrl, { cache: 'no-store' }, 10000);
    if (res.ok) {
      const txt = await res.text();
      if (/^\s*<!doctype|^\s*<html/i.test(txt)) {
        throw new Error('PLANILHA_PRIVADA');
      }
      const match = txt.match(/google\.visualization\.Query\.setResponse\(([\s\S]+)\);?\s*$/);
      if (match) return parsePayload(JSON.parse(match[1]));
    }
  } catch (err) {
    if (err?.message === 'PLANILHA_PRIVADA') throw err;
  }

  if (typeof document !== 'undefined') {
    return await new Promise((resolve, reject) => {
      const cbName = `__gvizCb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const script = document.createElement('script');
      let finished = false;

      const cleanup = () => {
        if (script.parentNode) script.parentNode.removeChild(script);
        try {
          delete window[cbName];
        } catch (err) {
          window[cbName] = undefined;
        }
      };

      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        cleanup();
        reject(new Error('Tempo limite ao ler planilha do Google'));
      }, 10000);

      window[cbName] = (payload) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        cleanup();
        try {
          resolve(parsePayload(payload));
        } catch (e) {
          reject(e);
        }
      };

      script.onerror = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        cleanup();
        reject(new Error('Não foi possível acessar a planilha (verifique compartilhamento público e nome da aba)'));
      };

      script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json;responseHandler=${cbName}&sheet=${encTab}${encTq}`;
      document.head.appendChild(script);
    });
  }

  throw new Error('Ambiente sem suporte a leitura de planilhas');
}

async function fetchTargetedTickersFromSheet(sheetId, tabName, rawTickers, selectCols = '*') {
  const cleanTickers = Array.from(
    new Set(
      (rawTickers || [])
        .map((t) => String(t || '').trim().toUpperCase())
        .filter((t) => /^[A-Z0-9.]{1,12}$/.test(t))
    )
  );
  if (cleanTickers.length === 0) {
    return { headers: [], colIds: [], rows: [] };
  }

  const batches = [];
  for (let i = 0; i < cleanTickers.length; i += 18) {
    batches.push(cleanTickers.slice(i, i + 18));
  }

  let headers = [];
  let colIds = [];
  const rows = [];
  let needFallbackScan = false;

  for (const batch of batches) {
    const whereClause = batch.map((t) => `upper(A) starts with '${t}'`).join(' or ');
    try {
      const res = await queryGoogleSheetGviz(
        sheetId,
        tabName,
        `select ${selectCols} where ${whereClause}`
      );
      if (headers.length === 0 && res.headers.length > 0) headers = res.headers;
      if (colIds.length === 0 && res.colIds.length > 0) colIds = res.colIds;
      if (res.rows.length === 0) {
        needFallbackScan = true;
      } else {
        rows.push(...res.rows);
      }
    } catch (err) {
      if (err?.message === 'PLANILHA_PRIVADA') throw err;
      needFallbackScan = true;
    }
  }

  if (needFallbackScan && rows.length < cleanTickers.length) {
    const full = await queryGoogleSheetGviz(sheetId, tabName, `select ${selectCols}`);
    const targetSet = new Set(cleanTickers);
    const matched = full.rows.filter((r) => {
      const firstToken = extractCellText(r[0]).toUpperCase().split(/[\s\-–]/)[0];
      return targetSet.has(firstToken);
    });
    return {
      headers: full.headers.length > 0 ? full.headers : headers,
      colIds: full.colIds.length > 0 ? full.colIds : colIds,
      rows: matched
    };
  }

  return { headers, colIds, rows };
}

function resolveColIndex(colIds, letter, fallbackIdx) {
  if (Array.isArray(colIds) && colIds.length > 0) {
    const idx = colIds.findIndex((id) => String(id).toUpperCase() === letter.toUpperCase());
    if (idx >= 0) return idx;
  }
  return fallbackIdx;
}

function parseSheetAcoes2026(result, targetTickers = null) {
  const { headers = [], colIds = [], rows = [] } = result || {};
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const targetSet = Array.isArray(targetTickers)
    ? new Set(targetTickers.map((t) => String(t || '').trim().toUpperCase()))
    : null;

  let headerRow = headers.map((h) => String(h || '').toLowerCase());
  let startRow = 0;
  if (!headerRow.some((h) => /ticker|ativo|c[oó]digo|a[cç][aã]o/i.test(h))) {
    const innerIdx = rows.findIndex((r) =>
      r.some((c) => /^(ticker|ativo|c[oó]digo|a[cç][aã]o)$/i.test(extractCellText(c)))
    );
    if (innerIdx >= 0) {
      headerRow = rows[innerIdx].map((c) => extractCellText(c).toLowerCase());
      startRow = innerIdx + 1;
    }
  }

  const colA = resolveColIndex(colIds, 'A', 0);
  const colB = resolveColIndex(colIds, 'B', 1);
  const colC = resolveColIndex(colIds, 'C', 2);
  const colD = resolveColIndex(colIds, 'D', 3);
  const colF = resolveColIndex(colIds, 'F', 5);

  const roeCol = headerRow.findIndex((h) => /\broe\b/i.test(h));
  const setorCol = headerRow.findIndex((h) => /setor|segment/i.test(h));
  const dyExigCol = headerRow.findIndex((h) => /dy.*(exig|alvo|min)|yield.*(exig|alvo)/i.test(h));
  const sharesHeaderCol = headerRow.findIndex((h) =>
    /pap[eé]is|n[º°o\.]?\s*(de\s*)?(a[cç][oõ]es|pap[eé]is)|qtd.*a[cç][oõ]es|shares/i.test(h)
  );

  const seen = new Set();
  const out = [];
  for (let i = startRow; i < rows.length; i += 1) {
    const r = rows[i] || [];
    const rawTickerCell = extractCellText(r[colA]).toUpperCase();
    const rawTicker = rawTickerCell.split(/[\s\-–]/)[0];
    if (!rawTicker || rawTicker.length > 10) continue;
    if (/^(TICKER|ATIVO|TOTAL|M[EÉ]DIA|RESUMO|A[CÇ][AÃ]O|C[OÓ]DIGO)$/i.test(rawTicker)) continue;
    if (!/^[A-Z0-9]{4,8}$/.test(rawTicker)) continue;
    if (targetSet && !targetSet.has(rawTicker)) continue;
    if (seen.has(rawTicker)) continue;

    const cotacao = extractCellNumber(r[colB], 0);
    const lucroProj = extractCellNumber(r[colC], 0);
    let papeis = extractCellNumber(r[colD], 0, { integerHint: true });
    if (papeis <= 0 && sharesHeaderCol >= 0 && sharesHeaderCol !== colD) {
      papeis = extractCellNumber(r[sharesHeaderCol], 0, { integerHint: true });
    }
    const papeisRaw = extractCellText(r[colD]);
    const payout = extractCellRatio(r[colF]);
    const roe = roeCol >= 0 ? extractCellRatio(r[roeCol]) : '';
    const setor = setorCol >= 0 ? extractCellText(r[setorCol]) : '';
    const dyExigido = dyExigCol >= 0 ? extractCellPercentPoints(r[dyExigCol]) : '';

    if (cotacao <= 0 && lucroProj <= 0) continue;
    seen.add(rawTicker);
    out.push({
      ticker: rawTicker,
      cotacao,
      lucroProj,
      papeis,
      papeisRaw,
      payout: payout !== '' ? payout : 0.5,
      roe,
      setor,
      dyExigido
    });
  }
  return out;
}

function parseSheetFiisAportes(result, targetTickers = null) {
  const { headers = [], colIds = [], rows = [] } = result || {};
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const targetSet = Array.isArray(targetTickers)
    ? new Set(targetTickers.map((t) => String(t || '').trim().toUpperCase()))
    : null;

  let headerRow = headers.map((h) => String(h || '').toLowerCase());
  let startRow = 0;
  if (!headerRow.some((h) => /ticker|fii|fundo|ativo|c[oó]digo/i.test(h))) {
    const innerIdx = rows.findIndex((r) =>
      r.some((c) => /^(ticker|fii|fundo|ativo|c[oó]digo)$/i.test(extractCellText(c)))
    );
    if (innerIdx >= 0) {
      headerRow = rows[innerIdx].map((c) => extractCellText(c).toLowerCase());
      startRow = innerIdx + 1;
    }
  }

  const colA = resolveColIndex(colIds, 'A', 0);
  const colD = resolveColIndex(colIds, 'D', 3);
  const cotHeaderCol = headerRow.findIndex((h) => /cota[cç][aã]o|pre[cç]o|atual/i.test(h));
  const divCol = headerRow.findIndex((h) =>
    /[uú]lt.*(div|rend)|div.*(mens|m[eê]s|pago|proj|atual)|rendiment|provent|dpa/i.test(h)
  );
  const dyAlvoCol = headerRow.findIndex((h) => /dy.*(alvo|min|exig)|yield.*(alvo|min)/i.test(h));
  const pvpCol = headerRow.findIndex((h) => /p\s*\/\s*vp|pvp/i.test(h));
  const segCol = headerRow.findIndex((h) => /segment|setor|tipo|classe/i.test(h));

  const seen = new Set();
  const out = [];
  for (let i = startRow; i < rows.length; i += 1) {
    const r = rows[i] || [];
    const rawCell = extractCellText(r[colA]).toUpperCase();
    const tickerMatch = rawCell.match(/^([A-Z]{4}\d{1,2}[A-Z]?)/);
    const rawTicker = tickerMatch ? tickerMatch[1] : rawCell.split(/[\s\-–]/)[0];
    if (!rawTicker || rawTicker.length > 12) continue;
    if (/^(TICKER|FII|FUNDO|ATIVO|TOTAL|M[EÉ]DIA|RESUMO|C[OÓ]DIGO|SUBTOTAL)$/i.test(rawTicker)) continue;
    if (!/^[A-Z]{4}\d{1,2}[A-Z]?$/.test(rawTicker)) continue;
    if (targetSet && !targetSet.has(rawTicker)) continue;
    if (seen.has(rawTicker)) continue;

    let cotacao = extractCellNumber(r[colD], 0);
    if (cotacao <= 0 && cotHeaderCol >= 0) {
      cotacao = extractCellNumber(r[cotHeaderCol], 0);
    }

    let divMensalProj = divCol >= 0 ? extractCellNumber(r[divCol], 0) : 0;
    if (divCol < 0 && cotacao > 0) {
      for (const idx of [4, 2, 5, 6, 1]) {
        const cand = extractCellNumber(r[idx], 0);
        if (cand > 0 && cand <= cotacao * 0.05) {
          divMensalProj = cand;
          break;
        }
      }
    }

    const dyAlvo = dyAlvoCol >= 0 ? extractCellPercentPoints(r[dyAlvoCol]) : '';
    const pvp = pvpCol >= 0 ? extractCellOptionalNumber(r[pvpCol]) : '';
    const segmento = segCol >= 0 ? extractCellText(r[segCol]) : '';

    if (cotacao <= 0) continue;
    seen.add(rawTicker);
    out.push({
      ticker: rawTicker,
      cotacao,
      divMensalProj,
      dyAlvo,
      pvp,
      segmento
    });
  }
  return out;
}

function parseSheetEtfs(result, targetTickers = null) {
  const { headers = [], colIds = [], rows = [] } = result || {};
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const targetSet = Array.isArray(targetTickers)
    ? new Set(targetTickers.map((t) => String(t || '').trim().toUpperCase()))
    : null;

  let headerRow = headers.map((h) => String(h || '').toLowerCase());
  let startRow = 0;
  if (!headerRow.some((h) => /ticker|etf|ativo|c[oó]digo/i.test(h))) {
    const innerIdx = rows.findIndex((r) =>
      r.some((c) => /^(ticker|etf|ativo|c[oó]digo)$/i.test(extractCellText(c)))
    );
    if (innerIdx >= 0) {
      headerRow = rows[innerIdx].map((c) => extractCellText(c).toLowerCase());
      startRow = innerIdx + 1;
    }
  }

  const colA = resolveColIndex(colIds, 'A', 0);
  const colB = resolveColIndex(colIds, 'B', 1);
  const priceHeaderCol = headerRow.findIndex((h) => /pre[cç]o|cota[cç][aã]o|usd|price|valor/i.test(h));
  const dyCol = headerRow.findIndex((h) => /\bdy\b|yield/i.test(h));

  const seen = new Set();
  const out = [];
  for (let i = startRow; i < rows.length; i += 1) {
    const r = rows[i] || [];
    const rawTicker = extractCellText(r[colA]).toUpperCase().split(/[\s\-–]/)[0];
    if (!rawTicker || rawTicker.length > 10) continue;
    if (/^(TICKER|ETF|ATIVO|TOTAL|M[EÉ]DIA|RESUMO|C[OÓ]DIGO)$/i.test(rawTicker)) continue;
    if (!/^[A-Z0-9.]{1,10}$/.test(rawTicker)) continue;
    if (targetSet && !targetSet.has(rawTicker)) continue;
    if (seen.has(rawTicker)) continue;

    let cotacaoUsd = extractCellNumber(r[colB], 0);
    if (cotacaoUsd <= 0 && priceHeaderCol >= 0) {
      cotacaoUsd = extractCellNumber(r[priceHeaderCol], 0);
    }
    if (cotacaoUsd <= 0) continue;
    const dy = dyCol >= 0 ? extractCellPercentPoints(r[dyCol]) : '';

    seen.add(rawTicker);
    out.push({
      ticker: rawTicker,
      cotacaoUsd,
      dy: dy !== '' ? dy : 0
    });
  }
  return out;
}

function parseCsvValuationStocks(text) {
  const matrix = parseDelimitedMatrix(text);
  const parsed = [];
  for (const cols of matrix) {
    if (cols.length < 6) continue;
    const ticker = String(cols[0] || '').trim().toUpperCase();
    if (!ticker || /^(ticker|ativo|c[oó]digo|a[cç][aã]o)$/i.test(ticker)) continue;
    const setor = cols[1] || 'Geral';
    const cotacao = parseLocaleNumber(cols[2], 0);
    const lucroProj = parseLocaleNumber(cols[3], 0);
    const papeis = parseLocaleNumber(cols[4], 0, { integerHint: true });
    const payout = parseOptionalRatio(cols[5]);
    const roe = cols[6] !== undefined ? parseOptionalRatio(cols[6]) : '';
    const dyExigidoRaw = cols[7] !== undefined ? parseOptionalNumber(cols[7]) : '';
    if (papeis <= 0 && cotacao <= 0) continue;
    parsed.push({
      id: generateId('val'),
      ticker,
      setor,
      cotacao,
      lucroProj,
      papeis,
      payout: payout !== '' ? payout : 0.5,
      roe,
      dyExigido: dyExigidoRaw !== '' && dyExigidoRaw > 0 ? dyExigidoRaw : ''
    });
  }
  return parsed;
}

function parseCsvValuationFiis(text) {
  const matrix = parseDelimitedMatrix(text);
  const parsed = [];
  for (const cols of matrix) {
    if (cols.length < 4) continue;
    const ticker = String(cols[0] || '').trim().toUpperCase();
    if (!ticker || /^(ticker|fii|fundo|c[oó]digo)$/i.test(ticker)) continue;
    const segmento = cols[1] || 'Tijolo';
    const cotacao = parseLocaleNumber(cols[2], 0);
    const divMensalProj = parseLocaleNumber(cols[3], 0);
    let dyAlvo = cols[4] !== undefined ? parseOptionalNumber(cols[4]) : '';
    if (dyAlvo !== '' && dyAlvo > 0 && dyAlvo < 1) dyAlvo = Number((dyAlvo * 100).toFixed(2));
    const pvp = cols[5] !== undefined ? parseOptionalNumber(cols[5]) : '';
    parsed.push({
      id: generateId('fii'),
      ticker,
      segmento,
      cotacao,
      divMensalProj,
      dyAlvo,
      pvp
    });
  }
  return parsed;
}

function normalizeSettings(raw) {
  if (!raw || typeof raw !== 'object') return INITIAL_SETTINGS;
  const etfsRaw =
    Array.isArray(raw.etfsIntConfig) && raw.etfsIntConfig.length > 0
      ? raw.etfsIntConfig
      : DEFAULT_ETFS_INT;
  const criterio =
    raw.criterioRankingAcoes === 'bazin_mod_gordon' || !raw.criterioRankingAcoes
      ? 'bazin_proj'
      : raw.criterioRankingAcoes;
  const rateioFiis =
    raw.rateioFiisModo === 'todos' || raw.rateioFiisModo === 'elegiveis' || !raw.rateioFiisModo
      ? 'igual'
      : raw.rateioFiisModo;
  return {
    ...INITIAL_SETTINGS,
    ...raw,
    defaultBroker: String(raw.defaultBroker || DEFAULT_BROKER).trim() || DEFAULT_BROKER,
    criterioRankingAcoes: criterio,
    rateioFiisModo: rateioFiis,
    usarDyGlobalAcoes: raw.usarDyGlobalAcoes !== false,
    usarDyGlobalFiis: raw.usarDyGlobalFiis !== false,
    autoSyncSheets: raw.autoSyncSheets !== false,
    sheet1Id: raw.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
    sheet1FiisTab: raw.sheet1FiisTab || DEFAULT_SHEET_CONFIG.sheet1FiisTab,
    sheet1EtfsTab: raw.sheet1EtfsTab || DEFAULT_SHEET_CONFIG.sheet1EtfsTab,
    sheet2Id: raw.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
    sheet2AcoesTab: raw.sheet2AcoesTab || DEFAULT_SHEET_CONFIG.sheet2AcoesTab,
    etfsIntConfig: etfsRaw,
    targets: { ...DEFAULT_TARGETS, ...(raw.targets || {}) }
  };
}

function getUserStorageKey(uid, bucket) {
  return `${STORAGE_PREFIX}_${uid}_${bucket}`;
}

function safeReadStorage(uid, bucket, fallback) {
  if (!uid || typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(getUserStorageKey(uid, bucket));
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function safeWriteStorage(uid, bucket, value) {
  if (!uid || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getUserStorageKey(uid, bucket), JSON.stringify(value));
  } catch (err) {
    console.warn(`Erro ao salvar cache local (${bucket}):`, err);
  }
}

function wipeAllLocalPortfolioStorage(uid) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const buckets = ['settings', 'assets', 'transactions', 'dividends', 'snapshots', 'bonds', 'valuation', 'fiis_valuation', 'sheet_catalog'];
    if (uid) {
      buckets.forEach((b) => window.localStorage.removeItem(getUserStorageKey(uid, b)));
    }
    LEGACY_KEYS.forEach((k) => window.localStorage.removeItem(k));
    const toRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) toRemove.push(k);
    }
    toRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch (err) {
    console.warn('Erro ao limpar localStorage:', err);
  }
}

function parseCsvAssets(text, defaultBroker = DEFAULT_BROKER) {
  const matrix = parseDelimitedMatrix(text);
  const parsed = [];
  for (const cols of matrix) {
    if (cols.length < 4) continue;
    const ticker = String(cols[0] || '').trim().toUpperCase();
    if (!ticker || /^(ticker|ativo|c[oó]digo)$/i.test(ticker)) continue;
    const inferred = inferAssetInfoFromTicker(ticker);
    const rawClasse = (cols[1] || inferred?.classe || 'AÇÃO').toUpperCase();
    const classe = ASSET_CLASSES.includes(rawClasse) ? rawClasse : (inferred?.classe || 'AÇÃO');
    const corretora = cols[2] || defaultBroker;
    const qtd = parseLocaleNumber(cols[3], 0);
    const pm = parseLocaleNumber(cols[4], 0);
    const atual = parseLocaleNumber(cols[5], pm);
    const dy = parseLocaleNumber(cols[6], 0);
    const teto = parseLocaleNumber(cols[7], 0);
    const rawMoeda = (cols[8] || '').toUpperCase();
    const moeda = rawMoeda === 'USD' || (!rawMoeda && (inferred?.moeda === 'USD' || USD_CLASSES.has(classe))) ? 'USD' : 'BRL';
    const setor = cols[9] || '';

    if (qtd >= 0) {
      parsed.push({
        id: generateId('ast'),
        ticker,
        classe,
        corretora,
        qtd,
        pm,
        atual,
        dy,
        teto,
        moeda,
        setor
      });
    }
  }
  return parsed;
}

function allocateEqualWithLeftover(items, budget, mode = 'igual') {
  const safeBudget = Math.max(0, safeNum(budget, 0));
  const validItems = (items || []).filter((item) => parseLocaleNumber(item.cotacao, 0) > 0);

  if (validItems.length === 0 || safeBudget <= 0) {
    return {
      allocations: validItems.map((item) => ({
        ...item,
        alocado: 0,
        cotasBase: 0,
        cotasExtras: 0,
        cotas: 0,
        gasto: 0
      })),
      gastoTotal: 0,
      sobra: safeBudget
    };
  }

  const totalWeight = validItems.reduce(
    (sum, item) => sum + Math.max(0.5, safeNum(item.weightScore, 1)),
    0
  );

  const allocations = validItems.map((item) => {
    const preco = parseLocaleNumber(item.cotacao, 0);
    const weight = Math.max(0.5, safeNum(item.weightScore, 1));
    const alocado = mode === 'ms' ? safeBudget * (weight / totalWeight) : safeBudget / validItems.length;
    const cotasBase = preco > 0 ? Math.floor(alocado / preco) : 0;
    const gasto = cotasBase * preco;
    return {
      ...item,
      preco,
      weight,
      alocado,
      cotasBase,
      cotasExtras: 0,
      cotas: cotasBase,
      gasto
    };
  });

  let gastoTotal = allocations.reduce((sum, a) => sum + a.gasto, 0);
  let leftover = Math.max(0, safeBudget - gastoTotal);

  let iter = 0;
  while (iter < 2000) {
    const affordable = allocations.filter((a) => a.preco > 0 && a.preco <= leftover + 1e-6);
    if (affordable.length === 0) break;

    affordable.sort((a, b) => {
      if (mode === 'ms') {
        const rA = a.alocado > 0 ? a.gasto / a.alocado : 0;
        const rB = b.alocado > 0 ? b.gasto / b.alocado : 0;
        if (Math.abs(rA - rB) > 1e-6) return rA - rB;
      } else if (Math.abs(a.gasto - b.gasto) > 0.01) {
        return a.gasto - b.gasto;
      }
      if (Math.abs(b.weight - a.weight) > 1e-6) return b.weight - a.weight;
      return a.preco - b.preco;
    });

    const chosen = affordable[0];
    chosen.cotasExtras += 1;
    chosen.cotas += 1;
    chosen.gasto += chosen.preco;
    gastoTotal += chosen.preco;
    leftover = Math.max(0, safeBudget - gastoTotal);
    iter += 1;
  }

  return {
    allocations: allocations.map(({ preco, weight, ...rest }) => rest),
    gastoTotal,
    sobra: Math.max(0, safeBudget - gastoTotal)
  };
}

// ============================================================================
// 4. ERROR BOUNDARY & COMPONENTES DE UI REUTILIZÁVEIS
// ============================================================================

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao renderizar o painel.'
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary capturou:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0e1525] border border-rose-500/40 rounded-2xl p-6 space-y-4 text-center">
            <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-lg font-bold text-white">Algo deu errado na interface</h2>
            <p className="text-xs text-slate-400 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
            >
              Recarregar Terminal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ToastBanner({ toast, onClose }) {
  if (!toast) return null;
  const styles = {
    success: 'bg-emerald-950/90 border-emerald-500/50 text-emerald-100',
    warning: 'bg-amber-950/90 border-amber-500/50 text-amber-100',
    error: 'bg-rose-950/90 border-rose-500/50 text-rose-100',
    info: 'bg-sky-950/90 border-sky-500/50 text-sky-100'
  };
  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
      ? AlertTriangle
      : Info;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm">
      <div
        className={`flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl ${styles[toast.type] || styles.info}`}
      >
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm font-medium leading-snug flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="opacity-70 hover:opacity-100 transition"
          aria-label="Fechar aviso"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ConfirmModal({ state, onCancel }) {
  if (!state) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#0e1525] border border-slate-700/80 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">{state.title}</h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">{state.description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              state.onConfirm();
              onCancel();
            }}
            className={`px-4 py-2 rounded-xl text-white text-xs font-semibold transition ${
              state.tone === 'emerald'
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            {state.confirmLabel || 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DecimalInput({
  value,
  onValueChange,
  allowEmpty = true,
  integerOnly = false,
  integerHint = false,
  min,
  max,
  className = '',
  placeholder = '',
  required = false,
  title = '',
  disabled = false,
  maxDecimals = 6,
  emitString = false
}) {
  const [draft, setDraft] = useState(() => formatNumForInput(value, maxDecimals));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatNumForInput(value, maxDecimals));
    }
  }, [value, focused, maxDecimals]);

  const clamp = (num) => {
    let out = num;
    if (integerOnly) out = Math.round(out);
    if (min !== undefined && out < min) out = min;
    if (max !== undefined && out > max) out = max;
    return out;
  };

  const handleChange = (e) => {
    const raw = e.target.value;
    setDraft(raw);
    if (emitString) {
      onValueChange(raw);
      return;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      if (allowEmpty) onValueChange('');
      return;
    }
    if (/[.,]$/.test(trimmed) || trimmed === '-' || trimmed === '+') return;
    const parsed = parseLocaleNumber(trimmed, NaN, { integerHint: integerOnly || integerHint });
    if (Number.isFinite(parsed)) {
      onValueChange(clamp(parsed));
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const trimmed = draft.trim();
    if (!trimmed) {
      if (allowEmpty) {
        onValueChange('');
        setDraft('');
      } else {
        const fb = min !== undefined ? min : 0;
        onValueChange(emitString ? String(fb) : fb);
        setDraft(formatNumForInput(fb, maxDecimals));
      }
      return;
    }
    const parsed = parseLocaleNumber(trimmed, NaN, { integerHint: integerOnly || integerHint });
    if (!Number.isFinite(parsed)) {
      setDraft(formatNumForInput(value, maxDecimals));
      return;
    }
    const finalNum = clamp(parsed);
    const formatted = formatNumForInput(finalNum, maxDecimals);
    onValueChange(emitString ? formatted : finalNum);
    setDraft(formatted);
  };

  return (
    <input
      type="text"
      inputMode={integerOnly ? 'numeric' : 'decimal'}
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      required={required}
      title={title}
      disabled={disabled}
      className={className}
    />
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  valueClass = 'text-white',
  accentClass = 'text-emerald-400',
  glowClass = 'from-emerald-500/10'
}) {
  return (
    <div className="relative overflow-hidden bg-[#0e1525] border border-slate-800/80 hover:border-slate-700/90 rounded-2xl p-5 transition-all duration-200 group">
      <div
        className={`pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-gradient-to-br ${glowClass} to-transparent blur-2xl opacity-60 group-hover:opacity-100 transition-opacity`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
        {Icon && (
          <div className={`p-1.5 rounded-lg bg-slate-900/80 border border-slate-800 ${accentClass}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className={`relative mt-3 text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums ${valueClass}`}>
        {value}
      </div>
      <p className="relative mt-1.5 text-xs text-slate-400 leading-relaxed">{subtitle}</p>
    </div>
  );
}

function CustomChartTooltip({ active, payload, label, maskValues, valueFormatter }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-[#0b1220]/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-2xl space-y-1.5">
      {label !== undefined && label !== null && (
        <div className="text-[11px] font-semibold text-slate-300 border-b border-slate-800 pb-1">
          {label}
        </div>
      )}
      {payload.map((entry, idx) => (
        <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-slate-400">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || entry.payload?.fill || '#38bdf8' }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-white tabular-nums">
            {valueFormatter
              ? valueFormatter(entry.value, entry.name)
              : formatBRL(entry.value, maskValues)}
          </span>
        </div>
      ))}
    </div>
  );
}

function EmptyChartState({ icon: Icon = Activity, title, description, actionLabel, onAction }) {
  return (
    <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 py-6 rounded-xl border border-dashed border-slate-800 bg-slate-950/30">
      <Icon className="w-8 h-8 text-slate-600 mb-2.5" />
      <p className="text-sm font-semibold text-slate-300">{title}</p>
      <p className="text-xs text-slate-500 mt-1 max-w-xs">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3.5 px-4 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function GoogleLoginGate({ authLoading, firebaseReady, authError, onLogin }) {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[500px] h-[500px] bg-sky-600/10 rounded-full blur-3xl" />

      <div className="relative max-w-lg w-full bg-[#0e1525]/95 backdrop-blur-xl border border-slate-800/90 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-7">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-sky-500/20 border border-emerald-500/30">
            <Wallet className="w-7 h-7 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Carteira Danillo
            </h1>
            <p className="text-xs text-slate-400">
              Terminal de Investimentos • Multi-Corretora • Nuvem Privada
            </p>
          </div>
        </div>

        <div className="space-y-2.5 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Lock className="w-4 h-4" />
            <span>Acesso exclusivo via conta Google</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Seus ativos, proventos, ordens e marcos ficam sincronizados no Firestore apenas na sua conta. Ao clicar em <strong className="text-slate-200">Sair</strong>, todos os dados são imediatamente zerados neste navegador.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-slate-900/60 border border-slate-800/70 p-3">
            <BarChart3 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="text-[11px] text-slate-300 font-medium">Gráficos &amp; Meta</span>
          </div>
          <div className="rounded-xl bg-slate-900/60 border border-slate-800/70 p-3">
            <Calculator className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <span className="text-[11px] text-slate-300 font-medium">Gordon IPCA+</span>
          </div>
          <div className="rounded-xl bg-slate-900/60 border border-slate-800/70 p-3">
            <ShieldCheck className="w-4 h-4 text-violet-400 mx-auto mb-1" />
            <span className="text-[11px] text-slate-300 font-medium">IR &amp; Proventos</span>
          </div>
        </div>

        {!firebaseReady && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200 space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Firebase não detectado neste ambiente
            </p>
            <p className="text-amber-200/80">
              Confira as 6 variáveis <code className="text-amber-100">VITE_FIREBASE_*</code> na Vercel (e faça Redeploy).
            </p>
          </div>
        )}

        {authError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-200">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={onLogin}
          disabled={authLoading || !firebaseReady}
          className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-950/50 transition"
        >
          {authLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Verificando sessão...
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              Entrar com Google
            </>
          )}
        </button>

        <p className="text-[11px] text-center text-slate-500">
          Certifique-se de que o domínio está listado em Authentication → Authorized domains.
        </p>
      </div>
    </div>
  );
}

/**
 * Modal de Adição/Edição de Ativo com Auto-Fill inteligente:
 * - Detecta classe/moeda automaticamente pelo ticker (ex.: XPML11 -> FII)
 * - Corretora padrão sempre ITAU (configurável)
 * - Puxa Cotação Atual, DY, Preço-Teto e Setor automaticamente do Valuation / Planilhas Google
 * - DY Anual, Preço-Teto, Setor e até Cotação Atual são opcionais na digitação manual
 * - Cria ordem de compra em Compras & Ordens e alimenta Valuation automaticamente
 */
function AssetModal({
  open,
  initialAsset,
  defaultBroker,
  usdBrl,
  knownTickers,
  etfsConfig,
  onLookupTicker,
  onClose,
  onSave
}) {
  const [form, setForm] = useState({
    id: '',
    ticker: '',
    classe: 'AÇÃO',
    corretora: defaultBroker || DEFAULT_BROKER,
    qtd: '',
    pm: '',
    atual: '',
    dy: '',
    teto: '',
    moeda: 'BRL',
    setor: '',
    registerOrder: true
  });
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupInfo, setLookupInfo] = useState(null);
  const [sheetResultRef, setSheetResultRef] = useState(null);
  const [manualOverridePrice, setManualOverridePrice] = useState(false);
  const lookupSeqRef = useRef(0);
  const lastQueriedRef = useRef('');
  const prevOpenRef = useRef(false);
  const prevEditIdRef = useRef(null);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    const editChanged = open && (initialAsset?.id || null) !== prevEditIdRef.current;
    prevOpenRef.current = open;
    prevEditIdRef.current = initialAsset?.id || null;

    if (!justOpened && !editChanged) return;

    lookupSeqRef.current += 1;
    lastQueriedRef.current = '';
    setLookupInfo(null);
    setSheetResultRef(null);
    setLookingUp(false);
    setManualOverridePrice(false);

    if (initialAsset) {
      setForm({
        id: initialAsset.id,
        ticker: initialAsset.ticker || '',
        classe: initialAsset.classe || 'AÇÃO',
        corretora: initialAsset.corretora || defaultBroker || DEFAULT_BROKER,
        qtd: formatNumForInput(initialAsset.qtd),
        pm: formatNumForInput(initialAsset.pm),
        atual: safeNum(initialAsset.atual, 0) > 0 ? formatNumForInput(initialAsset.atual) : '',
        dy: safeNum(initialAsset.dy, 0) > 0 ? formatNumForInput(initialAsset.dy) : '',
        teto: safeNum(initialAsset.teto, 0) > 0 ? formatNumForInput(initialAsset.teto) : '',
        moeda: initialAsset.moeda || (USD_CLASSES.has(initialAsset.classe) ? 'USD' : 'BRL'),
        setor: initialAsset.setor || '',
        registerOrder: false
      });
    } else {
      setForm({
        id: '',
        ticker: '',
        classe: 'AÇÃO',
        corretora: defaultBroker || DEFAULT_BROKER,
        qtd: '',
        pm: '',
        atual: '',
        dy: '',
        teto: '',
        moeda: 'BRL',
        setor: '',
        registerOrder: true
      });
    }
  }, [open, initialAsset, defaultBroker]);

  const executeLookup = useCallback(
    async (rawTicker, preferredClass = null, forceRemote = false) => {
      const ticker = String(rawTicker || '').trim().toUpperCase();
      if (!ticker || ticker.length < 2) return;
      if (!forceRemote && lastQueriedRef.current === ticker) return;
      lastQueriedRef.current = ticker;

      const seq = lookupSeqRef.current + 1;
      lookupSeqRef.current = seq;
      setLookingUp(true);
      try {
        const res = await onLookupTicker(ticker, preferredClass, forceRemote);
        if (seq !== lookupSeqRef.current) return;
        if (res && res.found) {
          setSheetResultRef(res);
          setForm((prev) => ({
            ...prev,
            classe: res.classe || prev.classe,
            moeda: res.moeda || prev.moeda,
            atual: res.cotacao > 0 ? formatNumForInput(res.cotacao, 4) : prev.atual,
            dy: res.dy > 0 ? formatNumForInput(res.dy, 2) : prev.dy,
            teto: res.teto > 0 ? formatNumForInput(res.teto, 2) : prev.teto,
            setor: res.setor || prev.setor
          }));
          setManualOverridePrice(false);
          setLookupInfo({
            tone: 'success',
            text: `Auto-preenchido via ${res.source}: ${res.classe} • Cotação ${res.moeda === 'USD' ? formatUSD(res.cotacao) : formatBRL(res.cotacao)}${res.dy > 0 ? ` • DY ${res.dy.toFixed(2).replace('.', ',')}%` : ''}${res.teto > 0 ? ` • Teto ${formatBRL(res.teto)}` : ''}`
          });
        } else {
          setSheetResultRef(null);
          setLookupInfo({
            tone: 'warning',
            text: `${ticker} não encontrado no Valuation/Planilhas. Você pode salvar assim ou preencher manualmente.`
          });
        }
      } catch (err) {
        if (seq !== lookupSeqRef.current) return;
        setLookupInfo({
          tone: 'warning',
          text: err?.message || 'Não foi possível consultar a planilha agora.'
        });
      } finally {
        if (seq === lookupSeqRef.current) setLookingUp(false);
      }
    },
    [onLookupTicker]
  );

  // Auto-lookup com debounce ao digitar um ticker completo (ex.: XPML11, BBSE3, VOO)
  useEffect(() => {
    if (!open || initialAsset) return;
    const tk = form.ticker.trim().toUpperCase();
    if (!isCompleteTickerForAutoLookup(tk, etfsConfig)) return;
    if (lastQueriedRef.current === tk) return;
    const timer = setTimeout(() => {
      executeLookup(tk, null, false);
    }, 450);
    return () => clearTimeout(timer);
  }, [open, initialAsset, form.ticker, etfsConfig, executeLookup]);

  if (!open) return null;

  const qtyNum = parseLocaleNumber(form.qtd, 0);
  const pmNum = parseLocaleNumber(form.pm, 0);
  const atualNum = form.atual !== '' ? parseLocaleNumber(form.atual, 0) : pmNum;
  const rate = form.moeda === 'USD' ? safeNum(usdBrl, 5.75) : 1;
  const costBRL = qtyNum * pmNum * rate;
  const previewBRL = qtyNum * (atualNum > 0 ? atualNum : pmNum) * rate;
  const profitBRL = previewBRL - costBRL;

  const handleTickerChange = (val) => {
    const nextTk = val.toUpperCase();
    const inferred = inferAssetInfoFromTicker(nextTk, etfsConfig);
    setLookupInfo(null);
    setSheetResultRef(null);
    if (lastQueriedRef.current !== nextTk.trim()) {
      lastQueriedRef.current = '';
    }
    setForm((f) => ({
      ...f,
      ticker: nextTk,
      classe: inferred?.confident ? inferred.classe : f.classe,
      moeda: inferred?.confident ? inferred.moeda : f.moeda
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const ticker = form.ticker.trim().toUpperCase();
    if (!ticker) return;
    const pm = parseLocaleNumber(form.pm, 0);
    const parsedAtual = form.atual !== '' ? parseLocaleNumber(form.atual, 0) : 0;
    const atual = parsedAtual > 0 ? parsedAtual : pm;
    onSave(
      {
        id: form.id || generateId('ast'),
        ticker,
        classe: form.classe,
        corretora: form.corretora.trim() || defaultBroker || DEFAULT_BROKER,
        qtd: parseLocaleNumber(form.qtd, 0),
        pm,
        atual,
        dy: form.dy !== '' ? parseLocaleNumber(form.dy, 0) : 0,
        teto: form.teto !== '' ? parseLocaleNumber(form.teto, 0) : 0,
        moeda: form.moeda,
        setor: form.setor.trim()
      },
      {
        isNew: !initialAsset,
        registerOrder: !initialAsset && Boolean(form.registerOrder),
        sheetResult: sheetResultRef,
        hasLiveAtual: parsedAtual > 0
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[#0e1525] border border-slate-700/80 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            {initialAsset ? `Editar ${initialAsset.ticker}` : 'Novo Ativo na Carteira'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Ticker (Auto-Fill)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                required
                list="known-ticker-list"
                value={form.ticker}
                onChange={(e) => handleTickerChange(e.target.value)}
                onBlur={() => {
                  const tk = form.ticker.trim().toUpperCase();
                  if (tk.length >= 2 && lastQueriedRef.current !== tk) {
                    executeLookup(tk, form.classe, false);
                  }
                }}
                placeholder="Ex.: BBSE3, XPML11, VOO"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
              />
              <datalist id="known-ticker-list">
                {knownTickers.map((tk) => (
                  <option key={tk} value={tk} />
                ))}
              </datalist>
              <button
                type="button"
                disabled={lookingUp || !form.ticker.trim()}
                onClick={() => executeLookup(form.ticker, form.classe, true)}
                className="px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 transition"
                title="Puxar dados da planilha agora"
              >
                {lookingUp ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Classe (Auto)
            </label>
            <select
              value={form.classe}
              onChange={(e) => {
                const nextClass = e.target.value;
                setForm((f) => ({
                  ...f,
                  classe: nextClass,
                  moeda: USD_CLASSES.has(nextClass) ? 'USD' : 'BRL'
                }));
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-emerald-500"
            >
              {ASSET_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {lookupInfo && (
            <div
              className={`sm:col-span-2 rounded-xl px-3 py-2 text-[11px] border flex items-center gap-2 ${
                lookupInfo.tone === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              {lookupInfo.tone === 'success' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Info className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              )}
              <span>{lookupInfo.text}</span>
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Corretora</label>
            <input
              type="text"
              list="broker-list"
              value={form.corretora}
              onChange={(e) => setForm((f) => ({ ...f, corretora: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
            <datalist id="broker-list">
              {BROKER_SUGGESTIONS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Moeda (Auto)</label>
            <select
              value={form.moeda}
              onChange={(e) => setForm((f) => ({ ...f, moeda: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="BRL">BRL (Real)</option>
              <option value="USD">USD (Dólar)</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Quantidade</label>
            <DecimalInput
              emitString
              required
              value={form.qtd}
              onValueChange={(val) => setForm((f) => ({ ...f, qtd: val }))}
              placeholder="Ex.: 100 ou 0,25"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Preço Médio Pago ({form.moeda})
            </label>
            <DecimalInput
              emitString
              required
              value={form.pm}
              onValueChange={(val) => setForm((f) => ({ ...f, pm: val }))}
              placeholder="Ex.: 34,50 ou 34.50"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold uppercase text-slate-400">
                Cotação Atual ({form.moeda}) — Auto
              </label>
              <button
                type="button"
                onClick={() => setManualOverridePrice((v) => !v)}
                className="text-[10px] text-sky-400 hover:underline"
              >
                {manualOverridePrice ? 'Travar auto' : 'Editar manual'}
              </button>
            </div>
            <DecimalInput
              emitString
              disabled={!manualOverridePrice && Boolean(sheetResultRef)}
              value={form.atual}
              onValueChange={(val) => setForm((f) => ({ ...f, atual: val }))}
              placeholder={lookingUp ? 'Buscando...' : 'Automática pelo Ticker'}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 disabled:opacity-75 text-sm text-emerald-300 font-semibold tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              DY Anual (%) — Opcional
            </label>
            <DecimalInput
              emitString
              value={form.dy}
              onValueChange={(val) => setForm((f) => ({ ...f, dy: val }))}
              placeholder="Auto do Valuation / Planilha"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Preço-Teto ({form.moeda}) — Opcional
            </label>
            <DecimalInput
              emitString
              value={form.teto}
              onValueChange={(val) => setForm((f) => ({ ...f, teto: val }))}
              placeholder="Auto do Valuation / Planilha"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Setor — Opcional
            </label>
            <input
              type="text"
              value={form.setor}
              onChange={(e) => setForm((f) => ({ ...f, setor: e.target.value }))}
              placeholder="Auto do Valuation / Planilha"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {!initialAsset && (
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={Boolean(form.registerOrder)}
              onChange={(e) => setForm((f) => ({ ...f, registerOrder: e.target.checked }))}
              className="rounded accent-emerald-500"
            />
            <span>
              Registrar também em <strong className="text-emerald-300">Compras &amp; Ordens</strong> e vincular ao <strong className="text-sky-300">Valuation</strong>
            </span>
          </label>
        )}

        <div className="grid grid-cols-2 gap-3 px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
          <div>
            <span className="text-[10px] uppercase text-slate-500 block">Saldo atual estimado</span>
            <span className="text-sm font-bold text-white tabular-nums">{formatBRL(previewBRL)}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase text-slate-500 block">Ganho / Perda estimado</span>
            <span className={`text-sm font-bold tabular-nums ${profitBRL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatSignedBRL(profitBRL)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={lookingUp}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Save className="w-4 h-4" />
            Salvar Ativo
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 5. COMPONENTE PRINCIPAL: CARTEIRA DANILLO
// ============================================================================

function CarteiraDanilloInner() {
  // Navegação e UI
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [maskValues, setMaskValues] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  // Autenticação e sincronização
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [cloudStatus, setCloudStatus] = useState(db ? 'idle' : 'unconfigured');
  const [cloudError, setCloudError] = useState('');
  const activeUidRef = useRef(null);
  const autoSnapDoneRef = useRef(false);
  const autoSheetSyncDoneRef = useRef(false);

  // Estados de dados
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [assets, setAssets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [dividends, setDividends] = useState([]);
  const [portfolioSnapshots, setPortfolioSnapshots] = useState([]);
  const [bonds, setBonds] = useState([]);
  const [valuationItems, setValuationItems] = useState([]);
  const [fiiValuationItems, setFiiValuationItems] = useState([]);
  const [sheetStatus, setSheetStatus] = useState({ lastSync: '', lastSummary: '', errors: {} });
  const [sheetTestInput, setSheetTestInput] = useState({ acao: 'BBSE3', fii: 'XPML11', etf: 'VOO' });
  const [sheetTestResult, setSheetTestResult] = useState(null);
  const [syncingSheets, setSyncingSheets] = useState(false);

  // Refs sempre atualizadas (evita stale closures em callbacks assíncronos de planilhas)
  const settingsRef = useRef(settings);
  const assetsRef = useRef(assets);
  const transactionsRef = useRef(transactions);
  const bondsRef = useRef(bonds);
  const valuationRef = useRef(valuationItems);
  const fiiValuationRef = useRef(fiiValuationItems);
  const snapshotsRef = useRef(portfolioSnapshots);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { assetsRef.current = assets; }, [assets]);
  useEffect(() => { transactionsRef.current = transactions; }, [transactions]);
  useEffect(() => { bondsRef.current = bonds; }, [bonds]);
  useEffect(() => { valuationRef.current = valuationItems; }, [valuationItems]);
  useEffect(() => { fiiValuationRef.current = fiiValuationItems; }, [fiiValuationItems]);
  useEffect(() => { snapshotsRef.current = portfolioSnapshots; }, [portfolioSnapshots]);

  // Filtros do Dashboard
  const [selectedBroker, setSelectedBroker] = useState('TODAS');
  const [selectedClass, setSelectedClass] = useState('TODAS');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'valorBRL', dir: 'desc' });
  const [allocView, setAllocView] = useState('classe');
  const [chartRange, setChartRange] = useState('TUDO');
  const [showBenchmarks, setShowBenchmarks] = useState({ cdi: true, ipca: false, ibov: false });
  const [aporteInput, setAporteInput] = useState('2000');
  const [aporteMode, setAporteMode] = useState('meta_fixa');
  const [copiedPlan, setCopiedPlan] = useState(false);
  const [bondFilter, setBondFilter] = useState('TODOS');
  const [newEtfTicker, setNewEtfTicker] = useState('');
  const [stockLookupHint, setStockLookupHint] = useState('');
  const [fiiLookupHint, setFiiLookupHint] = useState('');

  // Sub-abas de Valuation & Formulários
  const [valuationSubTab, setValuationSubTab] = useState('acoes');
  const [editingFiiId, setEditingFiiId] = useState(null);
  const [fiiForm, setFiiForm] = useState({
    ticker: '',
    segmento: '',
    cotacao: '',
    divMensalProj: '',
    dyAlvo: '',
    pvp: ''
  });
  const [csvValStocks, setCsvValStocks] = useState('');
  const [csvValFiis, setCsvValFiis] = useState('');
  const [csvValReplace, setCsvValReplace] = useState(true);

  // Estados auxiliares / modais
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [fetchingUsd, setFetchingUsd] = useState(false);
  const [fetchingIpca, setFetchingIpca] = useState(false);
  const [syncingB3, setSyncingB3] = useState(false);

  // Formulários: Transações, Proventos, Tesouro, Valuation, CSV, Snapshot manual
  const [txFilter, setTxFilter] = useState('TODAS');
  const [txApplyPosition, setTxApplyPosition] = useState(true);
  const [editingTxId, setEditingTxId] = useState(null);
  const [txLookupLoading, setTxLookupLoading] = useState(false);
  const [txLiveInfo, setTxLiveInfo] = useState(null);
  const txLookupSeqRef = useRef(0);
  const txLastQueriedRef = useRef('');
  const [txForm, setTxForm] = useState({
    data: getTodayISO(),
    tipo: 'COMPRA',
    ticker: '',
    classe: 'AÇÃO',
    corretora: DEFAULT_BROKER,
    qtd: '',
    preco: '',
    taxas: '0',
    obs: ''
  });

  const [editingDivId, setEditingDivId] = useState(null);
  const [divYearFilter, setDivYearFilter] = useState(String(new Date().getFullYear()));
  const [divForm, setDivForm] = useState({
    data: getTodayISO(),
    ticker: '',
    tipo: 'DIVIDENDO',
    valor: '',
    status: 'RECEBIDO',
    corretora: DEFAULT_BROKER
  });

  const [editingBondId, setEditingBondId] = useState(null);
  const [bondForm, setBondForm] = useState({
    nome: '',
    tipo: 'IPCA+',
    isReserva: false,
    corretora: DEFAULT_BROKER,
    dataAplicacao: getTodayISO(),
    vencimento: '2035-05-15',
    valorAplicado: '',
    taxa: '6.5'
  });

  const [editingValId, setEditingValId] = useState(null);
  const [valForm, setValForm] = useState({
    ticker: '',
    setor: '',
    cotacao: '',
    lucroProj: '',
    papeis: '',
    payout: '',
    roe: '',
    dyExigido: ''
  });

  const [csvText, setCsvText] = useState('');
  const [csvMode, setCsvMode] = useState('merge');
  const [manualSnapForm, setManualSnapForm] = useState({ date: getTodayISO(), total: '', invested: '' });
  const jsonInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const defaultBroker = settings.defaultBroker || DEFAULT_BROKER;

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const clearLocalSessionData = useCallback((uidToWipe) => {
    setSettings(INITIAL_SETTINGS);
    setAssets([]);
    setTransactions([]);
    setDividends([]);
    setPortfolioSnapshots([]);
    setBonds([]);
    setValuationItems([]);
    setFiiValuationItems([]);
    setSheetStatus({ lastSync: '', lastSummary: '', errors: {} });
    setSheetTestResult(null);
    setEditingTxId(null);
    setEditingDivId(null);
    setEditingBondId(null);
    setEditingValId(null);
    setEditingFiiId(null);
    setTxLiveInfo(null);
    setSelectedBroker('TODAS');
    setSelectedClass('TODAS');
    setSearchTerm('');
    setCloudError('');
    autoSnapDoneRef.current = false;
    autoSheetSyncDoneRef.current = false;
    wipeAllLocalPortfolioStorage(uidToWipe || activeUidRef.current);
  }, []);

  // ============================================================================
  // AUTENTICAÇÃO GOOGLE & PERSISTÊNCIA FIRESTORE
  // ============================================================================
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      setCloudStatus('unconfigured');
      return;
    }

    let cancelled = false;

    const applyCustomToken = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        }
      } catch (err) {
        console.warn('Erro ao aplicar token inicial:', err);
      }
    };
    applyCustomToken();

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (cancelled) return;
          if (!nextUser) {
            const prevUid = activeUidRef.current;
            activeUidRef.current = null;
            setUser(null);
            clearLocalSessionData(prevUid);
            setCloudStatus('idle');
            setAuthLoading(false);
            return;
          }

          activeUidRef.current = nextUser.uid;
          setUser(nextUser);
          setAuthError('');

          const cachedSettings = safeReadStorage(nextUser.uid, 'settings', null);
          setSettings(normalizeSettings(cachedSettings));
          setAssets(safeReadStorage(nextUser.uid, 'assets', []));
          setTransactions(safeReadStorage(nextUser.uid, 'transactions', []));
          setDividends(safeReadStorage(nextUser.uid, 'dividends', []));
          setPortfolioSnapshots(safeReadStorage(nextUser.uid, 'snapshots', []));
          setBonds(safeReadStorage(nextUser.uid, 'bonds', []));
          setValuationItems(safeReadStorage(nextUser.uid, 'valuation', []));
          setFiiValuationItems(safeReadStorage(nextUser.uid, 'fiis_valuation', []));
          setAuthLoading(false);
        },
        (err) => {
          console.warn('Erro no listener de autenticação:', err);
          if (!cancelled) {
            setAuthError('Falha ao monitorar sessão Google.');
            setAuthLoading(false);
          }
        }
      );
    } catch (err) {
      console.warn('Erro ao registrar onAuthStateChanged:', err);
      if (!cancelled) setAuthLoading(false);
    }

    return () => {
      cancelled = true;
      try {
        unsubscribe();
      } catch (err) {
        // ignora
      }
    };
  }, [clearLocalSessionData]);

  useEffect(() => {
    if (!db || !user) return;
    setCloudStatus('syncing');
    setCloudError('');

    const uid = user.uid;
    const unsubs = [];

    const bindDoc = (docName, onData) => {
      try {
        const ref = doc(db, 'artifacts', APP_ID, 'users', uid, 'state', docName);
        const unsub = onSnapshot(
          ref,
          (snap) => {
            setCloudStatus('connected');
            setCloudError('');
            if (snap.exists()) {
              onData(snap.data());
            }
          },
          (err) => {
            console.warn(`Erro Firestore (${docName}):`, err);
            setCloudStatus('error');
            setCloudError(err?.message || `Sem permissão em ${docName}`);
          }
        );
        unsubs.push(unsub);
      } catch (err) {
        console.warn(`Falha ao assinar ${docName}:`, err);
      }
    };

    bindDoc('settings', (data) => {
      const merged = normalizeSettings(data);
      setSettings(merged);
      safeWriteStorage(uid, 'settings', merged);
    });

    bindDoc('assets', (data) => {
      if (Array.isArray(data?.items)) {
        setAssets(data.items);
        safeWriteStorage(uid, 'assets', data.items);
      }
    });

    bindDoc('transactions', (data) => {
      if (Array.isArray(data?.items)) {
        setTransactions(data.items);
        safeWriteStorage(uid, 'transactions', data.items);
      }
    });

    bindDoc('dividends', (data) => {
      if (Array.isArray(data?.items)) {
        setDividends(data.items);
        safeWriteStorage(uid, 'dividends', data.items);
      }
    });

    bindDoc('snapshots', (data) => {
      if (Array.isArray(data?.items)) {
        const sorted = [...data.items].sort((a, b) => String(a.date).localeCompare(String(b.date)));
        setPortfolioSnapshots(sorted);
        safeWriteStorage(uid, 'snapshots', sorted);
      }
    });

    bindDoc('bonds', (data) => {
      if (Array.isArray(data?.items)) {
        setBonds(data.items);
        safeWriteStorage(uid, 'bonds', data.items);
      }
    });

    bindDoc('valuation', (data) => {
      if (Array.isArray(data?.items)) {
        setValuationItems(data.items);
        safeWriteStorage(uid, 'valuation', data.items);
      }
    });

    bindDoc('fiis_valuation', (data) => {
      if (Array.isArray(data?.items)) {
        setFiiValuationItems(data.items);
        safeWriteStorage(uid, 'fiis_valuation', data.items);
      }
    });

    return () => {
      unsubs.forEach((fn) => {
        try {
          fn();
        } catch (err) {
          // ignora
        }
      });
    };
  }, [user]);

  const persistDoc = useCallback(
    async (docName, payload, successMsg = '') => {
      if (!user) {
        showToast('Entre com sua conta Google para salvar alterações.', 'warning');
        return false;
      }
      const cacheValue = docName === 'settings' ? payload : payload?.items || [];
      safeWriteStorage(user.uid, docName, cacheValue);

      if (db) {
        try {
          setCloudStatus('syncing');
          const ref = doc(db, 'artifacts', APP_ID, 'users', user.uid, 'state', docName);
          await setDoc(ref, { ...payload, updatedAt: new Date().toISOString() });
          setCloudStatus('connected');
          setCloudError('');
        } catch (err) {
          console.warn(`Erro ao salvar ${docName}:`, err);
          setCloudStatus('error');
          setCloudError(err?.message || `Falha ao gravar ${docName}`);
          showToast(`Erro ao sincronizar ${docName} no Firestore.`, 'error');
          return false;
        }
      }

      if (successMsg) showToast(successMsg, 'success');
      return true;
    },
    [user, showToast]
  );

  // Atualiza ou remove automaticamente o marco do dia atual quando ativos/títulos mudam
  const syncTodaySnapshot = useCallback(
    (nextAssets, nextBonds, nextValStocks = null, nextValFiis = null, nextSettings = null) => {
      const cfg = nextSettings || settingsRef.current;
      const valStocks = nextValStocks !== null ? nextValStocks : valuationRef.current;
      const valFiis = nextValFiis !== null ? nextValFiis : fiiValuationRef.current;
      const curSnaps = snapshotsRef.current || [];
      const today = getTodayISO();

      if ((nextAssets || []).length === 0 && (nextBonds || []).length === 0) {
        if (curSnaps.some((s) => s.date === today)) {
          const cleaned = curSnaps.filter((s) => s.date !== today);
          setPortfolioSnapshots(cleaned);
          persistDoc('snapshots', { items: cleaned });
        }
        return;
      }

      const existingToday = curSnaps.find((s) => s.date === today);
      if (!existingToday) return;

      const enriched = enrichAssetsWithLiveValuation(
        nextAssets,
        valStocks,
        valFiis,
        cfg.etfsIntConfig || DEFAULT_ETFS_INT,
        cfg
      );
      const assetsVal = enriched.reduce((s, a) => s + a.valorBRL, 0);
      const assetsCost = enriched.reduce((s, a) => s + a.custoBRL, 0);
      const bondsVal = (nextBonds || []).reduce((s, b) => s + computeBondMetrics(b, cfg).valorLiquido, 0);
      const bondsCost = (nextBonds || []).reduce((s, b) => s + safeNum(b.valorAplicado, 0), 0);
      const nextTotal = Number((assetsVal + bondsVal).toFixed(2));
      const nextCost = Number((assetsCost + bondsCost).toFixed(2));

      if (Math.abs(existingToday.total - nextTotal) > 0.01 || Math.abs(existingToday.invested - nextCost) > 0.01) {
        const updated = curSnaps
          .map((s) => (s.date === today ? { ...s, total: nextTotal, invested: nextCost } : s))
          .sort((a, b) => String(a.date).localeCompare(String(b.date)));
        setPortfolioSnapshots(updated);
        persistDoc('snapshots', { items: updated });
      }
    },
    [persistDoc]
  );

  // Atualiza form defaults caso o usuário mude a corretora padrão nas configurações
  useEffect(() => {
    setTxForm((f) => (editingTxId ? f : { ...f, corretora: f.corretora === 'XP' ? defaultBroker : f.corretora || defaultBroker }));
    setDivForm((f) => (editingDivId ? f : { ...f, corretora: f.corretora === 'XP' ? defaultBroker : f.corretora || defaultBroker }));
    setBondForm((f) => (editingBondId ? f : { ...f, corretora: f.corretora === 'XP' ? defaultBroker : f.corretora || defaultBroker }));
  }, [defaultBroker, editingTxId, editingDivId, editingBondId]);

  const handleGoogleLogin = useCallback(async () => {
    if (!auth) {
      setAuthError('Firebase Auth não configurado.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      showToast('Conectado com Google!', 'success');
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domínio não autorizado (${window.location.hostname}). Adicione-o em Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Janela de login fechada antes da conclusão.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up bloqueado pelo navegador. Libere pop-ups para este site.');
      } else {
        setAuthError(err?.message || 'Não foi possível entrar com o Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const handleGoogleLogout = useCallback(async () => {
    const uid = activeUidRef.current;
    setAuthLoading(true);
    try {
      if (auth) await signOut(auth);
      clearLocalSessionData(uid);
      setUser(null);
      showToast('Você saiu e todos os dados locais foram zerados.', 'success');
    } catch (err) {
      console.warn('Erro ao sair:', err);
      showToast('Erro ao encerrar sessão.', 'error');
    } finally {
      setAuthLoading(false);
    }
  }, [clearLocalSessionData, showToast]);

  // ============================================================================
  // INTEGRAÇÃO CENTRAL: AUTO-FILL & SINCRONIZAÇÃO DAS 2 PLANILHAS GOOGLE
  // ============================================================================

  /**
   * Salva um registro retornado de planilha dentro de Valuation (Ações/FIIs) ou ETFs Int.
   * Mantém os dados do usuário (ex.: DY individual, peso de ETF) intactos.
   */
  const upsertSheetRecordIntoStores = useCallback(
    (sheetResult) => {
      if (!sheetResult || !sheetResult.found || !sheetResult.sheetRecord) return;
      const rec = sheetResult.sheetRecord;
      const tk = String(sheetResult.ticker || rec.ticker || '').trim().toUpperCase();
      if (!tk) return;

      if (sheetResult.classe === 'FII') {
        const cur = fiiValuationRef.current || [];
        const existingIdx = cur.findIndex((f) => String(f.ticker || '').toUpperCase() === tk);
        const next = [...cur];
        if (existingIdx >= 0) {
          const old = next[existingIdx];
          next[existingIdx] = {
            ...old,
            cotacao: rec.cotacao > 0 ? rec.cotacao : old.cotacao,
            divMensalProj: rec.divMensalProj > 0 ? rec.divMensalProj : old.divMensalProj,
            pvp: rec.pvp !== '' && rec.pvp !== undefined ? rec.pvp : old.pvp,
            segmento: rec.segmento || old.segmento
          };
        } else {
          next.push({
            id: generateId('fii'),
            ticker: tk,
            segmento: rec.segmento || 'FII',
            cotacao: rec.cotacao || 0,
            divMensalProj: rec.divMensalProj || 0,
            dyAlvo: rec.dyAlvo !== undefined ? rec.dyAlvo : '',
            pvp: rec.pvp !== undefined ? rec.pvp : ''
          });
        }
        setFiiValuationItems(next);
        fiiValuationRef.current = next;
        persistDoc('fiis_valuation', { items: next });
        syncTodaySnapshot(assetsRef.current, bondsRef.current, valuationRef.current, next, settingsRef.current);
      } else if (sheetResult.classe === 'AÇÃO' || sheetResult.classe === 'BDR') {
        const cur = valuationRef.current || [];
        const existingIdx = cur.findIndex((v) => String(v.ticker || '').toUpperCase() === tk);
        const next = [...cur];
        if (existingIdx >= 0) {
          const old = next[existingIdx];
          next[existingIdx] = {
            ...old,
            cotacao: rec.cotacao > 0 ? rec.cotacao : old.cotacao,
            lucroProj: rec.lucroProj > 0 ? rec.lucroProj : old.lucroProj,
            papeis: rec.papeis > 0 ? rec.papeis : old.papeis,
            payout: rec.payout !== '' && rec.payout !== undefined ? rec.payout : old.payout,
            roe: rec.roe !== '' && rec.roe !== undefined ? rec.roe : old.roe,
            setor: rec.setor || old.setor
          };
        } else if (rec.cotacao > 0 || rec.lucroProj > 0) {
          next.push({
            id: generateId('val'),
            ticker: tk,
            setor: rec.setor || 'Geral',
            cotacao: rec.cotacao || 0,
            lucroProj: rec.lucroProj || 0,
            papeis: rec.papeis || 0,
            payout: rec.payout !== '' && rec.payout !== undefined ? rec.payout : 0.5,
            roe: rec.roe !== undefined ? rec.roe : '',
            dyExigido: ''
          });
        }
        setValuationItems(next);
        valuationRef.current = next;
        persistDoc('valuation', { items: next });
        syncTodaySnapshot(assetsRef.current, bondsRef.current, next, fiiValuationRef.current, settingsRef.current);
      } else if (sheetResult.classe === 'ETF' && sheetResult.moeda === 'USD') {
        const cfg = settingsRef.current;
        const list = Array.isArray(cfg.etfsIntConfig) ? [...cfg.etfsIntConfig] : [...DEFAULT_ETFS_INT];
        const existingIdx = list.findIndex((e) => String(e.ticker || '').toUpperCase() === tk);
        if (existingIdx >= 0) {
          list[existingIdx] = {
            ...list[existingIdx],
            cotacaoUsd: rec.cotacaoUsd > 0 ? rec.cotacaoUsd : list[existingIdx].cotacaoUsd,
            dy: rec.dy > 0 ? rec.dy : list[existingIdx].dy
          };
        } else {
          list.push({
            id: generateId('etf'),
            ticker: tk,
            peso: 0,
            cotacaoUsd: rec.cotacaoUsd || 0,
            dy: rec.dy || 0
          });
        }
        const nextSettings = { ...cfg, etfsIntConfig: list };
        setSettings(nextSettings);
        settingsRef.current = nextSettings;
        persistDoc('settings', nextSettings);
        syncTodaySnapshot(assetsRef.current, bondsRef.current, valuationRef.current, fiiValuationRef.current, nextSettings);
      }
    },
    [persistDoc, syncTodaySnapshot]
  );

  /**
   * Busca inteligente de 1 ticker (primeiro local no Valuation, depois nas 2 Planilhas Google).
   * Usada no modal "+ Novo Ativo" e no formulário "Compras & Ordens".
   */
  const lookupTickerAcrossSheets = useCallback(async (rawTicker, preferredClass = null, forceRemote = false) => {
    const ticker = String(rawTicker || '').trim().toUpperCase();
    if (!ticker) return { found: false };

    const cfg = settingsRef.current;
    const valStocks = valuationRef.current || [];
    const valFiis = fiiValuationRef.current || [];
    const etfsCfg = Array.isArray(cfg.etfsIntConfig) ? cfg.etfsIntConfig : DEFAULT_ETFS_INT;

    // 1. Verificação instantânea local (Valuation / Config ETFs)
    if (!forceRemote) {
      const localStock = valStocks.find((v) => String(v.ticker || '').toUpperCase() === ticker);
      if (localStock && safeNum(localStock.cotacao, 0) > 0) {
        const calc = computeGordonValuation(localStock, cfg);
        return {
          found: true,
          ticker,
          classe: 'AÇÃO',
          moeda: 'BRL',
          cotacao: safeNum(localStock.cotacao, 0),
          dy: safeNum(calc.dyProjPct, 0),
          teto: safeNum(calc.precoTetoBazin, 0),
          setor: localStock.setor || 'Geral',
          source: 'Valuation (local)',
          sheetRecord: localStock,
          fromLocal: true
        };
      }
      const localFii = valFiis.find((f) => String(f.ticker || '').toUpperCase() === ticker);
      if (localFii && safeNum(localFii.cotacao, 0) > 0) {
        const calc = computeFiiValuation(localFii, cfg);
        return {
          found: true,
          ticker,
          classe: 'FII',
          moeda: 'BRL',
          cotacao: safeNum(localFii.cotacao, 0),
          dy: safeNum(calc.dyProjPct, 0),
          teto: safeNum(calc.precoTeto, 0),
          setor: localFii.segmento || 'FII',
          source: 'Valuation FIIs (local)',
          sheetRecord: localFii,
          fromLocal: true
        };
      }
      const localEtf = etfsCfg.find((e) => String(e.ticker || '').toUpperCase() === ticker);
      if (localEtf && safeNum(localEtf.cotacaoUsd, 0) > 0) {
        return {
          found: true,
          ticker,
          classe: 'ETF',
          moeda: 'USD',
          cotacao: safeNum(localEtf.cotacaoUsd, 0),
          dy: safeNum(localEtf.dy, 0),
          teto: 0,
          setor: 'ETF Internacional',
          source: 'Config ETFs (local)',
          sheetRecord: localEtf,
          fromLocal: true
        };
      }
    }

    // 2. Consulta direta sob demanda nas 2 Planilhas Google
    const guessed = inferAssetInfoFromTicker(ticker, etfsCfg);
    const tryStock = async () => {
      const res = await fetchTargetedTickersFromSheet(
        cfg.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
        cfg.sheet2AcoesTab || '2026',
        [ticker]
      );
      const found = parseSheetAcoes2026(res, [ticker])[0];
      if (!found) return null;
      const calc = computeGordonValuation(found, cfg);
      return {
        found: true,
        ticker: found.ticker,
        classe: 'AÇÃO',
        moeda: 'BRL',
        cotacao: found.cotacao,
        dy: safeNum(calc.dyProjPct, 0),
        teto: safeNum(calc.precoTetoBazin, 0),
        setor: found.setor || 'Geral',
        source: `Planilha 2 (${cfg.sheet2AcoesTab || '2026'})`,
        sheetRecord: found,
        fromLocal: false
      };
    };

    const tryFii = async () => {
      const res = await fetchTargetedTickersFromSheet(
        cfg.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
        cfg.sheet1FiisTab || 'Aportes',
        [ticker]
      );
      const found = parseSheetFiisAportes(res, [ticker])[0];
      if (!found) return null;
      const calc = computeFiiValuation(found, cfg);
      return {
        found: true,
        ticker: found.ticker,
        classe: 'FII',
        moeda: 'BRL',
        cotacao: found.cotacao,
        dy: safeNum(calc.dyProjPct, 0),
        teto: safeNum(calc.precoTeto, 0),
        setor: found.segmento || 'FII',
        source: `Planilha 1 (${cfg.sheet1FiisTab || 'Aportes'})`,
        sheetRecord: found,
        fromLocal: false
      };
    };

    const tryEtf = async () => {
      const res = await fetchTargetedTickersFromSheet(
        cfg.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
        cfg.sheet1EtfsTab || 'ETFs',
        [ticker],
        'A,B,C,D'
      );
      const found = parseSheetEtfs(res, [ticker])[0];
      if (!found) return null;
      return {
        found: true,
        ticker: found.ticker,
        classe: 'ETF',
        moeda: 'USD',
        cotacao: found.cotacaoUsd,
        dy: safeNum(found.dy, 0),
        teto: 0,
        setor: 'ETF Internacional',
        source: `Planilha 1 (${cfg.sheet1EtfsTab || 'ETFs'})`,
        sheetRecord: found,
        fromLocal: false
      };
    };

    let order = [tryStock, tryFii, tryEtf];
    if (KNOWN_BR_UNITS.has(ticker) || /^[A-Z]{4}(3|4|5|6)$/.test(ticker)) {
      order = [tryStock, tryFii, tryEtf];
    } else if (/^[A-Z]{4}11[A-Z]?$/.test(ticker) || preferredClass === 'FII') {
      order = [tryFii, tryStock, tryEtf];
    } else if (guessed?.moeda === 'USD' || preferredClass === 'ETF' || preferredClass === 'STOCK') {
      order = [tryEtf, tryStock, tryFii];
    }

    for (const fn of order) {
      try {
        const hit = await fn();
        if (hit) return hit;
      } catch (err) {
        if (err?.message === 'PLANILHA_PRIVADA') throw err;
        // Continua tentando próxima aba
      }
    }

    return { found: false, ticker };
  }, []);

  /**
   * Atualiza TODOS os ativos do Dashboard + Valuation + FIIs + ETFs de uma vez
   * nas 2 Planilhas Google, vinculando tudo automaticamente!
   */
  const syncAllPortfolioFromSheets = useCallback(
    async (silent = false, overrideConfig = null) => {
      const cfg = overrideConfig || settingsRef.current;
      const curAssets = assetsRef.current || [];
      const curValStocks = valuationRef.current || [];
      const curValFiis = fiiValuationRef.current || [];
      const curEtfs = Array.isArray(cfg.etfsIntConfig) ? cfg.etfsIntConfig : DEFAULT_ETFS_INT;

      const stockTickerSet = new Set(curValStocks.map((v) => String(v.ticker || '').toUpperCase()).filter(Boolean));
      const fiiTickerSet = new Set(curValFiis.map((f) => String(f.ticker || '').toUpperCase()).filter(Boolean));
      const etfTickerSet = new Set(curEtfs.map((e) => String(e.ticker || '').toUpperCase()).filter(Boolean));

      // Inclui automaticamente TODOS os ativos presentes no Dashboard!
      curAssets.forEach((a) => {
        const tk = String(a.ticker || '').trim().toUpperCase();
        if (!tk) return;
        const guessed = inferAssetInfoFromTicker(tk, curEtfs);
        if (a.classe === 'FII' || (guessed?.classe === 'FII' && a.classe !== 'AÇÃO')) {
          fiiTickerSet.add(tk);
        } else if (a.classe === 'AÇÃO' || a.classe === 'BDR' || KNOWN_BR_UNITS.has(tk)) {
          stockTickerSet.add(tk);
        } else if (a.moeda === 'USD' || a.classe === 'ETF' || a.classe === 'STOCK') {
          etfTickerSet.add(tk);
        }
      });

      const stockTickers = Array.from(stockTickerSet);
      const fiiTickers = Array.from(fiiTickerSet);
      const etfTickers = Array.from(etfTickerSet);

      if (stockTickers.length === 0 && fiiTickers.length === 0 && etfTickers.length === 0) {
        if (!silent) showToast('Nenhum ativo para atualizar ainda.', 'info');
        return;
      }

      setSyncingSheets(true);
      let updatedStocks = 0;
      let updatedFiis = 0;
      let updatedEtfs = 0;
      let missingShares = 0;
      const errors = {};

      let nextValStocks = [...curValStocks];
      let nextValFiis = [...curValFiis];
      let nextSettings = { ...cfg, etfsIntConfig: [...curEtfs] };

      const [stockRes, fiiRes, etfRes] = await Promise.allSettled([
        stockTickers.length > 0
          ? fetchTargetedTickersFromSheet(
              cfg.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
              cfg.sheet2AcoesTab || '2026',
              stockTickers
            )
          : Promise.resolve(null),
        fiiTickers.length > 0
          ? fetchTargetedTickersFromSheet(
              cfg.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
              cfg.sheet1FiisTab || 'Aportes',
              fiiTickers
            )
          : Promise.resolve(null),
        etfTickers.length > 0
          ? fetchTargetedTickersFromSheet(
              cfg.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
              cfg.sheet1EtfsTab || 'ETFs',
              etfTickers,
              'A,B,C,D'
            )
          : Promise.resolve(null)
      ]);

      // Processa Ações (Planilha 2)
      if (stockRes.status === 'fulfilled' && stockRes.value) {
        const parsed = parseSheetAcoes2026(stockRes.value, stockTickers);
        const map = new Map(nextValStocks.map((v) => [String(v.ticker || '').toUpperCase(), v]));
        parsed.forEach((found) => {
          updatedStocks += 1;
          if (found.papeis <= 0) missingShares += 1;
          const old = map.get(found.ticker);
          if (old) {
            map.set(found.ticker, {
              ...old,
              cotacao: found.cotacao > 0 ? found.cotacao : old.cotacao,
              lucroProj: found.lucroProj > 0 ? found.lucroProj : old.lucroProj,
              papeis: found.papeis > 0 ? found.papeis : old.papeis,
              payout: found.payout !== '' ? found.payout : old.payout,
              roe: found.roe !== '' ? found.roe : old.roe,
              setor: found.setor || old.setor
            });
          } else {
            map.set(found.ticker, {
              id: generateId('val'),
              ticker: found.ticker,
              setor: found.setor || 'Geral',
              cotacao: found.cotacao,
              lucroProj: found.lucroProj,
              papeis: found.papeis,
              payout: found.payout !== '' ? found.payout : 0.5,
              roe: found.roe !== undefined ? found.roe : '',
              dyExigido: ''
            });
          }
        });
        nextValStocks = Array.from(map.values());
        if (missingShares > 0) {
          errors.acoes = `${missingShares} ação(ões) sem Nº de Papéis na Col D.`;
        }
      } else if (stockRes.status === 'rejected') {
        errors.acoes = stockRes.reason?.message || 'Erro ao ler aba de Ações';
      }

      // Processa FIIs (Planilha 1 - Aportes)
      if (fiiRes.status === 'fulfilled' && fiiRes.value) {
        const parsed = parseSheetFiisAportes(fiiRes.value, fiiTickers);
        const map = new Map(nextValFiis.map((f) => [String(f.ticker || '').toUpperCase(), f]));
        const foundFiiSet = new Set();
        parsed.forEach((found) => {
          updatedFiis += 1;
          foundFiiSet.add(found.ticker);
          const old = map.get(found.ticker);
          if (old) {
            map.set(found.ticker, {
              ...old,
              cotacao: found.cotacao > 0 ? found.cotacao : old.cotacao,
              divMensalProj: found.divMensalProj > 0 ? found.divMensalProj : old.divMensalProj,
              pvp: found.pvp !== '' ? found.pvp : old.pvp,
              segmento: found.segmento || old.segmento
            });
          } else {
            map.set(found.ticker, {
              id: generateId('fii'),
              ticker: found.ticker,
              segmento: found.segmento || 'FII',
              cotacao: found.cotacao,
              divMensalProj: found.divMensalProj || 0,
              dyAlvo: found.dyAlvo !== undefined ? found.dyAlvo : '',
              pvp: found.pvp !== undefined ? found.pvp : ''
            });
          }
        });
        nextValFiis = Array.from(map.values());

        // Se algum ticker terminado em 11 não estava em FIIs, tenta em Ações (Units tipo TAEE11/KLBN11)
        const unmatched11 = fiiTickers.filter((tk) => !foundFiiSet.has(tk) && !stockTickerSet.has(tk));
        if (unmatched11.length > 0) {
          try {
            const unitRes = await fetchTargetedTickersFromSheet(
              cfg.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
              cfg.sheet2AcoesTab || '2026',
              unmatched11
            );
            const parsedUnits = parseSheetAcoes2026(unitRes, unmatched11);
            if (parsedUnits.length > 0) {
              const sMap = new Map(nextValStocks.map((v) => [String(v.ticker || '').toUpperCase(), v]));
              parsedUnits.forEach((found) => {
                updatedStocks += 1;
                if (!sMap.has(found.ticker)) {
                  sMap.set(found.ticker, {
                    id: generateId('val'),
                    ticker: found.ticker,
                    setor: found.setor || 'Geral',
                    cotacao: found.cotacao,
                    lucroProj: found.lucroProj,
                    papeis: found.papeis,
                    payout: found.payout !== '' ? found.payout : 0.5,
                    roe: found.roe !== undefined ? found.roe : '',
                    dyExigido: ''
                  });
                }
              });
              nextValStocks = Array.from(sMap.values());
            }
          } catch (err) {
            // Ignora falha silenciosa do fallback
          }
        }
      } else if (fiiRes.status === 'rejected') {
        errors.fiis = fiiRes.reason?.message || 'Erro ao ler aba Aportes';
      }

      // Processa ETFs Int. (Planilha 1 - ETFs)
      if (etfRes.status === 'fulfilled' && etfRes.value) {
        const parsed = parseSheetEtfs(etfRes.value, etfTickers);
        const list = [...nextSettings.etfsIntConfig];
        parsed.forEach((found) => {
          updatedEtfs += 1;
          const idx = list.findIndex((e) => String(e.ticker || '').toUpperCase() === found.ticker);
          if (idx >= 0) {
            list[idx] = {
              ...list[idx],
              cotacaoUsd: found.cotacaoUsd > 0 ? found.cotacaoUsd : list[idx].cotacaoUsd,
              dy: found.dy > 0 ? found.dy : list[idx].dy
            };
          } else {
            list.push({
              id: generateId('etf'),
              ticker: found.ticker,
              peso: 0,
              cotacaoUsd: found.cotacaoUsd,
              dy: found.dy || 0
            });
          }
        });
        nextSettings = { ...nextSettings, etfsIntConfig: list };
      } else if (etfRes.status === 'rejected') {
        errors.etfs = etfRes.reason?.message || 'Erro ao ler aba ETFs';
      }

      // Persiste atualizações em Valuation e ETFs
      if (updatedStocks > 0) {
        setValuationItems(nextValStocks);
        valuationRef.current = nextValStocks;
        persistDoc('valuation', { items: nextValStocks });
      }
      if (updatedFiis > 0) {
        setFiiValuationItems(nextValFiis);
        fiiValuationRef.current = nextValFiis;
        persistDoc('fiis_valuation', { items: nextValFiis });
      }
      if (updatedEtfs > 0) {
        setSettings(nextSettings);
        settingsRef.current = nextSettings;
        persistDoc('settings', nextSettings);
      }

      // Reflete cotações/DY/teto/setor atualizados diretamente nos objetos de assets também (persistência)
      if (curAssets.length > 0 && (updatedStocks > 0 || updatedFiis > 0 || updatedEtfs > 0)) {
        const hydrated = enrichAssetsWithLiveValuation(
          curAssets,
          nextValStocks,
          nextValFiis,
          nextSettings.etfsIntConfig,
          nextSettings
        ).map(({ linkedSource, isLivePrice, precoIgualPm, targetValTab, custoBRL, valorBRL, lucroBRL, rentabPct, rendaAnualBRL, statusTeto, pesoPct, ...clean }) => clean);
        setAssets(hydrated);
        assetsRef.current = hydrated;
        persistDoc('assets', { items: hydrated });
        syncTodaySnapshot(hydrated, bondsRef.current, nextValStocks, nextValFiis, nextSettings);
      }

      const summary = `${updatedStocks} ação(ões) • ${updatedFiis} FII(s) • ${updatedEtfs} ETF(s)`;
      setSheetStatus({
        lastSync: new Date().toLocaleTimeString('pt-BR'),
        lastSummary: summary,
        errors
      });
      setSyncingSheets(false);

      if (!silent) {
        if (updatedStocks + updatedFiis + updatedEtfs > 0) {
          showToast(
            missingShares > 0
              ? `Atualizado (${summary}), mas confira Col D em ${missingShares} ação(ões).`
              : `Cotações & Tetos atualizados: ${summary}!`,
            missingShares > 0 ? 'warning' : 'success'
          );
        } else {
          showToast('Nenhum ativo encontrado nas abas configuradas. Use "Testar 1 Ticker" em Planilhas Google / CSV.', 'warning');
        }
      }
    },
    [persistDoc, showToast, syncTodaySnapshot]
  );

  // Sincronização automática silenciosa 1x por sessão assim que carrega os ativos do usuário
  useEffect(() => {
    if (!user || !settings.autoSyncSheets || autoSheetSyncDoneRef.current) return;
    if (assets.length === 0 && valuationItems.length === 0 && fiiValuationItems.length === 0) return;
    const timer = setTimeout(() => {
      if (autoSheetSyncDoneRef.current) return;
      autoSheetSyncDoneRef.current = true;
      syncAllPortfolioFromSheets(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, [user, settings.autoSyncSheets, assets.length, valuationItems.length, fiiValuationItems.length, syncAllPortfolioFromSheets]);

  const fetchOneStockFromSheet = useCallback(
    async (rawTicker, forceToast = true) => {
      const ticker = String(rawTicker || '').trim().toUpperCase();
      if (!ticker) {
        if (forceToast) showToast('Digite o ticker da ação antes de puxar.', 'warning');
        return false;
      }
      setSyncingSheets(true);
      try {
        const res = await fetchTargetedTickersFromSheet(
          settings.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
          settings.sheet2AcoesTab || '2026',
          [ticker]
        );
        const found = parseSheetAcoes2026(res, [ticker])[0];
        if (!found) {
          setSheetStatus((prev) => ({
            ...prev,
            errors: { ...prev.errors, acoes: `${ticker} não encontrado na aba ${settings.sheet2AcoesTab || '2026'}.` }
          }));
          if (forceToast) {
            showToast(`Ticker ${ticker} não encontrado na Planilha 2 (aba ${settings.sheet2AcoesTab || '2026'}).`, 'warning');
          }
          return false;
        }
        setValForm((prev) => ({
          ...prev,
          ticker: found.ticker,
          cotacao: found.cotacao > 0 ? formatNumForInput(found.cotacao) : prev.cotacao,
          lucroProj: found.lucroProj > 0 ? formatNumForInput(found.lucroProj) : prev.lucroProj,
          papeis: found.papeis > 0 ? formatNumForInput(found.papeis) : '',
          payout: found.payout !== '' && found.payout !== undefined ? formatNumForInput(found.payout) : prev.payout,
          roe: found.roe !== '' && found.roe !== undefined ? formatNumForInput(found.roe) : prev.roe,
          setor: found.setor || prev.setor,
          dyExigido:
            settings.usarDyGlobalAcoes === false && found.dyExigido !== '' && found.dyExigido !== undefined
              ? formatNumForInput(found.dyExigido)
              : prev.dyExigido
        }));
        setSheetStatus((prev) => ({
          ...prev,
          lastSync: new Date().toLocaleTimeString('pt-BR'),
          errors: { ...prev.errors, acoes: '' }
        }));
        if (found.papeis <= 0) {
          setStockLookupHint(`Atenção: Col D (Nº Papéis) de ${found.ticker} veio "${found.papeisRaw || 'vazia'}"`);
          if (forceToast) {
            showToast(`Dados de ${found.ticker} puxados, mas confira a Coluna D (Nº Papéis: "${found.papeisRaw || 'vazia'}").`, 'warning');
          }
        } else {
          setStockLookupHint(`Puxado sob demanda: ${found.ticker} (${found.papeis.toLocaleString('pt-BR')} papéis)`);
          if (forceToast) showToast(`${found.ticker} puxado da Planilha 2!`, 'success');
        }
        return true;
      } catch (err) {
        const msg = err?.message || 'Erro ao ler Planilha 2';
        setSheetStatus((prev) => ({ ...prev, errors: { ...prev.errors, acoes: msg } }));
        if (forceToast) showToast(`Planilha 2: ${msg}`, 'warning');
        return false;
      } finally {
        setSyncingSheets(false);
      }
    },
    [settings.sheet2Id, settings.sheet2AcoesTab, settings.usarDyGlobalAcoes, showToast]
  );

  const fetchOneFiiFromSheet = useCallback(
    async (rawTicker, forceToast = true) => {
      const ticker = String(rawTicker || '').trim().toUpperCase();
      if (!ticker) {
        if (forceToast) showToast('Digite o ticker do FII antes de puxar.', 'warning');
        return false;
      }
      setSyncingSheets(true);
      try {
        const res = await fetchTargetedTickersFromSheet(
          settings.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
          settings.sheet1FiisTab || 'Aportes',
          [ticker]
        );
        const found = parseSheetFiisAportes(res, [ticker])[0];
        if (!found) {
          setSheetStatus((prev) => ({
            ...prev,
            errors: { ...prev.errors, fiis: `${ticker} não encontrado na aba ${settings.sheet1FiisTab || 'Aportes'}.` }
          }));
          if (forceToast) {
            showToast(`FII ${ticker} não encontrado na Planilha 1 (aba ${settings.sheet1FiisTab || 'Aportes'}).`, 'warning');
          }
          return false;
        }
        setFiiForm((prev) => ({
          ...prev,
          ticker: found.ticker,
          cotacao: found.cotacao > 0 ? formatNumForInput(found.cotacao) : prev.cotacao,
          divMensalProj: found.divMensalProj > 0 ? formatNumForInput(found.divMensalProj) : prev.divMensalProj,
          dyAlvo:
            settings.usarDyGlobalFiis === false && found.dyAlvo !== '' && found.dyAlvo !== undefined
              ? formatNumForInput(found.dyAlvo)
              : prev.dyAlvo,
          pvp: found.pvp !== '' && found.pvp !== undefined ? formatNumForInput(found.pvp) : prev.pvp,
          segmento: found.segmento || prev.segmento
        }));
        setSheetStatus((prev) => ({
          ...prev,
          lastSync: new Date().toLocaleTimeString('pt-BR'),
          errors: { ...prev.errors, fiis: '' }
        }));
        setFiiLookupHint(`Puxado sob demanda: ${found.ticker}`);
        if (forceToast) showToast(`${found.ticker} puxado da Planilha 1!`, 'success');
        return true;
      } catch (err) {
        const msg = err?.message || 'Erro ao ler aba Aportes';
        setSheetStatus((prev) => ({ ...prev, errors: { ...prev.errors, fiis: msg } }));
        if (forceToast) showToast(`Planilha 1 (FIIs): ${msg}`, 'warning');
        return false;
      } finally {
        setSyncingSheets(false);
      }
    },
    [settings.sheet1Id, settings.sheet1FiisTab, settings.usarDyGlobalFiis, showToast]
  );

  const fetchOneEtfFromSheet = useCallback(
    async (idx, rawTicker, forceToast = true) => {
      const ticker = String(rawTicker || '').trim().toUpperCase();
      if (!ticker) return false;
      setSyncingSheets(true);
      try {
        const res = await fetchTargetedTickersFromSheet(
          settings.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
          settings.sheet1EtfsTab || 'ETFs',
          [ticker],
          'A,B,C,D'
        );
        const found = parseSheetEtfs(res, [ticker])[0];
        if (!found) {
          setSheetStatus((prev) => ({
            ...prev,
            errors: { ...prev.errors, etfs: `${ticker} não encontrado na aba ${settings.sheet1EtfsTab || 'ETFs'}.` }
          }));
          if (forceToast) {
            showToast(`ETF ${ticker} não encontrado na Planilha 1 (aba ${settings.sheet1EtfsTab || 'ETFs'}).`, 'warning');
          }
          return false;
        }
        setSettings((prev) => {
          const nextEtfs = [...(prev.etfsIntConfig || DEFAULT_ETFS_INT)];
          if (nextEtfs[idx]) {
            nextEtfs[idx] = {
              ...nextEtfs[idx],
              ticker: found.ticker,
              cotacaoUsd: found.cotacaoUsd,
              dy: found.dy || nextEtfs[idx].dy || 0
            };
          }
          return { ...prev, etfsIntConfig: nextEtfs };
        });
        setSheetStatus((prev) => ({
          ...prev,
          lastSync: new Date().toLocaleTimeString('pt-BR'),
          errors: { ...prev.errors, etfs: '' }
        }));
        if (forceToast) showToast(`${found.ticker}: US$ ${found.cotacaoUsd.toFixed(2)} puxado!`, 'success');
        return true;
      } catch (err) {
        const msg = err?.message || 'Erro ao ler aba ETFs';
        setSheetStatus((prev) => ({ ...prev, errors: { ...prev.errors, etfs: msg } }));
        if (forceToast) showToast(`Planilha 1 (ETFs): ${msg}`, 'warning');
        return false;
      } finally {
        setSyncingSheets(false);
      }
    },
    [settings.sheet1Id, settings.sheet1EtfsTab, showToast]
  );

  // Auto-lookup no formulário de Compras & Ordens
  const runTxTickerLookup = useCallback(
    async (rawTicker, preferredClass = null, forceRemote = false) => {
      const tk = String(rawTicker || '').trim().toUpperCase();
      if (!tk || tk.length < 2) return;
      if (!forceRemote && txLastQueriedRef.current === tk) return;
      txLastQueriedRef.current = tk;

      const seq = txLookupSeqRef.current + 1;
      txLookupSeqRef.current = seq;
      setTxLookupLoading(true);
      try {
        const res = await lookupTickerAcrossSheets(tk, preferredClass, forceRemote);
        if (seq !== txLookupSeqRef.current) return;
        if (res && res.found) {
          setTxLiveInfo(res);
          setTxForm((prev) => ({
            ...prev,
            classe: res.classe || prev.classe,
            preco: prev.preco ? prev.preco : formatNumForInput(res.cotacao, 2)
          }));
        } else {
          setTxLiveInfo({ found: false, ticker: tk });
        }
      } catch (err) {
        if (seq === txLookupSeqRef.current) {
          setTxLiveInfo({ found: false, ticker: tk, error: err?.message });
        }
      } finally {
        if (seq === txLookupSeqRef.current) setTxLookupLoading(false);
      }
    },
    [lookupTickerAcrossSheets]
  );

  useEffect(() => {
    if (activeTab !== 'transacoes' || editingTxId) return;
    const tk = txForm.ticker.trim().toUpperCase();
    if (!isCompleteTickerForAutoLookup(tk, settings.etfsIntConfig)) return;
    if (txLastQueriedRef.current === tk) return;
    const timer = setTimeout(() => {
      runTxTickerLookup(tk, null, false);
    }, 450);
    return () => clearTimeout(timer);
  }, [activeTab, editingTxId, txForm.ticker, settings.etfsIntConfig, runTxTickerLookup]);

  const handleTestSheetTicker = async (kind) => {
    setSyncingSheets(true);
    try {
      const isAcao = kind === 'acao';
      const isFii = kind === 'fii';
      const sheetId = isAcao
        ? settings.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id
        : settings.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id;
      const tab = isAcao
        ? settings.sheet2AcoesTab || '2026'
        : isFii
        ? settings.sheet1FiisTab || 'Aportes'
        : settings.sheet1EtfsTab || 'ETFs';
      const ticker = String(sheetTestInput[kind] || '').trim().toUpperCase();
      if (!ticker) return;
      const res = await fetchTargetedTickersFromSheet(
        sheetId,
        tab,
        [ticker],
        isAcao || isFii ? 'A,B,C,D,E,F,G,H' : 'A,B,C,D'
      );
      const parsed = isAcao
        ? parseSheetAcoes2026(res, [ticker])[0]
        : isFii
        ? parseSheetFiisAportes(res, [ticker])[0]
        : parseSheetEtfs(res, [ticker])[0];
      setSheetTestResult({
        kind,
        tab,
        ticker,
        headers: res.headers,
        rawRow: res.rows[0] || null,
        parsed: parsed || null
      });
      if (parsed) showToast(`${ticker} lido com sucesso na aba "${tab}"!`, 'success');
      else showToast(`${ticker} não localizado na aba "${tab}".`, 'warning');
    } catch (err) {
      setSheetTestResult({ kind, error: err?.message || 'Erro ao acessar aba' });
      showToast(err?.message || 'Erro ao testar aba', 'error');
    } finally {
      setSyncingSheets(false);
    }
  };

  // ============================================================================
  // INTEGRAÇÕES AO VIVO (USD/BRL, IPCA 12M, PONTE B3)
  // ============================================================================
  const fetchUsdBrl = useCallback(async () => {
    setFetchingUsd(true);
    try {
      let rate = NaN;
      try {
        const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          rate = Number(data?.rates?.BRL);
        }
      } catch (e) {
        // tenta fonte 2
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        const res2 = await fetchWithTimeout('https://economia.awesomeapi.com.br/json/last/USD-BRL', { cache: 'no-store' });
        if (res2.ok) {
          const data2 = await res2.json();
          rate = Number(data2?.USDBRL?.bid);
        }
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error('Cotação indisponível');
      }
      const nextSettings = {
        ...settings,
        usdBrl: Number(rate.toFixed(4)),
        lastUsdUpdate: new Date().toLocaleString('pt-BR')
      };
      setSettings(nextSettings);
      await persistDoc('settings', nextSettings, `USD/BRL atualizado: R$ ${rate.toFixed(4).replace('.', ',')}`);
      syncTodaySnapshot(assetsRef.current, bondsRef.current, valuationRef.current, fiiValuationRef.current, nextSettings);
    } catch (err) {
      showToast('Não foi possível buscar USD/BRL agora. Tente novamente.', 'warning');
    } finally {
      setFetchingUsd(false);
    }
  }, [settings, persistDoc, showToast, syncTodaySnapshot]);

  const fetchIpca12m = useCallback(async () => {
    setFetchingIpca(true);
    try {
      const res = await fetchWithTimeout(
        'https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados/ultimos/1?formato=json',
        { cache: 'no-store' }
      );
      if (!res.ok) throw new Error('Falha no Banco Central');
      const data = await res.json();
      const val = parseLocaleNumber(data?.[0]?.valor, NaN);
      if (!Number.isFinite(val) || val < -5 || val > 50) {
        throw new Error('Valor inválido');
      }
      const nextSettings = {
        ...settings,
        ipca12m: Number(val.toFixed(2)),
        lastIpcaUpdate: `${data?.[0]?.data || getTodayISO()} (${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})`
      };
      setSettings(nextSettings);
      await persistDoc('settings', nextSettings, `IPCA 12m atualizado: ${val.toFixed(2).replace('.', ',')}%`);
      syncTodaySnapshot(assetsRef.current, bondsRef.current, valuationRef.current, fiiValuationRef.current, nextSettings);
    } catch (err) {
      showToast('Falha ao consultar série IPCA no Banco Central.', 'warning');
    } finally {
      setFetchingIpca(false);
    }
  }, [settings, persistDoc, showToast, syncTodaySnapshot]);

  const handleSyncB3 = useCallback(async () => {
    setSyncingB3(true);
    try {
      const res = await fetchWithTimeout('/api/b3-sync', { method: 'GET' }, 9000);
      const payload = await res.json().catch(() => ({}));
      if (res.status === 501) {
        showToast(payload.message || 'API da B3 não configurada no servidor. Use CSV/Backup.', 'warning');
        return;
      }
      if (!res.ok) {
        throw new Error(payload.error || 'Erro ao sincronizar B3');
      }
      showToast('Sincronização B3 concluída!', 'success');
    } catch (err) {
      showToast('Ponte /api/b3-sync indisponível localmente. Use Importar CSV.', 'warning');
    } finally {
      setSyncingB3(false);
    }
  }, [showToast]);

  // ============================================================================
  // CÁLCULOS & MÉTRICAS CONSOLIDADAS CRUZADAS (MEMOIZADOS)
  // ============================================================================
  const etfsListConfig = useMemo(
    () =>
      Array.isArray(settings.etfsIntConfig) && settings.etfsIntConfig.length > 0
        ? settings.etfsIntConfig
        : DEFAULT_ETFS_INT,
    [settings.etfsIntConfig]
  );

  // Lista única de tickers conhecidos para autocompletar em modais/formulários
  const knownTickers = useMemo(() => {
    const set = new Set();
    assets.forEach((a) => a.ticker && set.add(String(a.ticker).toUpperCase()));
    valuationItems.forEach((v) => v.ticker && set.add(String(v.ticker).toUpperCase()));
    fiiValuationItems.forEach((f) => f.ticker && set.add(String(f.ticker).toUpperCase()));
    etfsListConfig.forEach((e) => e.ticker && set.add(String(e.ticker).toUpperCase()));
    return Array.from(set).sort();
  }, [assets, valuationItems, fiiValuationItems, etfsListConfig]);

  const brokersList = useMemo(() => {
    const set = new Set();
    assets.forEach((a) => {
      if (a.corretora) set.add(a.corretora);
    });
    bonds.forEach((b) => {
      if (b.corretora) set.add(b.corretora);
    });
    return ['TODAS', ...Array.from(set).sort()];
  }, [assets, bonds]);

  const bondRows = useMemo(() => {
    return bonds.map((b) => ({
      ...b,
      metrics: computeBondMetrics(b, settings)
    }));
  }, [bonds, settings]);

  const totalBondsAllLiquid = useMemo(
    () => bondRows.reduce((acc, b) => acc + b.metrics.valorLiquido, 0),
    [bondRows]
  );

  const totalBondsAllCost = useMemo(
    () => bondRows.reduce((acc, b) => acc + safeNum(b.valorAplicado, 0), 0),
    [bondRows]
  );

  const totalBondsReservaAllLiquid = useMemo(
    () => bondRows.filter((b) => b.metrics.isReserva).reduce((acc, b) => acc + b.metrics.valorLiquido, 0),
    [bondRows]
  );

  const totalBondsLpAllLiquid = useMemo(
    () => bondRows.filter((b) => !b.metrics.isReserva).reduce((acc, b) => acc + b.metrics.valorLiquido, 0),
    [bondRows]
  );

  const totalBondsLiquid = useMemo(
    () =>
      bondRows
        .filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker)
        .reduce((acc, b) => acc + b.metrics.valorLiquido, 0),
    [bondRows, selectedBroker]
  );

  const totalBondsReservaLiquid = useMemo(
    () =>
      bondRows
        .filter((b) => b.metrics.isReserva && (selectedBroker === 'TODAS' || b.corretora === selectedBroker))
        .reduce((acc, b) => acc + b.metrics.valorLiquido, 0),
    [bondRows, selectedBroker]
  );

  const filteredBondRows = useMemo(() => {
    if (bondFilter === 'RESERVA') return bondRows.filter((b) => b.metrics.isReserva);
    if (bondFilter === 'LONGO_PRAZO') return bondRows.filter((b) => !b.metrics.isReserva);
    return bondRows;
  }, [bondRows, bondFilter]);

  // Enriquecimento cruzado em tempo real: Dashboard <-> Valuation Ações / FIIs / ETFs!
  const enrichedAssetsBase = useMemo(
    () => enrichAssetsWithLiveValuation(assets, valuationItems, fiiValuationItems, etfsListConfig, settings),
    [assets, valuationItems, fiiValuationItems, etfsListConfig, settings]
  );

  // Quantidade em carteira por ticker (para exibir badge "Na carteira" na aba Valuation)
  const ownedQtyByTicker = useMemo(() => {
    const map = new Map();
    enrichedAssetsBase.forEach((a) => {
      const tk = String(a.ticker || '').toUpperCase();
      if (!tk) return;
      const cur = map.get(tk) || { qtd: 0, valorBRL: 0 };
      map.set(tk, {
        qtd: Number((cur.qtd + safeNum(a.qtd, 0)).toFixed(6)),
        valorBRL: cur.valorBRL + safeNum(a.valorBRL, 0)
      });
    });
    return map;
  }, [enrichedAssetsBase]);

  const unlinkedPriceCount = useMemo(
    () => enrichedAssetsBase.filter((a) => a.precoIgualPm && !a.isLivePrice).length,
    [enrichedAssetsBase]
  );

  const portfolioAllTotals = useMemo(() => {
    const assetsTotal = enrichedAssetsBase.reduce((s, a) => s + a.valorBRL, 0);
    const assetsCost = enrichedAssetsBase.reduce((s, a) => s + a.custoBRL, 0);
    const rendaAnual = enrichedAssetsBase.reduce((s, a) => s + a.rendaAnualBRL, 0);
    const total = assetsTotal + totalBondsAllLiquid;
    const cost = assetsCost + totalBondsAllCost;
    const lucro = total - cost;
    const rentabPct = cost > 0 ? (lucro / cost) * 100 : 0;
    return {
      total,
      cost,
      lucro,
      rentabPct,
      rendaAnual,
      assetsTotal,
      assetsCost,
      bondsTotal: totalBondsAllLiquid,
      bondsCost: totalBondsAllCost
    };
  }, [enrichedAssetsBase, totalBondsAllLiquid, totalBondsAllCost]);

  const enrichedAssets = useMemo(() => {
    const totalBase = portfolioAllTotals.total > 0 ? portfolioAllTotals.total : 1;
    return enrichedAssetsBase.map((a) => ({
      ...a,
      pesoPct: (a.valorBRL / totalBase) * 100
    }));
  }, [enrichedAssetsBase, portfolioAllTotals.total]);

  const scopeSummary = useMemo(() => {
    const scopedAssets = enrichedAssets.filter(
      (a) =>
        (selectedBroker === 'TODAS' || a.corretora === selectedBroker) &&
        (selectedClass === 'TODAS' || a.classe === selectedClass)
    );
    const includeBondsLp = selectedClass === 'TODAS' || selectedClass === 'RENDA FIXA';
    const includeBondsReserva = selectedClass === 'TODAS' || selectedClass === 'TESOURO RESERVA';
    const scopedBondVal = bondRows
      .filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker)
      .filter((b) => (b.metrics.isReserva ? includeBondsReserva : includeBondsLp))
      .reduce((s, b) => s + b.metrics.valorLiquido, 0);
    const scopedBondCost = bondRows
      .filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker)
      .filter((b) => (b.metrics.isReserva ? includeBondsReserva : includeBondsLp))
      .reduce((s, b) => s + safeNum(b.valorAplicado, 0), 0);
    const assetsVal = scopedAssets.reduce((s, a) => s + a.valorBRL, 0);
    const assetsCost = scopedAssets.reduce((s, a) => s + a.custoBRL, 0);
    const rendaAnual = scopedAssets.reduce((s, a) => s + a.rendaAnualBRL, 0);
    const patrimonio = assetsVal + scopedBondVal;
    const investido = assetsCost + scopedBondCost;
    const lucro = patrimonio - investido;
    const rentabPct = investido > 0 ? (lucro / investido) * 100 : 0;
    const dyCarteira = assetsVal > 0 ? (rendaAnual / assetsVal) * 100 : 0;
    const abaixoDoTetoCount = scopedAssets.filter((a) => a.statusTeto === 'COMPRA').length;
    const bondsCount = bondRows
      .filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker)
      .filter((b) => (b.metrics.isReserva ? includeBondsReserva : includeBondsLp)).length;

    return {
      patrimonio,
      investido,
      lucro,
      rentabPct,
      ativosCount: scopedAssets.length + bondsCount,
      rendaAnual,
      rendaMensal: rendaAnual / 12,
      dyCarteira,
      abaixoDoTetoCount,
      exposicaoUsdBRL: scopedAssets.filter((a) => a.moeda === 'USD').reduce((s, a) => s + a.valorBRL, 0)
    };
  }, [enrichedAssets, selectedBroker, selectedClass, bondRows]);

  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = enrichedAssets.filter((a) => {
      if (selectedBroker !== 'TODAS' && a.corretora !== selectedBroker) return false;
      if (selectedClass !== 'TODAS' && a.classe !== selectedClass) return false;
      if (q) {
        const hay = `${a.ticker || ''} ${a.classe || ''} ${a.corretora || ''} ${a.setor || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const { key, dir } = sortConfig;
    const mult = dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === 'string' || typeof bv === 'string') {
        return String(av || '').localeCompare(String(bv || '')) * mult;
      }
      return (safeNum(av, 0) - safeNum(bv, 0)) * mult;
    });
  }, [enrichedAssets, selectedBroker, selectedClass, searchTerm, sortConfig]);

  // Curva de evolução SEMPRE sincronizada com o valor vivo de hoje (sem fantasma após deletar!)
  const evolutionSeries = useMemo(() => {
    const today = getTodayISO();
    const hasLiveHoldings = assets.length > 0 || bonds.length > 0;
    const pastSnapshots = [...portfolioSnapshots]
      .filter((s) => s.date !== today)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const combined = [...pastSnapshots];
    if (hasLiveHoldings && portfolioAllTotals.total > 0) {
      combined.push({
        date: today,
        total: Number(portfolioAllTotals.total.toFixed(2)),
        invested: Number(portfolioAllTotals.cost.toFixed(2)),
        live: true
      });
    }

    let sliced = combined;
    if (chartRange !== 'TUDO' && combined.length > 0) {
      const days = chartRange === '7D' ? 7 : chartRange === '30D' ? 30 : 90;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutIso = `${cutoffDate.getFullYear()}-${String(cutoffDate.getMonth() + 1).padStart(2, '0')}-${String(cutoffDate.getDate()).padStart(2, '0')}`;
      const filtered = combined.filter((s) => s.date >= cutIso);
      if (filtered.length >= 1) sliced = filtered;
    }

    if (sliced.length === 0) return [];

    const first = sliced[0];
    const startDt = parseLocalDate(first.date);
    const baseVal = safeNum(first.total, 0);
    const cdiRate = safeNum(settings.cdiAnual, 12.15) / 100;
    const ipcaRate = safeNum(settings.ipca12m, 4.5) / 100;
    const ibovRate = safeNum(settings.ibov12m, 8.5) / 100;

    return sliced.map((s) => {
      const curDt = parseLocalDate(s.date);
      const elapsedDays = Math.max(0, (curDt - startDt) / 86400000);
      const yrs = elapsedDays / 365;
      return {
        date: s.date,
        label: formatDateBR(s.date).slice(0, 5),
        Patrimônio: Number(safeNum(s.total, 0).toFixed(2)),
        Investido: Number(safeNum(s.invested, 0).toFixed(2)),
        CDI: Number((baseVal * Math.pow(1 + cdiRate, yrs)).toFixed(2)),
        IPCA: Number((baseVal * Math.pow(1 + ipcaRate, yrs)).toFixed(2)),
        IBOV: Number((baseVal * Math.pow(1 + ibovRate, yrs)).toFixed(2))
      };
    });
  }, [portfolioSnapshots, assets.length, bonds.length, portfolioAllTotals.total, portfolioAllTotals.cost, chartRange, settings.cdiAnual, settings.ipca12m, settings.ibov12m]);

  const snapshotTrend = useMemo(() => {
    if (evolutionSeries.length < 2) {
      return { delta: 0, pct: 0, status: 'Estável' };
    }
    const prev = safeNum(evolutionSeries[evolutionSeries.length - 2].Patrimônio, 0);
    const last = safeNum(evolutionSeries[evolutionSeries.length - 1].Patrimônio, 0);
    const delta = last - prev;
    const pct = prev > 0 ? (delta / prev) * 100 : 0;
    if (Math.abs(delta) <= 0.005) {
      return { delta: 0, pct: 0, status: 'Estável' };
    }
    return { delta, pct, status: delta > 0 ? 'Crescendo' : 'Caindo' };
  }, [evolutionSeries]);

  const allocData = useMemo(() => {
    const map = new Map();
    const scopedAssets = enrichedAssets.filter((a) => selectedBroker === 'TODAS' || a.corretora === selectedBroker);
    const scopedBonds = bondRows.filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker);

    if (allocView === 'classe') {
      scopedAssets.forEach((a) => {
        const k = a.classe || 'OUTROS';
        map.set(k, (map.get(k) || 0) + a.valorBRL);
      });
      if (scopedBonds.length > 0) {
        const resSum = scopedBonds
          .filter((b) => b.metrics.isReserva)
          .reduce((s, b) => s + b.metrics.valorLiquido, 0);
        const lpSum = scopedBonds
          .filter((b) => !b.metrics.isReserva)
          .reduce((s, b) => s + b.metrics.valorLiquido, 0);
        if (resSum > 0) {
          map.set('TESOURO RESERVA', (map.get('TESOURO RESERVA') || 0) + resSum);
        }
        if (lpSum > 0) {
          map.set('RENDA FIXA', (map.get('RENDA FIXA') || 0) + lpSum);
        }
      }
      return Array.from(map.entries())
        .filter(([, v]) => v > 0.01)
        .map(([name, value]) => ({
          name,
          value: Number(value.toFixed(2)),
          fill: CLASS_COLORS[name] || '#64748b'
        }))
        .sort((a, b) => b.value - a.value);
    }

    if (allocView === 'corretora') {
      scopedAssets.forEach((a) => {
        const k = a.corretora || 'Outras';
        map.set(k, (map.get(k) || 0) + a.valorBRL);
      });
      scopedBonds.forEach((b) => {
        const k = b.corretora || 'Outras';
        map.set(k, (map.get(k) || 0) + b.metrics.valorLiquido);
      });
      return Array.from(map.entries())
        .filter(([, v]) => v > 0.01)
        .map(([name, value], idx) => ({
          name,
          value: Number(value.toFixed(2)),
          fill: BROKER_COLORS[idx % BROKER_COLORS.length]
        }))
        .sort((a, b) => b.value - a.value);
    }

    scopedAssets.forEach((a) => {
      const k = a.moeda === 'USD' ? 'Dólar (USD)' : 'Real (BRL)';
      map.set(k, (map.get(k) || 0) + a.valorBRL);
    });
    const bondSum = scopedBonds.reduce((s, b) => s + b.metrics.valorLiquido, 0);
    if (bondSum > 0) {
      map.set('Real (BRL)', (map.get('Real (BRL)') || 0) + bondSum);
    }
    return Array.from(map.entries())
      .filter(([, v]) => v > 0.01)
      .map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2)),
        fill: name.includes('USD') ? '#f59e0b' : '#10b981'
      }))
      .sort((a, b) => b.value - a.value);
  }, [allocView, enrichedAssets, bondRows, selectedBroker]);

  const topPerformanceData = useMemo(() => {
    return enrichedAssets
      .filter((a) => (selectedBroker === 'TODAS' || a.corretora === selectedBroker) && a.custoBRL > 0)
      .map((a) => ({
        ticker: a.ticker,
        rentabPct: Number(a.rentabPct.toFixed(2))
      }))
      .sort((a, b) => Math.abs(b.rentabPct) - Math.abs(a.rentabPct))
      .slice(0, 8)
      .sort((a, b) => b.rentabPct - a.rentabPct);
  }, [enrichedAssets, selectedBroker]);

  const valuationRows = useMemo(
    () =>
      valuationItems.map((item) => {
        const assetMatch = assets.find((a) => String(a.ticker || '').toUpperCase() === String(item.ticker || '').toUpperCase());
        const setorFinal = (item.setor || assetMatch?.setor || 'Geral').trim();
        return {
          ...item,
          setor: setorFinal,
          calc: computeGordonValuation(item, settings)
        };
      }),
    [valuationItems, assets, settings]
  );

  const fiiValuationRows = useMemo(
    () =>
      fiiValuationItems.map((item) => ({
        ...item,
        calc: computeFiiValuation(item, settings)
      })),
    [fiiValuationItems, settings]
  );

  const targetBreakdown = useMemo(() => {
    const entries = ASSET_CLASSES.map((classe) => ({
      classe,
      label: CLASS_LABELS[classe] || classe,
      val: Number(safeNum(settings.targets?.[classe], 0).toFixed(2))
    })).filter((e) => e.val > 0);
    const sum = Number(entries.reduce((s, e) => s + e.val, 0).toFixed(2));
    return { entries, sum };
  }, [settings.targets]);

  const targetSumPct = targetBreakdown.sum;

  const classTargetComparison = useMemo(() => {
    const targets = settings.targets || DEFAULT_TARGETS;
    const total = portfolioAllTotals.total;
    const tReserva = safeNum(targets['TESOURO RESERVA'], 0);
    const bondsReservaVal =
      bondRows.filter((b) => b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
      enrichedAssets.filter((a) => a.classe === 'TESOURO RESERVA').reduce((s, a) => s + a.valorBRL, 0);
    const bondsLpVal =
      bondRows.filter((b) => !b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
      enrichedAssets.filter((a) => a.classe === 'RENDA FIXA').reduce((s, a) => s + a.valorBRL, 0);
    const macro = [
      {
        classe: 'Ações',
        atualVal: enrichedAssets.filter((a) => a.classe === 'AÇÃO' || a.classe === 'BDR').reduce((s, a) => s + a.valorBRL, 0),
        metaPct: safeNum(targets['AÇÃO'], 0) + safeNum(targets['BDR'], 0)
      },
      {
        classe: 'FIIs',
        atualVal: enrichedAssets.filter((a) => a.classe === 'FII').reduce((s, a) => s + a.valorBRL, 0),
        metaPct: safeNum(targets['FII'], 0)
      },
      {
        classe: 'ETF Int.',
        atualVal: enrichedAssets.filter((a) => a.classe === 'ETF' || a.classe === 'STOCK' || a.classe === 'REIT').reduce((s, a) => s + a.valorBRL, 0),
        metaPct: safeNum(targets['ETF'], 0) + safeNum(targets['STOCK'], 0) + safeNum(targets['REIT'], 0)
      },
      {
        classe: tReserva > 0 ? 'RF / Tesouro' : 'RF + Reserva',
        atualVal: tReserva > 0 ? bondsLpVal : bondsLpVal + bondsReservaVal,
        metaPct: safeNum(targets['RENDA FIXA'], 0)
      }
    ];
    if (tReserva > 0) {
      macro.push({
        classe: 'Tes. Reserva',
        atualVal: bondsReservaVal,
        metaPct: tReserva
      });
    }
    if (safeNum(targets['CRIPTO'], 0) > 0 || enrichedAssets.some((a) => a.classe === 'CRIPTO')) {
      macro.push({
        classe: 'Cripto',
        atualVal: enrichedAssets.filter((a) => a.classe === 'CRIPTO').reduce((s, a) => s + a.valorBRL, 0),
        metaPct: safeNum(targets['CRIPTO'], 0)
      });
    }
    return macro.map((m) => ({
      ...m,
      atualPct: total > 0 ? Number(((m.atualVal / total) * 100).toFixed(1)) : 0,
      metaPct: Number(m.metaPct.toFixed(1))
    }));
  }, [settings.targets, portfolioAllTotals.total, enrichedAssets, bondRows]);

  // Planejador completo de Aporte & Rebalanceamento
  const aportePlanner = useMemo(() => {
    const aporteTotal = Math.max(0, parseLocaleNumber(aporteInput, 0));
    const usdBrl = Math.max(0.1, safeNum(settings.usdBrl, 5.75));
    const targets = settings.targets || DEFAULT_TARGETS;

    const tAcao = safeNum(targets['AÇÃO'], 0) + safeNum(targets['BDR'], 0);
    const tFii = safeNum(targets['FII'], 0);
    const tEtf = safeNum(targets['ETF'], 0) + safeNum(targets['STOCK'], 0) + safeNum(targets['REIT'], 0);
    const tRf = safeNum(targets['RENDA FIXA'], 0);
    const tReserva = safeNum(targets['TESOURO RESERVA'], 0);
    const sumMacro = Math.max(0.01, tAcao + tFii + tEtf + tRf + tReserva);

    const curAcao = enrichedAssets.filter((a) => a.classe === 'AÇÃO' || a.classe === 'BDR').reduce((s, a) => s + a.valorBRL, 0);
    const curFii = enrichedAssets.filter((a) => a.classe === 'FII').reduce((s, a) => s + a.valorBRL, 0);
    const curEtf = enrichedAssets.filter((a) => a.classe === 'ETF' || a.classe === 'STOCK' || a.classe === 'REIT').reduce((s, a) => s + a.valorBRL, 0);
    const curReserva =
      bondRows.filter((b) => b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
      enrichedAssets.filter((a) => a.classe === 'TESOURO RESERVA').reduce((s, a) => s + a.valorBRL, 0);
    const curRf =
      bondRows.filter((b) => !b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
      enrichedAssets.filter((a) => a.classe === 'RENDA FIXA').reduce((s, a) => s + a.valorBRL, 0);

    let budgetAcoes = aporteTotal * (tAcao / sumMacro);
    let budgetFiis = aporteTotal * (tFii / sumMacro);
    let budgetEtf = aporteTotal * (tEtf / sumMacro);
    let budgetRf = aporteTotal * (tRf / sumMacro);
    let budgetReserva = aporteTotal * (tReserva / sumMacro);

    if (aporteMode === 'rebalancear' && portfolioAllTotals.total > 0) {
      const totalAfter = portfolioAllTotals.total + aporteTotal;
      const dA = Math.max(0, totalAfter * (tAcao / sumMacro) - curAcao);
      const dF = Math.max(0, totalAfter * (tFii / sumMacro) - curFii);
      const dE = Math.max(0, totalAfter * (tEtf / sumMacro) - curEtf);
      const dR = Math.max(0, totalAfter * (tRf / sumMacro) - curRf);
      const dRes = Math.max(0, totalAfter * (tReserva / sumMacro) - curReserva);
      const dSum = dA + dF + dE + dR + dRes;
      if (dSum > 0) {
        budgetAcoes = aporteTotal * (dA / dSum);
        budgetFiis = aporteTotal * (dF / dSum);
        budgetEtf = aporteTotal * (dE / dSum);
        budgetRf = aporteTotal * (dR / dSum);
        budgetReserva = aporteTotal * (dRes / dSum);
      }
    }

    const maxAcoes = Math.max(1, Math.min(20, Math.round(parseLocaleNumber(settings.maxAcoesAporte, 6))));
    const msMinAcoes =
      settings.msMinAcoes === '' || settings.msMinAcoes === null || settings.msMinAcoes === undefined
        ? -999
        : parseLocaleNumber(settings.msMinAcoes, 0);
    const hasDyMinAcoes =
      settings.dyMinAcoes !== '' && settings.dyMinAcoes !== null && settings.dyMinAcoes !== undefined;
    const dyMinAcoes = hasDyMinAcoes ? parseLocaleNumber(settings.dyMinAcoes, 0) : null;
    const gordonMinAcoes =
      settings.gordonMinAcoes !== '' && settings.gordonMinAcoes !== null && settings.gordonMinAcoes !== undefined
        ? parseLocaleNumber(settings.gordonMinAcoes, safeNum(settings.spreadRealGordon, 6.5))
        : safeNum(settings.spreadRealGordon, 6.5);
    const exigirGordon = Boolean(settings.exigirGordonNoRanking);
    const exigirRoe = Boolean(settings.exigirRoeNoRanking);
    const diversificarSetor = settings.diversificarSetorAcoes !== false;
    const criterio = settings.criterioRankingAcoes || 'bazin_proj';

    const scoredStocks = valuationRows
      .filter((v) => v.cotacao > 0)
      .map((v) => {
        const msBazin = v.calc.margemBazinPct;
        const margemRank =
          criterio === 'conservador'
            ? v.calc.margemConservadoraPct
            : criterio === 'dy_proj'
            ? v.calc.dyProjPct
            : criterio === 'gordon_ipca'
            ? safeNum(v.calc.gordonIpcaSheetPct, -999)
            : msBazin;
        const tetoRank =
          criterio === 'conservador' ? v.calc.tetoConservador : v.calc.precoTetoBazin;
        const passaMs = !v.calc.papeisSuspeito && v.calc.precoTetoBazin > 0 && msBazin >= msMinAcoes;
        const passaDy = !hasDyMinAcoes || v.calc.dyProjPct >= dyMinAcoes;
        const passaRoe = !exigirRoe || v.calc.hasRoe;
        const passaGordon =
          !exigirGordon ||
          (!v.calc.hasRoe && !exigirRoe) ||
          (v.calc.gordonIpcaSheetPct !== null && v.calc.gordonIpcaSheetPct >= gordonMinAcoes);
        return {
          ...v,
          msBazin,
          margemRank,
          tetoRank,
          passaMs,
          passaDy,
          passaRoe,
          passaGordon,
          weightScore: Math.max(0.5, msBazin)
        };
      })
      .sort((a, b) => {
        if (Boolean(a.calc.papeisSuspeito) !== Boolean(b.calc.papeisSuspeito)) {
          return a.calc.papeisSuspeito ? 1 : -1;
        }
        return b.margemRank - a.margemRank;
      });

    const strictStocks = scoredStocks.filter(
      (s) => s.passaMs && s.passaDy && s.passaRoe && s.passaGordon
    );

    const chosenStocks = [];
    const usedSectors = new Set();
    for (const st of strictStocks) {
      if (chosenStocks.length >= maxAcoes) break;
      const secKey = String(st.setor || 'Geral').toLowerCase();
      if (diversificarSetor && usedSectors.has(secKey)) continue;
      chosenStocks.push(st);
      usedSectors.add(secKey);
    }

    const acoesAlloc = allocateEqualWithLeftover(
      chosenStocks,
      budgetAcoes,
      settings.rateioAcoesModo || 'igual'
    );

    const maxFiis = Math.max(1, Math.min(20, Math.round(parseLocaleNumber(settings.maxFiisAporte, 6))));
    const hasMsMinFiis = settings.msMinFiis !== '' && settings.msMinFiis !== null && settings.msMinFiis !== undefined;
    const msMinFiis = hasMsMinFiis ? parseLocaleNumber(settings.msMinFiis, 0) : 0;
    const hasDyMinFiis = settings.dyMinFiis !== '' && settings.dyMinFiis !== null && settings.dyMinFiis !== undefined;
    const dyMinFiis = hasDyMinFiis ? parseLocaleNumber(settings.dyMinFiis, 0) : null;
    const hasPvpMaxFiis = settings.pvpMaxFiis !== '' && settings.pvpMaxFiis !== null && settings.pvpMaxFiis !== undefined;
    const pvpMaxFiis = hasPvpMaxFiis ? parseLocaleNumber(settings.pvpMaxFiis, 1.1) : null;

    const scoredFiis = fiiValuationRows
      .filter((f) => f.cotacao > 0)
      .map((f) => {
        const passaMs = f.calc.precoTeto > 0 && f.calc.margemPct >= msMinFiis;
        const passaDy = !hasDyMinFiis || f.calc.dyProjPct >= dyMinFiis;
        const passaPvp = !hasPvpMaxFiis || !f.calc.hasPvp || f.calc.pvpVal <= pvpMaxFiis;
        return {
          ...f,
          passaMs,
          passaDy,
          passaPvp,
          weightScore: Math.max(0.5, f.calc.margemPct)
        };
      })
      .sort((a, b) => b.calc.margemPct - a.calc.margemPct);

    const strictFiis = scoredFiis.filter((f) => f.passaMs && f.passaDy && f.passaPvp);
    const chosenFiis = strictFiis.slice(0, maxFiis);

    const fiisAlloc = allocateEqualWithLeftover(
      chosenFiis,
      budgetFiis,
      settings.rateioFiisModo || 'igual'
    );

    const totalEtfPeso = etfsListConfig.reduce((s, e) => s + Math.max(0, safeNum(e.peso, 0)), 0) || 1;
    const budgetEtfUsd = budgetEtf / usdBrl;
    const allowFractional = settings.etfsIntFracionado !== false;

    const etfsPlan = etfsListConfig.map((e) => {
      const pesoNorm = Math.max(0, safeNum(e.peso, 0)) / totalEtfPeso;
      const cotUsd = Math.max(0, parseLocaleNumber(e.cotacaoUsd, 0));
      const targetUsd = budgetEtfUsd * pesoNorm;
      let cotas = 0;
      let gastoUsd = 0;
      if (cotUsd > 0 && targetUsd > 0) {
        if (allowFractional) {
          cotas = targetUsd / cotUsd;
          gastoUsd = targetUsd;
        } else {
          cotas = Math.floor(targetUsd / cotUsd);
          gastoUsd = cotas * cotUsd;
        }
      }
      return {
        ...e,
        pesoPct: pesoNorm * 100,
        cotUsd,
        targetUsd,
        cotas,
        gastoUsd,
        gastoBrl: gastoUsd * usdBrl
      };
    });

    const etfsGastoUsd = etfsPlan.reduce((s, e) => s + e.gastoUsd, 0);
    const etfsGastoBrl = etfsPlan.reduce((s, e) => s + e.gastoBrl, 0);
    const etfsSobraBrl = Math.max(0, budgetEtf - etfsGastoBrl);

    const sobrasAcumuladas = acoesAlloc.sobra + fiisAlloc.sobra + etfsSobraBrl;
    const rfFinal = settings.sobrasParaRf !== false ? budgetRf + sobrasAcumuladas : budgetRf;
    const sobraLivre = settings.sobrasParaRf !== false ? 0 : sobrasAcumuladas;

    return {
      aporteTotal,
      usdBrl,
      budgetAcoes,
      budgetFiis,
      budgetEtf,
      budgetRf,
      budgetReserva,
      acoesPlan: acoesAlloc.allocations,
      acoesGasto: acoesAlloc.gastoTotal,
      acoesSobra: acoesAlloc.sobra,
      acoesElegiveisCount: strictStocks.length,
      acoesSuspeitasCount: scoredStocks.filter((v) => v.calc.papeisSuspeito).length,
      fiisPlan: fiisAlloc.allocations,
      fiisGasto: fiisAlloc.gastoTotal,
      fiisSobra: fiisAlloc.sobra,
      fiisElegiveisCount: strictFiis.length,
      etfsPlan,
      etfsGastoUsd,
      etfsGastoBrl,
      etfsSobraBrl,
      sobrasAcumuladas,
      rfFinal,
      reservaFinal: budgetReserva,
      sobraLivre,
      totalAlocado: acoesAlloc.gastoTotal + fiisAlloc.gastoTotal + etfsGastoBrl + rfFinal + budgetReserva
    };
  }, [
    aporteInput,
    aporteMode,
    settings,
    etfsListConfig,
    enrichedAssets,
    bondRows,
    portfolioAllTotals.total,
    valuationRows,
    fiiValuationRows
  ]);

  // Proventos & IR
  const currentMonthKey = getMonthKey(getTodayISO());

  const divYearsList = useMemo(() => {
    const curYear = String(new Date().getFullYear());
    const set = new Set([curYear]);
    dividends.forEach((d) => {
      const y = String(d.data || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) set.add(y);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [dividends]);

  const divSummary = useMemo(() => {
    const yearItems = dividends
      .filter((d) => String(d.data || '').startsWith(divYearFilter))
      .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));

    let recebidos = 0;
    let projetados = 0;
    const monthly = MONTH_NAMES_PT.map((label) => ({ label, Recebido: 0, Projetado: 0 }));
    const payerMap = new Map();

    yearItems.forEach((d) => {
      const val = safeNum(d.valor, 0);
      const dt = parseLocalDate(d.data);
      const mIdx = Math.max(0, Math.min(11, dt.getMonth()));
      if (d.status === 'PROJETADO') {
        projetados += val;
        monthly[mIdx].Projetado = Number((monthly[mIdx].Projetado + val).toFixed(2));
      } else {
        recebidos += val;
        monthly[mIdx].Recebido = Number((monthly[mIdx].Recebido + val).toFixed(2));
      }
      const tk = String(d.ticker || 'OUTRO').toUpperCase();
      payerMap.set(tk, (payerMap.get(tk) || 0) + val);
    });

    const topPayers = Array.from(payerMap.entries())
      .map(([ticker, total]) => ({ ticker, total: Number(total.toFixed(2)) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    return { items: yearItems, recebidos, projetados, monthly, topPayers };
  }, [dividends, divYearFilter]);

  const irSalesSummary = useMemo(() => {
    const vendasAcoesMes = transactions
      .filter(
        (t) =>
          t.tipo === 'VENDA' &&
          t.classe === 'AÇÃO' &&
          getMonthKey(t.data) === currentMonthKey
      )
      .reduce((s, t) => s + safeNum(t.qtd, 0) * safeNum(t.preco, 0), 0);
    const limite = 20000;
    const pct = Math.min(100, (vendasAcoesMes / limite) * 100);
    return {
      vendasAcoesMes,
      limite,
      pct,
      restante: Math.max(0, limite - vendasAcoesMes),
      ultrapassou: vendasAcoesMes > limite
    };
  }, [transactions, currentMonthKey]);

  // Auto-snapshot 1x/dia se ativado (só se houver ativos ou títulos reais)
  useEffect(() => {
    if (!user || !settings.autoSnapshotOnOpen || autoSnapDoneRef.current) return;
    if ((assets.length === 0 && bonds.length === 0) || portfolioAllTotals.total <= 0) return;
    const today = getTodayISO();
    if (portfolioSnapshots.some((s) => s.date === today)) {
      autoSnapDoneRef.current = true;
      return;
    }
    autoSnapDoneRef.current = true;
    const next = [
      ...portfolioSnapshots,
      {
        date: today,
        total: Number(portfolioAllTotals.total.toFixed(2)),
        invested: Number(portfolioAllTotals.cost.toFixed(2)),
        auto: true
      }
    ].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    setPortfolioSnapshots(next);
    persistDoc('snapshots', { items: next });
  }, [user, settings.autoSnapshotOnOpen, assets.length, bonds.length, portfolioAllTotals.total, portfolioAllTotals.cost, portfolioSnapshots, persistDoc]);

  // ============================================================================
  // HANDLERS DE AÇÃO BIDIRECIONAIS (DASHBOARD ↔ ORDENS ↔ VALUATION ↔ GRÁFICO)
  // ============================================================================
  const handleRegisterSnapshot = () => {
    if ((assets.length === 0 && bonds.length === 0) || portfolioAllTotals.total <= 0) {
      showToast('Adicione ativos ou títulos antes de registrar um marco.', 'warning');
      return;
    }
    const today = getTodayISO();
    const snap = {
      date: today,
      total: Number(portfolioAllTotals.total.toFixed(2)),
      invested: Number(portfolioAllTotals.cost.toFixed(2)),
      auto: false
    };
    const next = [...portfolioSnapshots.filter((s) => s.date !== today), snap].sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );
    setPortfolioSnapshots(next);
    persistDoc('snapshots', { items: next }, `Marco de ${formatDateBR(today)} registrado!`);
  };

  const handleAddManualSnapshot = (e) => {
    e.preventDefault();
    const date = manualSnapForm.date || getTodayISO();
    const total = parseLocaleNumber(manualSnapForm.total, 0);
    const invested =
      manualSnapForm.invested !== '' ? parseLocaleNumber(manualSnapForm.invested, 0) : total;
    if (total <= 0) {
      showToast('Informe um valor válido de patrimônio para o marco.', 'warning');
      return;
    }
    const snap = {
      date,
      total: Number(total.toFixed(2)),
      invested: Number(invested.toFixed(2)),
      auto: false
    };
    const next = [...portfolioSnapshots.filter((s) => s.date !== date), snap].sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );
    setPortfolioSnapshots(next);
    persistDoc('snapshots', { items: next }, `Marco manual (${formatDateBR(date)}) salvo!`);
    setManualSnapForm({ date: getTodayISO(), total: '', invested: '' });
  };

  const handleDeleteSnapshot = (dateStr) => {
    const next = portfolioSnapshots.filter((s) => s.date !== dateStr);
    setPortfolioSnapshots(next);
    persistDoc('snapshots', { items: next }, 'Marco excluído.');
  };

  const handleLoadDemo = () => {
    const applyDemo = () => {
      setAssets(DEMO_ASSETS);
      setBonds(DEMO_BONDS);
      setValuationItems(DEMO_VALUATION);
      setFiiValuationItems(DEMO_FIIS);
      persistDoc('assets', { items: DEMO_ASSETS });
      persistDoc('bonds', { items: DEMO_BONDS });
      persistDoc('valuation', { items: DEMO_VALUATION });
      persistDoc('fiis_valuation', { items: DEMO_FIIS }, 'Dados de exemplo carregados!');
      syncTodaySnapshot(DEMO_ASSETS, DEMO_BONDS, DEMO_VALUATION, DEMO_FIIS, settingsRef.current);
    };
    if (assets.length > 0 || bonds.length > 0 || valuationItems.length > 0) {
      setConfirmState({
        title: 'Substituir por dados de exemplo?',
        description: 'Isso substituirá seus ativos, títulos e valuation atuais pelos dados fictícios de demonstração.',
        confirmLabel: 'Carregar Exemplo',
        tone: 'emerald',
        onConfirm: applyDemo
      });
    } else {
      applyDemo();
    }
  };

  const handleNormalizeTargets = () => {
    const cur = settings.targets || DEFAULT_TARGETS;
    const total = ASSET_CLASSES.reduce((s, c) => s + Math.max(0, safeNum(cur[c], 0)), 0);
    if (total <= 0) {
      const next = { ...settings, targets: { ...DEFAULT_TARGETS } };
      setSettings(next);
      persistDoc('settings', next, 'Metas restauradas para 25/25/15/35 (100%).');
      return;
    }
    const nextTargets = {};
    let maxClass = ASSET_CLASSES[0];
    let maxVal = -1;
    let sum = 0;
    ASSET_CLASSES.forEach((c) => {
      const raw = (Math.max(0, safeNum(cur[c], 0)) / total) * 100;
      const rounded = Math.round(raw * 10) / 10;
      nextTargets[c] = rounded;
      sum += rounded;
      if (rounded > maxVal) {
        maxVal = rounded;
        maxClass = c;
      }
    });
    const diff = Number((100 - sum).toFixed(1));
    nextTargets[maxClass] = Number(Math.max(0, nextTargets[maxClass] + diff).toFixed(1));
    const next = { ...settings, targets: nextTargets };
    setSettings(next);
    persistDoc('settings', next, 'Metas normalizadas para exatamente 100%!');
  };

  const handleApplyStrategyTargets = () => {
    const next = { ...settings, targets: { ...DEFAULT_TARGETS } };
    setSettings(next);
    persistDoc('settings', next, 'Meta padrão aplicada: 25% Ação / 25% FII / 15% ETF / 35% RF.');
  };

  const handleCopyAportePlan = async () => {
    const lines = [
      `Plano de Aporte — Carteira Danillo (${formatDateBR(getTodayISO())})`,
      `Aporte Total: ${formatBRL(aportePlanner.aporteTotal)}`,
      ''
    ];
    if (aportePlanner.acoesPlan.length > 0) {
      lines.push(`AÇÕES (${formatBRL(aportePlanner.acoesGasto)}):`);
      aportePlanner.acoesPlan.forEach((a) => {
        if (a.cotas > 0) {
          lines.push(`- ${a.ticker}: ${a.cotas}x (~${formatBRL(a.gasto)}) | MS ${formatPct(a.msBazin)}`);
        }
      });
      lines.push('');
    }
    if (aportePlanner.fiisPlan.length > 0) {
      lines.push(`FIIs (${formatBRL(aportePlanner.fiisGasto)}):`);
      aportePlanner.fiisPlan.forEach((f) => {
        if (f.cotas > 0) {
          lines.push(`- ${f.ticker}: ${f.cotas}x (~${formatBRL(f.gasto)}) | MS ${formatPct(f.calc.margemPct)}`);
        }
      });
      lines.push('');
    }
    if (aportePlanner.etfsPlan.length > 0 && aportePlanner.etfsGastoBrl > 0) {
      lines.push(`ETFs INT. (${formatBRL(aportePlanner.etfsGastoBrl)} | ${formatUSD(aportePlanner.etfsGastoUsd)}):`);
      aportePlanner.etfsPlan.forEach((e) => {
        if (e.gastoUsd > 0) {
          lines.push(`- ${e.ticker}: ${e.cotas.toFixed(settings.etfsIntFracionado !== false ? 4 : 0)}x (${formatUSD(e.gastoUsd)})`);
        }
      });
      lines.push('');
    }
    if (aportePlanner.rfFinal > 0) {
      lines.push(`TESOURO / RF (inclui sobras): ${formatBRL(aportePlanner.rfFinal)}`);
    }
    if (aportePlanner.reservaFinal > 0) {
      lines.push(`TESOURO RESERVA: ${formatBRL(aportePlanner.reservaFinal)}`);
    }
    const text = lines.join('\n');
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedPlan(true);
      showToast('Plano de aporte copiado!', 'success');
      setTimeout(() => setCopiedPlan(false), 2500);
    } catch (err) {
      showToast('Não foi possível copiar automaticamente.', 'warning');
    }
  };

  /**
   * Salvar ativo via Dashboard (+ Novo Ativo / Editar):
   * - Grava em `assets`
   * - Cria ordem em `Compras & Ordens` (quando novo + marcado)
   * - Alimenta `Valuation` / `FIIs` / `ETFs` automaticamente (via dados buscados ou em background)
   * - Atualiza o marco do gráfico de hoje
   */
  const handleSaveAsset = async (assetObj, meta = {}) => {
    const curAssets = assetsRef.current || [];
    const curTx = transactionsRef.current || [];
    const exists = curAssets.some((a) => a.id === assetObj.id);
    const key = makePositionKey(assetObj.ticker, assetObj.corretora);

    let nextAssets;
    let nextTx = [...curTx];

    if (exists) {
      nextAssets = curAssets.map((a) => (a.id === assetObj.id ? assetObj : a));
      const matchingTx = curTx.filter((t) => makePositionKey(t.ticker, t.corretora) === key);
      if (matchingTx.length === 1) {
        const single = matchingTx[0];
        nextTx = curTx.map((t) =>
          t.id === single.id
            ? { ...t, qtd: assetObj.qtd, preco: assetObj.pm, classe: assetObj.classe, corretora: assetObj.corretora }
            : t
        );
        setTransactions(nextTx);
        transactionsRef.current = nextTx;
        persistDoc('transactions', { items: nextTx });
      }
    } else {
      const sameKeyIdx = curAssets.findIndex((a) => makePositionKey(a.ticker, a.corretora) === key);
      if (sameKeyIdx >= 0) {
        const prev = curAssets[sameKeyIdx];
        const totalQtd = safeNum(prev.qtd, 0) + safeNum(assetObj.qtd, 0);
        const totalCost = safeNum(prev.qtd, 0) * safeNum(prev.pm, 0) + safeNum(assetObj.qtd, 0) * safeNum(assetObj.pm, 0);
        const merged = {
          ...prev,
          qtd: Number(totalQtd.toFixed(6)),
          pm: totalQtd > 0 ? Number((totalCost / totalQtd).toFixed(4)) : assetObj.pm,
          atual: meta.hasLiveAtual ? assetObj.atual : prev.atual,
          dy: assetObj.dy || prev.dy,
          teto: assetObj.teto || prev.teto,
          setor: assetObj.setor || prev.setor
        };
        nextAssets = curAssets.map((a, i) => (i === sameKeyIdx ? merged : a));
      } else {
        nextAssets = [...curAssets, assetObj];
      }

      if (meta.registerOrder && assetObj.qtd > 0) {
        nextTx = [
          {
            id: generateId('tx'),
            data: getTodayISO(),
            tipo: 'COMPRA',
            ticker: assetObj.ticker,
            classe: assetObj.classe,
            corretora: assetObj.corretora,
            qtd: assetObj.qtd,
            preco: assetObj.pm,
            taxas: 0,
            obs: 'Adicionado via Dashboard'
          },
          ...curTx
        ];
        setTransactions(nextTx);
        transactionsRef.current = nextTx;
        persistDoc('transactions', { items: nextTx });
      }
    }

    setAssets(nextAssets);
    assetsRef.current = nextAssets;
    persistDoc(
      'assets',
      { items: nextAssets },
      exists
        ? `${assetObj.ticker} atualizado!`
        : meta.registerOrder
        ? `${assetObj.ticker} adicionado no Dashboard e em Compras & Ordens!`
        : `${assetObj.ticker} adicionado!`
    );

    if (meta.sheetResult?.found && meta.sheetResult?.sheetRecord) {
      upsertSheetRecordIntoStores(meta.sheetResult);
    }

    syncTodaySnapshot(nextAssets, bondsRef.current, valuationRef.current, fiiValuationRef.current, settingsRef.current);
    setAssetModalOpen(false);
    setEditingAsset(null);

    // Se ainda não tinha cotação/teto da planilha (usuário salvou rápido), busca em background!
    if (!meta.sheetResult?.found) {
      try {
        const bgRes = await lookupTickerAcrossSheets(assetObj.ticker, assetObj.classe, true);
        if (bgRes?.found) {
          upsertSheetRecordIntoStores(bgRes);
          showToast(`Dados vivos de ${assetObj.ticker} puxados de ${bgRes.source} e vinculados ao Valuation!`, 'success');
        }
      } catch (err) {
        // Falha silenciosa em background
      }
    }
  };

  /**
   * Excluir ativo diretamente do Dashboard:
   * - Remove de `assets`
   * - Remove as ordens vinculadas (`ticker|corretora`) de `Compras & Ordens`
   * - Atualiza/remove o marco de hoje no gráfico
   */
  const handleDeleteAsset = (assetObj) => {
    const key = makePositionKey(assetObj.ticker, assetObj.corretora);
    const linkedOrders = transactions.filter((t) => makePositionKey(t.ticker, t.corretora) === key);
    setConfirmState({
      title: `Excluir ${assetObj.ticker}?`,
      description:
        linkedOrders.length > 0
          ? `Remove ${assetObj.ticker} (${assetObj.corretora}) do Dashboard, exclui ${linkedOrders.length} ordem(ns) vinculada(s) em Compras & Ordens e atualiza o gráfico imediatamente.`
          : `Remove a posição de ${assetObj.ticker} (${assetObj.corretora}) e atualiza o gráfico imediatamente.`,
      confirmLabel: 'Excluir',
      onConfirm: () => {
        const nextAssets = assetsRef.current.filter((a) => a.id !== assetObj.id);
        setAssets(nextAssets);
        assetsRef.current = nextAssets;
        persistDoc('assets', { items: nextAssets });

        if (linkedOrders.length > 0) {
          const nextTx = transactionsRef.current.filter((t) => makePositionKey(t.ticker, t.corretora) !== key);
          setTransactions(nextTx);
          transactionsRef.current = nextTx;
          persistDoc('transactions', { items: nextTx });
        }

        syncTodaySnapshot(nextAssets, bondsRef.current, valuationRef.current, fiiValuationRef.current, settingsRef.current);
        showToast(`${assetObj.ticker} removido${linkedOrders.length > 0 ? ' (ordens vinculadas excluídas).' : '.'}`, 'success');
      }
    });
  };

  /**
   * Adicionar ou editar ordem em Compras & Ordens:
   * - Recalcula exatamente qtd & PM da posição (chaves antiga e nova!)
   * - Não sobrescreve a Cotação Atual com o preço pago (preserva/puxa cotação viva da planilha!)
   * - Atualiza/adiciona no Valuation automaticamente
   * - Atualiza o marco de hoje no gráfico
   */
  const handleSaveTransaction = async (e) => {
    e.preventDefault();
    const ticker = txForm.ticker.trim().toUpperCase();
    const corretora = txForm.corretora.trim() || defaultBroker;
    const qtd = parseLocaleNumber(txForm.qtd, 0);
    const preco = parseLocaleNumber(txForm.preco, 0);
    const taxas = Math.max(0, parseLocaleNumber(txForm.taxas, 0));
    if (!ticker || qtd <= 0 || preco <= 0) {
      showToast('Informe ticker, quantidade e preço válidos.', 'warning');
      return;
    }

    const guessed = inferAssetInfoFromTicker(ticker, settingsRef.current.etfsIntConfig);
    const classe = txForm.classe || guessed?.classe || 'AÇÃO';
    const curTx = transactionsRef.current || [];
    const curAssets = assetsRef.current || [];

    const txObj = {
      id: editingTxId || generateId('tx'),
      data: txForm.data || getTodayISO(),
      tipo: txForm.tipo || 'COMPRA',
      ticker,
      classe,
      corretora,
      qtd,
      preco,
      taxas,
      obs: txForm.obs.trim()
    };

    const newKey = makePositionKey(ticker, corretora);
    const oldTx = editingTxId ? curTx.find((t) => t.id === editingTxId) : null;
    const oldKey = oldTx ? makePositionKey(oldTx.ticker, oldTx.corretora) : null;

    let nextTx;
    let migratedLegacy = false;

    if (editingTxId) {
      nextTx = curTx.map((t) => (t.id === editingTxId ? txObj : t));
    } else {
      // Se já existia um ativo manual no Dashboard sem NENHUMA ordem ainda, migra como ordem inicial
      const priorOrdersForKey = curTx.filter((t) => makePositionKey(t.ticker, t.corretora) === newKey);
      const orphanAsset = curAssets.find((a) => makePositionKey(a.ticker, a.corretora) === newKey);
      if (txApplyPosition && priorOrdersForKey.length === 0 && orphanAsset && safeNum(orphanAsset.qtd, 0) > 0) {
        const openingTx = {
          id: generateId('tx'),
          data: txObj.data,
          tipo: 'COMPRA',
          ticker: orphanAsset.ticker,
          classe: orphanAsset.classe || classe,
          corretora: orphanAsset.corretora || corretora,
          qtd: safeNum(orphanAsset.qtd, 0),
          preco: safeNum(orphanAsset.pm, preco),
          taxas: 0,
          obs: 'Posição inicial (migrada automaticamente)'
        };
        nextTx = [txObj, openingTx, ...curTx];
        migratedLegacy = true;
      } else {
        nextTx = [txObj, ...curTx];
      }
    }

    setTransactions(nextTx);
    transactionsRef.current = nextTx;
    persistDoc('transactions', { items: nextTx });

    // Recalcula posição(ões) no Dashboard
    let nextAssets = [...curAssets];
    if (editingTxId || txApplyPosition) {
      const keysToRecompute = Array.from(new Set([newKey, oldKey].filter(Boolean)));
      keysToRecompute.forEach((k) => {
        const existingIdx = nextAssets.findIndex((a) => makePositionKey(a.ticker, a.corretora) === k);
        const existingAsset = existingIdx >= 0 ? nextAssets[existingIdx] : null;
        const recomputed = recomputePositionForKey(k, nextTx, existingAsset, defaultBroker);
        if (!recomputed) {
          if (existingIdx >= 0) {
            nextAssets = nextAssets.filter((_, i) => i !== existingIdx);
          }
        } else if (existingIdx >= 0) {
          nextAssets[existingIdx] = recomputed;
        } else {
          // Nova posição: usa cotação viva já carregada (se houver)
          const live = txLiveInfo?.found && txLiveInfo.ticker === recomputed.ticker ? txLiveInfo : null;
          nextAssets.push({
            ...recomputed,
            classe: live?.classe || recomputed.classe,
            moeda: live?.moeda || recomputed.moeda,
            atual: live?.cotacao > 0 ? live.cotacao : recomputed.atual,
            dy: live?.dy > 0 ? live.dy : 0,
            teto: live?.teto > 0 ? live.teto : 0,
            setor: live?.setor || ''
          });
        }
      });

      setAssets(nextAssets);
      assetsRef.current = nextAssets;
      persistDoc('assets', { items: nextAssets });
    }

    if (txLiveInfo?.found && txLiveInfo.ticker === ticker && txLiveInfo.sheetRecord) {
      upsertSheetRecordIntoStores(txLiveInfo);
    }

    syncTodaySnapshot(nextAssets, bondsRef.current, valuationRef.current, fiiValuationRef.current, settingsRef.current);

    showToast(
      editingTxId
        ? 'Ordem atualizada e Dashboard recalculado!'
        : migratedLegacy
        ? 'Ordem salva (posição anterior vinculada ao histórico) e Dashboard atualizado!'
        : 'Ordem salva e sincronizada com Dashboard!',
      'success'
    );

    const savedLiveFound = txLiveInfo?.found && txLiveInfo.ticker === ticker;
    setEditingTxId(null);
    setTxLiveInfo(null);
    txLastQueriedRef.current = '';
    setTxForm({
      data: getTodayISO(),
      tipo: 'COMPRA',
      ticker: '',
      classe: 'AÇÃO',
      corretora: defaultBroker,
      qtd: '',
      preco: '',
      taxas: '0',
      obs: ''
    });

    // Busca cotação/DY/teto/setor em background caso ainda não estivesse no Valuation/Planilha
    if (!savedLiveFound) {
      try {
        const bgRes = await lookupTickerAcrossSheets(ticker, classe, true);
        if (bgRes?.found) {
          upsertSheetRecordIntoStores(bgRes);
          showToast(`Cotação e teto de ${ticker} puxados de ${bgRes.source}!`, 'success');
        }
      } catch (err) {
        // Falha silenciosa
      }
    }
  };

  /**
   * Excluir ordem em Compras & Ordens:
   * - Remove da lista de ordens
   * - Recalcula imediatamente a posição no Dashboard (e REMOVE da 1ª tela se zerar!)
   * - Atualiza/remove o marco de hoje no gráfico
   */
  const handleDeleteTransaction = (txObj) => {
    const key = makePositionKey(txObj.ticker, txObj.corretora);
    const remainingForKey = transactions.filter((t) => t.id !== txObj.id && makePositionKey(t.ticker, t.corretora) === key);
    setConfirmState({
      title: `Excluir ordem de ${txObj.ticker}?`,
      description:
        remainingForKey.length === 0
          ? `Esta é a última ordem de ${txObj.ticker} (${txObj.corretora}). Ao excluir, o ativo também será removido da 1ª tela (Dashboard) e do gráfico de hoje.`
          : `Remove esta ordem e recalcula automaticamente a quantidade e preço médio de ${txObj.ticker} (${txObj.corretora}) no Dashboard.`,
      confirmLabel: 'Excluir e Sincronizar',
      onConfirm: () => {
        const nextTx = transactionsRef.current.filter((x) => x.id !== txObj.id);
        setTransactions(nextTx);
        transactionsRef.current = nextTx;
        persistDoc('transactions', { items: nextTx });

        const curAssets = assetsRef.current || [];
        const existingIdx = curAssets.findIndex((a) => makePositionKey(a.ticker, a.corretora) === key);
        const existingAsset = existingIdx >= 0 ? curAssets[existingIdx] : null;
        const recomputed = recomputePositionForKey(key, nextTx, existingAsset, defaultBroker);
        let nextAssets = [...curAssets];

        if (!recomputed) {
          nextAssets = curAssets.filter((a) => makePositionKey(a.ticker, a.corretora) !== key);
        } else if (existingIdx >= 0) {
          nextAssets[existingIdx] = recomputed;
        }

        setAssets(nextAssets);
        assetsRef.current = nextAssets;
        persistDoc('assets', { items: nextAssets });
        syncTodaySnapshot(nextAssets, bondsRef.current, valuationRef.current, fiiValuationRef.current, settingsRef.current);

        showToast(
          !recomputed
            ? `${txObj.ticker} removido das ordens e do Dashboard!`
            : `Ordem excluída e posição de ${txObj.ticker} recalculada!`,
          'success'
        );
      }
    });
  };

  const handleSaveDividend = (e) => {
    e.preventDefault();
    const ticker = divForm.ticker.trim().toUpperCase();
    const valor = parseLocaleNumber(divForm.valor, 0);
    if (!ticker || valor <= 0) {
      showToast('Informe ticker e valor do provento.', 'warning');
      return;
    }
    const obj = {
      id: editingDivId || generateId('div'),
      data: divForm.data || getTodayISO(),
      ticker,
      tipo: divForm.tipo,
      valor,
      status: divForm.status,
      corretora: divForm.corretora.trim() || defaultBroker
    };
    const next = editingDivId
      ? dividends.map((d) => (d.id === editingDivId ? obj : d))
      : [obj, ...dividends];
    setDividends(next);
    persistDoc('dividends', { items: next }, editingDivId ? 'Provento atualizado!' : 'Provento registrado!');
    setEditingDivId(null);
    setDivForm({
      data: getTodayISO(),
      ticker: '',
      tipo: 'DIVIDENDO',
      valor: '',
      status: 'RECEBIDO',
      corretora: defaultBroker
    });
  };

  const handleSaveBond = (e) => {
    e.preventDefault();
    const nome = bondForm.nome.trim();
    const valorAplicado = parseLocaleNumber(bondForm.valorAplicado, 0);
    if (!nome || valorAplicado <= 0) {
      showToast('Informe o nome e o valor aplicado do título.', 'warning');
      return;
    }
    const isReserva = bondForm.tipo === 'RESERVA' || Boolean(bondForm.isReserva);
    const obj = {
      id: editingBondId || generateId('bond'),
      nome,
      tipo: bondForm.tipo,
      isReserva,
      corretora: bondForm.corretora.trim() || defaultBroker,
      dataAplicacao: bondForm.dataAplicacao || getTodayISO(),
      vencimento: bondForm.vencimento || '2030-01-01',
      valorAplicado,
      taxa: parseLocaleNumber(bondForm.taxa, 0)
    };
    const next = editingBondId
      ? bonds.map((b) => (b.id === editingBondId ? obj : b))
      : [...bonds, obj];
    setBonds(next);
    bondsRef.current = next;
    persistDoc('bonds', { items: next }, editingBondId ? 'Título atualizado!' : 'Título adicionado!');
    syncTodaySnapshot(assetsRef.current, next, valuationRef.current, fiiValuationRef.current, settingsRef.current);
    setEditingBondId(null);
    setBondForm({
      nome: '',
      tipo: 'IPCA+',
      isReserva: false,
      corretora: defaultBroker,
      dataAplicacao: getTodayISO(),
      vencimento: '2035-05-15',
      valorAplicado: '',
      taxa: '6.5'
    });
  };

  const handleSaveValuation = (e) => {
    e.preventDefault();
    const ticker = valForm.ticker.trim().toUpperCase();
    if (!ticker) {
      showToast('Informe o ticker da empresa.', 'warning');
      return;
    }
    const cotacao = parseLocaleNumber(valForm.cotacao, 0);
    const lucroProj = parseLocaleNumber(valForm.lucroProj, 0);
    const papeis = parseLocaleNumber(valForm.papeis, 0, { integerHint: true });
    if (papeis <= 0 || (papeis === 1 && lucroProj > 1000000)) {
      showToast('Informe um Nº de Papéis válido (Coluna D) antes de salvar.', 'warning');
      return;
    }
    const payoutParsed = parseOptionalRatio(valForm.payout);
    const roeParsed = parseOptionalRatio(valForm.roe);
    const dyExigParsed = parseOptionalNumber(valForm.dyExigido);
    const obj = {
      id: editingValId || generateId('val'),
      ticker,
      setor: valForm.setor.trim() || 'Geral',
      cotacao,
      lucroProj,
      papeis,
      payout: payoutParsed !== '' ? payoutParsed : 0.5,
      roe: roeParsed,
      dyExigido: dyExigParsed !== '' && dyExigParsed > 0 ? dyExigParsed : ''
    };
    const next = editingValId
      ? valuationItems.map((v) => (v.id === editingValId ? obj : v))
      : [...valuationItems.filter((v) => String(v.ticker || '').toUpperCase() !== ticker), obj];
    setValuationItems(next);
    valuationRef.current = next;
    persistDoc('valuation', { items: next }, `${ticker} salvo e refletido no Dashboard!`);
    syncTodaySnapshot(assetsRef.current, bondsRef.current, next, fiiValuationRef.current, settingsRef.current);
    setEditingValId(null);
    setStockLookupHint('');
    setValForm({
      ticker: '',
      setor: '',
      cotacao: '',
      lucroProj: '',
      papeis: '',
      payout: '',
      roe: '',
      dyExigido: ''
    });
  };

  const handleSaveFiiValuation = (e) => {
    e.preventDefault();
    const ticker = fiiForm.ticker.trim().toUpperCase();
    if (!ticker) {
      showToast('Informe o ticker do FII.', 'warning');
      return;
    }
    const obj = {
      id: editingFiiId || generateId('fii'),
      ticker,
      segmento: fiiForm.segmento.trim() || 'FII',
      cotacao: parseLocaleNumber(fiiForm.cotacao, 0),
      divMensalProj: parseLocaleNumber(fiiForm.divMensalProj, 0),
      dyAlvo: parseOptionalNumber(fiiForm.dyAlvo),
      pvp: parseOptionalNumber(fiiForm.pvp)
    };
    const next = editingFiiId
      ? fiiValuationItems.map((f) => (f.id === editingFiiId ? obj : f))
      : [...fiiValuationItems.filter((f) => String(f.ticker || '').toUpperCase() !== ticker), obj];
    setFiiValuationItems(next);
    fiiValuationRef.current = next;
    persistDoc('fiis_valuation', { items: next }, `${ticker} salvo e refletido no Dashboard!`);
    syncTodaySnapshot(assetsRef.current, bondsRef.current, valuationRef.current, next, settingsRef.current);
    setEditingFiiId(null);
    setFiiLookupHint('');
    setFiiForm({
      ticker: '',
      segmento: '',
      cotacao: '',
      divMensalProj: '',
      dyAlvo: '',
      pvp: ''
    });
  };

  const handleImportValuationStocksCsv = () => {
    const parsed = parseCsvValuationStocks(csvValStocks);
    if (parsed.length === 0) {
      showToast('Use: TICKER,SETOR,COTACAO,LUCRO_PROJ,PAPEIS,PAYOUT,ROE[,DY_EXIGIDO]', 'warning');
      return;
    }
    const next = csvValReplace
      ? parsed
      : [...valuationItems.filter((v) => !parsed.some((p) => p.ticker === v.ticker)), ...parsed];
    setValuationItems(next);
    valuationRef.current = next;
    persistDoc('valuation', { items: next }, `${parsed.length} ação(ões) importada(s) da planilha!`);
    syncTodaySnapshot(assetsRef.current, bondsRef.current, next, fiiValuationRef.current, settingsRef.current);
    setCsvValStocks('');
  };

  const handleImportValuationFiisCsv = () => {
    const parsed = parseCsvValuationFiis(csvValFiis);
    if (parsed.length === 0) {
      showToast('Use: TICKER,SEGMENTO,COTACAO,DIV_MENSAL[,DY_ALVO,PVP]', 'warning');
      return;
    }
    const next = csvValReplace
      ? parsed
      : [...fiiValuationItems.filter((f) => !parsed.some((p) => p.ticker === f.ticker)), ...parsed];
    setFiiValuationItems(next);
    fiiValuationRef.current = next;
    persistDoc('fiis_valuation', { items: next }, `${parsed.length} FII(s) importado(s) da planilha!`);
    syncTodaySnapshot(assetsRef.current, bondsRef.current, valuationRef.current, next, settingsRef.current);
    setCsvValFiis('');
  };

  const handleImportCsv = () => {
    const parsed = parseCsvAssets(csvText, defaultBroker);
    if (parsed.length === 0) {
      showToast('Nenhuma linha válida encontrada. Use TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO', 'warning');
      return;
    }
    let next;
    if (csvMode === 'replace') {
      next = parsed;
    } else {
      const map = new Map(assets.map((a) => [makePositionKey(a.ticker, a.corretora), a]));
      parsed.forEach((item) => {
        const key = makePositionKey(item.ticker, item.corretora);
        const existing = map.get(key);
        map.set(key, existing ? { ...item, id: existing.id } : item);
      });
      next = Array.from(map.values());
    }
    setAssets(next);
    assetsRef.current = next;
    persistDoc('assets', { items: next }, `${parsed.length} ativo(s) importado(s) via CSV!`);
    syncTodaySnapshot(next, bondsRef.current, valuationRef.current, fiiValuationRef.current, settingsRef.current);
    setCsvText('');
  };

  const handleExportCsv = () => {
    const header = 'TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO,MOEDA,SETOR';
    const lines = enrichedAssets.map((a) =>
      [a.ticker, a.classe, a.corretora, a.qtd, a.pm, a.atual, Number(a.dy.toFixed(2)), Number(a.teto.toFixed(2)), a.moeda || 'BRL', a.setor || ''].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `carteira-danillo-${getTodayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('CSV exportado!', 'success');
  };

  const handleExportJson = () => {
    const backup = {
      app: 'Carteira Danillo',
      version: 3,
      exportedAt: new Date().toISOString(),
      settings,
      assets,
      transactions,
      dividends,
      portfolioSnapshots,
      bonds,
      valuationItems,
      fiiValuationItems
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup-carteira-danillo-${getTodayISO()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON baixado!', 'success');
  };

  const handleImportJsonFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || typeof parsed !== 'object') throw new Error('JSON inválido');
        if (parsed.settings) {
          const merged = normalizeSettings(parsed.settings);
          setSettings(merged);
          persistDoc('settings', merged);
        }
        if (Array.isArray(parsed.assets)) {
          setAssets(parsed.assets);
          persistDoc('assets', { items: parsed.assets });
        }
        if (Array.isArray(parsed.transactions)) {
          setTransactions(parsed.transactions);
          persistDoc('transactions', { items: parsed.transactions });
        }
        if (Array.isArray(parsed.dividends)) {
          setDividends(parsed.dividends);
          persistDoc('dividends', { items: parsed.dividends });
        }
        if (Array.isArray(parsed.portfolioSnapshots)) {
          setPortfolioSnapshots(parsed.portfolioSnapshots);
          persistDoc('snapshots', { items: parsed.portfolioSnapshots });
        }
        if (Array.isArray(parsed.bonds)) {
          setBonds(parsed.bonds);
          persistDoc('bonds', { items: parsed.bonds });
        }
        if (Array.isArray(parsed.valuationItems)) {
          setValuationItems(parsed.valuationItems);
          persistDoc('valuation', { items: parsed.valuationItems });
        }
        if (Array.isArray(parsed.fiiValuationItems)) {
          setFiiValuationItems(parsed.fiiValuationItems);
          persistDoc('fiis_valuation', { items: parsed.fiiValuationItems });
        }
        showToast('Backup JSON restaurado com sucesso!', 'success');
      } catch (err) {
        showToast('Arquivo JSON inválido ou corrompido.', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc'
    }));
  };

  const handleSaveSettings = () => {
    persistDoc('settings', settings, 'Configurações salvas na nuvem!');
  };

  const handleAddEtfRow = () => {
    const ticker = newEtfTicker.trim().toUpperCase();
    if (!ticker) return;
    setSettings((prev) => {
      const list = Array.isArray(prev.etfsIntConfig) ? [...prev.etfsIntConfig] : [...DEFAULT_ETFS_INT];
      if (list.some((e) => String(e.ticker || '').toUpperCase() === ticker)) {
        return prev;
      }
      list.push({ id: generateId('etf'), ticker, peso: 0, cotacaoUsd: 100, dy: 0 });
      return { ...prev, etfsIntConfig: list };
    });
    setNewEtfTicker('');
  };

  const handleResetPortfolio = () => {
    setConfirmState({
      title: 'Zerar toda a carteira?',
      description: 'Todos os ativos, ordens, proventos, títulos, valuation e marcos da sua conta serão apagados permanentemente.',
      confirmLabel: 'Zerar Tudo',
      onConfirm: () => {
        setAssets([]);
        setTransactions([]);
        setDividends([]);
        setPortfolioSnapshots([]);
        setBonds([]);
        setValuationItems([]);
        setFiiValuationItems([]);
        persistDoc('assets', { items: [] });
        persistDoc('transactions', { items: [] });
        persistDoc('dividends', { items: [] });
        persistDoc('snapshots', { items: [] });
        persistDoc('bonds', { items: [] });
        persistDoc('valuation', { items: [] });
        persistDoc('fiis_valuation', { items: [] }, 'Carteira zerada com sucesso.');
      }
    });
  };

  const jumpToValuationTicker = (targetSubTab) => {
    setValuationSubTab(targetSubTab || 'acoes');
    setActiveTab('valuation');
  };

  // ============================================================================
  // BLOQUEIO DE TELA SE NÃO ESTIVER LOGADO COM GOOGLE
  // ============================================================================
  if (!user) {
    return (
      <>
        <GoogleLoginGate
          authLoading={authLoading}
          firebaseReady={Boolean(auth)}
          authError={authError}
          onLogin={handleGoogleLogin}
        />
        <ToastBanner toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  const etfsPesoSum = etfsListConfig.reduce((s, e) => s + safeNum(e.peso, 0), 0);

  // ============================================================================
  // RENDER PRINCIPAL AUTENTICADO
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#0b1120] border-r border-slate-800/80 p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-2 py-3 mb-4 border-b border-slate-800/70">
          <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500/20 to-sky-500/20 border border-emerald-500/30">
            <Wallet className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-tight truncate">Carteira Danillo</div>
            <div className="text-[11px] text-emerald-400/90 font-medium">Terminal Integrado v3.1</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
          <div className="px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              {cloudStatus === 'error' ? (
                <CloudOff className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              )}
              Nuvem
            </span>
            <span
              className={`font-semibold ${
                cloudStatus === 'connected'
                  ? 'text-emerald-400'
                  : cloudStatus === 'syncing'
                  ? 'text-sky-400'
                  : 'text-rose-400'
              }`}
            >
              {cloudStatus === 'connected'
                ? 'Online'
                : cloudStatus === 'syncing'
                ? 'Sincronizando'
                : cloudStatus === 'error'
                ? 'Erro'
                : 'Local'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-2">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt="Avatar"
                className="w-8 h-8 rounded-full border border-slate-700"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-200">
                {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {user.displayName || 'Investidor'}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogout}
            className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair e zerar dados
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0b1120]/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="text-sm font-bold text-white flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-400" />
            Carteira Danillo
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMaskValues((m) => !m)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
            aria-label="Ocultar ou mostrar valores"
          >
            {maskValues ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleGoogleLogout}
            className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300"
            aria-label="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0b1120] border-b border-slate-800 px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-900/60 text-slate-400 border border-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Área Principal */}
      <main className="flex-1 min-w-0 px-4 py-5 sm:px-7 lg:px-9 overflow-y-auto">
        <div className="max-w-[1520px] mx-auto space-y-6 pb-10">
          {/* Topo Global */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Dashboard'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Abas sincronizadas entre si • Corretora padrão: <span className="text-emerald-300 font-semibold">{defaultBroker}</span>
                {sheetStatus.lastSync ? ` • Último sync planilhas: ${sheetStatus.lastSync}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => syncAllPortfolioFromSheets(false)}
                disabled={syncingSheets}
                className="px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition"
                title="Puxa cotações atuais, DY, preço-teto e setor de todos os ativos nas 2 Planilhas Google"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                {syncingSheets ? 'Atualizando...' : 'Atualizar Cotações'}
              </button>
              <button
                type="button"
                onClick={fetchUsdBrl}
                disabled={fetchingUsd}
                className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 tabular-nums transition"
              >
                <DollarSign className="w-3.5 h-3.5" />
                USD R$ {safeNum(settings.usdBrl, 5.75).toFixed(2).replace('.', ',')}
                <RefreshCw className={`w-3 h-3 ${fetchingUsd ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={fetchIpca12m}
                disabled={fetchingIpca}
                className="px-3 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-xs font-semibold flex items-center gap-1.5 tabular-nums transition"
              >
                <Percent className="w-3.5 h-3.5" />
                IPCA {safeNum(settings.ipca12m, 4.5).toFixed(2).replace('.', ',')}%
                <RefreshCw className={`w-3 h-3 ${fetchingIpca ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setMaskValues((m) => !m)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                {maskValues ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {maskValues ? 'Mostrar' : 'Ocultar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingAsset(null);
                  setAssetModalOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-emerald-950/40 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Novo Ativo
              </button>
            </div>
          </div>

          {cloudError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  Erro de sincronização Firestore: <strong>{cloudError}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('config')}
                className="underline font-semibold whitespace-nowrap"
              >
                Ver Config
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 1: DASHBOARD                                               */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Aviso rápido se houver ativos sem cotação puxada da planilha */}
              {unlinkedPriceCount > 0 && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong>{unlinkedPriceCount} ativo(s)</strong> ainda estão usando o preço médio como cotação atual (sem vínculo com Valuation/Planilhas).
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={syncingSheets}
                    onClick={() => syncAllPortfolioFromSheets(false)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-semibold flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                    Puxar Cotações &amp; Teto agora
                  </button>
                </div>
              )}

              {/* Filtros Multi-Corretora / Classe / Busca */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase text-slate-500 px-2">Corretora:</span>
                  {brokersList.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBroker(b)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                        selectedBroker === b
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="TODAS">Todas as classes</option>
                    {ASSET_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar ticker/setor..."
                      className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-xs text-white w-44 sm:w-52 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Estado vazio amigável */}
              {assets.length === 0 && bonds.length === 0 && (
                <div className="rounded-2xl bg-gradient-to-br from-[#0e1525] to-[#0b1322] border border-dashed border-emerald-500/30 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      Sua conta Google está pronta e limpa!
                    </h3>
                    <p className="text-xs text-slate-400 max-w-xl">
                      Ao adicionar um ativo aqui, ele já preenche classe, cotação atual, DY e preço-teto automaticamente pelas planilhas e sincroniza com Compras &amp; Ordens e Valuation.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAsset(null);
                        setAssetModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                    >
                      Adicionar Ativo
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('csv')}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                    >
                      Importar CSV
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadDemo}
                      className="px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-semibold transition"
                    >
                      Carregar Exemplo
                    </button>
                  </div>
                </div>
              )}

              {/* 4 KPI Cards Principais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <KpiCard
                  title="Patrimônio Total"
                  value={formatBRL(scopeSummary.patrimonio, maskValues)}
                  subtitle={`Consolidado (${selectedBroker}) com cotações vivas`}
                  icon={Wallet}
                  accentClass="text-emerald-400"
                  glowClass="from-emerald-500/15"
                />
                <KpiCard
                  title="Capital Investido"
                  value={formatBRL(scopeSummary.investido, maskValues)}
                  subtitle={`Custo de aquisição • ${scopeSummary.ativosCount} posição(ões)`}
                  icon={Briefcase}
                  accentClass="text-sky-400"
                  glowClass="from-sky-500/15"
                />
                <KpiCard
                  title="Ganho / Perda (vs Custo)"
                  value={formatSignedBRL(scopeSummary.lucro, maskValues)}
                  subtitle={`${formatPct(scopeSummary.rentabPct)} sobre custo`}
                  icon={
                    scopeSummary.lucro > 0.005
                      ? ArrowUpRight
                      : scopeSummary.lucro < -0.005
                      ? ArrowDownRight
                      : Minus
                  }
                  valueClass={
                    scopeSummary.lucro > 0.005
                      ? 'text-emerald-400'
                      : scopeSummary.lucro < -0.005
                      ? 'text-rose-400'
                      : 'text-sky-300'
                  }
                  accentClass={
                    scopeSummary.lucro > 0.005
                      ? 'text-emerald-400'
                      : scopeSummary.lucro < -0.005
                      ? 'text-rose-400'
                      : 'text-sky-400'
                  }
                  glowClass={
                    scopeSummary.lucro > 0.005
                      ? 'from-emerald-500/15'
                      : scopeSummary.lucro < -0.005
                      ? 'from-rose-500/15'
                      : 'from-sky-500/15'
                  }
                />
                <KpiCard
                  title="Renda Passiva Projetada"
                  value={formatBRL(scopeSummary.rendaMensal, maskValues)}
                  subtitle={`${formatBRL(scopeSummary.rendaAnual, maskValues)}/ano • DY ${scopeSummary.dyCarteira.toFixed(2).replace('.', ',')}%`}
                  icon={Calendar}
                  valueClass="text-amber-300"
                  accentClass="text-amber-400"
                  glowClass="from-amber-500/15"
                />
              </div>

              {/* 4 KPIs Secundários */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Tesouro Reserva</div>
                    <div className="text-sm font-bold text-sky-300 tabular-nums mt-0.5">
                      {formatBRL(totalBondsReservaLiquid, maskValues)}
                    </div>
                  </div>
                  <Shield className="w-4 h-4 text-sky-400/70" />
                </div>

                <div className="bg-[#0e1525] border border-slate-800/80 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Tesouro &amp; RF Total (Líq.)</div>
                    <div className="text-sm font-bold text-teal-300 tabular-nums mt-0.5">
                      {formatBRL(totalBondsLiquid, maskValues)}
                    </div>
                  </div>
                  <Landmark className="w-4 h-4 text-teal-400/70" />
                </div>

                <div className="bg-[#0e1525] border border-slate-800/80 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Exposição Dólar</div>
                    <div className="text-sm font-bold text-amber-300 tabular-nums mt-0.5">
                      {formatBRL(scopeSummary.exposicaoUsdBRL, maskValues)}
                    </div>
                  </div>
                  <Globe className="w-4 h-4 text-amber-400/70" />
                </div>

                <div className="bg-[#0e1525] border border-slate-800/80 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Abaixo do Teto</div>
                    <div className="text-sm font-bold text-emerald-300 tabular-nums mt-0.5">
                      {scopeSummary.abaixoDoTetoCount} ativo(s)
                    </div>
                  </div>
                  <Target className="w-4 h-4 text-emerald-400/70" />
                </div>
              </div>

              {/* Primeira Linha de Gráficos */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        Evolução Patrimonial vs Benchmarks
                      </h3>
                      <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                        <span>{portfolioSnapshots.length} marco(s) salvo(s) • Hoje acompanha sua carteira ao vivo</span>
                        {evolutionSeries.length >= 2 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                              snapshotTrend.status === 'Crescendo'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : snapshotTrend.status === 'Caindo'
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {snapshotTrend.status} ({formatPct(snapshotTrend.pct)})
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['7D', '30D', '90D', 'TUDO'].map((rng) => (
                        <button
                          key={rng}
                          type="button"
                          onClick={() => setChartRange(rng)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            chartRange === rng
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          {rng}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleRegisterSnapshot}
                        className="ml-1 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[11px] font-semibold flex items-center gap-1 transition"
                      >
                        <Camera className="w-3 h-3" />
                        Marco Hoje
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {[
                      { key: 'cdi', label: 'CDI', color: 'amber' },
                      { key: 'ipca', label: 'IPCA', color: 'sky' },
                      { key: 'ibov', label: 'IBOV', color: 'violet' }
                    ].map((bm) => {
                      const active = showBenchmarks[bm.key];
                      const activeStyle =
                        bm.color === 'amber'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : bm.color === 'sky'
                          ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                          : 'bg-violet-500/15 text-violet-300 border-violet-500/40';
                      return (
                        <button
                          key={bm.key}
                          type="button"
                          onClick={() => setShowBenchmarks((prev) => ({ ...prev, [bm.key]: !prev[bm.key] }))}
                          className={`px-2.5 py-0.5 rounded-full border font-semibold transition ${
                            active
                              ? activeStyle
                              : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                          }`}
                        >
                          {bm.label}
                        </button>
                      );
                    })}
                  </div>

                  {evolutionSeries.length === 0 ? (
                    <EmptyChartState
                      icon={Activity}
                      title="Sem histórico patrimonial ainda"
                      description="Adicione seus ativos ou clique em Marco Hoje para iniciar a curva de evolução."
                      actionLabel="Adicionar Ativo"
                      onAction={() => {
                        setEditingAsset(null);
                        setAssetModalOpen(true);
                      }}
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <ComposedChart data={evolutionSeries} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
                        <defs>
                          <linearGradient id="patrimonioGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 10 }} />
                        <YAxis
                          stroke="#64748b"
                          tick={{ fontSize: 11 }}
                          width={58}
                          tickFormatter={(v) => formatCompactBRL(v, maskValues)}
                        />
                        <Tooltip content={<CustomChartTooltip maskValues={maskValues} />} />
                        <Area
                          type="monotone"
                          dataKey="Patrimônio"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fill="url(#patrimonioGrad)"
                        />
                        <Line
                          type="monotone"
                          dataKey="Investido"
                          stroke="#94a3b8"
                          strokeDasharray="4 4"
                          strokeWidth={1.6}
                          dot={false}
                        />
                        {showBenchmarks.cdi && (
                          <Line type="monotone" dataKey="CDI" stroke="#f59e0b" strokeWidth={1.6} dot={false} />
                        )}
                        {showBenchmarks.ipca && (
                          <Line type="monotone" dataKey="IPCA" stroke="#38bdf8" strokeWidth={1.6} dot={false} />
                        )}
                        {showBenchmarks.ibov && (
                          <Line type="monotone" dataKey="IBOV" stroke="#8b5cf6" strokeWidth={1.6} dot={false} />
                        )}
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Donut Alocação */}
                <div className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <PieChartIcon className="w-4 h-4 text-sky-400" />
                      Alocação Atual
                    </h3>
                    <div className="flex gap-1">
                      {[
                        { id: 'classe', label: 'Classe' },
                        { id: 'corretora', label: 'Corretora' },
                        { id: 'moeda', label: 'Moeda' }
                      ].map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setAllocView(v.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition ${
                            allocView === v.id
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {allocData.length === 0 ? (
                    <EmptyChartState
                      icon={PieChartIcon}
                      title="Sem alocação para exibir"
                      description="Adicione ativos ou títulos de Renda Fixa."
                    />
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={190}>
                        <RePieChart>
                          <Pie
                            data={allocData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={52}
                            outerRadius={80}
                            paddingAngle={2}
                            stroke="none"
                          >
                            {allocData.map((entry) => (
                              <Cell key={entry.name} fill={entry.fill} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomChartTooltip maskValues={maskValues} />} />
                        </RePieChart>
                      </ResponsiveContainer>
                      <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                        {allocData.map((item) => {
                          const totalSum = allocData.reduce((s, d) => s + d.value, 0) || 1;
                          const pct = (item.value / totalSum) * 100;
                          return (
                            <div key={item.name} className="flex items-center justify-between text-xs gap-2">
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: item.fill }}
                                />
                                <span className="text-slate-300 truncate">{item.name}</span>
                              </span>
                              <span className="text-slate-200 font-semibold tabular-nums shrink-0">
                                {pct.toFixed(1).replace('.', ',')}%
                                <span className="text-slate-500 font-normal ml-1.5">
                                  ({formatCompactBRL(item.value, maskValues)})
                                </span>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Segunda Linha de Gráficos: Rentabilidade & Atual vs Meta */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    Top Rentabilidade por Ativo (%)
                  </h3>
                  {topPerformanceData.length === 0 ? (
                    <EmptyChartState
                      icon={TrendingUp}
                      title="Sem posições com custo"
                      description="Cadastre preço médio e puxe a cotação atual para comparar ativos."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height={230}>
                      <BarChart data={topPerformanceData} margin={{ left: 0, right: 12 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="ticker" stroke="#cbd5e1" tick={{ fontSize: 10, fontWeight: 600 }} />
                        <YAxis
                          stroke="#64748b"
                          tick={{ fontSize: 10 }}
                          tickFormatter={(v) => `${v}%`}
                          width={46}
                        />
                        <ReferenceLine y={0} stroke="#475569" />
                        <Tooltip
                          content={
                            <CustomChartTooltip
                              maskValues={false}
                              valueFormatter={(v) => formatPct(v)}
                            />
                          }
                        />
                        <Bar dataKey="rentabPct" name="Rentab." radius={[5, 5, 0, 0]}>
                          {topPerformanceData.map((d) => (
                            <Cell key={d.ticker} fill={d.rentabPct >= 0 ? '#10b981' : '#f43f5e'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Scale className="w-4 h-4 text-violet-400" />
                      Atual vs Meta de Alocação (%)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('config')}
                      className="text-[11px] text-violet-300 hover:text-violet-200 underline"
                    >
                      Ajustar metas
                    </button>
                  </div>
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={classTargetComparison} margin={{ left: 0, right: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="classe" stroke="#cbd5e1" tick={{ fontSize: 10 }} />
                      <YAxis
                        stroke="#64748b"
                        tick={{ fontSize: 10 }}
                        tickFormatter={(v) => `${v}%`}
                        width={42}
                      />
                      <Tooltip
                        content={
                          <CustomChartTooltip
                            maskValues={false}
                            valueFormatter={(v) => `${safeNum(v, 0).toFixed(1).replace('.', ',')}%`}
                          />
                        }
                      />
                      <Bar dataKey="atualPct" name="Atual" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="metaPct" name="Meta" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Planejador Rápido de Aporte */}
              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-emerald-400" />
                      Planejador de Aporte Mensal
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Distribui entre Ações, FIIs, ETFs e Tesouro usando os filtros da aba Valuation &amp; Gordon.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
                      <span className="text-[11px] text-slate-400">R$</span>
                      <DecimalInput
                        emitString
                        value={aporteInput}
                        onValueChange={(v) => setAporteInput(v)}
                        placeholder="2000"
                        className="w-24 bg-transparent text-xs font-bold text-emerald-300 tabular-nums focus:outline-none"
                      />
                    </div>
                    <select
                      value={aporteMode}
                      onChange={(e) => setAporteMode(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200"
                    >
                      <option value="meta_fixa">Meta Fixa (%)</option>
                      <option value="rebalancear">Rebalancear (só atrasadas)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleCopyAportePlan}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      {copiedPlan ? <Check className="w-3.5 h-3.5" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                      {copiedPlan ? 'Copiado!' : 'Copiar Plano'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="text-[10px] uppercase text-emerald-400 font-semibold">Ações ({aportePlanner.acoesPlan.length})</div>
                    <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.acoesGasto, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Orç.: {formatBRL(aportePlanner.budgetAcoes, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="text-[10px] uppercase text-sky-400 font-semibold">FIIs ({aportePlanner.fiisPlan.length})</div>
                    <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.fiisGasto, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Orç.: {formatBRL(aportePlanner.budgetFiis, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="text-[10px] uppercase text-amber-400 font-semibold">ETFs Int.</div>
                    <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.etfsGastoBrl, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatUSD(aportePlanner.etfsGastoUsd, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="text-[10px] uppercase text-teal-400 font-semibold">Tesouro / RF</div>
                    <div className="text-sm font-bold text-teal-300 tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.rfFinal, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Sobras: {formatBRL(aportePlanner.sobrasAcumuladas, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                    <div className="text-[10px] uppercase text-indigo-400 font-semibold">Reserva</div>
                    <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.reservaFinal, maskValues)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('valuation')}
                      className="text-[10px] text-emerald-400 hover:underline mt-0.5"
                    >
                      Ver detalhes &amp; filtros →
                    </button>
                  </div>
                </div>
              </div>

              {/* Tabela Consolidada de Posições */}
              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-950/50 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">
                    Posições Consolidadas ({filteredAssets.length})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1" />
                    Cotações, DY e Teto ligados ao Valuation • Clique no ticker para abrir
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[940px]">
                    <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3 cursor-pointer hover:text-white" onClick={() => handleSort('ticker')}>
                          <span className="inline-flex items-center gap-1">Ativo <ArrowUpDown className="w-3 h-3" /></span>
                        </th>
                        <th className="px-4 py-3">Classe / Corretora</th>
                        <th className="px-4 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('qtd')}>Qtd</th>
                        <th className="px-4 py-3 text-right">PM</th>
                        <th className="px-4 py-3 text-right">Atual (Live)</th>
                        <th className="px-4 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('valorBRL')}>
                          <span className="inline-flex items-center gap-1">Saldo BRL <ArrowUpDown className="w-3 h-3" /></span>
                        </th>
                        <th className="px-4 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('rentabPct')}>
                          <span className="inline-flex items-center gap-1">Lucro / % <ArrowUpDown className="w-3 h-3" /></span>
                        </th>
                        <th className="px-4 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('pesoPct')}>Peso</th>
                        <th className="px-4 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('dy')}>DY</th>
                        <th className="px-4 py-3 text-center">Teto</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredAssets.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                            Nenhum ativo corresponde aos filtros selecionados.
                          </td>
                        </tr>
                      ) : (
                        filteredAssets.map((a) => (
                          <tr key={a.id} className="hover:bg-slate-800/30 transition">
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() =>
                                  jumpToValuationTicker(
                                    a.targetValTab || (a.classe === 'FII' ? 'fiis' : a.moeda === 'USD' ? 'etfs' : 'acoes')
                                  )
                                }
                                className="font-bold text-white hover:text-emerald-300 transition text-left"
                                title="Abrir na aba Valuation & Gordon"
                              >
                                {a.ticker}
                              </button>
                              <div className="text-[10px] text-slate-400">
                                {a.setor || 'Geral'} • {a.moeda}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                                style={{
                                  borderColor: `${CLASS_COLORS[a.classe] || '#64748b'}55`,
                                  color: CLASS_COLORS[a.classe] || '#cbd5e1',
                                  backgroundColor: `${CLASS_COLORS[a.classe] || '#64748b'}1a`
                                }}
                              >
                                {a.classe}
                              </span>
                              <div className="text-[10px] text-slate-400 mt-0.5">{a.corretora}</div>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                              {a.qtd.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-400">
                              {a.moeda === 'USD' ? formatUSD(a.pm, maskValues) : formatBRL(a.pm, maskValues)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              <div className="text-slate-200 font-semibold">
                                {a.moeda === 'USD' ? formatUSD(a.atual, maskValues) : formatBRL(a.atual, maskValues)}
                              </div>
                              <div className="text-[9px] flex items-center justify-end gap-1 mt-0.5">
                                {a.isLivePrice ? (
                                  <span className="text-emerald-400 font-semibold">● {a.linkedSource}</span>
                                ) : a.precoIgualPm ? (
                                  <span className="text-amber-400">● Sem cotação</span>
                                ) : (
                                  <span className="text-slate-500">Manual</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums font-bold text-white">
                              {formatBRL(a.valorBRL, maskValues)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              <div className={a.lucroBRL >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                                {formatSignedBRL(a.lucroBRL, maskValues)}
                              </div>
                              <div className={`text-[10px] ${a.rentabPct >= 0 ? 'text-emerald-400/80' : 'text-rose-400/80'}`}>
                                {formatPct(a.rentabPct)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                              {a.pesoPct.toFixed(1).replace('.', ',')}%
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-amber-300 font-semibold">
                              {a.dy.toFixed(2).replace('.', ',')}%
                            </td>
                            <td className="px-4 py-3 text-center">
                              {a.teto > 0 ? (
                                <div className="space-y-0.5">
                                  <div className="text-[10px] tabular-nums text-slate-200 font-semibold">
                                    {a.moeda === 'USD' ? formatUSD(a.teto, maskValues) : formatBRL(a.teto, maskValues)}
                                  </div>
                                  <span
                                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                      a.statusTeto === 'COMPRA'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                    }`}
                                  >
                                    {a.statusTeto === 'COMPRA' ? 'COMPRA' : 'ACIMA'}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-600">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAsset(a);
                                    setAssetModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                  title="Editar ativo"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAsset(a)}
                                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                  title="Excluir ativo e ordens vinculadas"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 2: TESOURO & RENDA FIXA                                    */}
          {/* ============================================================== */}
          {activeTab === 'tesouro' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiCard
                  title="Total Renda Fixa (Líq.)"
                  value={formatBRL(totalBondsAllLiquid, maskValues)}
                  subtitle={`Aplicado: ${formatBRL(totalBondsAllCost, maskValues)}`}
                  icon={Landmark}
                  valueClass="text-teal-300"
                  accentClass="text-teal-400"
                  glowClass="from-teal-500/15"
                />
                <KpiCard
                  title="Tesouro Reserva (Liquidez)"
                  value={formatBRL(totalBondsReservaAllLiquid, maskValues)}
                  subtitle="Reserva de emergência / oportunidade"
                  icon={Shield}
                  valueClass="text-sky-300"
                  accentClass="text-sky-400"
                  glowClass="from-sky-500/15"
                />
                <KpiCard
                  title="Longo Prazo (IPCA+ / Pré / CDI)"
                  value={formatBRL(totalBondsLpAllLiquid, maskValues)}
                  subtitle={`Estimado com IPCA ${safeNum(settings.ipca12m, 4.5).toFixed(2).replace('.', ',')}% | Selic ${safeNum(settings.selicAnual, 12.25).toFixed(2).replace('.', ',')}%`}
                  icon={Clock}
                  valueClass="text-emerald-300"
                  accentClass="text-emerald-400"
                  glowClass="from-emerald-500/15"
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <form
                  onSubmit={handleSaveBond}
                  className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3 h-fit"
                >
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-teal-400" />
                    {editingBondId ? 'Editar Título' : 'Adicionar Título / RF'}
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="col-span-2">
                      <label className="text-[10px] text-slate-400 block mb-1">Nome do Título</label>
                      <input
                        type="text"
                        required
                        value={bondForm.nome}
                        onChange={(e) => setBondForm((f) => ({ ...f, nome: e.target.value }))}
                        placeholder="Ex.: Tesouro IPCA+ 2035"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Tipo</label>
                      <select
                        value={bondForm.tipo}
                        onChange={(e) =>
                          setBondForm((f) => ({
                            ...f,
                            tipo: e.target.value,
                            isReserva: e.target.value === 'RESERVA' ? true : f.isReserva
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="IPCA+">IPCA+</option>
                        <option value="SELIC">SELIC</option>
                        <option value="RESERVA">TESOURO RESERVA</option>
                        <option value="PREFIXADO">PREFIXADO</option>
                        <option value="CDI">CDI / CDB</option>
                        <option value="LCI/LCA">LCI/LCA (Isento)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Corretora</label>
                      <input
                        type="text"
                        list="bond-broker-list"
                        value={bondForm.corretora}
                        onChange={(e) => setBondForm((f) => ({ ...f, corretora: e.target.value }))}
                        placeholder={defaultBroker}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                      <datalist id="bond-broker-list">
                        {BROKER_SUGGESTIONS.map((b) => (
                          <option key={b} value={b} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Data Aplicação</label>
                      <input
                        type="date"
                        value={bondForm.dataAplicacao}
                        onChange={(e) => setBondForm((f) => ({ ...f, dataAplicacao: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Vencimento</label>
                      <input
                        type="date"
                        value={bondForm.vencimento}
                        onChange={(e) => setBondForm((f) => ({ ...f, vencimento: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Valor Aplicado (R$)</label>
                      <DecimalInput
                        emitString
                        required
                        value={bondForm.valorAplicado}
                        onValueChange={(v) => setBondForm((f) => ({ ...f, valorAplicado: v }))}
                        placeholder="1500,00"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Taxa (% / % CDI)</label>
                      <DecimalInput
                        emitString
                        required
                        value={bondForm.taxa}
                        onValueChange={(v) => setBondForm((f) => ({ ...f, taxa: v }))}
                        placeholder="6,5 ou 100"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(bondForm.isReserva || bondForm.tipo === 'RESERVA')}
                      onChange={(e) => setBondForm((f) => ({ ...f, isReserva: e.target.checked }))}
                      className="rounded accent-sky-500"
                    />
                    Classificar como Tesouro Reserva / Liquidez
                  </label>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition"
                    >
                      {editingBondId ? 'Atualizar Título' : 'Salvar Título'}
                    </button>
                    {editingBondId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBondId(null);
                          setBondForm({
                            nome: '',
                            tipo: 'IPCA+',
                            isReserva: false,
                            corretora: defaultBroker,
                            dataAplicacao: getTodayISO(),
                            vencimento: '2035-05-15',
                            valorAplicado: '',
                            taxa: '6.5'
                          });
                        }}
                        className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>

                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 bg-slate-950/50 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      Carteira de Títulos ({filteredBondRows.length})
                    </span>
                    <div className="flex gap-1.5">
                      {[
                        { id: 'TODOS', label: 'Todos' },
                        { id: 'RESERVA', label: 'Reserva' },
                        { id: 'LONGO_PRAZO', label: 'Longo Prazo' }
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setBondFilter(f.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            bondFilter === f.id
                              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[760px]">
                      <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Título</th>
                          <th className="px-4 py-3">Tipo / Taxa</th>
                          <th className="px-4 py-3">Aplicação / Venc.</th>
                          <th className="px-4 py-3 text-right">Aplicado</th>
                          <th className="px-4 py-3 text-right">Bruto</th>
                          <th className="px-4 py-3 text-right">IR Est.</th>
                          <th className="px-4 py-3 text-right">Líquido</th>
                          <th className="px-4 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {filteredBondRows.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                              Nenhum título cadastrado nesta categoria.
                            </td>
                          </tr>
                        ) : (
                          filteredBondRows.map((b) => (
                            <tr key={b.id} className="hover:bg-slate-800/30">
                              <td className="px-4 py-3">
                                <div className="font-bold text-white flex items-center gap-1.5">
                                  {b.nome}
                                  {b.metrics.isReserva && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                      RESERVA
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {b.corretora} • {b.metrics.diasUteis} DU ({b.metrics.diasCorridos} dias)
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-slate-200 font-semibold">{b.tipo}</div>
                                <div className="text-[10px] text-teal-300 tabular-nums">
                                  {safeNum(b.taxa, 0).toFixed(2).replace('.', ',')}% (Efet.: {b.metrics.taxaEfetivaPct.toFixed(2).replace('.', ',')}% a.a.)
                                </div>
                              </td>
                              <td className="px-4 py-3 text-[11px] text-slate-300 tabular-nums">
                                <div>{formatDateBR(b.dataAplicacao)}</div>
                                <div className="text-slate-500">Venc.: {formatDateBR(b.vencimento)}</div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                                {formatBRL(b.valorAplicado, maskValues)}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                                {formatBRL(b.metrics.valorBruto, maskValues)}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-rose-300">
                                {b.metrics.isentoIR
                                  ? 'Isento'
                                  : `${formatBRL(b.metrics.valorIR, maskValues)} (${b.metrics.aliquotaIRPct.toFixed(1).replace('.', ',')}%)`}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                <div className="font-bold text-teal-300">
                                  {formatBRL(b.metrics.valorLiquido, maskValues)}
                                </div>
                                <div className="text-[10px] text-emerald-400">
                                  {formatPct(b.metrics.rentabLiquidaPct)}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingBondId(b.id);
                                      setBondForm({
                                        nome: b.nome,
                                        tipo: b.tipo,
                                        isReserva: Boolean(b.isReserva),
                                        corretora: b.corretora || defaultBroker,
                                        dataAplicacao: b.dataAplicacao,
                                        vencimento: b.vencimento,
                                        valorAplicado: formatNumForInput(b.valorAplicado),
                                        taxa: formatNumForInput(b.taxa)
                                      });
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = bondsRef.current.filter((x) => x.id !== b.id);
                                      setBonds(next);
                                      bondsRef.current = next;
                                      persistDoc('bonds', { items: next }, 'Título excluído.');
                                      syncTodaySnapshot(assetsRef.current, next, valuationRef.current, fiiValuationRef.current, settingsRef.current);
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 3: VALUATION & GORDON                                      */}
          {/* ============================================================== */}
          {activeTab === 'valuation' && (
            <div className="space-y-5">
              {/* Sub-abas */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'acoes', label: `Ações (${valuationItems.length})`, color: 'emerald' },
                    { id: 'fiis', label: `FIIs (${fiiValuationItems.length})`, color: 'sky' },
                    { id: 'etfs', label: `ETFs Int. (${etfsListConfig.length})`, color: 'amber' },
                    { id: 'importar', label: 'Planilhas Google / CSV', color: 'violet' }
                  ].map((tab) => {
                    const active = valuationSubTab === tab.id;
                    const activeCls =
                      tab.color === 'emerald'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : tab.color === 'sky'
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                        : tab.color === 'amber'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-violet-500/20 text-violet-300 border-violet-500/40';
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setValuationSubTab(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                          active
                            ? activeCls
                            : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={syncingSheets}
                    onClick={() => syncAllPortfolioFromSheets(false)}
                    className="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                    Atualizar Planilhas + Carteira
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Salvar Parâmetros
                  </button>
                </div>
              </div>

              {/* Parâmetros Globais de Valuation */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-4">
                <div>
                  <label className="text-[10px] uppercase text-slate-400 block mb-1">DY Bazin Global (%)</label>
                  <DecimalInput
                    allowEmpty={false}
                    min={0.5}
                    value={settings.dyExigidoBazin}
                    onValueChange={(val) => setSettings((s) => ({ ...s, dyExigidoBazin: val }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-emerald-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-slate-400 block mb-1">DY Alvo FII (%)</label>
                  <DecimalInput
                    allowEmpty={false}
                    min={0.5}
                    value={settings.dyAlvoFii}
                    onValueChange={(val) => setSettings((s) => ({ ...s, dyAlvoFii: val }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-sky-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-slate-400 block mb-1">Spread Real Gordon (%)</label>
                  <DecimalInput
                    allowEmpty={false}
                    min={1}
                    value={settings.spreadRealGordon}
                    onValueChange={(val) => setSettings((s) => ({ ...s, spreadRealGordon: val }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-violet-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-slate-400 block mb-1">Trava g_real Máx (%)</label>
                  <DecimalInput
                    allowEmpty={false}
                    min={0}
                    max={10}
                    value={settings.maxGRealGordon}
                    onValueChange={(val) => setSettings((s) => ({ ...s, maxGRealGordon: val }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-slate-400 block mb-1">Aporte Simulado (R$)</label>
                  <DecimalInput
                    emitString
                    value={aporteInput}
                    onValueChange={(val) => setAporteInput(val)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-amber-300 tabular-nums"
                  />
                </div>
              </div>

              {/* SUB-ABA 1: AÇÕES */}
              {valuationSubTab === 'acoes' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveValuation}
                    className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Calculator className="w-4 h-4 text-emerald-400" />
                        {editingValId ? 'Editar Ação no Valuation' : 'Adicionar Ação (Bazin Projetivo + Gordon IPCA+)'}
                      </h3>
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.usarDyGlobalAcoes !== false}
                          onChange={(e) => setSettings((s) => ({ ...s, usarDyGlobalAcoes: e.target.checked }))}
                          className="rounded accent-emerald-500"
                        />
                        Usar DY Bazin Global ({safeNum(settings.dyExigidoBazin, 6)}%) para todas
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                        <input
                          type="text"
                          required
                          value={valForm.ticker}
                          onChange={(e) => setValForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                          placeholder="BBSE3"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-[10px] text-slate-400 block mb-1">Setor</label>
                        <input
                          type="text"
                          value={valForm.setor}
                          onChange={(e) => setValForm((f) => ({ ...f, setor: e.target.value }))}
                          placeholder="Seguros"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Cotação (R$)</label>
                        <DecimalInput
                          emitString
                          required
                          value={valForm.cotacao}
                          onValueChange={(v) => setValForm((f) => ({ ...f, cotacao: v }))}
                          placeholder="35,50"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Lucro Proj.</label>
                        <DecimalInput
                          emitString
                          required
                          value={valForm.lucroProj}
                          onValueChange={(v) => setValForm((f) => ({ ...f, lucroProj: v }))}
                          placeholder="8200"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Nº Papéis (Col D)</label>
                        <DecimalInput
                          emitString
                          integerHint
                          required
                          value={valForm.papeis}
                          onValueChange={(v) => setValForm((f) => ({ ...f, papeis: v }))}
                          placeholder="1940"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Payout (0,4 / 40%)</label>
                        <DecimalInput
                          emitString
                          value={valForm.payout}
                          onValueChange={(v) => setValForm((f) => ({ ...f, payout: v }))}
                          placeholder="0,85"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">ROE (opcional)</label>
                        <DecimalInput
                          emitString
                          value={valForm.roe}
                          onValueChange={(v) => setValForm((f) => ({ ...f, roe: v }))}
                          placeholder="0,25"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">DY Indiv. (%)</label>
                        <DecimalInput
                          emitString
                          disabled={settings.usarDyGlobalAcoes !== false}
                          value={valForm.dyExigido}
                          onValueChange={(v) => setValForm((f) => ({ ...f, dyExigido: v }))}
                          placeholder="Global"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 disabled:opacity-40 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={syncingSheets}
                          onClick={() => fetchOneStockFromSheet(valForm.ticker, true)}
                          className="px-3 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition"
                        >
                          <Search className="w-3.5 h-3.5" />
                          Puxar {valForm.ticker || 'Ticker'} da Planilha 2
                        </button>
                        {stockLookupHint && (
                          <span className="text-[11px] text-emerald-300">{stockLookupHint}</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {editingValId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingValId(null);
                              setValForm({ ticker: '', setor: '', cotacao: '', lucroProj: '', papeis: '', payout: '', roe: '', dyExigido: '' });
                            }}
                            className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                        )}
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {editingValId ? 'Atualizar Ação' : 'Salvar Ação'}
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Filtros do Ranking / Rateio de Ações */}
                  <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-4 space-y-3">
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-emerald-400" />
                      Filtros &amp; Critério do Rateio de Ações
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Máx. Ações</label>
                        <DecimalInput
                          integerOnly
                          allowEmpty={false}
                          min={1}
                          max={20}
                          value={settings.maxAcoesAporte}
                          onValueChange={(v) => setSettings((s) => ({ ...s, maxAcoesAporte: v }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">MS Mín. Bazin (%)</label>
                        <DecimalInput
                          allowEmpty
                          value={settings.msMinAcoes}
                          onValueChange={(v) => setSettings((s) => ({ ...s, msMinAcoes: v }))}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">DY Proj. Mín. (%)</label>
                        <DecimalInput
                          allowEmpty
                          value={settings.dyMinAcoes}
                          onValueChange={(v) => setSettings((s) => ({ ...s, dyMinAcoes: v }))}
                          placeholder="Opcional"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Gordon Mín. (%)</label>
                        <DecimalInput
                          allowEmpty
                          value={settings.gordonMinAcoes}
                          onValueChange={(v) => setSettings((s) => ({ ...s, gordonMinAcoes: v }))}
                          placeholder="6,5"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Critério Ranking</label>
                        <select
                          value={settings.criterioRankingAcoes || 'bazin_proj'}
                          onChange={(e) => setSettings((s) => ({ ...s, criterioRankingAcoes: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value="bazin_proj">MS Bazin Proj.</option>
                          <option value="conservador">Menor Teto (Conserv.)</option>
                          <option value="dy_proj">Maior DY Proj.</option>
                          <option value="gordon_ipca">Gordon IPCA+</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Rateio</label>
                        <select
                          value={settings.rateioAcoesModo || 'igual'}
                          onChange={(e) => setSettings((s) => ({ ...s, rateioAcoesModo: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value="igual">Igualitário + sobras</option>
                          <option value="ms">Ponderado por MS</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.diversificarSetorAcoes !== false}
                          onChange={(e) => setSettings((s) => ({ ...s, diversificarSetorAcoes: e.target.checked }))}
                          className="rounded accent-emerald-500"
                        />
                        Máx. 1 ação por setor
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(settings.exigirRoeNoRanking)}
                          onChange={(e) => setSettings((s) => ({ ...s, exigirRoeNoRanking: e.target.checked }))}
                          className="rounded accent-emerald-500"
                        />
                        Exigir ROE preenchido
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(settings.exigirGordonNoRanking)}
                          onChange={(e) => setSettings((s) => ({ ...s, exigirGordonNoRanking: e.target.checked }))}
                          className="rounded accent-emerald-500"
                        />
                        Exigir Gordon ≥ mínimo
                      </label>
                    </div>
                  </div>

                  {/* Tabela de Valuation Ações */}
                  <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[960px]">
                      <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Ticker / Setor</th>
                          <th className="px-4 py-3 text-right">Cotação</th>
                          <th className="px-4 py-3 text-right">LPA / DPA</th>
                          <th className="px-4 py-3 text-right">DY Proj.</th>
                          <th className="px-4 py-3 text-right">Teto Bazin</th>
                          <th className="px-4 py-3 text-right">MS Bazin</th>
                          <th className="px-4 py-3 text-right">Gordon IPCA+</th>
                          <th className="px-4 py-3 text-right">P. Justo Gordon</th>
                          <th className="px-4 py-3 text-center">Status</th>
                          <th className="px-4 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {valuationRows.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                              Nenhuma ação cadastrada. Adicione acima ou importe na aba Planilhas Google / CSV.
                            </td>
                          </tr>
                        ) : (
                          [...valuationRows]
                            .sort((a, b) => b.calc.margemBazinPct - a.calc.margemBazinPct)
                            .map((v) => {
                              const owned = ownedQtyByTicker.get(String(v.ticker || '').toUpperCase());
                              return (
                                <tr key={v.id} className="hover:bg-slate-800/30">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold text-white">{v.ticker}</span>
                                      {owned && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                          Carteira: {owned.qtd.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-400">{v.setor}</div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                                    {formatBRL(v.cotacao)}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                                    <div>{formatBRL(v.calc.lpa)}</div>
                                    <div className="text-[10px] text-slate-500">DPA: {formatBRL(v.calc.dpa)}</div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-amber-300 font-semibold">
                                    {v.calc.dyProjPct.toFixed(2).replace('.', ',')}%
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums font-bold text-white">
                                    {v.calc.precoTetoBazin > 0 ? formatBRL(v.calc.precoTetoBazin) : '—'}
                                    <div className="text-[10px] font-normal text-slate-500">
                                      DY {v.calc.dyExigidoUsadoPct.toFixed(1).replace('.', ',')}%
                                    </div>
                                  </td>
                                  <td className={`px-4 py-3 text-right tabular-nums font-bold ${v.calc.margemBazinPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {v.calc.precoTetoBazin > 0 ? formatPct(v.calc.margemBazinPct) : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-violet-300">
                                    {v.calc.gordonIpcaSheetPct !== null
                                      ? `${v.calc.gordonIpcaSheetPct.toFixed(2).replace('.', ',')}%`
                                      : <span className="text-slate-600">Sem ROE</span>}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-sky-300">
                                    {v.calc.precoGordonReal ? formatBRL(v.calc.precoGordonReal) : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold border whitespace-nowrap ${
                                        v.calc.verdict === 'FORTE COMPRA'
                                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                          : v.calc.verdict === 'COMPRA'
                                          ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                          : v.calc.verdict === 'CONFERIR PAPÉIS'
                                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                      }`}
                                    >
                                      {v.calc.verdict}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="inline-flex gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingValId(v.id);
                                          setValForm({
                                            ticker: v.ticker,
                                            setor: v.setor || '',
                                            cotacao: formatNumForInput(v.cotacao),
                                            lucroProj: formatNumForInput(v.lucroProj),
                                            papeis: formatNumForInput(v.papeis),
                                            payout: formatNumForInput(v.payout),
                                            roe: v.roe !== '' && v.roe !== undefined && v.roe !== null ? formatNumForInput(v.roe) : '',
                                            dyExigido: v.dyExigido !== '' && v.dyExigido !== undefined ? formatNumForInput(v.dyExigido) : ''
                                          });
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                        title="Editar"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = valuationItems.filter((x) => x.id !== v.id);
                                          setValuationItems(next);
                                          valuationRef.current = next;
                                          persistDoc('valuation', { items: next }, `${v.ticker} removido.`);
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                        title="Excluir"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Rateio Sugerido de Ações */}
                  <div className="bg-[#0e1525] border border-emerald-500/30 rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-emerald-300">
                          Sugestão de Rateio — Ações ({formatBRL(aportePlanner.budgetAcoes, maskValues)})
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Gasto: {formatBRL(aportePlanner.acoesGasto, maskValues)} • Sobra p/ RF: {formatBRL(aportePlanner.acoesSobra, maskValues)} • Elegíveis: {aportePlanner.acoesElegiveisCount}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAportePlan}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold"
                      >
                        Copiar Plano Completo
                      </button>
                    </div>
                    {aportePlanner.acoesPlan.length === 0 ? (
                      <p className="text-xs text-amber-300">
                        Nenhuma ação passou nos filtros atuais (MS / DY / Gordon / ROE). Afrouxe os filtros acima ou adicione mais empresas.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {aportePlanner.acoesPlan.map((a) => (
                          <div key={a.ticker} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-white">{a.ticker}</div>
                              <div className="text-[10px] text-slate-400">
                                {a.setor} • MS {formatPct(a.msBazin)}
                              </div>
                            </div>
                            <div className="text-right tabular-nums">
                              <div className="text-xs font-bold text-emerald-300">
                                {a.cotas}x ({formatBRL(a.gasto, maskValues)})
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {formatBRL(a.cotacao)}/un
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUB-ABA 2: FIIs */}
              {valuationSubTab === 'fiis' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveFiiValuation}
                    className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-sky-400" />
                        {editingFiiId ? 'Editar FII' : 'Adicionar FII (Preço-Teto Projetivo)'}
                      </h3>
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.usarDyGlobalFiis !== false}
                          onChange={(e) => setSettings((s) => ({ ...s, usarDyGlobalFiis: e.target.checked }))}
                          className="rounded accent-sky-500"
                        />
                        Usar DY Alvo Global ({safeNum(settings.dyAlvoFii, 9.5)}%) para todos
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                        <input
                          type="text"
                          required
                          value={fiiForm.ticker}
                          onChange={(e) => setFiiForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                          placeholder="XPML11"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Segmento</label>
                        <input
                          type="text"
                          value={fiiForm.segmento}
                          onChange={(e) => setFiiForm((f) => ({ ...f, segmento: e.target.value }))}
                          placeholder="Shopping"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Cotação (R$)</label>
                        <DecimalInput
                          emitString
                          required
                          value={fiiForm.cotacao}
                          onValueChange={(v) => setFiiForm((f) => ({ ...f, cotacao: v }))}
                          placeholder="104,50"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Div. Mensal (R$)</label>
                        <DecimalInput
                          emitString
                          required
                          value={fiiForm.divMensalProj}
                          onValueChange={(v) => setFiiForm((f) => ({ ...f, divMensalProj: v }))}
                          placeholder="0,92"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">DY Alvo Indiv. (%)</label>
                        <DecimalInput
                          emitString
                          disabled={settings.usarDyGlobalFiis !== false}
                          value={fiiForm.dyAlvo}
                          onValueChange={(v) => setFiiForm((f) => ({ ...f, dyAlvo: v }))}
                          placeholder="Global"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 disabled:opacity-40 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">P/VP (opcional)</label>
                        <DecimalInput
                          emitString
                          value={fiiForm.pvp}
                          onValueChange={(v) => setFiiForm((f) => ({ ...f, pvp: v }))}
                          placeholder="0,93"
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={syncingSheets}
                          onClick={() => fetchOneFiiFromSheet(fiiForm.ticker, true)}
                          className="px-3 py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition"
                        >
                          <Search className="w-3.5 h-3.5" />
                          Puxar {fiiForm.ticker || 'FII'} da Planilha 1
                        </button>
                        {fiiLookupHint && (
                          <span className="text-[11px] text-sky-300">{fiiLookupHint}</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {editingFiiId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFiiId(null);
                              setFiiForm({ ticker: '', segmento: '', cotacao: '', divMensalProj: '', dyAlvo: '', pvp: '' });
                            }}
                            className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                        )}
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {editingFiiId ? 'Atualizar FII' : 'Salvar FII'}
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Filtros de FIIs */}
                  <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Máx. FIIs</label>
                      <DecimalInput
                        integerOnly
                        allowEmpty={false}
                        min={1}
                        max={20}
                        value={settings.maxFiisAporte}
                        onValueChange={(v) => setSettings((s) => ({ ...s, maxFiisAporte: v }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">MS Mín. (%)</label>
                      <DecimalInput
                        allowEmpty
                        value={settings.msMinFiis}
                        onValueChange={(v) => setSettings((s) => ({ ...s, msMinFiis: v }))}
                        placeholder="0"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">DY Mín. (%)</label>
                      <DecimalInput
                        allowEmpty
                        value={settings.dyMinFiis}
                        onValueChange={(v) => setSettings((s) => ({ ...s, dyMinFiis: v }))}
                        placeholder="Opcional"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">P/VP Máx.</label>
                      <DecimalInput
                        allowEmpty
                        value={settings.pvpMaxFiis}
                        onValueChange={(v) => setSettings((s) => ({ ...s, pvpMaxFiis: v }))}
                        placeholder="Opcional"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Rateio</label>
                      <select
                        value={settings.rateioFiisModo || 'igual'}
                        onChange={(e) => setSettings((s) => ({ ...s, rateioFiisModo: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="igual">Igualitário + sobras</option>
                        <option value="ms">Ponderado por MS</option>
                      </select>
                    </div>
                  </div>

                  {/* Tabela FIIs */}
                  <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[780px]">
                      <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                        <tr>
                          <th className="px-4 py-3">FII / Segmento</th>
                          <th className="px-4 py-3 text-right">Cotação</th>
                          <th className="px-4 py-3 text-right">Div. Mensal</th>
                          <th className="px-4 py-3 text-right">DY Proj.</th>
                          <th className="px-4 py-3 text-right">P/VP</th>
                          <th className="px-4 py-3 text-right">Preço-Teto</th>
                          <th className="px-4 py-3 text-right">Margem</th>
                          <th className="px-4 py-3 text-center">Status</th>
                          <th className="px-4 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {fiiValuationRows.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                              Nenhum FII cadastrado ainda.
                            </td>
                          </tr>
                        ) : (
                          [...fiiValuationRows]
                            .sort((a, b) => b.calc.margemPct - a.calc.margemPct)
                            .map((f) => {
                              const owned = ownedQtyByTicker.get(String(f.ticker || '').toUpperCase());
                              return (
                                <tr key={f.id} className="hover:bg-slate-800/30">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold text-white">{f.ticker}</span>
                                      {owned && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                          Carteira: {owned.qtd.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-400">{f.segmento}</div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">{formatBRL(f.cotacao)}</td>
                                  <td className="px-4 py-3 text-right tabular-nums text-slate-300">{formatBRL(f.divMensalProj)}</td>
                                  <td className="px-4 py-3 text-right tabular-nums text-amber-300 font-semibold">
                                    {f.calc.dyProjPct.toFixed(2).replace('.', ',')}%
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                                    {f.calc.hasPvp ? f.calc.pvpVal.toFixed(2).replace('.', ',') : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums font-bold text-white">
                                    {f.calc.precoTeto > 0 ? formatBRL(f.calc.precoTeto) : '—'}
                                    <div className="text-[10px] font-normal text-slate-500">
                                      Alvo {f.calc.dyAlvoPct.toFixed(1).replace('.', ',')}%
                                    </div>
                                  </td>
                                  <td className={`px-4 py-3 text-right tabular-nums font-bold ${f.calc.margemPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {f.calc.precoTeto > 0 ? formatPct(f.calc.margemPct) : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                        f.calc.elegivel
                                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                      }`}
                                    >
                                      {f.calc.verdict}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="inline-flex gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingFiiId(f.id);
                                          setFiiForm({
                                            ticker: f.ticker,
                                            segmento: f.segmento || '',
                                            cotacao: formatNumForInput(f.cotacao),
                                            divMensalProj: formatNumForInput(f.divMensalProj),
                                            dyAlvo: f.dyAlvo !== '' && f.dyAlvo !== undefined ? formatNumForInput(f.dyAlvo) : '',
                                            pvp: f.pvp !== '' && f.pvp !== undefined ? formatNumForInput(f.pvp) : ''
                                          });
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = fiiValuationItems.filter((x) => x.id !== f.id);
                                          setFiiValuationItems(next);
                                          fiiValuationRef.current = next;
                                          persistDoc('fiis_valuation', { items: next }, `${f.ticker} removido.`);
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Rateio FIIs */}
                  <div className="bg-[#0e1525] border border-sky-500/30 rounded-2xl p-5 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-sky-300">
                        Sugestão de Rateio — FIIs ({formatBRL(aportePlanner.budgetFiis, maskValues)})
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Gasto: {formatBRL(aportePlanner.fiisGasto, maskValues)} • Sobra p/ RF: {formatBRL(aportePlanner.fiisSobra, maskValues)} • Elegíveis: {aportePlanner.fiisElegiveisCount}
                      </p>
                    </div>
                    {aportePlanner.fiisPlan.length === 0 ? (
                      <p className="text-xs text-amber-300">Nenhum FII elegível nos filtros atuais.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {aportePlanner.fiisPlan.map((f) => (
                          <div key={f.ticker} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-white">{f.ticker}</div>
                              <div className="text-[10px] text-slate-400">
                                {f.segmento} • MS {formatPct(f.calc.margemPct)}
                              </div>
                            </div>
                            <div className="text-right tabular-nums">
                              <div className="text-xs font-bold text-sky-300">
                                {f.cotas}x ({formatBRL(f.gasto, maskValues)})
                              </div>
                              <div className="text-[10px] text-slate-500">{formatBRL(f.cotacao)}/cota</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUB-ABA 3: ETFs INTERNACIONAIS */}
              {valuationSubTab === 'etfs' && (
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Globe className="w-4 h-4 text-amber-400" />
                        ETFs Internacionais &amp; Rateio em Dólar
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Soma dos pesos:{' '}
                        <strong className={Math.abs(etfsPesoSum - 100) < 0.1 ? 'text-emerald-400' : 'text-amber-300'}>
                          {etfsPesoSum.toFixed(1).replace('.', ',')}%
                        </strong>{' '}
                        • Orçamento ETF no aporte: {formatBRL(aportePlanner.budgetEtf, maskValues)} ({formatUSD(aportePlanner.budgetEtf / Math.max(0.1, safeNum(settings.usdBrl, 5.75)), maskValues)})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.etfsIntFracionado !== false}
                          onChange={(e) => setSettings((s) => ({ ...s, etfsIntFracionado: e.target.checked }))}
                          className="rounded accent-amber-500"
                        />
                        Permitir cotas fracionadas
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.sobrasParaRf !== false}
                          onChange={(e) => setSettings((s) => ({ ...s, sobrasParaRf: e.target.checked }))}
                          className="rounded accent-teal-500"
                        />
                        Somar sobras ao Tesouro / RF
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {etfsListConfig.map((etf, idx) => {
                      const plan = aportePlanner.etfsPlan.find((p) => p.ticker === etf.ticker);
                      const owned = ownedQtyByTicker.get(String(etf.ticker || '').toUpperCase());
                      return (
                        <div
                          key={etf.id || `${etf.ticker}-${idx}`}
                          className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end bg-slate-950/60 border border-slate-800 rounded-xl p-3"
                        >
                          <div className="col-span-1 sm:col-span-2">
                            <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                              Ticker
                              {owned && <span className="text-amber-300 font-bold">({owned.qtd})</span>}
                            </label>
                            <input
                              type="text"
                              value={etf.ticker}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                setSettings((prev) => {
                                  const next = [...etfsListConfig];
                                  next[idx] = { ...next[idx], ticker: val };
                                  return { ...prev, etfsIntConfig: next };
                                });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2">
                            <label className="text-[10px] text-slate-400 block mb-1">Peso (%)</label>
                            <DecimalInput
                              allowEmpty={false}
                              min={0}
                              max={100}
                              value={etf.peso}
                              onValueChange={(val) =>
                                setSettings((prev) => {
                                  const next = [...etfsListConfig];
                                  next[idx] = { ...next[idx], peso: val };
                                  return { ...prev, etfsIntConfig: next };
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white tabular-nums"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2">
                            <label className="text-[10px] text-slate-400 block mb-1">Preço (US$)</label>
                            <DecimalInput
                              allowEmpty={false}
                              min={0}
                              value={etf.cotacaoUsd}
                              onValueChange={(val) =>
                                setSettings((prev) => {
                                  const next = [...etfsListConfig];
                                  next[idx] = { ...next[idx], cotacaoUsd: val };
                                  return { ...prev, etfsIntConfig: next };
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-amber-300 tabular-nums"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2">
                            <label className="text-[10px] text-slate-400 block mb-1">DY (%)</label>
                            <DecimalInput
                              allowEmpty={false}
                              min={0}
                              value={etf.dy || 0}
                              onValueChange={(val) =>
                                setSettings((prev) => {
                                  const next = [...etfsListConfig];
                                  next[idx] = { ...next[idx], dy: val };
                                  return { ...prev, etfsIntConfig: next };
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white tabular-nums"
                            />
                          </div>
                          <div className="col-span-2 sm:col-span-2 text-xs tabular-nums">
                            <div className="text-[10px] text-slate-500">Sugerido no Aporte</div>
                            <div className="font-bold text-amber-300">
                              {plan ? `${plan.cotas.toFixed(settings.etfsIntFracionado !== false ? 4 : 0)}x (${formatUSD(plan.gastoUsd, maskValues)})` : '—'}
                            </div>
                          </div>
                          <div className="col-span-2 sm:col-span-2 flex justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={syncingSheets}
                              onClick={() => fetchOneEtfFromSheet(idx, etf.ticker, true)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-xs"
                              title="Puxar preço em US$ da Planilha 1 (aba ETFs)"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  etfsIntConfig: etfsListConfig.filter((_, i) => i !== idx)
                                }))
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-xs"
                              title="Remover ETF"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      value={newEtfTicker}
                      onChange={(e) => setNewEtfTicker(e.target.value.toUpperCase())}
                      placeholder="Novo ETF (ex.: VT, QQQM)"
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white w-52"
                    />
                    <button
                      type="button"
                      onClick={handleAddEtfRow}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar ETF
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition"
                    >
                      Salvar ETFs na Nuvem
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...settings, etfsIntConfig: DEFAULT_ETFS_INT };
                        setSettings(next);
                        persistDoc('settings', next, 'ETFs restaurados para VOO (60%) / SCHD (40%).');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                    >
                      Restaurar VOO 60% / SCHD 40%
                    </button>
                  </div>
                </div>
              )}

              {/* SUB-ABA 4: PLANILHAS GOOGLE / CSV & DIAGNÓSTICO */}
              {valuationSubTab === 'importar' && (
                <div className="space-y-5">
                  <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-violet-400" />
                          Conexão Automática com as 2 Planilhas Google
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Sempre que você adiciona ou atualiza um ativo (Ação, FII ou ETF), o app consulta apenas os seus tickers nessas abas e atualiza Dashboard e Valuation juntos.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const cleaned = {
                              ...settings,
                              sheet1Id: extractGoogleSheetId(settings.sheet1Id),
                              sheet2Id: extractGoogleSheetId(settings.sheet2Id)
                            };
                            setSettings(cleaned);
                            persistDoc('settings', cleaned, 'IDs e abas das planilhas salvos!');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Salvar IDs e Abas
                        </button>
                        <button
                          type="button"
                          onClick={() => syncAllPortfolioFromSheets(false)}
                          disabled={syncingSheets}
                          className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                          Atualizar Todos os Ativos
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                        <div className="text-xs font-bold text-violet-300">
                          Planilha 2 — Ações (A: Ticker | B: Cotação | C: Lucro | D: Papéis | F: Payout)
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">ID ou URL da Planilha 2</label>
                          <input
                            type="text"
                            value={settings.sheet2Id || ''}
                            onChange={(e) => setSettings((s) => ({ ...s, sheet2Id: e.target.value }))}
                            onBlur={(e) =>
                              setSettings((s) => ({ ...s, sheet2Id: extractGoogleSheetId(e.target.value) }))
                            }
                            placeholder={DEFAULT_SHEET_CONFIG.sheet2Id}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Nome da Aba de Ações</label>
                          <input
                            type="text"
                            value={settings.sheet2AcoesTab || '2026'}
                            onChange={(e) => setSettings((s) => ({ ...s, sheet2AcoesTab: e.target.value }))}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        {sheetStatus.errors?.acoes && (
                          <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                            {sheetStatus.errors.acoes}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                        <div className="text-xs font-bold text-sky-300">
                          Planilha 1 — FIIs (A/D) &amp; ETFs Int. (A/B)
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">ID ou URL da Planilha 1</label>
                          <input
                            type="text"
                            value={settings.sheet1Id || ''}
                            onChange={(e) => setSettings((s) => ({ ...s, sheet1Id: e.target.value }))}
                            onBlur={(e) =>
                              setSettings((s) => ({ ...s, sheet1Id: extractGoogleSheetId(e.target.value) }))
                            }
                            placeholder={DEFAULT_SHEET_CONFIG.sheet1Id}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Aba FIIs</label>
                            <input
                              type="text"
                              value={settings.sheet1FiisTab || 'Aportes'}
                              onChange={(e) => setSettings((s) => ({ ...s, sheet1FiisTab: e.target.value }))}
                              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Aba ETFs</label>
                            <input
                              type="text"
                              value={settings.sheet1EtfsTab || 'ETFs'}
                              onChange={(e) => setSettings((s) => ({ ...s, sheet1EtfsTab: e.target.value }))}
                              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                            />
                          </div>
                        </div>
                        {(sheetStatus.errors?.fiis || sheetStatus.errors?.etfs) && (
                          <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                            {sheetStatus.errors.fiis || sheetStatus.errors.etfs}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Diagnóstico de 1 Ticker */}
                    <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                      <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 text-emerald-400" />
                        Testar 1 Ticker (ver exatamente o que o app lê das colunas)
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {[
                          { key: 'acao', label: 'Ação (Aba 2026)', btnClass: 'bg-violet-600/25 border-violet-500/40 text-violet-200' },
                          { key: 'fii', label: 'FII (Aba Aportes)', btnClass: 'bg-sky-600/25 border-sky-500/40 text-sky-200' },
                          { key: 'etf', label: 'ETF (Aba ETFs)', btnClass: 'bg-amber-600/25 border-amber-500/40 text-amber-200' }
                        ].map((t) => (
                          <div key={t.key} className="flex gap-1.5">
                            <input
                              type="text"
                              value={sheetTestInput[t.key] || ''}
                              onChange={(e) =>
                                setSheetTestInput((prev) => ({ ...prev, [t.key]: e.target.value.toUpperCase() }))
                              }
                              placeholder={t.label}
                              className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                            <button
                              type="button"
                              disabled={syncingSheets}
                              onClick={() => handleTestSheetTicker(t.key)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50 transition ${t.btnClass}`}
                            >
                              Testar
                            </button>
                          </div>
                        ))}
                      </div>
                      {sheetTestResult && (
                        <div className="rounded-lg bg-[#0b1120] border border-slate-800 p-3 text-[11px] space-y-1.5 overflow-x-auto">
                          {sheetTestResult.error ? (
                            <div className="text-rose-300 font-semibold">Erro: {sheetTestResult.error}</div>
                          ) : (
                            <>
                              <div className="text-emerald-300 font-semibold">
                                {sheetTestResult.ticker} na aba &quot;{sheetTestResult.tab}&quot;
                              </div>
                              {sheetTestResult.rawRow ? (
                                <div className="text-slate-300 font-mono whitespace-nowrap">
                                  Bruto: {sheetTestResult.rawRow.map((c, idx) => `[${String.fromCharCode(65 + idx)}: ${extractCellText(c) || 'vazio'}]`).join(' ')}
                                </div>
                              ) : (
                                <div className="text-amber-300">Linha não localizada nesta aba.</div>
                              )}
                              {sheetTestResult.parsed && (
                                <div className="text-sky-200 font-mono whitespace-pre-wrap break-all">
                                  Lido: {JSON.stringify(sheetTestResult.parsed)}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Colagem manual CSV */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                      <h3 className="text-sm font-bold text-emerald-300">Colar Ações (CSV ou Tab)</h3>
                      <p className="text-[11px] text-slate-400">
                        Formato: <code className="text-slate-200">TICKER,SETOR,COTACAO,LUCRO_PROJ,PAPEIS,PAYOUT[,ROE,DY_EXIGIDO]</code>
                      </p>
                      <textarea
                        rows={6}
                        value={csvValStocks}
                        onChange={(e) => setCsvValStocks(e.target.value)}
                        placeholder={'BBAS3,Bancos,26.80,37000,5730,0.40,0.20\nBBSE3,Seguros,"35,50","8.200.000.000","1.940.000.000",85%,72%'}
                        className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={csvValReplace}
                            onChange={(e) => setCsvValReplace(e.target.checked)}
                            className="rounded accent-emerald-500"
                          />
                          Substituir lista atual
                        </label>
                        <button
                          type="button"
                          onClick={handleImportValuationStocksCsv}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Importar Ações
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                      <h3 className="text-sm font-bold text-sky-300">Colar FIIs (CSV ou Tab)</h3>
                      <p className="text-[11px] text-slate-400">
                        Formato: <code className="text-slate-200">TICKER,SEGMENTO,COTACAO,DIV_MENSAL[,DY_ALVO,PVP]</code>
                      </p>
                      <textarea
                        rows={6}
                        value={csvValFiis}
                        onChange={(e) => setCsvValFiis(e.target.value)}
                        placeholder={'XPML11,Shopping,104.50,0.92,9.5,0.93\nMXRF11,Papel,"9,75","0,10",10,1.02'}
                        className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleImportValuationFiisCsv}
                          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Importar FIIs
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 4: COMPRAS & ORDENS                                        */}
          {/* ============================================================== */}
          {activeTab === 'transacoes' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <form
                onSubmit={handleSaveTransaction}
                className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3 h-fit"
              >
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  {editingTxId ? 'Editar Ordem' : 'Registrar Compra / Venda'}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Data</label>
                    <input
                      type="date"
                      value={txForm.data}
                      onChange={(e) => setTxForm((f) => ({ ...f, data: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Tipo</label>
                    <select
                      value={txForm.tipo}
                      onChange={(e) => setTxForm((f) => ({ ...f, tipo: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="COMPRA">COMPRA</option>
                      <option value="VENDA">VENDA</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] text-slate-400 block mb-1">Ticker (Auto-Fill Classe &amp; Cotação)</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        required
                        list="tx-known-ticker-list"
                        value={txForm.ticker}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          const guessed = inferAssetInfoFromTicker(val, settings.etfsIntConfig);
                          if (txLastQueriedRef.current !== val.trim()) {
                            txLastQueriedRef.current = '';
                          }
                          setTxLiveInfo(null);
                          setTxForm((f) => ({
                            ...f,
                            ticker: val,
                            classe: guessed?.confident ? guessed.classe : f.classe
                          }));
                        }}
                        onBlur={() => {
                          const tk = txForm.ticker.trim().toUpperCase();
                          if (tk.length >= 2 && txLastQueriedRef.current !== tk && !editingTxId) {
                            runTxTickerLookup(tk, txForm.classe, false);
                          }
                        }}
                        placeholder="Ex.: BBSE3, XPML11, VOO"
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                      />
                      <datalist id="tx-known-ticker-list">
                        {knownTickers.map((tk) => (
                          <option key={tk} value={tk} />
                        ))}
                      </datalist>
                      <button
                        type="button"
                        disabled={txLookupLoading || !txForm.ticker.trim()}
                        onClick={() => runTxTickerLookup(txForm.ticker, txForm.classe, true)}
                        className="px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold disabled:opacity-40"
                        title="Puxar cotação atual e teto da planilha"
                      >
                        {txLookupLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {txLiveInfo && (
                    <div
                      className={`col-span-2 rounded-xl px-3 py-2 text-[10.5px] border ${
                        txLiveInfo.found
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      }`}
                    >
                      {txLiveInfo.found ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <strong>{txLiveInfo.classe}</strong> • Atual:{' '}
                            <strong>{txLiveInfo.moeda === 'USD' ? formatUSD(txLiveInfo.cotacao) : formatBRL(txLiveInfo.cotacao)}</strong>
                            {txLiveInfo.teto > 0 ? ` • Teto ${formatBRL(txLiveInfo.teto)}` : ''}
                            {txLiveInfo.dy > 0 ? ` • DY ${txLiveInfo.dy.toFixed(1).replace('.', ',')}%` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setTxForm((f) => ({ ...f, preco: formatNumForInput(txLiveInfo.cotacao, 2) }))
                            }
                            className="underline font-bold text-emerald-300"
                          >
                            Usar preço atual
                          </button>
                        </div>
                      ) : (
                        <span>
                          {txLiveInfo.ticker} não localizado na planilha. A ordem será salva normalmente.
                        </span>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Classe (Auto)</label>
                    <select
                      value={txForm.classe}
                      onChange={(e) => setTxForm((f) => ({ ...f, classe: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      {ASSET_CLASSES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Corretora</label>
                    <input
                      type="text"
                      list="tx-broker-list"
                      value={txForm.corretora}
                      onChange={(e) => setTxForm((f) => ({ ...f, corretora: e.target.value }))}
                      placeholder={defaultBroker}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <datalist id="tx-broker-list">
                      {BROKER_SUGGESTIONS.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Quantidade</label>
                    <DecimalInput
                      emitString
                      required
                      value={txForm.qtd}
                      onValueChange={(val) => setTxForm((f) => ({ ...f, qtd: val }))}
                      placeholder="10 ou 0,25"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Preço Pago (Unit.)</label>
                    <DecimalInput
                      emitString
                      required
                      value={txForm.preco}
                      onValueChange={(val) => setTxForm((f) => ({ ...f, preco: val }))}
                      placeholder="26,80 ou 26.80"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Taxas / Corretagem</label>
                    <DecimalInput
                      emitString
                      value={txForm.taxas}
                      onValueChange={(val) => setTxForm((f) => ({ ...f, taxas: val }))}
                      placeholder="0,00"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Obs (opcional)</label>
                    <input
                      type="text"
                      value={txForm.obs}
                      onChange={(e) => setTxForm((f) => ({ ...f, obs: e.target.value }))}
                      placeholder="Aporte mensal"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
                {!editingTxId && (
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={txApplyPosition}
                      onChange={(e) => setTxApplyPosition(e.target.checked)}
                      className="rounded accent-emerald-500"
                    />
                    Sincronizar posição no Dashboard e Valuation
                  </label>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                  >
                    {editingTxId ? 'Atualizar e Recalcular' : 'Salvar Ordem'}
                  </button>
                  {editingTxId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTxId(null);
                        setTxLiveInfo(null);
                        txLastQueriedRef.current = '';
                        setTxForm({
                          data: getTodayISO(),
                          tipo: 'COMPRA',
                          ticker: '',
                          classe: 'AÇÃO',
                          corretora: defaultBroker,
                          qtd: '',
                          preco: '',
                          taxas: '0',
                          obs: ''
                        });
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>

              <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-950/50 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white">
                      Histórico de Ordens ({transactions.filter((t) => txFilter === 'TODAS' || t.tipo === txFilter).length})
                    </span>
                    <p className="text-[10px] text-slate-400">
                      Excluir ou editar qualquer ordem recalcula/remove automaticamente na 1ª tela (Dashboard).
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {['TODAS', 'COMPRA', 'VENDA'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setTxFilter(f)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                          txFilter === f
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3">Ativo / Corretora</th>
                        <th className="px-4 py-3 text-right">Qtd</th>
                        <th className="px-4 py-3 text-right">Preço Pago</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {transactions.filter((t) => txFilter === 'TODAS' || t.tipo === txFilter).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                            Nenhuma ordem registrada ainda.
                          </td>
                        </tr>
                      ) : (
                        [...transactions]
                          .filter((t) => txFilter === 'TODAS' || t.tipo === txFilter)
                          .sort((a, b) => String(b.data).localeCompare(String(a.data)))
                          .map((t) => {
                            const total = safeNum(t.qtd) * safeNum(t.preco) + (t.tipo === 'COMPRA' ? safeNum(t.taxas) : -safeNum(t.taxas));
                            return (
                              <tr key={t.id} className="hover:bg-slate-800/30">
                                <td className="px-4 py-3 tabular-nums text-slate-300">{formatDateBR(t.data)}</td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      t.tipo === 'COMPRA'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                    }`}
                                  >
                                    {t.tipo}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-bold text-white">{t.ticker}</div>
                                  <div className="text-[10px] text-slate-400">
                                    {t.classe} • {t.corretora}{t.obs ? ` • ${t.obs}` : ''}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                                  {Number(t.qtd).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                                  {formatBRL(t.preco, maskValues)}
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums font-semibold text-white">
                                  {formatBRL(total, maskValues)}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingTxId(t.id);
                                        setTxLiveInfo(null);
                                        txLastQueriedRef.current = t.ticker;
                                        setTxForm({
                                          data: t.data,
                                          tipo: t.tipo,
                                          ticker: t.ticker,
                                          classe: t.classe,
                                          corretora: t.corretora || defaultBroker,
                                          qtd: formatNumForInput(t.qtd),
                                          preco: formatNumForInput(t.preco),
                                          taxas: formatNumForInput(t.taxas || 0),
                                          obs: t.obs || ''
                                        });
                                      }}
                                      className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                      title="Editar ordem e recalcular posição"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTransaction(t)}
                                      className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                      title="Excluir ordem e atualizar Dashboard"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 5: PROVENTOS & IR                                          */}
          {/* ============================================================== */}
          {activeTab === 'proventos' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiCard
                  title={`Proventos Recebidos (${divYearFilter})`}
                  value={formatBRL(divSummary.recebidos, maskValues)}
                  subtitle="Dividendos, JCP e rendimentos creditados"
                  icon={Calendar}
                  valueClass="text-emerald-400"
                  accentClass="text-emerald-400"
                  glowClass="from-emerald-500/15"
                />
                <KpiCard
                  title={`Proventos Projetados (${divYearFilter})`}
                  value={formatBRL(divSummary.projetados, maskValues)}
                  subtitle="Pagamentos anunciados / provisionados"
                  icon={TrendingUp}
                  valueClass="text-sky-300"
                  accentClass="text-sky-400"
                  glowClass="from-sky-500/15"
                />
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Isenção IR Ações ({formatMonthLabel(currentMonthKey)})
                    </span>
                    <ShieldCheck className={`w-4 h-4 ${irSalesSummary.ultrapassou ? 'text-rose-400' : 'text-emerald-400'}`} />
                  </div>
                  <div className={`text-xl font-bold tabular-nums ${irSalesSummary.ultrapassou ? 'text-rose-400' : 'text-white'}`}>
                    {formatBRL(irSalesSummary.vendasAcoesMes, maskValues)} / R$ 20.000
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all ${irSalesSummary.ultrapassou ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${irSalesSummary.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {irSalesSummary.ultrapassou
                      ? 'Limite mensal de R$ 20.000 ultrapassado — apure DARF se houver lucro.'
                      : `Restam ${formatBRL(irSalesSummary.restante, maskValues)} isentos em vendas de ações neste mês.`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">Calendário Mensal de Proventos</h3>
                    <select
                      value={divYearFilter}
                      onChange={(e) => setDivYearFilter(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      {divYearsList.map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={divSummary.monthly} margin={{ left: 0, right: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis
                        stroke="#64748b"
                        tick={{ fontSize: 11 }}
                        width={58}
                        tickFormatter={(v) => formatCompactBRL(v, maskValues)}
                      />
                      <Tooltip content={<CustomChartTooltip maskValues={maskValues} />} />
                      <Bar dataKey="Recebido" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                      <Bar dataKey="Projetado" stackId="a" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">Maiores Pagadores ({divYearFilter})</h3>
                  {divSummary.topPayers.length === 0 ? (
                    <EmptyChartState
                      icon={Calendar}
                      title="Sem proventos neste ano"
                      description="Registre seus dividendos e rendimentos ao lado."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={divSummary.topPayers} layout="vertical" margin={{ left: 6, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                        <XAxis
                          type="number"
                          stroke="#64748b"
                          tick={{ fontSize: 10 }}
                          tickFormatter={(v) => formatCompactBRL(v, maskValues)}
                        />
                        <YAxis type="category" dataKey="ticker" stroke="#cbd5e1" tick={{ fontSize: 11, fontWeight: 600 }} width={60} />
                        <Tooltip content={<CustomChartTooltip maskValues={maskValues} />} />
                        <Bar dataKey="total" name="Total" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <form
                  onSubmit={handleSaveDividend}
                  className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3 h-fit"
                >
                  <h3 className="text-sm font-bold text-white">
                    {editingDivId ? 'Editar Provento' : 'Lançar Provento'}
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Data</label>
                      <input
                        type="date"
                        value={divForm.data}
                        onChange={(e) => setDivForm((f) => ({ ...f, data: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                      <input
                        type="text"
                        required
                        list="div-known-ticker-list"
                        value={divForm.ticker}
                        onChange={(e) => {
                          const tk = e.target.value.toUpperCase();
                          const matchAsset = assets.find((a) => String(a.ticker || '').toUpperCase() === tk);
                          setDivForm((f) => ({
                            ...f,
                            ticker: tk,
                            corretora: matchAsset?.corretora || f.corretora || defaultBroker
                          }));
                        }}
                        placeholder="XPML11"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                      />
                      <datalist id="div-known-ticker-list">
                        {knownTickers.map((tk) => (
                          <option key={tk} value={tk} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Tipo</label>
                      <select
                        value={divForm.tipo}
                        onChange={(e) => setDivForm((f) => ({ ...f, tipo: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="DIVIDENDO">DIVIDENDO</option>
                        <option value="JCP">JCP</option>
                        <option value="RENDIMENTO">RENDIMENTO FII</option>
                        <option value="AMORTIZAÇÃO">AMORTIZAÇÃO</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Status</label>
                      <select
                        value={divForm.status}
                        onChange={(e) => setDivForm((f) => ({ ...f, status: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        <option value="RECEBIDO">RECEBIDO</option>
                        <option value="PROJETADO">PROJETADO</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Valor Líquido (R$)</label>
                      <DecimalInput
                        emitString
                        required
                        value={divForm.valor}
                        onValueChange={(val) => setDivForm((f) => ({ ...f, valor: val }))}
                        placeholder="42,50 ou 42.50"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Corretora</label>
                      <input
                        type="text"
                        list="div-broker-list"
                        value={divForm.corretora}
                        onChange={(e) => setDivForm((f) => ({ ...f, corretora: e.target.value }))}
                        placeholder={defaultBroker}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                      <datalist id="div-broker-list">
                        {BROKER_SUGGESTIONS.map((b) => (
                          <option key={b} value={b} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition"
                    >
                      {editingDivId ? 'Atualizar Provento' : 'Salvar Provento'}
                    </button>
                    {editingDivId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDivId(null);
                          setDivForm({
                            data: getTodayISO(),
                            ticker: '',
                            tipo: 'DIVIDENDO',
                            valor: '',
                            status: 'RECEBIDO',
                            corretora: defaultBroker
                          });
                        }}
                        className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>

                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[620px]">
                    <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Ativo / Tipo</th>
                        <th className="px-4 py-3">Corretora</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-right">Valor</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {divSummary.items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                            Nenhum provento cadastrado em {divYearFilter}.
                          </td>
                        </tr>
                      ) : (
                        divSummary.items.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-800/30">
                            <td className="px-4 py-3 tabular-nums text-slate-300">{formatDateBR(d.data)}</td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-white">{d.ticker}</div>
                              <div className="text-[10px] text-slate-400">{d.tipo}</div>
                            </td>
                            <td className="px-4 py-3 text-slate-300">{d.corretora}</td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  d.status === 'PROJETADO'
                                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                }`}
                              >
                                {d.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums font-semibold text-amber-300">
                              {formatBRL(d.valor, maskValues)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDivId(d.id);
                                    setDivForm({
                                      data: d.data,
                                      ticker: d.ticker,
                                      tipo: d.tipo,
                                      valor: formatNumForInput(d.valor),
                                      status: d.status,
                                      corretora: d.corretora || defaultBroker
                                    });
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = dividends.filter((x) => x.id !== d.id);
                                    setDividends(next);
                                    persistDoc('dividends', { items: next }, 'Provento removido.');
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 6: CSV & BACKUP                                            */}
          {/* ============================================================== */}
          {activeTab === 'csv' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-7 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      Importar / Exportar Carteira via CSV
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Colunas: <code className="text-slate-200">TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO[,MOEDA,SETOR]</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Exportar CSV
                  </button>
                </div>

                <textarea
                  rows={8}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={'PETR4,AÇÃO,ITAU,20,34.50,38.20,10.2,41.00,BRL,Petróleo\nXPML11,FII,ITAU,6,"108,00","104,50",10.5,122.00,BRL,Shopping'}
                  className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="csvMode"
                        checked={csvMode === 'merge'}
                        onChange={() => setCsvMode('merge')}
                        className="accent-emerald-500"
                      />
                      Mesclar com atuais
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="csvMode"
                        checked={csvMode === 'replace'}
                        onChange={() => setCsvMode('replace')}
                        className="accent-rose-500"
                      />
                      Substituir tudo
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCsvText(
                          'PETR4,AÇÃO,ITAU,20,34.50,38.20,10.2,41.00,BRL,Petróleo\nXPML11,FII,ITAU,6,108.00,104.50,10.5,122.00,BRL,Shopping\nVOO,ETF,Avenue,0.25,510.00,540.00,1.3,0,USD,S&P 500'
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                    >
                      Modelo
                    </button>
                    <button
                      type="button"
                      onClick={handleImportCsv}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Importar CSV
                    </button>
                  </div>
                </div>
              </div>

              <div className="xl:col-span-5 space-y-5">
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Save className="w-4 h-4 text-sky-400" />
                    Backup Completo (JSON)
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Inclui configurações, metas, ativos, Tesouro/RF, ordens, proventos, valuation (ações e FIIs) e histórico de marcos.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-4 h-4" />
                      Baixar Backup JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => jsonInputRef.current?.click()}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Upload className="w-4 h-4" />
                      Restaurar JSON
                    </button>
                    <input
                      ref={jsonInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportJsonFile}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-violet-400" />
                    Ponte API B3 (/api/b3-sync)
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Endpoint serverless opcional para quando você configurar <code className="text-slate-200">B3_API_BASE_URL</code> e <code className="text-slate-200">B3_API_TOKEN</code> na Vercel.
                  </p>
                  <button
                    type="button"
                    onClick={handleSyncB3}
                    disabled={syncingB3}
                    className="w-full py-2.5 px-4 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncingB3 ? 'animate-spin' : ''}`} />
                    {syncingB3 ? 'Testando ponte B3...' : 'Testar Sincronização B3'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 7: DÓLAR & CONFIGURAÇÕES                                   */}
          {/* ============================================================== */}
          {activeTab === 'config' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Settings className="w-4 h-4 text-amber-400" />
                    Corretora Padrão, Câmbio &amp; Benchmarks
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">Corretora Padrão</label>
                      <input
                        type="text"
                        list="cfg-broker-list"
                        value={settings.defaultBroker || DEFAULT_BROKER}
                        onChange={(e) => setSettings((s) => ({ ...s, defaultBroker: e.target.value.toUpperCase() }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-emerald-300"
                      />
                      <datalist id="cfg-broker-list">
                        {BROKER_SUGGESTIONS.map((b) => (
                          <option key={b} value={b} />
                        ))}
                      </datalist>
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.autoSyncSheets !== false}
                          onChange={(e) => setSettings((s) => ({ ...s, autoSyncSheets: e.target.checked }))}
                          className="rounded accent-violet-500"
                        />
                        Auto-puxar cotações ao abrir
                      </label>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">USD / BRL</label>
                      <div className="flex gap-1.5">
                        <DecimalInput
                          allowEmpty={false}
                          min={0.1}
                          value={settings.usdBrl}
                          onValueChange={(val) => setSettings((s) => ({ ...s, usdBrl: val }))}
                          className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-amber-300 tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={fetchUsdBrl}
                          disabled={fetchingUsd}
                          className="px-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs"
                          title="Buscar cotação USD/BRL ao vivo"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${fetchingUsd ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                      {settings.lastUsdUpdate && (
                        <span className="text-[10px] text-slate-500">Atual.: {settings.lastUsdUpdate}</span>
                      )}
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">IPCA 12m (%)</label>
                      <div className="flex gap-1.5">
                        <DecimalInput
                          allowEmpty={false}
                          value={settings.ipca12m}
                          onValueChange={(val) => setSettings((s) => ({ ...s, ipca12m: val }))}
                          className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-sky-300 tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={fetchIpca12m}
                          disabled={fetchingIpca}
                          className="px-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs"
                          title="Buscar série 13522 (IPCA 12m) do Banco Central"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${fetchingIpca ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                      {settings.lastIpcaUpdate && (
                        <span className="text-[10px] text-slate-500">Atual.: {settings.lastIpcaUpdate}</span>
                      )}
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">Selic (% a.a.)</label>
                      <DecimalInput
                        allowEmpty={false}
                        value={settings.selicAnual}
                        onValueChange={(val) => setSettings((s) => ({ ...s, selicAnual: val }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">CDI (% a.a.)</label>
                      <DecimalInput
                        allowEmpty={false}
                        value={settings.cdiAnual}
                        onValueChange={(val) => setSettings((s) => ({ ...s, cdiAnual: val }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">IBOV 12m (%)</label>
                      <DecimalInput
                        allowEmpty={false}
                        value={settings.ibov12m}
                        onValueChange={(val) => setSettings((s) => ({ ...s, ibov12m: val }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(settings.autoSnapshotOnOpen)}
                          onChange={(e) => setSettings((s) => ({ ...s, autoSnapshotOnOpen: e.target.checked }))}
                          className="rounded accent-emerald-500"
                        />
                        Auto-registrar marco 1x/dia
                      </label>
                    </div>
                  </div>
                </div>

                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      {cloudStatus === 'error' ? (
                        <CloudOff className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Cloud className="w-4 h-4 text-emerald-400" />
                      )}
                      Nuvem Firebase &amp; Sessão
                    </h3>
                    <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3.5 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Status Firestore</span>
                        <span className={`font-semibold ${cloudStatus === 'connected' ? 'text-emerald-400' : cloudStatus === 'error' ? 'text-rose-400' : 'text-sky-300'}`}>
                          {cloudStatus === 'connected' ? 'Conectado' : cloudStatus === 'syncing' ? 'Sincronizando...' : cloudStatus === 'error' ? 'Erro' : 'Local'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">App ID</span>
                        <span className="text-slate-200 font-mono text-[11px]">{APP_ID}</span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-400">Usuário</span>
                        <span className="text-slate-200 truncate">{user?.email || user?.uid}</span>
                      </div>
                      {cloudError && <p className="text-rose-300 pt-1">{cloudError}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Save className="w-4 h-4" />
                      Salvar Configurações
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadDemo}
                      className="py-2.5 px-4 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-semibold transition"
                    >
                      Carregar Exemplo
                    </button>
                    <button
                      type="button"
                      onClick={handleResetPortfolio}
                      className="py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
                    >
                      Zerar Tudo
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Scale className="w-4 h-4 text-emerald-400" />
                      Metas de Alocação da Carteira (%)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Soma atual:{' '}
                      <strong className={Math.abs(targetSumPct - 100) < 0.05 ? 'text-emerald-400' : 'text-amber-300'}>
                        {targetSumPct}%
                      </strong>
                      {targetBreakdown.entries.length > 0 && (
                        <span>
                          {' '}— {targetBreakdown.entries.map((e) => `${e.val}% ${e.classe}`).join(' + ')}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleNormalizeTargets}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-xs font-semibold transition"
                    >
                      Normalizar p/ 100%
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyStrategyTargets}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition"
                    >
                      25/25/15/35
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {ASSET_CLASSES.map((classe) => (
                    <div key={classe}>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">
                        {CLASS_LABELS[classe] || classe}
                      </label>
                      <DecimalInput
                        allowEmpty={false}
                        min={0}
                        max={100}
                        value={settings.targets?.[classe] ?? 0}
                        onValueChange={(val) =>
                          setSettings((s) => ({
                            ...s,
                            targets: { ...(s.targets || DEFAULT_TARGETS), [classe]: val }
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Camera className="w-4 h-4 text-sky-400" />
                    Marcos Históricos de Patrimônio ({portfolioSnapshots.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleRegisterSnapshot}
                    className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-200 text-xs font-semibold transition"
                  >
                    Registrar Hoje
                  </button>
                </div>

                <form
                  onSubmit={handleAddManualSnapshot}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Data</label>
                    <input
                      type="date"
                      required
                      value={manualSnapForm.date}
                      onChange={(e) => setManualSnapForm((f) => ({ ...f, date: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Patrimônio (R$)</label>
                    <DecimalInput
                      emitString
                      required
                      value={manualSnapForm.total}
                      onValueChange={(val) => setManualSnapForm((f) => ({ ...f, total: val }))}
                      placeholder="1950,00 ou 1950.00"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Investido (R$)</label>
                    <DecimalInput
                      emitString
                      value={manualSnapForm.invested}
                      onValueChange={(val) => setManualSnapForm((f) => ({ ...f, invested: val }))}
                      placeholder="1829,88 ou 1829.88"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition"
                  >
                    Salvar Marco Manual
                  </button>
                </form>

                <div className="max-h-[240px] overflow-y-auto divide-y divide-slate-800/70 border border-slate-800 rounded-xl">
                  {portfolioSnapshots.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500 text-center">Nenhum marco salvo ainda.</div>
                  ) : (
                    [...portfolioSnapshots]
                      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                      .map((s) => (
                        <div key={s.date} className="flex items-center justify-between px-4 py-2.5 text-xs">
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-white tabular-nums">{formatDateBR(s.date)}</span>
                            <span className="text-emerald-400 font-semibold tabular-nums">{formatBRL(s.total, maskValues)}</span>
                            <span className="text-slate-400 tabular-nums hidden sm:inline">
                              (Invest.: {formatBRL(s.invested, maskValues)})
                            </span>
                            {s.auto && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                AUTO
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteSnapshot(s.date)}
                            className="p-1 text-slate-500 hover:text-rose-400"
                            title="Excluir marco"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modais e Notificações */}
      <AssetModal
        open={assetModalOpen}
        initialAsset={editingAsset}
        defaultBroker={defaultBroker}
        usdBrl={settings.usdBrl}
        knownTickers={knownTickers}
        etfsConfig={etfsListConfig}
        onLookupTicker={lookupTickerAcrossSheets}
        onClose={() => {
          setAssetModalOpen(false);
          setEditingAsset(null);
        }}
        onSave={handleSaveAsset}
      />
      <ConfirmModal state={confirmState} onCancel={() => setConfirmState(null)} />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default function CarteiraDanillo() {
  return (
    <ErrorBoundary>
      <CarteiraDanilloInner />
    </ErrorBoundary>
  );
}