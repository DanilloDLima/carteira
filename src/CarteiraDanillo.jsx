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
  TrendingDown,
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
  RotateCcw,
  Link2,
  Shield,
  HelpCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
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
const ASSET_CLASSES = ['AÇÃO', 'FII', 'ETF', 'BDR', 'STOCK', 'REIT', 'RENDA FIXA', 'TESOURO RESERVA', 'CRIPTO'];
const BROKER_SUGGESTIONS = ['XP', 'NuInvest', 'Inter', 'BTG', 'Rico', 'Clear', 'Avenue', 'Nomad', 'Binance'];
const USD_CLASSES = new Set(['STOCK', 'REIT', 'CRIPTO']);
const MONTH_NAMES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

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
  msMinAcoes: 0, // Margem de segurança mínima do Preço-Teto Projetivo (%)
  dyMinAcoes: '', // Filtro opcional de DY projetado mínimo (%)
  gordonMinAcoes: 6.5, // Filtro opcional de Gordon IPCA+ mínimo (%)
  criterioRankingAcoes: 'bazin_proj', // 'bazin_proj' | 'conservador' | 'dy_proj' | 'gordon_ipca'
  exigirGordonNoRanking: false,
  exigirRoeNoRanking: false,
  diversificarSetorAcoes: true,
  rateioAcoesModo: 'igual', // 'igual' | 'ms'
  usarDyGlobalAcoes: true, // Quando true, DY Bazin (%) no topo recalcula todas as ações
  maxFiisAporte: 6,
  msMinFiis: '', // Filtro opcional de MS mínima FIIs (%)
  dyMinFiis: '', // Filtro opcional de DY mínimo FIIs (%)
  pvpMaxFiis: '', // Filtro opcional de P/VP máximo FIIs
  rateioFiisModo: 'igual', // 'igual' | 'ms'
  usarDyGlobalFiis: true, // Quando true, DY Alvo FII (%) no topo recalcula todos os FIIs
  sobrasParaRf: true,
  etfsIntFracionado: true,
  etfsIntConfig: DEFAULT_ETFS_INT,
  autoSyncSheets: false,
  ...DEFAULT_SHEET_CONFIG,
  autoSnapshotOnOpen: false,
  targets: DEFAULT_TARGETS,
  lastUsdUpdate: '',
  lastIpcaUpdate: ''
};

// Dados fictícios opcionais (carregados SOMENTE se o usuário clicar em "Carregar Exemplo")
const DEMO_ASSETS = [
  { id: 'demo-1', ticker: 'PETR4', classe: 'AÇÃO', corretora: 'XP', qtd: 20, pm: 34.5, atual: 38.2, dy: 10.2, teto: 41.0, moeda: 'BRL', setor: 'Petróleo' },
  { id: 'demo-2', ticker: 'BBAS3', classe: 'AÇÃO', corretora: 'NuInvest', qtd: 25, pm: 25.1, atual: 26.8, dy: 9.6, teto: 32.0, moeda: 'BRL', setor: 'Bancos' },
  { id: 'demo-3', ticker: 'XPML11', classe: 'FII', corretora: 'XP', qtd: 6, pm: 108.0, atual: 104.5, dy: 10.5, teto: 122.0, moeda: 'BRL', setor: 'Shopping' },
  { id: 'demo-4', ticker: 'MXRF11', classe: 'FII', corretora: 'NuInvest', qtd: 50, pm: 10.1, atual: 9.75, dy: 12.3, teto: 10.9, moeda: 'BRL', setor: 'Papel' },
  { id: 'demo-5', ticker: 'VOO', classe: 'ETF', corretora: 'Avenue', qtd: 0.25, pm: 510.0, atual: 540.0, dy: 1.3, teto: 0, moeda: 'USD', setor: 'S&P 500' },
  { id: 'demo-6', ticker: 'SCHD', classe: 'ETF', corretora: 'Avenue', qtd: 2.0, pm: 26.5, atual: 28.0, dy: 3.5, teto: 0, moeda: 'USD', setor: 'Dividendos EUA' }
];

const DEMO_BONDS = [
  { id: 'demo-b1', nome: 'Tesouro IPCA+ 2035', tipo: 'IPCA+', isReserva: false, corretora: 'XP', dataAplicacao: '2025-03-10', vencimento: '2035-05-15', valorAplicado: 2500, taxa: 6.45 },
  { id: 'demo-b2', nome: 'Tesouro Reserva (Selic 2029)', tipo: 'RESERVA', isReserva: true, corretora: 'NuInvest', dataAplicacao: '2025-08-05', vencimento: '2029-03-01', valorAplicado: 1500, taxa: 0.1 }
];

// 12 empresas de referência editáveis (substitua ou cole direto da sua planilha de Ações)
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

// 6 FIIs de referência editáveis (substitua ou cole direto da sua planilha de FIIs)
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
// 3. FUNÇÕES UTILITÁRIAS PURAS (FINANÇAS, DATAS, FORMATADORES, PARSERS)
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

/**
 * Converte números em qualquer padrão: BR ("1.234,56", "1.940.000.000"),
 * US ("1,234.56", "1,940,000,000"), com moeda ("R$ 35,54", "US$ 540.12"),
 * percentual ("88,5%"), notação científica ("1,94E+09"), espaço inseparável
 * ("\u00a0"), contabilidade entre parênteses ou sufixo ("1,94 bi", "540 mi", "12 mil").
 * Com `options.integerHint = true` (ex.: Nº de Papéis), "5.730" ou "344,500"
 * é interpretado corretamente como separador de milhar.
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

  // Detecta sufixos de escala (bi / mi / mil / k / m / b)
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

  // Separa mantissa e expoente em notação científica (ex.: "1,94E+09")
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
    // Ex.: "1.940.000.000" ou "12.888.000" -> todos os pontos são milhares
    s = s.replace(/\./g, '');
  } else if (commaCount > 1) {
    // Ex.: "1,940,000,000" -> todas as vírgulas são milhares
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

/**
 * Formata um número para exibição limpa dentro de inputs editáveis (padrão PT-BR, sem notação científica).
 */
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

/**
 * Formata valores monetários compactos para eixos de gráficos (evita corte na lateral esquerda).
 */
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

/**
 * Retorna a data de hoje no fuso local (YYYY-MM-DD), evitando o bug de -1 dia no Brasil.
 */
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

/**
 * Conta dias úteis (seg–sex) descontando feriados nacionais fixos.
 */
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

/**
 * Calcula valor bruto, IR regressivo (isento para LCI/LCA) e valor líquido de títulos de Renda Fixa.
 */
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
    // Se taxa > 20, trata como % do CDI (ex.: 100 = 100% do CDI); senão taxa fixa a.a.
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

/**
 * Valuation completo unindo (sem Bazin Mod. Gordon):
 * 1. Preço-Teto Bazin Projetivo (DPA_proj ÷ DY exigido)
 * 2. Retorno Real Estimado Gordon IPCA+ da planilha ((1+DY) × (1+g_real) − 1) — opcional (requer ROE)
 * 3. Preço Justo Gordon Real (DDM corrigido com trava g_real) — opcional (requer ROE)
 */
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

  // Detecta Nº de Papéis faltando ou corrompido (ex.: fallback antigo = 1 para lucro em bilhões)
  const papeisSuspeito =
    (papeis <= 0 && lucroProj > 0) || (papeis === 1 && lucroProj > 1000000);

  const lpa = !papeisSuspeito && papeis > 0 ? lucroProj / papeis : 0;
  const dpa = lpa * payout;
  const dyProj = cot > 0 && dpa > 0 ? dpa / cot : 0;

  // 1) Preço-Teto Projetivo (Bazin) = DPA_proj / DY_exigido
  const precoTetoBazin = !papeisSuspeito && dpa > 0 ? dpa / dyExigido : 0;
  const margemBazin = cot > 0 && precoTetoBazin > 0 ? (precoTetoBazin - cot) / cot : 0;

  // 2) & 3) Indicadores que dependem de ROE (opcional)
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

    // Retorno real anual composto da planilha: (1 + dyProj) * (1 + crescReal) - 1
    gordonIpcaSheet = (1 + dyProj) * (1 + crescRealBruto) - 1;

    // Preço Justo Gordon Real (DDM corrigido) — protegido contra denominador <= 0
    const spreadLiquido = kReal - gRealTravado;
    gordonValido = dpa > 0 && spreadLiquido > 0.005;
    if (gordonValido) {
      precoGordonReal = (dpa * (1 + gRealTravado)) / spreadLiquido;
      margemGordon = cot > 0 ? (precoGordonReal - cot) / cot : null;
    }
  }

  // Conservador: menor valor entre Bazin Projetivo e Gordon Real (quando ROE estiver preenchido)
  const tetoConservador =
    precoGordonReal && precoTetoBazin > 0
      ? Math.min(precoTetoBazin, precoGordonReal)
      : precoTetoBazin;
  const margemConservadora =
    cot > 0 && tetoConservador > 0 ? (tetoConservador - cot) / cot : 0;

  // Comparação do retorno Gordon IPCA+ contra o spread real mínimo configurado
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

/**
 * Planilha 1 (FIIs): Preço-Teto Projetivo por DY Alvo (DY alvo e P/VP são opcionais).
 */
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
 * Extrai o ID de uma URL do Google Sheets ou retorna o próprio ID limpo.
 */
function extractGoogleSheetId(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return m ? m[1] : s;
}

/**
 * Converte percentual/razão vindo de planilha ou input ("40%", "40", "0,40", "0.40" -> 0.40).
 * Retorna '' quando estiver vazio.
 */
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

/**
 * Detecta o separador mais provável fora de aspas (TAB, ';' ou ',').
 */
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

/**
 * Parser RFC-4180 multi-delimitador (',' | ';' | TAB) — preserva números BR entre aspas ("R$ 1.234,56").
 */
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

/**
 * Helpers para ler células do Google Visualization JSON mantendo valor bruto (`v`) e formatado (`f`).
 */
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
  // Prioriza cell.v numérico puro: elimina erros de ponto/vírgula de milhar (ex.: Nº de Papéis)!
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

/**
 * Executa consulta Google Visualization (`gviz/tq?tqx=out:json`) com suporte a
 * filtro SQL no servidor (`tqQuery`) e fallback automático JSONP caso CORS bloqueie.
 * Retorna `{ headers, colIds, rows }` preservando `v` (número bruto) e `f` (texto formatado).
 */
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

  // Tentativa 1: fetch JSON direto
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
    // segue para fallback JSONP
  }

  // Tentativa 2: JSONP via <script> (contorna CORS em previews/navegador)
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

/**
 * Busca SOMENTE os tickers solicitados na aba do Google Sheets usando cláusula `WHERE`
 * no servidor (evita sincronizar a planilha inteira e não guarda lixo em memória/Firestore).
 */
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

  // Divide em lotes de até 18 tickers para respeitar limite de URL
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

  // Fallback único caso a coluna A tenha espaços iniciais ou tipo misto na planilha
  // (filtra imediatamente em memória e descarta o restante!)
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

/**
 * Mapeia Planilha 2 -> aba "2026":
 * Col A: Ticker | Col B: Cotação | Col C: Lucro Projetado | Col D: Nº Papéis | Col F: Payout
 * Detecta opcionalmente ROE, Setor e DY Exigido pelos cabeçalhos.
 * NÃO mascara erro de leitura de Col D com "1" — mantém `papeis: 0` e devolve `papeisRaw`.
 */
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
    // Col D prioritária para Nº de Papéis (usa cell.v numérico puro ou milhar BR/US)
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

/**
 * Mapeia Planilha 1 -> aba "Aportes" (FIIs):
 * Col A: Ticker | Col D: Cotação
 * Detecta opcionalmente Último Dividendo, DY Alvo, P/VP e Segmento pelo cabeçalho.
 */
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

/**
 * Mapeia Planilha 1 -> aba "ETFs":
 * Col A: Ticker | Col B: Preço (US$)
 */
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

/**
 * Parser CSV/Sheets Planilha 2 (Ações) — RFC-4180 (suporta números BR entre aspas, "." e "," livremente):
 * TICKER,SETOR,COTACAO,LUCRO_PROJ,PAPEIS,PAYOUT[,ROE,DY_EXIGIDO]
 */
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

/**
 * Parser CSV/Sheets Planilha 1 (FIIs) — RFC-4180:
 * TICKER,SEGMENTO,COTACAO,DIV_MENSAL[,DY_ALVO,PVP]
 */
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

/**
 * Normaliza configurações mesclando defaults novos sem perder preferências do usuário.
 */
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
    criterioRankingAcoes: criterio,
    rateioFiisModo: rateioFiis,
    usarDyGlobalAcoes: raw.usarDyGlobalAcoes !== false,
    usarDyGlobalFiis: raw.usarDyGlobalFiis !== false,
    autoSyncSheets: false,
    sheet1Id: raw.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
    sheet1FiisTab: raw.sheet1FiisTab || DEFAULT_SHEET_CONFIG.sheet1FiisTab,
    sheet1EtfsTab: raw.sheet1EtfsTab || DEFAULT_SHEET_CONFIG.sheet1EtfsTab,
    sheet2Id: raw.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
    sheet2AcoesTab: raw.sheet2AcoesTab || DEFAULT_SHEET_CONFIG.sheet2AcoesTab,
    etfsIntConfig: etfsRaw,
    targets: { ...DEFAULT_TARGETS, ...(raw.targets || {}) }
  };
}

// Helpers de localStorage isolados por UID do Google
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

/**
 * Parser CSV: TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO[,MOEDA,SETOR]
 * Agora usa parseDelimitedMatrix RFC-4180 para suportar números BR entre aspas ("34,50").
 */
function parseCsvAssets(text) {
  const matrix = parseDelimitedMatrix(text);
  const parsed = [];
  for (const cols of matrix) {
    if (cols.length < 4) continue;
    const ticker = String(cols[0] || '').trim().toUpperCase();
    if (!ticker || /^(ticker|ativo|c[oó]digo)$/i.test(ticker)) continue;
    const rawClasse = (cols[1] || 'AÇÃO').toUpperCase();
    const classe = ASSET_CLASSES.includes(rawClasse) ? rawClasse : 'AÇÃO';
    const corretora = cols[2] || 'XP';
    const qtd = parseLocaleNumber(cols[3], 0);
    const pm = parseLocaleNumber(cols[4], 0);
    const atual = parseLocaleNumber(cols[5], pm);
    const dy = parseLocaleNumber(cols[6], 0);
    const teto = parseLocaleNumber(cols[7], 0);
    const rawMoeda = (cols[8] || '').toUpperCase();
    const moeda = rawMoeda === 'USD' || (!rawMoeda && USD_CLASSES.has(classe)) ? 'USD' : 'BRL';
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

/**
 * Fetch seguro com timeout usando AbortController.
 */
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

/**
 * Rateia o orçamento de forma igualitária (ou ponderada pela MS) em cotas inteiras
 * e reaproveita as sobras (+1 cota em quem recebeu menos / menor % da meta)
 * até restar o menor valor possível.
 */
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

  // Reaproveita sobras comprando +1 cota no ativo mais atrás no rateio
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

/**
 * Modal de confirmação próprio (substitui alert/confirm nativos).
 */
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

/**
 * Input numérico padronizado para todo o app:
 * - Aceita livremente "." e "," (BR ou US), R$/US$, %, espaços, sufixos (bi/mi/mil)
 * - Nunca usa <input type="number"> (evita bloqueio de vírgula/ponto em navegadores PT-BR)
 * - Preserva o texto digitado enquanto o usuário escreve (ex.: "10," ou "6.")
 */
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

/**
 * Tela de bloqueio Google (nenhum dado patrimonial é exibido antes da autenticação).
 */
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
 * Modal de Criação / Edição de Ativo.
 */
function AssetModal({ open, initialAsset, usdBrl, onClose, onSave }) {
  const [form, setForm] = useState({
    id: '',
    ticker: '',
    classe: 'AÇÃO',
    corretora: 'XP',
    qtd: '',
    pm: '',
    atual: '',
    dy: '',
    teto: '',
    moeda: 'BRL',
    setor: ''
  });

  useEffect(() => {
    if (!open) return;
    if (initialAsset) {
      setForm({
        id: initialAsset.id,
        ticker: initialAsset.ticker || '',
        classe: initialAsset.classe || 'AÇÃO',
        corretora: initialAsset.corretora || 'XP',
        qtd: String(initialAsset.qtd ?? ''),
        pm: String(initialAsset.pm ?? ''),
        atual: String(initialAsset.atual ?? ''),
        dy: String(initialAsset.dy ?? ''),
        teto: String(initialAsset.teto ?? ''),
        moeda: initialAsset.moeda || (USD_CLASSES.has(initialAsset.classe) ? 'USD' : 'BRL'),
        setor: initialAsset.setor || ''
      });
    } else {
      setForm({
        id: '',
        ticker: '',
        classe: 'AÇÃO',
        corretora: 'XP',
        qtd: '',
        pm: '',
        atual: '',
        dy: '',
        teto: '',
        moeda: 'BRL',
        setor: ''
      });
    }
  }, [open, initialAsset]);

  if (!open) return null;

  const qtyNum = parseLocaleNumber(form.qtd, 0);
  const priceNum = parseLocaleNumber(form.atual, 0);
  const rate = form.moeda === 'USD' ? safeNum(usdBrl, 5.75) : 1;
  const previewBRL = qtyNum * priceNum * rate;

  const handleSubmit = (e) => {
    e.preventDefault();
    const ticker = form.ticker.trim().toUpperCase();
    if (!ticker) return;
    const pm = parseLocaleNumber(form.pm, 0);
    const atual = parseLocaleNumber(form.atual, pm);
    onSave({
      id: form.id || generateId('ast'),
      ticker,
      classe: form.classe,
      corretora: form.corretora.trim() || 'XP',
      qtd: parseLocaleNumber(form.qtd, 0),
      pm,
      atual,
      dy: parseLocaleNumber(form.dy, 0),
      teto: parseLocaleNumber(form.teto, 0),
      moeda: form.moeda,
      setor: form.setor.trim()
    });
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
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Ticker</label>
            <input
              type="text"
              required
              value={form.ticker}
              onChange={(e) => setForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
              placeholder="Ex.: PETR4, HGLG11, VOO"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Classe</label>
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
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Moeda</label>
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
              Preço Médio ({form.moeda})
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
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Cotação Atual ({form.moeda})
            </label>
            <DecimalInput
              emitString
              required
              value={form.atual}
              onValueChange={(val) => setForm((f) => ({ ...f, atual: val }))}
              placeholder="Ex.: 38,20 ou 38.20"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              DY Anual (%)
            </label>
            <DecimalInput
              emitString
              value={form.dy}
              onValueChange={(val) => setForm((f) => ({ ...f, dy: val }))}
              placeholder="Ex.: 8,5 ou 8.5"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Preço-Teto ({form.moeda})
            </label>
            <DecimalInput
              emitString
              value={form.teto}
              onValueChange={(val) => setForm((f) => ({ ...f, teto: val }))}
              placeholder="Ex.: 40,00 ou 40.00"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Setor (opcional)
            </label>
            <input
              type="text"
              value={form.setor}
              onChange={(e) => setForm((f) => ({ ...f, setor: e.target.value }))}
              placeholder="Ex.: Bancos, Logística"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
          <span className="text-xs text-slate-400">Saldo consolidado estimado (BRL)</span>
          <span className="text-sm font-bold text-emerald-400 tabular-nums">{formatBRL(previewBRL)}</span>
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
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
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

  // Estados de dados (zerados por padrão e limpos ao sair)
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

  // Filtros do Dashboard
  const [selectedBroker, setSelectedBroker] = useState('TODAS');
  const [selectedClass, setSelectedClass] = useState('TODAS');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'valorBRL', dir: 'desc' });
  const [allocView, setAllocView] = useState('classe'); // 'classe' | 'corretora' | 'moeda'
  const [chartRange, setChartRange] = useState('TUDO'); // '7D' | '30D' | '90D' | 'TUDO'
  const [showBenchmarks, setShowBenchmarks] = useState({ cdi: true, ipca: false, ibov: false });
  const [aporteInput, setAporteInput] = useState('2000');
  const [aporteMode, setAporteMode] = useState('meta_fixa'); // 'meta_fixa' | 'rebalancear'
  const [copiedPlan, setCopiedPlan] = useState(false);
  const [bondFilter, setBondFilter] = useState('TODOS'); // 'TODOS' | 'RESERVA' | 'LONGO_PRAZO'
  const [newEtfTicker, setNewEtfTicker] = useState('');
  const [stockLookupHint, setStockLookupHint] = useState('');
  const [fiiLookupHint, setFiiLookupHint] = useState('');

  // Sub-abas de Valuation & Formulários
  const [valuationSubTab, setValuationSubTab] = useState('acoes'); // 'acoes' | 'fiis' | 'etfs' | 'importar'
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
  const [txForm, setTxForm] = useState({
    data: getTodayISO(),
    tipo: 'COMPRA',
    ticker: '',
    classe: 'AÇÃO',
    corretora: 'XP',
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
    corretora: 'XP'
  });

  const [editingBondId, setEditingBondId] = useState(null);
  const [bondForm, setBondForm] = useState({
    nome: '',
    tipo: 'IPCA+',
    isReserva: false,
    corretora: 'XP',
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
  const [csvMode, setCsvMode] = useState('merge'); // 'merge' | 'replace'
  const [manualSnapForm, setManualSnapForm] = useState({ date: getTodayISO(), total: '', invested: '' });
  const jsonInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Limpa completamente memória + localStorage ao sair da conta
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
    setSelectedBroker('TODAS');
    setSelectedClass('TODAS');
    setSearchTerm('');
    setCloudError('');
    autoSnapDoneRef.current = false;
    wipeAllLocalPortfolioStorage(uidToWipe || activeUidRef.current);
  }, []);

  // ============================================================================
  // AUTENTICAÇÃO GOOGLE (SEM LOGIN ANÔNIMO AUTOMÁTICO)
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

          // Hidrata cache local isolado daquele UID antes do snapshot da nuvem chegar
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

  // Listeners em tempo real do Firestore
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

  /**
   * Salva um documento de estado no cache do usuário e no Firestore.
   */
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
  // BUSCA SOB DEMANDA NAS 2 PLANILHAS GOOGLE (SOMENTE OS TICKERS NECESSÁRIOS!)
  // ============================================================================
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
        const foundList = parseSheetAcoes2026(res, [ticker]);
        const found = foundList[0];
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
        const foundList = parseSheetFiisAportes(res, [ticker]);
        const found = foundList[0];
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
        const foundList = parseSheetEtfs(res, [ticker]);
        const found = foundList[0];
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

  const handleRefreshExistingStocksFromSheet = useCallback(async (overrideCfg = null, silent = false) => {
    const cfg = overrideCfg || settings;
    const tickers = valuationItems.map((v) => v.ticker).filter(Boolean);
    if (tickers.length === 0) {
      if (!silent) showToast('Nenhuma ação na sua lista para atualizar.', 'info');
      return 0;
    }
    setSyncingSheets(true);
    try {
      const res = await fetchTargetedTickersFromSheet(
        cfg.sheet2Id || DEFAULT_SHEET_CONFIG.sheet2Id,
        cfg.sheet2AcoesTab || '2026',
        tickers
      );
      const foundList = parseSheetAcoes2026(res, tickers);
      let updated = 0;
      let missingShares = 0;
      const next = valuationItems.map((v) => {
        const found = foundList.find((s) => s.ticker === v.ticker.toUpperCase());
        if (!found) return v;
        updated += 1;
        if (found.papeis <= 0) missingShares += 1;
        return {
          ...v,
          cotacao: found.cotacao > 0 ? found.cotacao : v.cotacao,
          lucroProj: found.lucroProj > 0 ? found.lucroProj : v.lucroProj,
          papeis: found.papeis > 0 ? found.papeis : v.papeis,
          payout: found.payout !== '' ? found.payout : v.payout,
          roe: found.roe !== '' ? found.roe : v.roe,
          setor: found.setor || v.setor
        };
      });
      setValuationItems(next);
      persistDoc('valuation', { items: next });
      setSheetStatus((prev) => ({
        ...prev,
        lastSync: new Date().toLocaleTimeString('pt-BR'),
        errors: { ...prev.errors, acoes: missingShares > 0 ? `${missingShares} ação(ões) sem Nº de Papéis na Col D.` : '' }
      }));
      if (!silent) {
        showToast(
          missingShares > 0
            ? `${updated} ação(ões) atualizada(s), mas ${missingShares} vieram sem Nº Papéis (Col D).`
            : `${updated}/${tickers.length} ação(ões) atualizada(s) sob demanda pela Planilha 2!`,
          missingShares > 0 ? 'warning' : 'success'
        );
      }
      return updated;
    } catch (err) {
      const msg = err?.message || 'Falha aba 2026';
      setSheetStatus((prev) => ({ ...prev, errors: { ...prev.errors, acoes: msg } }));
      if (!silent) showToast(`Planilha 2: ${msg}`, 'warning');
      return 0;
    } finally {
      setSyncingSheets(false);
    }
  }, [settings, valuationItems, persistDoc, showToast]);

  const handleRefreshExistingFiisFromSheet = useCallback(async (overrideCfg = null, silent = false) => {
    const cfg = overrideCfg || settings;
    const tickers = fiiValuationItems.map((f) => f.ticker).filter(Boolean);
    if (tickers.length === 0) {
      if (!silent) showToast('Nenhum FII na sua lista para atualizar.', 'info');
      return 0;
    }
    setSyncingSheets(true);
    try {
      const res = await fetchTargetedTickersFromSheet(
        cfg.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
        cfg.sheet1FiisTab || 'Aportes',
        tickers
      );
      const foundList = parseSheetFiisAportes(res, tickers);
      let updated = 0;
      const next = fiiValuationItems.map((f) => {
        const found = foundList.find((s) => s.ticker === f.ticker.toUpperCase());
        if (!found) return f;
        updated += 1;
        return {
          ...f,
          cotacao: found.cotacao > 0 ? found.cotacao : f.cotacao,
          divMensalProj: found.divMensalProj > 0 ? found.divMensalProj : f.divMensalProj,
          pvp: found.pvp !== '' ? found.pvp : f.pvp,
          segmento: found.segmento || f.segmento
        };
      });
      setFiiValuationItems(next);
      persistDoc('fiis_valuation', { items: next });
      setSheetStatus((prev) => ({
        ...prev,
        lastSync: new Date().toLocaleTimeString('pt-BR'),
        errors: { ...prev.errors, fiis: '' }
      }));
      if (!silent) {
        showToast(`${updated}/${tickers.length} FII(s) atualizado(s) sob demanda pela Planilha 1!`, updated > 0 ? 'success' : 'warning');
      }
      return updated;
    } catch (err) {
      const msg = err?.message || 'Falha aba Aportes';
      setSheetStatus((prev) => ({ ...prev, errors: { ...prev.errors, fiis: msg } }));
      if (!silent) showToast(`Planilha 1 (FIIs): ${msg}`, 'warning');
      return 0;
    } finally {
      setSyncingSheets(false);
    }
  }, [settings, fiiValuationItems, persistDoc, showToast]);

  const handleRefreshExistingEtfsFromSheet = useCallback(async (overrideCfg = null, silent = false) => {
    const cfg = overrideCfg || settings;
    const etfs = cfg.etfsIntConfig || DEFAULT_ETFS_INT;
    const tickers = etfs.map((e) => e.ticker).filter(Boolean);
    if (tickers.length === 0) return 0;
    setSyncingSheets(true);
    try {
      const res = await fetchTargetedTickersFromSheet(
        cfg.sheet1Id || DEFAULT_SHEET_CONFIG.sheet1Id,
        cfg.sheet1EtfsTab || 'ETFs',
        tickers,
        'A,B,C,D'
      );
      const foundList = parseSheetEtfs(res, tickers);
      let updated = 0;
      const nextEtfs = etfs.map((etf) => {
        const found = foundList.find((e) => e.ticker === etf.ticker.toUpperCase());
        if (!found) return etf;
        updated += 1;
        return { ...etf, cotacaoUsd: found.cotacaoUsd, dy: found.dy || etf.dy || 0 };
      });
      const nextSettings = { ...cfg, etfsIntConfig: nextEtfs };
      setSettings(nextSettings);
      persistDoc('settings', nextSettings);
      setSheetStatus((prev) => ({
        ...prev,
        lastSync: new Date().toLocaleTimeString('pt-BR'),
        errors: { ...prev.errors, etfs: '' }
      }));
      if (!silent) {
        showToast(`${updated}/${tickers.length} ETF(s) atualizado(s) em US$ pela Planilha 1!`, updated > 0 ? 'success' : 'warning');
      }
      return updated;
    } catch (err) {
      const msg = err?.message || 'Falha aba ETFs';
      setSheetStatus((prev) => ({ ...prev, errors: { ...prev.errors, etfs: msg } }));
      if (!silent) showToast(`Planilha 1 (ETFs): ${msg}`, 'warning');
      return 0;
    } finally {
      setSyncingSheets(false);
    }
  }, [settings, persistDoc, showToast]);

  // Atualiza SOMENTE os ativos já cadastrados na sua lista (zero leitura de tickers não usados)
  const syncOnlyMyTrackedAssets = useCallback(
    async (silent = false, overrideConfig = null) => {
      const cfg = overrideConfig || settings;
      setSyncingSheets(true);
      const [uA, uF, uE] = await Promise.all([
        valuationItems.length > 0 ? handleRefreshExistingStocksFromSheet(cfg, true) : Promise.resolve(0),
        fiiValuationItems.length > 0 ? handleRefreshExistingFiisFromSheet(cfg, true) : Promise.resolve(0),
        (cfg.etfsIntConfig || []).length > 0 ? handleRefreshExistingEtfsFromSheet(cfg, true) : Promise.resolve(0)
      ]);
      const summary = `${uA} ação(ões) • ${uF} FII(s) • ${uE} ETF(s)`;
      setSheetStatus((prev) => ({
        ...prev,
        lastSync: new Date().toLocaleTimeString('pt-BR'),
        lastSummary: summary
      }));
      setSyncingSheets(false);
      if (!silent) {
        if (uA + uF + uE > 0) {
          showToast(`Atualizado sob demanda: ${summary}!`, 'success');
        } else {
          showToast('Nenhum ativo encontrado nas abas configuradas. Use "Testar 1 Ticker" em Planilhas Google / CSV.', 'warning');
        }
      }
    },
    [settings, valuationItems.length, fiiValuationItems.length, handleRefreshExistingStocksFromSheet, handleRefreshExistingFiisFromSheet, handleRefreshExistingEtfsFromSheet, showToast]
  );

  // Diagnóstico rápido de 1 único ticker por aba (mostra exatamente o que vem nas Colunas A..F)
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
      const res = await fetchTargetedTickersFromSheet(sheetId, tab, [ticker], isAcao || isFii ? 'A,B,C,D,E,F,G,H' : 'A,B,C,D');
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
    } catch (err) {
      showToast('Não foi possível buscar USD/BRL agora. Tente novamente.', 'warning');
    } finally {
      setFetchingUsd(false);
    }
  }, [settings, persistDoc, showToast]);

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
    } catch (err) {
      showToast('Falha ao consultar série IPCA no Banco Central.', 'warning');
    } finally {
      setFetchingIpca(false);
    }
  }, [settings, persistDoc, showToast]);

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
  // CÁLCULOS & MÉTRICAS CONSOLIDADAS (MEMOIZADOS)
  // ============================================================================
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

  const totalBondsReservaAllCost = useMemo(
    () => bondRows.filter((b) => b.metrics.isReserva).reduce((acc, b) => acc + safeNum(b.valorAplicado, 0), 0),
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

  const totalBondsCost = useMemo(
    () =>
      bondRows
        .filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker)
        .reduce((acc, b) => acc + safeNum(b.valorAplicado, 0), 0),
    [bondRows, selectedBroker]
  );

  const filteredBondRows = useMemo(() => {
    if (bondFilter === 'RESERVA') return bondRows.filter((b) => b.metrics.isReserva);
    if (bondFilter === 'LONGO_PRAZO') return bondRows.filter((b) => !b.metrics.isReserva);
    return bondRows;
  }, [bondRows, bondFilter]);

  // Base de ativos enriquecida em BRL com cálculo de lucro, rentabilidade e status de Preço-Teto
  const enrichedAssetsBase = useMemo(() => {
    const rate = safeNum(settings.usdBrl, 5.75);
    return assets.map((a) => {
      const qtd = safeNum(a.qtd, 0);
      const pm = safeNum(a.pm, 0);
      const atual = safeNum(a.atual, pm);
      const dy = safeNum(a.dy, 0);
      const teto = safeNum(a.teto, 0);
      const moeda = a.moeda || (USD_CLASSES.has(a.classe) ? 'USD' : 'BRL');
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
      return {
        ...a,
        qtd,
        pm,
        atual,
        dy,
        teto,
        moeda,
        custoBRL,
        valorBRL,
        lucroBRL,
        rentabPct,
        rendaAnualBRL,
        statusTeto
      };
    });
  }, [assets, settings.usdBrl]);

  // Totais globais (toda a carteira, sem filtro de corretora/classe)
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

  // Ativos enriquecidos com peso relativo ao patrimônio total
  const enrichedAssets = useMemo(() => {
    const totalBase = portfolioAllTotals.total > 0 ? portfolioAllTotals.total : 1;
    return enrichedAssetsBase.map((a) => ({
      ...a,
      pesoPct: (a.valorBRL / totalBase) * 100
    }));
  }, [enrichedAssetsBase, portfolioAllTotals.total]);

  // Resumo considerando filtros ativos (Corretora & Classe)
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

  // Lista filtrada e ordenada para a tabela de posições consolidadas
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

  // Dados do Gráfico de Evolução Patrimonial + CDI / IPCA / IBOV
  const evolutionSeries = useMemo(() => {
    const sorted = [...portfolioSnapshots].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const today = getTodayISO();
    const hasToday = sorted.some((s) => s.date === today);
    const livePoint =
      portfolioAllTotals.total > 0 && !hasToday
        ? [{ date: today, total: Number(portfolioAllTotals.total.toFixed(2)), invested: Number(portfolioAllTotals.cost.toFixed(2)), live: true }]
        : [];
    let combined = [...sorted, ...livePoint];

    if (chartRange !== 'TUDO' && combined.length > 0) {
      const days = chartRange === '7D' ? 7 : chartRange === '30D' ? 30 : 90;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutIso = `${cutoffDate.getFullYear()}-${String(cutoffDate.getMonth() + 1).padStart(2, '0')}-${String(cutoffDate.getDate()).padStart(2, '0')}`;
      const sliced = combined.filter((s) => s.date >= cutIso);
      if (sliced.length >= 1) combined = sliced;
    }

    if (combined.length === 0) return [];

    const first = combined[0];
    const startDt = parseLocalDate(first.date);
    const baseVal = safeNum(first.total, 0);
    const cdiRate = safeNum(settings.cdiAnual, 12.15) / 100;
    const ipcaRate = safeNum(settings.ipca12m, 4.5) / 100;
    const ibovRate = safeNum(settings.ibov12m, 8.5) / 100;

    return combined.map((s) => {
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
  }, [portfolioSnapshots, portfolioAllTotals.total, portfolioAllTotals.cost, chartRange, settings.cdiAnual, settings.ipca12m, settings.ibov12m]);

  // Tendência entre os 2 últimos pontos do histórico (corrige o bug de R$ 0,00 = Crescendo)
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

  // Dados do Gráfico Donut de Alocação (Classe / Corretora / Moeda)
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

    // Moeda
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

  // Top Rentabilidade por Ativo (%)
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

  // Valuation Gordon + Bazin Projetivo (Planilha 1 — Ações)
  const valuationRows = useMemo(
    () =>
      valuationItems.map((item) => {
        const assetMatch = enrichedAssets.find((a) => a.ticker === item.ticker);
        const setorFinal = (item.setor || assetMatch?.setor || 'Geral').trim();
        return {
          ...item,
          setor: setorFinal,
          calc: computeGordonValuation(item, settings)
        };
      }),
    [valuationItems, enrichedAssets, settings]
  );

  // Valuation FIIs (Planilha 2 — Preço-Teto Projetivo por DY)
  const fiiValuationRows = useMemo(
    () =>
      fiiValuationItems.map((item) => ({
        ...item,
        calc: computeFiiValuation(item, settings)
      })),
    [fiiValuationItems, settings]
  );

  // Soma detalhada das metas de alocação (evita 101% oculto e erro de ponto flutuante)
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

  // Comparativo visual Atual vs Meta (%) por macro-classe
  const classTargetComparison = useMemo(() => {
    const targets = settings.targets || DEFAULT_TARGETS;
    const total = portfolioAllTotals.total;
    const tReserva = safeNum(targets['TESOURO RESERVA'], 0);
    const bondsReservaVal = bondRows.filter((b) => b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
      enrichedAssets.filter((a) => a.classe === 'TESOURO RESERVA').reduce((s, a) => s + a.valorBRL, 0);
    const bondsLpVal = bondRows.filter((b) => !b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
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

  /**
   * Planejador completo de Aporte & Rebalanceamento:
   * - Filtros totalmente editáveis (sempre incluindo Margem de Segurança do Preço-Teto Projetivo!)
   * - Ações e FIIs: compra todas igualmente e reaproveita sobras (round-robin) até sobrar o mínimo possível
   * - Todo o resto (sobra mínima) vai para o aporte do Tesouro Direto
   */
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
    const curReserva = bondRows.filter((b) => b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
      enrichedAssets.filter((a) => a.classe === 'TESOURO RESERVA').reduce((s, a) => s + a.valorBRL, 0);
    const curRf = bondRows.filter((b) => !b.metrics.isReserva).reduce((s, b) => s + b.metrics.valorLiquido, 0) +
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

    // 1) AÇÕES — filtros digitáveis (sempre inclui MS do Preço-Teto Projetivo!)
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
        }
        setAssets(nextAssets);
        persistDoc('assets', { items: nextAssets });
      } else if (txObj.tipo === 'VENDA' && idx >= 0) {
        const cur = nextAssets[idx];
        const rem = safeNum(cur.qtd, 0) - qtd;
        if (rem <= 0.00001) {
          nextAssets = nextAssets.filter((_, i) => i !== idx);
        } else {
          nextAssets[idx] = { ...cur, qtd: Number(rem.toFixed(6)) };
        }
        setAssets(nextAssets);
        persistDoc('assets', { items: nextAssets });
      }
    }

    showToast(editingTxId ? 'Ordem atualizada!' : 'Ordem registrada com sucesso!', 'success');
    setEditingTxId(null);
    setTxForm({
      data: getTodayISO(),
      tipo: 'COMPRA',
      ticker: '',
      classe: 'AÇÃO',
      corretora: 'XP',
      qtd: '',
      preco: '',
      taxas: '0',
      obs: ''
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
      corretora: divForm.corretora.trim() || 'XP'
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
      corretora: 'XP'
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
      corretora: bondForm.corretora.trim() || 'XP',
      dataAplicacao: bondForm.dataAplicacao || getTodayISO(),
      vencimento: bondForm.vencimento || '2030-01-01',
      valorAplicado,
      taxa: parseLocaleNumber(bondForm.taxa, 0)
    };
    const next = editingBondId
      ? bonds.map((b) => (b.id === editingBondId ? obj : b))
      : [...bonds, obj];
    setBonds(next);
    persistDoc('bonds', { items: next }, editingBondId ? 'Título atualizado!' : 'Título adicionado!');
    setEditingBondId(null);
    setBondForm({
      nome: '',
      tipo: 'IPCA+',
      isReserva: false,
      corretora: 'XP',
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
      roe: roeParsed, // opcional!
      dyExigido: dyExigParsed !== '' && dyExigParsed > 0 ? dyExigParsed : ''
    };
    const next = editingValId
      ? valuationItems.map((v) => (v.id === editingValId ? obj : v))
      : [...valuationItems, obj];
    setValuationItems(next);
    persistDoc('valuation', { items: next }, `${ticker} salvo no Valuation!`);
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
      dyAlvo: parseOptionalNumber(fiiForm.dyAlvo), // opcional!
      pvp: parseOptionalNumber(fiiForm.pvp) // opcional!
    };
    const next = editingFiiId
      ? fiiValuationItems.map((f) => (f.id === editingFiiId ? obj : f))
      : [...fiiValuationItems, obj];
    setFiiValuationItems(next);
    persistDoc('fiis_valuation', { items: next }, `${ticker} salvo nos FIIs!`);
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
    persistDoc('valuation', { items: next }, `${parsed.length} ação(ões) importada(s) da planilha!`);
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
    persistDoc('fiis_valuation', { items: next }, `${parsed.length} FII(s) importado(s) da planilha!`);
    setCsvValFiis('');
  };

  const handleImportCsv = () => {
    const parsed = parseCsvAssets(csvText);
    if (parsed.length === 0) {
      showToast('Nenhuma linha válida encontrada. Use TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO', 'warning');
      return;
    }
    let next;
    if (csvMode === 'replace') {
      next = parsed;
    } else {
      const map = new Map(assets.map((a) => [`${a.ticker}|${a.corretora}`, a]));
      parsed.forEach((item) => {
        const key = `${item.ticker}|${item.corretora}`;
        const existing = map.get(key);
        map.set(key, existing ? { ...item, id: existing.id } : item);
      });
      next = Array.from(map.values());
    }
    setAssets(next);
    persistDoc('assets', { items: next }, `${parsed.length} ativo(s) importado(s) via CSV!`);
    setCsvText('');
  };

  const handleExportCsv = () => {
    const header = 'TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO,MOEDA,SETOR';
    const lines = assets.map((a) =>
      [a.ticker, a.classe, a.corretora, a.qtd, a.pm, a.atual, a.dy || 0, a.teto || 0, a.moeda || 'BRL', a.setor || ''].join(',')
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
            <div className="text-[11px] text-emerald-400/90 font-medium">Terminal Pro v3</div>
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
          {/* Topo Global da Tela */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Dashboard'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Visão consolidada em tempo real • Câmbio &amp; IPCA integrados
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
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

          {/* Alerta se houver erro de regra no Firestore */}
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

              {/* Estado vazio amigável para conta nova */}
              {assets.length === 0 && bonds.length === 0 && (
                <div className="rounded-2xl bg-gradient-to-br from-[#0e1525] to-[#0b1322] border border-dashed border-emerald-500/30 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      Sua conta Google está pronta e limpa!
                    </h3>
                    <p className="text-xs text-slate-400 max-w-xl">
                      Comece adicionando seu primeiro ativo, importando um CSV da B3/Investidor10 ou carregando dados fictícios para testar todos os gráficos.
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
                  subtitle={`Consolidado (${selectedBroker}) com câmbio atual`}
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

              {/* 4 KPIs Secundários (Compactos) */}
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

              {/* Primeira Linha de Gráficos: Evolução vs Benchmarks + Alocação Donut */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        Evolução Patrimonial vs Benchmarks
                      </h3>
                      <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                        <span>{portfolioSnapshots.length} marco(s) salvo(s) • Compare com CDI, IPCA e IBOV</span>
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
{
                            chartRange === rng
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                          }`}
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
                          Conexão sob Demanda com as 2 Planilhas Google
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Cole o ID ou URL completa da planilha (compartilhada como &quot;Qualquer pessoa com o link pode ver&quot;). O app consulta apenas os tickers que você usa.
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
                          onClick={() => syncOnlyMyTrackedAssets(false)}
                          disabled={syncingSheets}
                          className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                          Atualizar Meus Ativos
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

                    {/* Diagnóstico de 1 Ticker por Aba */}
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

                  {/* Colagem manual CSV / Planilha */}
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
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                    <input
                      type="text"
                      required
                      value={txForm.ticker}
                      onChange={(e) => setTxForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                      placeholder="Ex.: BBAS3"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Classe</label>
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
                  <div className="col-span-2">
                    <label className="text-[10px] text-slate-400 block mb-1">Corretora</label>
                    <input
                      type="text"
                      list="tx-broker-list"
                      value={txForm.corretora}
                      onChange={(e) => setTxForm((f) => ({ ...f, corretora: e.target.value }))}
                      placeholder="XP"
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
                    <label className="text-[10px] text-slate-400 block mb-1">Preço Unit.</label>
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
                    Atualizar posição e preço médio no Dashboard
                  </label>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                  >
                    {editingTxId ? 'Atualizar Ordem' : 'Salvar Ordem'}
                  </button>
                  {editingTxId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTxId(null);
                        setTxForm({
                          data: getTodayISO(),
                          tipo: 'COMPRA',
                          ticker: '',
                          classe: 'AÇÃO',
                          corretora: 'XP',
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
                  <span className="text-xs font-bold text-white">
                    Histórico de Ordens ({transactions.filter((t) => txFilter === 'TODAS' || t.tipo === txFilter).length})
                  </span>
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
                        <th className="px-4 py-3 text-right">Preço</th>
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
                                        setTxForm({
                                          data: t.data,
                                          tipo: t.tipo,
                                          ticker: t.ticker,
                                          classe: t.classe,
                                          corretora: t.corretora,
                                          qtd: formatNumForInput(t.qtd),
                                          preco: formatNumForInput(t.preco),
                                          taxas: formatNumForInput(t.taxas || 0),
                                          obs: t.obs || ''
                                        });
                                      }}
                                      className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                      title="Editar ordem"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmState({
                                          title: `Excluir ordem de ${t.ticker}?`,
                                          description: 'Remove apenas o registro do histórico (não altera sua posição atual).',
                                          confirmLabel: 'Excluir',
                                          onConfirm: () => {
                                            const next = transactions.filter((x) => x.id !== t.id);
                                            setTransactions(next);
                                            persistDoc('transactions', { items: next }, 'Ordem excluída.');
                                          }
                                        })
                                      }
                                      className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                      title="Excluir ordem"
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
                        value={divForm.ticker}
                        onChange={(e) => setDivForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                        placeholder="XPML11"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                      />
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
                        value={divForm.corretora}
                        onChange={(e) => setDivForm((f) => ({ ...f, corretora: e.target.value }))}
                        placeholder="XP"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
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
                            corretora: 'XP'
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
                                      corretora: d.corretora || 'XP'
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
                  placeholder={'PETR4,AÇÃO,XP,20,34.50,38.20,10.2,41.00,BRL,Petróleo\nXPML11,FII,XP,6,"108,00","104,50",10.5,122.00,BRL,Shopping'}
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
                          'PETR4,AÇÃO,XP,20,34.50,38.20,10.2,41.00,BRL,Petróleo\nXPML11,FII,XP,6,108.00,104.50,10.5,122.00,BRL,Shopping\nVOO,ETF,Avenue,0.25,510.00,540.00,1.3,0,USD,S&P 500'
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
                {/* Indicadores Macro & Câmbio */}
                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Settings className="w-4 h-4 text-amber-400" />
                    Câmbio, IPCA &amp; Benchmarks
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                {/* Status da Nuvem & Ações */}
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

              {/* Metas de Alocação (%) */}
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

              {/* Gerenciar Marcos Históricos Manuais */}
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
        usdBrl={settings.usdBrl}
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

/**
 * Export padrão protegido por ErrorBoundary para evitar tela branca em qualquer falha de runtime.
 */
export default function CarteiraDanillo() {
  return (
    <ErrorBoundary>
      <CarteiraDanilloInner />
    </ErrorBoundary>
  );
}