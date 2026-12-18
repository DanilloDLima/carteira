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
  Camera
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

const ASSET_CLASSES = ['AÇÃO', 'FII', 'ETF', 'BDR', 'STOCK', 'REIT', 'RENDA FIXA', 'CRIPTO'];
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
  'CRIPTO': 0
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
  'RENDA FIXA': 'RENDA FIXA',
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
  criterioRankingAcoes: 'bazin_proj', // 'bazin_proj' | 'bazin_mod_gordon' | 'conservador'
  exigirGordonNoRanking: true,
  rateioAcoesModo: 'igual', // 'igual' | 'ms'
  rateioFiisModo: 'todos', // 'todos' | 'elegiveis' | 'ms'
  sobrasParaRf: true,
  etfsIntFracionado: true,
  etfsIntConfig: DEFAULT_ETFS_INT,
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
  { id: 'demo-b1', nome: 'Tesouro IPCA+ 2035', tipo: 'IPCA+', corretora: 'XP', dataAplicacao: '2025-03-10', vencimento: '2035-05-15', valorAplicado: 2500, taxa: 6.45 },
  { id: 'demo-b2', nome: 'Tesouro Selic 2029', tipo: 'SELIC', corretora: 'NuInvest', dataAplicacao: '2025-08-05', vencimento: '2029-03-01', valorAplicado: 1500, taxa: 0.1 }
];

// 12 empresas de referência editáveis (substitua ou cole direto da sua planilha de Ações)
const DEMO_VALUATION = [
  { id: 'demo-v1', ticker: 'BBAS3', setor: 'Bancos', cotacao: 26.8, lucroProj: 37000, papeis: 5730, payout: 0.4, roe: 0.2, dyExigido: 6.0 },
  { id: 'demo-v2', ticker: 'ITSA4', setor: 'Bancos', cotacao: 10.6, lucroProj: 14800, papeis: 10328, payout: 0.55, roe: 0.17, dyExigido: 6.0 },
  { id: 'demo-v3', ticker: 'BBSE3', setor: 'Seguros', cotacao: 35.5, lucroProj: 8200, papeis: 1940, payout: 0.85, roe: 0.72, dyExigido: 6.0 },
  { id: 'demo-v4', ticker: 'CXSE3', setor: 'Seguros', cotacao: 15.2, lucroProj: 3950, papeis: 3000, payout: 0.9, roe: 0.3, dyExigido: 6.0 },
  { id: 'demo-v5', ticker: 'TAEE11', setor: 'Energia', cotacao: 34.9, lucroProj: 1450, papeis: 344.5, payout: 0.78, roe: 0.21, dyExigido: 6.0 },
  { id: 'demo-v6', ticker: 'EGIE3', setor: 'Energia', cotacao: 41.2, lucroProj: 3300, papeis: 815.9, payout: 0.65, roe: 0.27, dyExigido: 6.0 },
  { id: 'demo-v7', ticker: 'PETR4', setor: 'Petróleo', cotacao: 38.2, lucroProj: 112000, papeis: 12888, payout: 0.45, roe: 0.28, dyExigido: 6.0 },
  { id: 'demo-v8', ticker: 'SAPR11', setor: 'Saneamento', cotacao: 28.4, lucroProj: 1650, papeis: 302.2, payout: 0.35, roe: 0.16, dyExigido: 6.0 },
  { id: 'demo-v9', ticker: 'KLBN11', setor: 'Papel & Cel.', cotacao: 21.8, lucroProj: 2800, papeis: 1228, payout: 0.5, roe: 0.18, dyExigido: 6.0 },
  { id: 'demo-v10', ticker: 'VALE3', setor: 'Mineração', cotacao: 60.5, lucroProj: 46000, papeis: 4269, payout: 0.45, roe: 0.22, dyExigido: 6.0 },
  { id: 'demo-v11', ticker: 'VIVT3', setor: 'Telecom', cotacao: 51.0, lucroProj: 5500, papeis: 1652, payout: 0.8, roe: 0.08, dyExigido: 6.0 },
  { id: 'demo-v12', ticker: 'WEGE3', setor: 'Industriais', cotacao: 52.3, lucroProj: 6400, papeis: 4197, payout: 0.5, roe: 0.31, dyExigido: 6.0 }
];

// 6 FIIs de referência editáveis (substitua ou cole direto da sua planilha de FIIs)
const DEMO_FIIS = [
  { id: 'demo-f1', ticker: 'XPML11', segmento: 'Shopping', cotacao: 104.5, divMensalProj: 0.92, dyAlvo: 9.0, pvp: 0.93 },
  { id: 'demo-f2', ticker: 'XPLG11', segmento: 'Logística', cotacao: 98.2, divMensalProj: 0.78, dyAlvo: 9.0, pvp: 0.89 },
  { id: 'demo-f3', ticker: 'MXRF11', segmento: 'Papel', cotacao: 9.75, divMensalProj: 0.1, dyAlvo: 11.0, pvp: 1.02 },
  { id: 'demo-f4', ticker: 'BTCI11', segmento: 'Papel', cotacao: 9.1, divMensalProj: 0.095, dyAlvo: 11.0, pvp: 0.9 },
  { id: 'demo-f5', ticker: 'GARE11', segmento: 'Renda Urbana', cotacao: 8.85, divMensalProj: 0.092, dyAlvo: 10.0, pvp: 0.95 },
  { id: 'demo-f6', ticker: 'GGRC11', segmento: 'Logística', cotacao: 10.2, divMensalProj: 0.098, dyAlvo: 10.0, pvp: 0.9 }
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
 * Converte números no formato brasileiro ("1.234,56" ou "26,80") ou americano ("1,234.56" ou "26.80").
 */
function parseLocaleNumber(val, fallback = 0) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (val === null || val === undefined) return fallback;
  let s = String(val).trim();
  if (!s) return fallback;
  s = s.replace(/[R$\s%]/gi, '').replace(/US/gi, '');
  if (!s) return fallback;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    s = s.replace(',', '.');
  }

  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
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
  } else if (tipo === 'SELIC') {
    taxaEfetivaAnual = (1 + selic) * (1 + taxa / 100) - 1;
  } else if (tipo === 'CDI' || tipo === 'LCI/LCA') {
    // Se taxa > 20, trata como % do CDI (ex.: 100 = 100% do CDI); senão taxa fixa a.a.
    taxaEfetivaAnual = taxa > 20 ? cdi * (taxa / 100) : taxa / 100;
  } else {
    taxaEfetivaAnual = taxa / 100;
  }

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
 * Valuation completo unindo:
 * - Planilha 1 (Teto Projetivo Bazin + índice Gordon IPCA+ composto)
 * - Auditoria Gordon Real (DDM IPCA+ corrigido com trava g_real)
 */
function computeGordonValuation(item, settings) {
  const cot = safeNum(item.cotacao, 0);
  const lucroProj = safeNum(item.lucroProj, 0);
  const papeis = safeNum(item.papeis, 0);
  const payout = Math.min(Math.max(safeNum(item.payout, 0), 0), 1.5);
  const roe = safeNum(item.roe, 0);

  const ipca = safeNum(settings.ipca12m, 4.5) / 100;
  const dyExigidoPct =
    safeNum(item.dyExigido, 0) > 0
      ? safeNum(item.dyExigido, 6.0)
      : safeNum(settings.dyExigidoBazin, 6.0);
  const dyExigido = Math.max(dyExigidoPct / 100, 0.01);
  const kReal = Math.max(safeNum(settings.spreadRealGordon, 6.5) / 100, 0.01);
  const gRealCap = Math.max(safeNum(settings.maxGRealGordon, 3.0) / 100, 0);

  const lpa = papeis > 0 ? lucroProj / papeis : 0;
  const dpa = lpa * payout;
  const dyProj = cot > 0 ? dpa / cot : 0;

  // Planilha: Preço-Teto Projetivo (Bazin) = DPA_proj / DY_exigido
  const precoTetoBazin = dpa > 0 ? dpa / dyExigido : 0;
  const margemBazin = cot > 0 && precoTetoBazin > 0 ? (precoTetoBazin - cot) / cot : 0;

  // Crescimento sustentável g = ROE * (1 - payout)
  const crescNominal = Math.max(0, roe * Math.max(0, 1 - payout));
  const rendNominal = crescNominal + dyProj;
  const rendReal = (1 + rendNominal) / (1 + ipca) - 1;
  const crescRealBruto = (1 + crescNominal) / (1 + ipca) - 1;
  const gRealTravado = Math.min(Math.max(crescRealBruto, 0), gRealCap);

  // Indicador composto Gordon IPCA+ da planilha original: (1 + dyProj) * (1 + crescReal) - 1
  const gordonIpcaSheet = (1 + dyProj) * (1 + crescRealBruto) - 1;

  // Preço Justo Gordon Real (DDM corrigido) — protegido contra denominador <= 0
  const spreadLiquido = kReal - gRealTravado;
  const gordonValido = dpa > 0 && spreadLiquido > 0.005;
  const precoGordonReal = gordonValido
    ? (dpa * (1 + gRealTravado)) / spreadLiquido
    : null;
  const margemGordon =
    precoGordonReal && cot > 0 ? (precoGordonReal - cot) / cot : null;

  // Bazin Modificado por Gordon (média equilibrada) & Conservador (menor entre ambos)
  const tetoModGordon =
    precoGordonReal && precoTetoBazin > 0
      ? (precoTetoBazin + precoGordonReal) / 2
      : precoTetoBazin;
  const margemModGordon =
    cot > 0 && tetoModGordon > 0 ? (tetoModGordon - cot) / cot : 0;

  const tetoConservador =
    precoGordonReal && precoTetoBazin > 0
      ? Math.min(precoTetoBazin, precoGordonReal)
      : precoTetoBazin;
  const margemConservadora =
    cot > 0 && tetoConservador > 0 ? (tetoConservador - cot) / cot : 0;

  // Filtro Gordon IPCA+ da planilha (retorno composto >= spread real exigido)
  const passaFiltroGordon = gordonIpcaSheet >= kReal;

  let verdict = 'NEUTRO';
  if (margemBazin >= 0.2 && passaFiltroGordon) {
    verdict = 'FORTE COMPRA';
  } else if (margemBazin >= 0) {
    verdict = 'COMPRA';
  } else if (margemBazin < -0.1) {
    verdict = 'ACIMA DO TETO';
  }

  return {
    lpa,
    dpa,
    dyProjPct: dyProj * 100,
    dyExigidoUsadoPct: dyExigidoPct,
    precoTetoBazin,
    margemBazinPct: margemBazin * 100,
    crescNominalPct: crescNominal * 100,
    rendNominalPct: rendNominal * 100,
    rendRealPct: rendReal * 100,
    crescRealBrutoPct: crescRealBruto * 100,
    gRealTravadoPct: gRealTravado * 100,
    gordonIpcaSheetPct: gordonIpcaSheet * 100,
    passaFiltroGordon,
    precoGordonReal,
    margemGordonPct: margemGordon !== null ? margemGordon * 100 : null,
    tetoModGordon,
    margemModGordonPct: margemModGordon * 100,
    tetoConservador,
    margemConservadoraPct: margemConservadora * 100,
    retornoRealEsperadoPct: rendReal * 100,
    gordonValido,
    verdict
  };
}

/**
 * Planilha 2 (FIIs): Preço-Teto Projetivo por DY Alvo.
 */
function computeFiiValuation(item, settings) {
  const cot = safeNum(item.cotacao, 0);
  const divMensal = safeNum(item.divMensalProj, 0);
  const divAnual = divMensal * 12;
  const dyAlvoPct =
    safeNum(item.dyAlvo, 0) > 0
      ? safeNum(item.dyAlvo, 9.5)
      : safeNum(settings.dyAlvoFii, 9.5);
  const dyProjPct = cot > 0 ? (divAnual / cot) * 100 : 0;
  const precoTeto = dyAlvoPct > 0 && divAnual > 0 ? divAnual / (dyAlvoPct / 100) : 0;
  const margemPct = cot > 0 && precoTeto > 0 ? ((precoTeto - cot) / cot) * 100 : 0;
  const elegivel = cot > 0 && precoTeto > 0 && cot <= precoTeto;
  return {
    divAnual,
    dyAlvoPct,
    dyProjPct,
    precoTeto,
    margemPct,
    elegivel,
    verdict: elegivel ? 'COMPRA' : 'ACIMA DO TETO'
  };
}

/**
 * Parser CSV/Sheets Planilha 1 (Ações):
 * TICKER,SETOR,COTACAO,LUCRO_PROJ,PAPEIS,PAYOUT,ROE[,DY_EXIGIDO]
 */
function parseCsvValuationStocks(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const parsed = [];
  for (const line of lines) {
    if (/^(ticker|ativo|c[oó]digo)[\s,;\t]/i.test(line)) continue;
    const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 7) continue;
    const ticker = cols[0].toUpperCase();
    if (!ticker) continue;
    const setor = cols[1] || 'Geral';
    const cotacao = parseLocaleNumber(cols[2], 0);
    const lucroProj = parseLocaleNumber(cols[3], 0);
    const papeis = parseLocaleNumber(cols[4], 1);
    let payout = parseLocaleNumber(cols[5], 0.5);
    if (payout > 1.5 || String(cols[5]).includes('%')) payout /= 100;
    let roe = parseLocaleNumber(cols[6], 0.15);
    if (roe > 1.5 || String(cols[6]).includes('%')) roe /= 100;
    const dyExigido = cols[7] ? parseLocaleNumber(cols[7], 6.0) : 6.0;
    parsed.push({
      id: generateId('val'),
      ticker,
      setor,
      cotacao,
      lucroProj,
      papeis: papeis > 0 ? papeis : 1,
      payout: Number(payout.toFixed(4)),
      roe: Number(roe.toFixed(4)),
      dyExigido: dyExigido > 0 ? dyExigido : 6.0
    });
  }
  return parsed;
}

/**
 * Parser CSV/Sheets Planilha 2 (FIIs):
 * TICKER,SEGMENTO,COTACAO,DIV_MENSAL[,DY_ALVO,PVP]
 */
function parseCsvValuationFiis(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const parsed = [];
  for (const line of lines) {
    if (/^(ticker|fii|fundo|c[oó]digo)[\s,;\t]/i.test(line)) continue;
    const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 4) continue;
    const ticker = cols[0].toUpperCase();
    if (!ticker) continue;
    const segmento = cols[1] || 'Tijolo';
    const cotacao = parseLocaleNumber(cols[2], 0);
    const divMensalProj = parseLocaleNumber(cols[3], 0);
    let dyAlvo = cols[4] ? parseLocaleNumber(cols[4], 9.5) : 9.5;
    if (dyAlvo > 0 && dyAlvo < 1) dyAlvo *= 100;
    const pvp = cols[5] ? parseLocaleNumber(cols[5], 1.0) : 1.0;
    parsed.push({
      id: generateId('fii'),
      ticker,
      segmento,
      cotacao,
      divMensalProj,
      dyAlvo: dyAlvo > 0 ? Number(dyAlvo.toFixed(2)) : 9.5,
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
  return {
    ...INITIAL_SETTINGS,
    ...raw,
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
    const buckets = ['settings', 'assets', 'transactions', 'dividends', 'snapshots', 'bonds', 'valuation', 'fiis_valuation'];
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
 */
function parseCsvAssets(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const parsed = [];
  for (const line of lines) {
    if (/^ticker[\s,;\t]/i.test(line)) continue;
    const sep = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
    const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 4) continue;

    const ticker = cols[0].toUpperCase();
    if (!ticker) continue;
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
            <input
              type="text"
              inputMode="decimal"
              required
              value={form.qtd}
              onChange={(e) => setForm((f) => ({ ...f, qtd: e.target.value }))}
              placeholder="Ex.: 100"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Preço Médio ({form.moeda})
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              value={form.pm}
              onChange={(e) => setForm((f) => ({ ...f, pm: e.target.value }))}
              placeholder="Ex.: 34,50"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Cotação Atual ({form.moeda})
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              value={form.atual}
              onChange={(e) => setForm((f) => ({ ...f, atual: e.target.value }))}
              placeholder="Ex.: 38,20"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              DY Anual (%)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.dy}
              onChange={(e) => setForm((f) => ({ ...f, dy: e.target.value }))}
              placeholder="Ex.: 8,5"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">
              Preço-Teto ({form.moeda})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.teto}
              onChange={(e) => setForm((f) => ({ ...f, teto: e.target.value }))}
              placeholder="Ex.: 40,00"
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

  // Sub-abas de Valuation & Formulários
  const [valuationSubTab, setValuationSubTab] = useState('acoes'); // 'acoes' | 'fiis' | 'etfs' | 'importar'
  const [editingFiiId, setEditingFiiId] = useState(null);
  const [fiiForm, setFiiForm] = useState({
    ticker: '',
    segmento: 'Shopping',
    cotacao: '',
    divMensalProj: '',
    dyAlvo: '9.5',
    pvp: '1.0'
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
    corretora: 'XP',
    dataAplicacao: getTodayISO(),
    vencimento: '2035-05-15',
    valorAplicado: '',
    taxa: '6.5'
  });

  const [editingValId, setEditingValId] = useState(null);
  const [valForm, setValForm] = useState({
    ticker: '',
    setor: 'Bancos',
    cotacao: '',
    lucroProj: '',
    papeis: '',
    payout: '0.5',
    roe: '0.18',
    dyExigido: '6'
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

  const totalBondsLiquid = useMemo(
    () =>
      bondRows
        .filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker)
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

  const enrichedAssetsBase = useMemo(() => {
    const rate = safeNum(settings.usdBrl, 5.75);
    return assets.map((a) => {
      const isUsd = a.moeda === 'USD';
      const mult = isUsd ? rate : 1;
      const qtd = safeNum(a.qtd, 0);
      const pm = safeNum(a.pm, 0);
      const atual = safeNum(a.atual, pm);
      const custoBRL = qtd * pm * mult;
      const valorBRL = qtd * atual * mult;
      const lucroBRL = valorBRL - custoBRL;
      const rentabPct = custoBRL > 0 ? (lucroBRL / custoBRL) * 100 : 0;
      const dy = safeNum(a.dy, 0);
      const rendaAnualBRL = valorBRL * (dy / 100);
      const teto = safeNum(a.teto, 0);
      const statusTeto = teto > 0 ? (atual <= teto ? 'COMPRA' : 'ACIMA') : 'SEM_TETO';
      const margemTetoPct = teto > 0 && atual > 0 ? ((teto - atual) / atual) * 100 : null;
      return {
        ...a,
        isUsd,
        custoBRL,
        valorBRL,
        lucroBRL,
        rentabPct,
        rendaAnualBRL,
        teto,
        statusTeto,
        margemTetoPct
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
    const includeBonds = selectedClass === 'TODAS' || selectedClass === 'RENDA FIXA';
    const assetsVal = scopedAssets.reduce((s, a) => s + a.valorBRL, 0);
    const assetsCost = scopedAssets.reduce((s, a) => s + a.custoBRL, 0);
    const rendaAnual = scopedAssets.reduce((s, a) => s + a.rendaAnualBRL, 0);
    const patrimonio = assetsVal + (includeBonds ? totalBondsLiquid : 0);
    const investido = assetsCost + (includeBonds ? totalBondsCost : 0);
    const lucro = patrimonio - investido;
    const rentabPct = investido > 0 ? (lucro / investido) * 100 : 0;
    const dyCarteira = assetsVal > 0 ? (rendaAnual / assetsVal) * 100 : 0;
    const abaixoDoTetoCount = scopedAssets.filter((a) => a.statusTeto === 'COMPRA').length;
    const bondsCount = includeBonds
      ? bondRows.filter((b) => selectedBroker === 'TODAS' || b.corretora === selectedBroker).length
      : 0;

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
  }, [enrichedAssets, selectedBroker, selectedClass, totalBondsLiquid, totalBondsCost, bondRows]);

  // Tabela filtrada e ordenada
  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = enrichedAssets.filter((a) => {
      if (selectedBroker !== 'TODAS' && a.corretora !== selectedBroker) return false;
      if (selectedClass !== 'TODAS' && a.classe !== selectedClass) return false;
      if (q) {
        const hay = `${a.ticker} ${a.classe} ${a.corretora} ${a.setor || ''}`.toLowerCase();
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
        map.set(a.classe, (map.get(a.classe) || 0) + a.valorBRL);
      });
      if (scopedBonds.length > 0) {
        const bondSum = scopedBonds.reduce((s, b) => s + b.metrics.valorLiquido, 0);
        if (bondSum > 0) map.set('RENDA FIXA', (map.get('RENDA FIXA') || 0) + bondSum);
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
        classe: 'Renda Fixa',
        atualVal: bondRows.reduce((s, b) => s + b.metrics.valorLiquido, 0) + enrichedAssets.filter((a) => a.classe === 'RENDA FIXA').reduce((s, a) => s + a.valorBRL, 0),
        metaPct: safeNum(targets['RENDA FIXA'], 0)
      }
    ];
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
   * - Distribui nas 4 macro-classes (25% Ações / 25% FIIs / 15% ETF Int. / 35% RF — ou por déficit)
   * - Ações: escolhe até 6 pela Margem de Segurança (1 por setor primeiro, depois repete setor)
   * - FIIs: distribui nos 6 FIIs com cálculo de cotas inteiras
   * - ETFs Int.: VOO (60%) / SCHD (40%) com US$, R$ e fração/cotas inteiras
   * - Sobras vão para Renda Fixa (configurável)
   */
  const aportePlanner = useMemo(() => {
    const aporteTotal = Math.max(0, parseLocaleNumber(aporteInput, 0));
    const usdBrl = Math.max(0.1, safeNum(settings.usdBrl, 5.75));
    const targets = settings.targets || DEFAULT_TARGETS;

    const tAcao = safeNum(targets['AÇÃO'], 0) + safeNum(targets['BDR'], 0);
    const tFii = safeNum(targets['FII'], 0);
    const tEtf = safeNum(targets['ETF'], 0) + safeNum(targets['STOCK'], 0) + safeNum(targets['REIT'], 0);
    const tRf = safeNum(targets['RENDA FIXA'], 0);
    const sumMacro = Math.max(0.01, tAcao + tFii + tEtf + tRf);

    const curAcao = enrichedAssets.filter((a) => a.classe === 'AÇÃO' || a.classe === 'BDR').reduce((s, a) => s + a.valorBRL, 0);
    const curFii = enrichedAssets.filter((a) => a.classe === 'FII').reduce((s, a) => s + a.valorBRL, 0);
    const curEtf = enrichedAssets.filter((a) => a.classe === 'ETF' || a.classe === 'STOCK' || a.classe === 'REIT').reduce((s, a) => s + a.valorBRL, 0);
    const curRf = bondRows.reduce((s, b) => s + b.metrics.valorLiquido, 0) + enrichedAssets.filter((a) => a.classe === 'RENDA FIXA').reduce((s, a) => s + a.valorBRL, 0);

    let budgetAcoes = aporteTotal * (tAcao / sumMacro);
    let budgetFiis = aporteTotal * (tFii / sumMacro);
    let budgetEtf = aporteTotal * (tEtf / sumMacro);
    let budgetRf = aporteTotal * (tRf / sumMacro);

    if (aporteMode === 'rebalancear' && portfolioAllTotals.total > 0) {
      const totalAfter = portfolioAllTotals.total + aporteTotal;
      const dA = Math.max(0, totalAfter * (tAcao / sumMacro) - curAcao);
      const dF = Math.max(0, totalAfter * (tFii / sumMacro) - curFii);
      const dE = Math.max(0, totalAfter * (tEtf / sumMacro) - curEtf);
      const dR = Math.max(0, totalAfter * (tRf / sumMacro) - curRf);
      const dSum = dA + dF + dE + dR;
      if (dSum > 0) {
        budgetAcoes = aporteTotal * (dA / dSum);
        budgetFiis = aporteTotal * (dF / dSum);
        budgetEtf = aporteTotal * (dE / dSum);
        budgetRf = aporteTotal * (dR / dSum);
      }
    }

    // 1) AÇÕES — ranking por Margem de Segurança (1 por setor -> depois repete)
    const maxAcoes = Math.max(1, Math.min(12, Math.round(safeNum(settings.maxAcoesAporte, 6))));
    const criterio = settings.criterioRankingAcoes || 'bazin_proj';
    const exigirGordon = Boolean(settings.exigirGordonNoRanking);

    const scoredStocks = valuationRows
      .filter((v) => v.cotacao > 0)
      .map((v) => {
        const margemRank =
          criterio === 'bazin_mod_gordon'
            ? v.calc.margemModGordonPct
            : criterio === 'conservador'
            ? v.calc.margemConservadoraPct
            : v.calc.margemBazinPct;
        const tetoRank =
          criterio === 'bazin_mod_gordon'
            ? v.calc.tetoModGordon
            : criterio === 'conservador'
            ? v.calc.tetoConservador
            : v.calc.precoTetoBazin;
        return { ...v, margemRank, tetoRank };
      })
      .sort((a, b) => b.margemRank - a.margemRank);

    let eligibleStocks = scoredStocks.filter(
      (s) => s.margemRank > 0 && (!exigirGordon || s.calc.passaFiltroGordon)
    );
    let relaxedGordon = false;
    if (eligibleStocks.length === 0 && exigirGordon) {
      eligibleStocks = scoredStocks.filter((s) => s.margemRank > 0);
      relaxedGordon = eligibleStocks.length > 0;
    }

    const usedSectors = new Set();
    const pickedIds = new Set();
    const pickedStocks = [];

    // Passo 1: 1 ação de cada setor
    for (const s of eligibleStocks) {
      if (pickedStocks.length >= maxAcoes) break;
      const sectorKey = (s.setor || 'Geral').trim().toLowerCase();
      if (!usedSectors.has(sectorKey)) {
        usedSectors.add(sectorKey);
        pickedIds.add(s.id);
        pickedStocks.push({ ...s, repeatedSector: false, pickLabel: '1º do setor' });
      }
    }
    // Passo 2: repete setores apenas se ainda faltar para completar 6
    for (const s of eligibleStocks) {
      if (pickedStocks.length >= maxAcoes) break;
      if (!pickedIds.has(s.id)) {
        pickedIds.add(s.id);
        pickedStocks.push({ ...s, repeatedSector: true, pickLabel: 'Setor repetido' });
      }
    }

    const sumMsStocks = pickedStocks.reduce((acc, s) => acc + Math.max(0.1, s.margemRank), 0);
    const acoesPlan = pickedStocks.map((s) => {
      const weight =
        settings.rateioAcoesModo === 'ms' && sumMsStocks > 0
          ? Math.max(0.1, s.margemRank) / sumMsStocks
          : 1 / Math.max(1, pickedStocks.length);
      const alocado = budgetAcoes * weight;
      const cotas = s.cotacao > 0 ? Math.floor(alocado / s.cotacao) : 0;
      const gasto = cotas * s.cotacao;
      return { ...s, weightPct: weight * 100, alocado, cotas, gasto };
    });
    const gastoAcoes = acoesPlan.reduce((acc, s) => acc + s.gasto, 0);
    const sobraAcoes = Math.max(0, budgetAcoes - gastoAcoes);

    // 2) FIIs — meus 6 FIIs
    let poolFiis = fiiValuationRows.filter((f) => f.cotacao > 0);
    if (settings.rateioFiisModo === 'elegiveis' || settings.rateioFiisModo === 'ms') {
      const onlyBelow = poolFiis.filter((f) => f.calc.elegivel);
      if (onlyBelow.length > 0) poolFiis = onlyBelow;
    }
    poolFiis = [...poolFiis].sort((a, b) => b.calc.margemPct - a.calc.margemPct).slice(0, 6);
    const sumMsFiis = poolFiis.reduce((acc, f) => acc + Math.max(0.5, f.calc.margemPct), 0);
    const fiisPlan = poolFiis.map((f) => {
      const weight =
        settings.rateioFiisModo === 'ms' && sumMsFiis > 0
          ? Math.max(0.5, f.calc.margemPct) / sumMsFiis
          : 1 / Math.max(1, poolFiis.length);
      const alocado = budgetFiis * weight;
      const cotas = f.cotacao > 0 ? Math.floor(alocado / f.cotacao) : 0;
      const gasto = cotas * f.cotacao;
      return { ...f, weightPct: weight * 100, alocado, cotas, gasto };
    });
    const gastoFiis = fiisPlan.reduce((acc, f) => acc + f.gasto, 0);
    const sobraFiis = Math.max(0, budgetFiis - gastoFiis);

    // 3) ETFs Internacionais — VOO 60% / SCHD 40%
    const etfsConfig =
      Array.isArray(settings.etfsIntConfig) && settings.etfsIntConfig.length > 0
        ? settings.etfsIntConfig
        : DEFAULT_ETFS_INT;
    const sumPesoEtf = Math.max(0.01, etfsConfig.reduce((acc, e) => acc + safeNum(e.peso, 0), 0));
    const etfPlan = etfsConfig.map((e) => {
      const ratio = safeNum(e.peso, 0) / sumPesoEtf;
      const alocadoBrl = budgetEtf * ratio;
      const alocadoUsd = alocadoBrl / usdBrl;
      const cotUsd = Math.max(0.01, safeNum(e.cotacaoUsd, 1));
      const cotasExatas = alocadoUsd / cotUsd;
      const cotasInteiras = Math.floor(cotasExatas);
      const gastoUsd = settings.etfsIntFracionado ? alocadoUsd : cotasInteiras * cotUsd;
      const gastoBrl = gastoUsd * usdBrl;
      return {
        ...e,
        ratioPct: ratio * 100,
        alocadoBrl,
        alocadoUsd,
        cotasExatas,
        cotasInteiras,
        gastoUsd,
        gastoBrl
      };
    });
    const gastoEtf = etfPlan.reduce((acc, e) => acc + e.gastoBrl, 0);
    const sobraEtf = Math.max(0, budgetEtf - gastoEtf);

    const sobrasTotais = sobraAcoes + sobraFiis + sobraEtf;
    const rfFinal = budgetRf + (settings.sobrasParaRf ? sobrasTotais : 0);

    return {
      aporteTotal,
      usdBrl,
      criterio,
      relaxedGordon,
      totalElegiveisAcoes: eligibleStocks.length,
      totalMonitoradasAcoes: scoredStocks.length,
      budgetAcoes,
      budgetFiis,
      budgetEtf,
      budgetRf,
      acoesPlan,
      gastoAcoes,
      sobraAcoes,
      fiisPlan,
      gastoFiis,
      sobraFiis,
      etfPlan,
      gastoEtf,
      sobraEtf,
      sobrasTotais,
      rfFinal,
      pctAcao: (tAcao / sumMacro) * 100,
      pctFii: (tFii / sumMacro) * 100,
      pctEtf: (tEtf / sumMacro) * 100,
      pctRf: (tRf / sumMacro) * 100
    };
  }, [
    aporteInput,
    aporteMode,
    settings,
    enrichedAssets,
    bondRows,
    portfolioAllTotals.total,
    valuationRows,
    fiiValuationRows
  ]);

  // Proventos & IR (Isenção R$ 20.000 em vendas de AÇÕES no mês atual)
  const currentMonthKey = getTodayISO().slice(0, 7);
  const irSalesSummary = useMemo(() => {
    const vendasAcoesMes = transactions
      .filter(
        (t) =>
          t.tipo === 'VENDA' &&
          t.classe === 'AÇÃO' &&
          getMonthKey(t.data) === currentMonthKey
      )
      .reduce((s, t) => s + safeNum(t.qtd, 0) * safeNum(t.preco, 0), 0);

    const limit = 20000;
    const pct = Math.min(100, (vendasAcoesMes / limit) * 100);
    return {
      vendasAcoesMes,
      restante: Math.max(0, limit - vendasAcoesMes),
      ultrapassou: vendasAcoesMes > limit,
      pct
    };
  }, [transactions, currentMonthKey]);

  const divSummary = useMemo(() => {
    const yearItems = dividends.filter((d) => !divYearFilter || String(d.data).startsWith(divYearFilter));
    const recebidos = yearItems
      .filter((d) => d.status !== 'PROJETADO')
      .reduce((s, d) => s + safeNum(d.valor, 0), 0);
    const projetados = yearItems
      .filter((d) => d.status === 'PROJETADO')
      .reduce((s, d) => s + safeNum(d.valor, 0), 0);

    const monthMap = new Map();
    for (let m = 1; m <= 12; m += 1) {
      const key = `${divYearFilter}-${String(m).padStart(2, '0')}`;
      monthMap.set(key, { key, label: formatMonthLabel(key), Recebido: 0, Projetado: 0 });
    }
    yearItems.forEach((d) => {
      const mk = getMonthKey(d.data);
      const bucket = monthMap.get(mk) || { key: mk, label: formatMonthLabel(mk), Recebido: 0, Projetado: 0 };
      if (d.status === 'PROJETADO') bucket.Projetado += safeNum(d.valor, 0);
      else bucket.Recebido += safeNum(d.valor, 0);
      monthMap.set(mk, bucket);
    });

    const tickerMap = new Map();
    yearItems.forEach((d) => {
      tickerMap.set(d.ticker, (tickerMap.get(d.ticker) || 0) + safeNum(d.valor, 0));
    });
    const topPayers = Array.from(tickerMap.entries())
      .map(([ticker, total]) => ({ ticker, total: Number(total.toFixed(2)) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    return {
      recebidos,
      projetados,
      monthly: Array.from(monthMap.values()),
      topPayers,
      items: [...yearItems].sort((a, b) => String(b.data).localeCompare(String(a.data)))
    };
  }, [dividends, divYearFilter]);

  const divYearsList = useMemo(() => {
    const yrs = new Set([String(new Date().getFullYear())]);
    dividends.forEach((d) => {
      if (d.data && d.data.length >= 4) yrs.add(d.data.slice(0, 4));
    });
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [dividends]);

  // Auto-marco 1x/dia ao abrir o app (caso ativado em Dólar & Config)
  useEffect(() => {
    if (!user || !settings.autoSnapshotOnOpen || autoSnapDoneRef.current) return;
    if (portfolioAllTotals.total <= 0) return;
    const today = getTodayISO();
    const alreadyExists = portfolioSnapshots.some((s) => s.date === today);
    autoSnapDoneRef.current = true;
    if (!alreadyExists) {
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
    }
  }, [user, settings.autoSnapshotOnOpen, portfolioAllTotals.total, portfolioAllTotals.cost, portfolioSnapshots, persistDoc]);

  // ============================================================================
  // HANDLERS DE CRUD
  // ============================================================================
  const handleRegisterSnapshot = () => {
    const today = getTodayISO();
    const total = Number(portfolioAllTotals.total.toFixed(2));
    const invested = Number(portfolioAllTotals.cost.toFixed(2));
    const existingIdx = portfolioSnapshots.findIndex((s) => s.date === today);
    let next;
    if (existingIdx >= 0) {
      next = portfolioSnapshots.map((s, idx) =>
        idx === existingIdx ? { ...s, total, invested, auto: false } : s
      );
    } else {
      next = [...portfolioSnapshots, { date: today, total, invested, auto: false }];
    }
    next.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    setPortfolioSnapshots(next);
    persistDoc('snapshots', { items: next }, `Marco de ${formatDateBR(today)} registrado!`);
  };

  const handleAddManualSnapshot = (e) => {
    e.preventDefault();
    if (!manualSnapForm.date) return;
    const total = parseLocaleNumber(manualSnapForm.total, 0);
    const invested = parseLocaleNumber(manualSnapForm.invested, total);
    const filtered = portfolioSnapshots.filter((s) => s.date !== manualSnapForm.date);
    const next = [...filtered, { date: manualSnapForm.date, total, invested, auto: false }].sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );
    setPortfolioSnapshots(next);
    persistDoc('snapshots', { items: next }, 'Marco histórico salvo!');
    setManualSnapForm({ date: getTodayISO(), total: '', invested: '' });
  };

  const handleDeleteSnapshot = (date) => {
    setConfirmState({
      title: 'Excluir marco histórico?',
      description: `O registro de ${formatDateBR(date)} será removido do gráfico de evolução.`,
      confirmLabel: 'Excluir',
      onConfirm: () => {
        const next = portfolioSnapshots.filter((s) => s.date !== date);
        setPortfolioSnapshots(next);
        persistDoc('snapshots', { items: next }, `Marco de ${formatDateBR(date)} excluído.`);
      }
    });
  };

  const handleLoadPlanilhasModelo = () => {
    setValuationItems(DEMO_VALUATION);
    setFiiValuationItems(DEMO_FIIS);
    persistDoc('valuation', { items: DEMO_VALUATION });
    persistDoc(
      'fiis_valuation',
      { items: DEMO_FIIS },
      '12 ações e 6 FIIs modelo carregados! Atualize com os números das suas planilhas.'
    );
  };

  const handleApplyStrategyTargets = () => {
    const next = {
      ...settings,
      targets: { ...DEFAULT_TARGETS }
    };
    setSettings(next);
    persistDoc('settings', next, 'Metas ajustadas: 25% Ação, 25% FII, 15% ETF Int., 35% RF (Soma 100%)!');
  };

  const handleNormalizeTargets = () => {
    const sum = targetBreakdown.sum;
    if (sum <= 0) {
      handleApplyStrategyTargets();
      return;
    }
    const nextTargets = {};
    let running = 0;
    const activeKeys = ASSET_CLASSES.filter((c) => safeNum(settings.targets?.[c], 0) > 0);
    ASSET_CLASSES.forEach((c) => {
      nextTargets[c] = 0;
    });
    activeKeys.forEach((c, idx) => {
      if (idx === activeKeys.length - 1) {
        nextTargets[c] = Math.max(0, Number((100 - running).toFixed(0)));
      } else {
        const rounded = Math.round((safeNum(settings.targets[c], 0) / sum) * 100);
        nextTargets[c] = rounded;
        running += rounded;
      }
    });
    const next = { ...settings, targets: nextTargets };
    setSettings(next);
    persistDoc('settings', next, 'Metas normalizadas exatamente para 100%!');
  };

  const handleCopyAportePlan = async () => {
    const lines = [
      `LISTA DE COMPRAS — APORTE ${formatBRL(aportePlanner.aporteTotal)}`,
      `USD/BRL: R$ ${aportePlanner.usdBrl.toFixed(2).replace('.', ',')}`,
      '',
      `[AÇÕES — ${formatBRL(aportePlanner.budgetAcoes)}]`
    ];
    aportePlanner.acoesPlan.forEach((s) => {
      lines.push(`• ${s.ticker} (${s.setor}): ${s.cotas} cota(s) ≈ ${formatBRL(s.gasto)}`);
    });
    lines.push('', `[FIIs — ${formatBRL(aportePlanner.budgetFiis)}]`);
    aportePlanner.fiisPlan.forEach((f) => {
      lines.push(`• ${f.ticker} (${f.segmento}): ${f.cotas} cota(s) ≈ ${formatBRL(f.gasto)}`);
    });
    lines.push('', `[ETF INTERNACIONAL — ${formatBRL(aportePlanner.budgetEtf)}]`);
    aportePlanner.etfPlan.forEach((e) => {
      const qTxt = settings.etfsIntFracionado
        ? `${e.cotasExatas.toFixed(4)} cota(s)`
        : `${e.cotasInteiras} cota(s)`;
      lines.push(`• ${e.ticker} (${e.ratioPct.toFixed(0)}%): ${qTxt} | ${formatUSD(e.gastoUsd)} (≈ ${formatBRL(e.gastoBrl)})`);
    });
    lines.push('', `[RENDA FIXA + SOBRAS]: ${formatBRL(aportePlanner.rfFinal)}`);
    if (settings.sobrasParaRf && aportePlanner.sobrasTotais > 0) {
      lines.push(`  (Base ${formatBRL(aportePlanner.budgetRf)} + Sobras ${formatBRL(aportePlanner.sobrasTotais)})`);
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedPlan(true);
      showToast('Lista de compras copiada!', 'success');
      setTimeout(() => setCopiedPlan(false), 2500);
    } catch (err) {
      showToast('Não foi possível copiar automaticamente.', 'warning');
    }
  };

  const handleSaveAsset = (assetObj) => {
    const exists = assets.some((a) => a.id === assetObj.id);
    const next = exists
      ? assets.map((a) => (a.id === assetObj.id ? assetObj : a))
      : [...assets, assetObj];
    setAssets(next);
    persistDoc('assets', { items: next }, `${assetObj.ticker} salvo na carteira!`);
    setAssetModalOpen(false);
    setEditingAsset(null);
  };

  const handleDeleteAsset = (asset) => {
    setConfirmState({
      title: `Remover ${asset.ticker}?`,
      description: 'O ativo será excluído da sua posição atual. As ordens históricas continuarão salvas.',
      confirmLabel: 'Remover',
      onConfirm: () => {
        const next = assets.filter((a) => a.id !== asset.id);
        setAssets(next);
        persistDoc('assets', { items: next }, `${asset.ticker} removido.`);
      }
    });
  };

  const handleLoadDemo = () => {
    setConfirmState({
      title: 'Carregar carteira de exemplo?',
      description: 'Isso carregará ativos, títulos de Tesouro, 12 ações e 6 FIIs modelo editáveis com metas 25/25/15/35.',
      confirmLabel: 'Carregar Exemplo',
      tone: 'emerald',
      onConfirm: () => {
        const nextSettings = {
          ...settings,
          targets: { ...DEFAULT_TARGETS },
          etfsIntConfig: DEFAULT_ETFS_INT
        };
        setSettings(nextSettings);
        setAssets(DEMO_ASSETS);
        setBonds(DEMO_BONDS);
        setValuationItems(DEMO_VALUATION);
        setFiiValuationItems(DEMO_FIIS);
        const today = getTodayISO();
        const d1 = new Date();
        d1.setDate(d1.getDate() - 30);
        const d2 = new Date();
        d2.setDate(d2.getDate() - 15);
        const toIso = (dt) =>
          `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        const demoSnaps = [
          { date: toIso(d1), total: 7200, invested: 7000 },
          { date: toIso(d2), total: 7680, invested: 7350 },
          { date: today, total: 8080, invested: 7620 }
        ];
        setPortfolioSnapshots(demoSnaps);
        persistDoc('settings', nextSettings);
        persistDoc('assets', { items: DEMO_ASSETS });
        persistDoc('bonds', { items: DEMO_BONDS });
        persistDoc('valuation', { items: DEMO_VALUATION });
        persistDoc('fiis_valuation', { items: DEMO_FIIS });
        persistDoc(
          'snapshots',
          { items: demoSnaps },
          'Exemplo carregado (12 ações, 6 FIIs, VOO/SCHD e metas 25/25/15/35)!'
        );
      }
    });
  };

  const handleSaveTransaction = (e) => {
    e.preventDefault();
    const ticker = txForm.ticker.trim().toUpperCase();
    const qtd = parseLocaleNumber(txForm.qtd, 0);
    const preco = parseLocaleNumber(txForm.preco, 0);
    const taxas = parseLocaleNumber(txForm.taxas, 0);
    if (!ticker || qtd <= 0 || preco <= 0) {
      showToast('Preencha ticker, quantidade e preço válidos.', 'warning');
      return;
    }

    const txObj = {
      id: editingTxId || generateId('tx'),
      data: txForm.data || getTodayISO(),
      tipo: txForm.tipo,
      ticker,
      classe: txForm.classe,
      corretora: txForm.corretora.trim() || 'XP',
      qtd,
      preco,
      taxas,
      obs: txForm.obs.trim()
    };

    const nextTx = editingTxId
      ? transactions.map((t) => (t.id === editingTxId ? txObj : t))
      : [txObj, ...transactions];
    setTransactions(nextTx);
    persistDoc('transactions', { items: nextTx });

    if (!editingTxId && txApplyPosition) {
      const idx = assets.findIndex(
        (a) => a.ticker === ticker && a.corretora === txObj.corretora
      );
      let nextAssets = [...assets];
      if (txObj.tipo === 'COMPRA') {
        if (idx >= 0) {
          const cur = nextAssets[idx];
          const newQtd = safeNum(cur.qtd, 0) + qtd;
          const totalCost = safeNum(cur.qtd, 0) * safeNum(cur.pm, 0) + qtd * preco + taxas;
          nextAssets[idx] = {
            ...cur,
            qtd: Number(newQtd.toFixed(6)),
            pm: newQtd > 0 ? Number((totalCost / newQtd).toFixed(4)) : cur.pm,
            atual: preco
          };
        } else {
          nextAssets.push({
            id: generateId('ast'),
            ticker,
            classe: txObj.classe,
            corretora: txObj.corretora,
            qtd,
            pm: Number(((qtd * preco + taxas) / qtd).toFixed(4)),
            atual: preco,
            dy: 0,
            teto: 0,
            moeda: USD_CLASSES.has(txObj.classe) ? 'USD' : 'BRL',
            setor: ''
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
    const obj = {
      id: editingBondId || generateId('bond'),
      nome,
      tipo: bondForm.tipo,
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
    const obj = {
      id: editingValId || generateId('val'),
      ticker,
      setor: valForm.setor.trim() || 'Geral',
      cotacao: parseLocaleNumber(valForm.cotacao, 0),
      lucroProj: parseLocaleNumber(valForm.lucroProj, 0),
      papeis: parseLocaleNumber(valForm.papeis, 1),
      payout: parseLocaleNumber(valForm.payout, 0.5),
      roe: parseLocaleNumber(valForm.roe, 0.15),
      dyExigido: parseLocaleNumber(valForm.dyExigido, safeNum(settings.dyExigidoBazin, 6.0))
    };
    const next = editingValId
      ? valuationItems.map((v) => (v.id === editingValId ? obj : v))
      : [...valuationItems, obj];
    setValuationItems(next);
    persistDoc('valuation', { items: next }, `${ticker} salvo no Valuation!`);
    setEditingValId(null);
    setValForm({
      ticker: '',
      setor: 'Bancos',
      cotacao: '',
      lucroProj: '',
      papeis: '',
      payout: '0.5',
      roe: '0.18',
      dyExigido: String(settings.dyExigidoBazin || 6)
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
      segmento: fiiForm.segmento.trim() || 'Tijolo',
      cotacao: parseLocaleNumber(fiiForm.cotacao, 0),
      divMensalProj: parseLocaleNumber(fiiForm.divMensalProj, 0),
      dyAlvo: parseLocaleNumber(fiiForm.dyAlvo, safeNum(settings.dyAlvoFii, 9.5)),
      pvp: parseLocaleNumber(fiiForm.pvp, 1.0)
    };
    const next = editingFiiId
      ? fiiValuationItems.map((f) => (f.id === editingFiiId ? obj : f))
      : [...fiiValuationItems, obj];
    setFiiValuationItems(next);
    persistDoc('fiis_valuation', { items: next }, `${ticker} salvo nos FIIs!`);
    setEditingFiiId(null);
    setFiiForm({
      ticker: '',
      segmento: 'Shopping',
      cotacao: '',
      divMensalProj: '',
      dyAlvo: String(settings.dyAlvoFii || 9.5),
      pvp: '1.0'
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
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Tendência Recente</div>
                    <div
                      className={`text-sm font-bold flex items-center gap-1 mt-0.5 ${
                        snapshotTrend.status === 'Crescendo'
                          ? 'text-emerald-400'
                          : snapshotTrend.status === 'Caindo'
                          ? 'text-rose-400'
                          : 'text-sky-300'
                      }`}
                    >
                      {snapshotTrend.status === 'Crescendo' && <TrendingUp className="w-3.5 h-3.5" />}
                      {snapshotTrend.status === 'Caindo' && <TrendingDown className="w-3.5 h-3.5" />}
                      {snapshotTrend.status === 'Estável' && <Minus className="w-3.5 h-3.5" />}
                      {snapshotTrend.status}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {formatSignedBRL(snapshotTrend.delta, maskValues)}
                  </span>
                </div>

                <div className="bg-[#0e1525] border border-slate-800/80 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Tesouro &amp; RF (Líq.)</div>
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
                      <p className="text-[11px] text-slate-400">
                        {portfolioSnapshots.length} marco(s) salvo(s) • Compare com CDI, IPCA e IBOV
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['7D', '30D', '90D', 'TUDO'].map((rng) => (
                        <button
                          key={rng}
                          type="button"
                          onClick={() => setChartRange(rng)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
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
                        className="px-3 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-[10px] font-bold flex items-center gap-1 transition"
                      >
                        <Camera className="w-3 h-3" />
                        Registrar Marco Atual
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <label className="flex items-center gap-1.5 cursor-pointer text-amber-300">
                      <input
                        type="checkbox"
                        checked={showBenchmarks.cdi}
                        onChange={(e) => setShowBenchmarks((b) => ({ ...b, cdi: e.target.checked }))}
                        className="rounded accent-amber-400"
                      />
                      CDI ({safeNum(settings.cdiAnual, 12.15).toFixed(1)}%)
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-sky-300">
                      <input
                        type="checkbox"
                        checked={showBenchmarks.ipca}
                        onChange={(e) => setShowBenchmarks((b) => ({ ...b, ipca: e.target.checked }))}
                        className="rounded accent-sky-400"
                      />
                      IPCA ({safeNum(settings.ipca12m, 4.5).toFixed(1)}%)
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-violet-300">
                      <input
                        type="checkbox"
                        checked={showBenchmarks.ibov}
                        onChange={(e) => setShowBenchmarks((b) => ({ ...b, ibov: e.target.checked }))}
                        className="rounded accent-violet-400"
                      />
                      IBOV ({safeNum(settings.ibov12m, 8.5).toFixed(1)}%)
                    </label>
                  </div>

                  {evolutionSeries.length === 0 ? (
                    <EmptyChartState
                      icon={Activity}
                      title="Nenhum marco registrado ainda"
                      description="Clique em Registrar Marco Atual para começar a acompanhar sua curva patrimonial ao longo do tempo."
                      actionLabel="Registrar Marco Atual"
                      onAction={handleRegisterSnapshot}
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <ComposedChart data={evolutionSeries} margin={{ left: 0, right: 10, top: 8 }}>
                        <defs>
                          <linearGradient id="patrimonioGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} />
                        <YAxis
                          stroke="#64748b"
                          tick={{ fontSize: 11 }}
                          width={64}
                          tickFormatter={(v) => (maskValues ? '•••' : `${(v / 1000).toFixed(1)}k`)}
                        />
                        <Tooltip content={<CustomChartTooltip maskValues={maskValues} />} />
                        <Area
                          type="monotone"
                          dataKey="Patrimônio"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fill="url(#patrimonioGrad)"
                        />
                        <Line type="monotone" dataKey="Investido" stroke="#64748b" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                        {showBenchmarks.cdi && (
                          <Line type="monotone" dataKey="CDI" stroke="#f59e0b" strokeWidth={1.5} dot={false} />
                        )}
                        {showBenchmarks.ipca && (
                          <Line type="monotone" dataKey="IPCA" stroke="#38bdf8" strokeWidth={1.5} dot={false} />
                        )}
                        {showBenchmarks.ibov && (
                          <Line type="monotone" dataKey="IBOV" stroke="#8b5cf6" strokeWidth={1.5} dot={false} />
                        )}
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Alocação Donut */}
                <div className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <PieChartIcon className="w-4 h-4 text-sky-400" />
                      Alocação
                    </h3>
                    <div className="flex gap-1 bg-slate-950/70 p-0.5 rounded-lg border border-slate-800">
                      {[
                        { id: 'classe', label: 'Classe' },
                        { id: 'corretora', label: 'Corretora' },
                        { id: 'moeda', label: 'Moeda' }
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setAllocView(m.id)}
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                            allocView === m.id
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {allocData.length === 0 ? (
                    <EmptyChartState
                      icon={PieChartIcon}
                      title="Sem alocação para exibir"
                      description="Adicione ativos ou títulos de Renda Fixa para visualizar a pizza."
                    />
                  ) : (
                    <div className="flex-1 flex flex-col justify-between gap-2">
                      <ResponsiveContainer width="100%" height={195}>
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
                        {(() => {
                          const totalPie = allocData.reduce((s, d) => s + d.value, 0) || 1;
                          return allocData.map((d) => (
                            <div key={d.name} className="flex items-center justify-between text-xs">
                              <span className="flex items-center gap-2 text-slate-300 truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: d.fill }}
                                />
                                {d.name}
                              </span>
                              <span className="font-semibold text-white tabular-nums">
                                {((d.value / totalPie) * 100).toFixed(1).replace('.', ',')}%
                              </span>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Segunda Linha: Top Rentabilidade + Atual vs Meta (%) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-white">Top Rentabilidade por Ativo (%)</h3>
                    <p className="text-[11px] text-slate-400">Maiores variações sobre preço médio</p>
                  </div>
                  {topPerformanceData.length === 0 ? (
                    <EmptyChartState
                      icon={BarChart3}
                      title="Sem posições com custo"
                      description="Cadastre ativos com preço médio para comparar ganhos e perdas."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={topPerformanceData} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                        <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                        <YAxis type="category" dataKey="ticker" stroke="#cbd5e1" tick={{ fontSize: 11, fontWeight: 600 }} width={64} />
                        <ReferenceLine x={0} stroke="#475569" />
                        <Tooltip
                          content={
                            <CustomChartTooltip
                              valueFormatter={(v) => `${Number(v).toFixed(2).replace('.', ',')}%`}
                            />
                          }
                        />
                        <Bar dataKey="rentabPct" name="Rentab." radius={[0, 6, 6, 0]}>
                          {topPerformanceData.map((entry) => (
                            <Cell
                              key={entry.ticker}
                              fill={entry.rentabPct >= 0 ? '#10b981' : '#f43f5e'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Atual vs Meta (%) */}
                <div className="xl:col-span-6 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-white">Carteira Atual vs Meta (%)</h3>
                      <p className="text-[11px] text-slate-400">
                        Soma das metas:{' '}
                        <strong className={Math.abs(targetSumPct - 100) < 0.05 ? 'text-emerald-400' : 'text-amber-300'}>
                          {targetSumPct}%
                        </strong>
                        {Math.abs(targetSumPct - 100) >= 0.05 && ' (ajuste em Dólar & Config)'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyStrategyTargets}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold text-emerald-300 transition"
                    >
                      25/25/15/35
                    </button>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={classTargetComparison} margin={{ left: -12, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="classe" stroke="#64748b" tick={{ fontSize: 11 }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                      <Tooltip
                        content={
                          <CustomChartTooltip
                            valueFormatter={(v) => `${Number(v).toFixed(1).replace('.', ',')}%`}
                          />
                        }
                      />
                      <Bar dataKey="atualPct" name="Atual (%)" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="metaPct" name="Meta (%)" fill="#334155" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Central de Rebalanceamento & Novos Aportes */}
              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-5">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Scale className="w-4 h-4 text-emerald-400" />
                      Rebalanceamento &amp; Novos Aportes (Cotas a Comprar)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Seleciona até <strong className="text-slate-200">{settings.maxAcoesAporte || 6} ações</strong> (1 de cada setor e repete só se faltar), seus <strong className="text-slate-200">6 FIIs</strong>, <strong className="text-slate-200">VOO 60% / SCHD 40%</strong> e <strong className="text-slate-200">Renda Fixa + sobras</strong>.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700/90 rounded-xl px-3 py-1.5">
                      <span className="text-[11px] font-semibold text-slate-400">Aporte R$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={aporteInput}
                        onChange={(e) => setAporteInput(e.target.value)}
                        className="w-24 bg-transparent text-sm font-bold text-emerald-400 tabular-nums focus:outline-none"
                      />
                    </div>
                    <select
                      value={aporteMode}
                      onChange={(e) => setAporteMode(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-slate-200"
                    >
                      <option value="meta_fixa">
                        Meta Fixa ({aportePlanner.pctAcao.toFixed(0)}/{aportePlanner.pctFii.toFixed(0)}/{aportePlanner.pctEtf.toFixed(0)}/{aportePlanner.pctRf.toFixed(0)})
                      </option>
                      <option value="rebalancear">Rebalancear pelo Déficit</option>
                    </select>
                    <select
                      value={settings.criterioRankingAcoes || 'bazin_proj'}
                      onChange={(e) => setSettings((s) => ({ ...s, criterioRankingAcoes: e.target.value }))}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-slate-200"
                    >
                      <option value="bazin_proj">MS: Bazin Projetivo</option>
                      <option value="bazin_mod_gordon">MS: Bazin Mod. Gordon</option>
                      <option value="conservador">MS: Menor (Bazin/Gordon)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleCopyAportePlan}
                      className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      {copiedPlan ? <Check className="w-3.5 h-3.5" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                      {copiedPlan ? 'Copiado!' : 'Copiar Ordem'}
                    </button>
                  </div>
                </div>

                {/* 4 Macro Cards do Aporte */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-slate-950/60 border border-emerald-500/25 p-3.5">
                    <div className="text-[10px] font-semibold uppercase text-emerald-400">
                      Ações ({aportePlanner.pctAcao.toFixed(0)}%)
                    </div>
                    <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.budgetAcoes, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Sobra: {formatBRL(aportePlanner.sobraAcoes, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/60 border border-sky-500/25 p-3.5">
                    <div className="text-[10px] font-semibold uppercase text-sky-400">
                      FIIs ({aportePlanner.pctFii.toFixed(0)}%)
                    </div>
                    <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.budgetFiis, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Sobra: {formatBRL(aportePlanner.sobraFiis, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/60 border border-amber-500/25 p-3.5">
                    <div className="text-[10px] font-semibold uppercase text-amber-400">
                      ETF Int. ({aportePlanner.pctEtf.toFixed(0)}%)
                    </div>
                    <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.budgetEtf, maskValues)}
                    </div>
                    <div className="text-[10px] text-amber-200/80 mt-0.5 tabular-nums">
                      ≈ {formatUSD(aportePlanner.budgetEtf / aportePlanner.usdBrl, maskValues)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/60 border border-teal-500/25 p-3.5">
                    <div className="text-[10px] font-semibold uppercase text-teal-400">
                      Renda Fixa + Sobras
                    </div>
                    <div className="text-lg font-bold text-teal-300 tabular-nums mt-0.5">
                      {formatBRL(aportePlanner.rfFinal, maskValues)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Base {formatBRL(aportePlanner.budgetRf, maskValues)}
                      {settings.sobrasParaRf && aportePlanner.sobrasTotais > 0.01
                        ? ` + ${formatBRL(aportePlanner.sobrasTotais, maskValues)}`
                        : ''}
                    </div>
                  </div>
                </div>

                {/* Controles rápidos de regra */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.exigirGordonNoRanking)}
                      onChange={(e) => setSettings((s) => ({ ...s, exigirGordonNoRanking: e.target.checked }))}
                      className="rounded accent-violet-500"
                    />
                    Exigir filtro Gordon IPCA+ (≥ {safeNum(settings.spreadRealGordon, 6.5).toFixed(1)}%)
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.sobrasParaRf)}
                      onChange={(e) => setSettings((s) => ({ ...s, sobrasParaRf: e.target.checked }))}
                      className="rounded accent-teal-500"
                    />
                    Somar sobras em Renda Fixa
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.etfsIntFracionado)}
                      onChange={(e) => setSettings((s) => ({ ...s, etfsIntFracionado: e.target.checked }))}
                      className="rounded accent-amber-500"
                    />
                    ETF em fração (Nomad/Avenue)
                  </label>
                  <button
                    type="button"
                    onClick={() => setActiveTab('valuation')}
                    className="ml-auto text-xs font-semibold text-violet-300 hover:text-violet-200 underline"
                  >
                    Editar 12 Ações / 6 FIIs / VOO-SCHD →
                  </button>
                </div>

                {/* Tabelas de Compras Sugeridas */}
                {valuationItems.length === 0 && fiiValuationItems.length === 0 ? (
                  <div className="rounded-xl bg-slate-950/60 border border-dashed border-slate-700 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-xs text-slate-400">
                      <strong className="text-white block mb-0.5">Cadastre ou cole suas 2 planilhas (Ações e FIIs)</strong>
                      Sem ativos monitorados ainda, clique ao lado para carregar 12 ações e 6 FIIs modelo editáveis ou vá em Valuation &amp; Gordon → Importar 2 Planilhas.
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadPlanilhasModelo}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap transition"
                    >
                      Carregar 12 Ações &amp; 6 FIIs
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    {/* Tabela Ações (até 6) */}
                    <div className="xl:col-span-6 rounded-xl border border-slate-800 bg-slate-950/40 overflow-hidden">
                      <div className="px-3.5 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-300">
                          Ações Selecionadas ({aportePlanner.acoesPlan.length}/{settings.maxAcoesAporte || 6})
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {aportePlanner.totalElegiveisAcoes} elegível(is) de {aportePlanner.totalMonitoradasAcoes}
                          {aportePlanner.relaxedGordon && ' • filtro Gordon relaxado'}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[460px]">
                          <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-800/80">
                            <tr>
                              <th className="px-3 py-2">Ticker / Setor</th>
                              <th className="px-3 py-2 text-right">Cot. / Teto</th>
                              <th className="px-3 py-2 text-right">MS</th>
                              <th className="px-3 py-2 text-right">Cotas</th>
                              <th className="px-3 py-2 text-right">Comprar</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50">
                            {aportePlanner.acoesPlan.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                                  Nenhuma ação abaixo do preço-teto selecionado.
                                </td>
                              </tr>
                            ) : (
                              aportePlanner.acoesPlan.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-800/30">
                                  <td className="px-3 py-2">
                                    <div className="font-bold text-white flex items-center gap-1.5">
                                      {s.ticker}
                                      {s.repeatedSector && (
                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                          2º+ setor
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-400">{s.setor}</div>
                                  </td>
                                  <td className="px-3 py-2 text-right tabular-nums">
                                    <div className="text-slate-200">{formatBRL(s.cotacao)}</div>
                                    <div className="text-[10px] text-emerald-400">{formatBRL(s.tetoRank)}</div>
                                  </td>
                                  <td className="px-3 py-2 text-right tabular-nums text-emerald-300 font-semibold">
                                    {formatPct(s.margemRank)}
                                  </td>
                                  <td className="px-3 py-2 text-right tabular-nums font-bold text-white">
                                    {s.cotas}
                                  </td>
                                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-emerald-300">
                                    {formatBRL(s.gasto, maskValues)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Tabela FIIs (6) + ETFs Int (VOO/SCHD) */}
                    <div className="xl:col-span-6 space-y-4">
                      <div className="rounded-xl border border-slate-800 bg-slate-950/40 overflow-hidden">
                        <div className="px-3.5 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold text-sky-300">
                            Meus FIIs ({aportePlanner.fiisPlan.length}/6)
                          </span>
                          <select
                            value={settings.rateioFiisModo || 'todos'}
                            onChange={(e) => setSettings((s) => ({ ...s, rateioFiisModo: e.target.value }))}
                            className="bg-slate-900 border border-slate-700 rounded-md px-2 py-0.5 text-[10px] text-slate-300"
                          >
                            <option value="todos">Todos igualmente</option>
                            <option value="elegiveis">Só abaixo do teto</option>
                            <option value="ms">Ponderar por MS</option>
                          </select>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs min-w-[420px]">
                            <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-800/80">
                              <tr>
                                <th className="px-3 py-2">FII / Seg.</th>
                                <th className="px-3 py-2 text-right">Cot. / Teto</th>
                                <th className="px-3 py-2 text-right">DY Proj.</th>
                                <th className="px-3 py-2 text-right">Cotas</th>
                                <th className="px-3 py-2 text-right">Comprar</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50">
                              {aportePlanner.fiisPlan.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="px-3 py-5 text-center text-slate-500">
                                    Nenhum FII cadastrado na aba Valuation &amp; Gordon → FIIs.
                                  </td>
                                </tr>
                              ) : (
                                aportePlanner.fiisPlan.map((f) => (
                                  <tr key={f.id} className="hover:bg-slate-800/30">
                                    <td className="px-3 py-1.5">
                                      <div className="font-bold text-white">{f.ticker}</div>
                                      <div className="text-[10px] text-slate-400">{f.segmento}</div>
                                    </td>
                                    <td className="px-3 py-1.5 text-right tabular-nums">
                                      <div className="text-slate-200">{formatBRL(f.cotacao)}</div>
                                      <div className={`text-[10px] ${f.calc.elegivel ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {formatBRL(f.calc.precoTeto)}
                                      </div>
                                    </td>
                                    <td className="px-3 py-1.5 text-right tabular-nums text-amber-300">
                                      {f.calc.dyProjPct.toFixed(1)}%
                                    </td>
                                    <td className="px-3 py-1.5 text-right tabular-nums font-bold text-white">
                                      {f.cotas}
                                    </td>
                                    <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-sky-300">
                                      {formatBRL(f.gasto, maskValues)}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* ETFs Internacionais */}
                      <div className="rounded-xl border border-slate-800 bg-slate-950/40 overflow-hidden">
                        <div className="px-3.5 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            ETF Internacional (VOO / SCHD)
                          </span>
                          <span className="text-[10px] text-slate-400 tabular-nums">
                            USD R$ {aportePlanner.usdBrl.toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                        <div className="divide-y divide-slate-800/50">
                          {aportePlanner.etfPlan.map((e) => (
                            <div key={e.id || e.ticker} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                              <div>
                                <span className="font-bold text-white">{e.ticker}</span>{' '}
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                  {e.ratioPct.toFixed(0)}%
                                </span>
                                <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                                  Cot. {formatUSD(e.cotacaoUsd)} • Alocado {formatBRL(e.alocadoBrl, maskValues)}
                                </div>
                              </div>
                              <div className="text-right tabular-nums">
                                <div className="font-bold text-amber-300">
                                  {settings.etfsIntFracionado
                                    ? `${e.cotasExatas.toFixed(4)} cotas`
                                    : `${e.cotasInteiras} cota(s)`}
                                </div>
                                <div className="text-[10px] text-slate-300">
                                  {formatUSD(e.gastoUsd, maskValues)}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Tabela Consolidada de Posições */}
              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">Posições Consolidadas</h3>
                    <p className="text-[11px] text-slate-400">
                      Clique nos cabeçalhos para ordenar • DY Real e Preço-Teto integrados
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAsset(null);
                      setAssetModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Ativo
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[900px]">
                    <thead>
                      <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                        {[
                          { key: 'ticker', label: 'Ativo' },
                          { key: 'corretora', label: 'Corretora' },
                          { key: 'qtd', label: 'Qtd', right: true },
                          { key: 'pm', label: 'PM', right: true },
                          { key: 'atual', label: 'Atual', right: true },
                          { key: 'valorBRL', label: 'Saldo (BRL)', right: true },
                          { key: 'rentabPct', label: 'Rentab.', right: true },
                          { key: 'dy', label: 'DY Anual', right: true },
                          { key: 'teto', label: 'Preço-Teto', right: true },
                          { key: 'pesoPct', label: 'Peso', right: true }
                        ].map((col) => (
                          <th
                            key={col.key}
                            onClick={() => handleSort(col.key)}
                            className={`px-4 py-3 font-semibold cursor-pointer hover:text-white select-none transition ${
                              col.right ? 'text-right' : ''
                            }`}
                          >
                            <span className={`inline-flex items-center gap-1 ${col.right ? 'justify-end' : ''}`}>
                              {col.label}
                              <ArrowUpDown className="w-3 h-3 opacity-50" />
                            </span>
                          </th>
                        ))}
                        <th className="px-4 py-3 font-semibold text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-xs">
                      {filteredAssets.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                            Nenhum ativo encontrado para os filtros selecionados.
                          </td>
                        </tr>
                      ) : (
                        filteredAssets.map((a) => {
                          const isUsd = a.moeda === 'USD';
                          return (
                            <tr key={a.id} className="hover:bg-slate-800/30 transition">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="w-2 h-8 rounded-full shrink-0"
                                    style={{ backgroundColor: CLASS_COLORS[a.classe] || '#64748b' }}
                                  />
                                  <div>
                                    <div className="font-bold text-white flex items-center gap-1.5">
                                      {a.ticker}
                                      {isUsd && (
                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                          USD
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                      {a.classe}
                                      {a.setor ? ` • ${a.setor}` : ''}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-slate-300">{a.corretora}</td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                                {Number(a.qtd).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-400">
                                {isUsd ? formatUSD(a.pm, maskValues) : formatBRL(a.pm, maskValues)}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-white font-medium">
                                {isUsd ? formatUSD(a.atual, maskValues) : formatBRL(a.atual, maskValues)}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums font-semibold text-white">
                                {formatBRL(a.valorBRL, maskValues)}
                              </td>
                              <td
                                className={`px-4 py-3 text-right tabular-nums font-semibold ${
                                  a.rentabPct > 0.005
                                    ? 'text-emerald-400'
                                    : a.rentabPct < -0.005
                                    ? 'text-rose-400'
                                    : 'text-slate-400'
                                }`}
                              >
                                <div>{formatPct(a.rentabPct)}</div>
                                <div className="text-[10px] font-normal opacity-80">
                                  {formatSignedBRL(a.lucroBRL, maskValues)}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-amber-300 font-medium">
                                {a.dy > 0 ? `${safeNum(a.dy).toFixed(2).replace('.', ',')}%` : '—'}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                {a.teto > 0 ? (
                                  <div>
                                    <span className="text-slate-200">
                                      {isUsd ? formatUSD(a.teto) : formatBRL(a.teto)}
                                    </span>
                                    <div
                                      className={`text-[10px] font-semibold ${
                                        a.statusTeto === 'COMPRA' ? 'text-emerald-400' : 'text-rose-400'
                                      }`}
                                    >
                                      ({a.statusTeto === 'COMPRA' ? 'Compra' : 'Acima'})
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-600">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                                {a.pesoPct.toFixed(1).replace('.', ',')}%
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAsset(a);
                                      setAssetModalOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300 transition"
                                    title="Editar"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAsset(a)}
                                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition"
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
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 2: TESOURO DIRETO & RENDA FIXA (COM IR REGRESSIVO)         */}
          {/* ============================================================== */}
          {activeTab === 'tesouro' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiCard
                  title="Total Aplicado (RF)"
                  value={formatBRL(totalBondsAllCost, maskValues)}
                  subtitle={`${bonds.length} título(s) cadastrado(s)`}
                  icon={Briefcase}
                  accentClass="text-sky-400"
                  glowClass="from-sky-500/15"
                />
                <KpiCard
                  title="Valor Líquido Estimado"
                  value={formatBRL(totalBondsAllLiquid, maskValues)}
                  subtitle="Já descontando tabela regressiva de IR (LCI/LCA isento)"
                  icon={Landmark}
                  valueClass="text-teal-300"
                  accentClass="text-teal-400"
                  glowClass="from-teal-500/15"
                />
                <KpiCard
                  title="Rendimento Líquido"
                  value={formatSignedBRL(totalBondsAllLiquid - totalBondsAllCost, maskValues)}
                  subtitle={formatPct(
                    totalBondsAllCost > 0
                      ? ((totalBondsAllLiquid - totalBondsAllCost) / totalBondsAllCost) * 100
                      : 0
                  )}
                  icon={TrendingUp}
                  valueClass="text-emerald-400"
                  accentClass="text-emerald-400"
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <form
                  onSubmit={handleSaveBond}
                  className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3 h-fit"
                >
                  <h3 className="text-sm font-bold text-white">
                    {editingBondId ? 'Editar Título de Renda Fixa' : 'Adicionar Título (Tesouro / CDB / LCI)'}
                  </h3>
                  <div className="space-y-2.5">
                    <div>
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
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Indexador</label>
                        <select
                          value={bondForm.tipo}
                          onChange={(e) => setBondForm((f) => ({ ...f, tipo: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          <option value="IPCA+">IPCA+</option>
                          <option value="SELIC">SELIC</option>
                          <option value="PREFIXADO">PREFIXADO</option>
                          <option value="CDI">CDB / CDI</option>
                          <option value="LCI/LCA">LCI/LCA (Isento IR)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Corretora</label>
                        <input
                          type="text"
                          value={bondForm.corretora}
                          onChange={(e) => setBondForm((f) => ({ ...f, corretora: e.target.value }))}
                          placeholder="XP"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                        />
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
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          value={bondForm.valorAplicado}
                          onChange={(e) => setBondForm((f) => ({ ...f, valorAplicado: e.target.value }))}
                          placeholder="2500,00"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Taxa (% a.a. ou % CDI)</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={bondForm.taxa}
                          onChange={(e) => setBondForm((f) => ({ ...f, taxa: e.target.value }))}
                          placeholder="6,5 ou 100"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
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
                            corretora: 'XP',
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

                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Título</th>
                        <th className="px-4 py-3 text-right">Dias Úteis</th>
                        <th className="px-4 py-3 text-right">Aplicado</th>
                        <th className="px-4 py-3 text-right">IR Estimado</th>
                        <th className="px-4 py-3 text-right">Líquido</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {bondRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                            Nenhum título cadastrado ainda. Use o formulário ao lado para incluir Tesouro, CDB ou LCI/LCA.
                          </td>
                        </tr>
                      ) : (
                        bondRows.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-800/30">
                            <td className="px-4 py-3">
                              <div className="font-bold text-white flex items-center gap-1.5">
                                {b.nome}
                                {b.metrics.isentoIR && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                    ISENTO IR
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {b.tipo} ({b.taxa}%) • {b.corretora} • Venc.: {formatDateBR(b.vencimento)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                              <div>{b.metrics.diasUteis} du</div>
                              <div className="text-[10px] text-slate-500">{b.metrics.diasCorridos} dc</div>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                              {formatBRL(b.valorAplicado, maskValues)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {b.metrics.isentoIR ? (
                                <span className="text-emerald-400 font-semibold">0%</span>
                              ) : (
                                <div>
                                  <div className="text-amber-300">{formatBRL(b.metrics.valorIR, maskValues)}</div>
                                  <div className="text-[10px] text-slate-500">{b.metrics.aliquotaIRPct.toFixed(1)}%</div>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              <div className="font-bold text-teal-300">{formatBRL(b.metrics.valorLiquido, maskValues)}</div>
                              <div className="text-[10px] text-emerald-400">{formatPct(b.metrics.rentabLiquidaPct)}</div>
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
                                      corretora: b.corretora,
                                      dataAplicacao: b.dataAplicacao,
                                      vencimento: b.vencimento,
                                      valorAplicado: String(b.valorAplicado),
                                      taxa: String(b.taxa)
                                    });
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                  title="Editar título"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = bonds.filter((x) => x.id !== b.id);
                                    setBonds(next);
                                    persistDoc('bonds', { items: next }, 'Título removido.');
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                  title="Excluir título"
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
          {/* ABA 3: VALUATION & GORDON IPCA+ (2 PLANILHAS + ETF INT.)       */}
          {/* ============================================================== */}
          {activeTab === 'valuation' && (
            <div className="space-y-5">
              {/* Barra de Sub-abas */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'acoes', label: `Ações (${valuationItems.length})`, icon: TrendingUp },
                    { id: 'fiis', label: `FIIs (${fiiValuationItems.length})`, icon: Building2 },
                    { id: 'etfs', label: 'ETFs Int. (VOO/SCHD)', icon: Globe },
                    { id: 'importar', label: 'Importar 2 Planilhas', icon: Upload }
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = valuationSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setValuationSubTab(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                          active
                            ? 'bg-violet-500/20 text-violet-200 border border-violet-500/40'
                            : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleLoadPlanilhasModelo}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300 transition"
                >
                  Carregar 12 Ações &amp; 6 FIIs Modelo
                </button>
              </div>

              {/* SUB-ABA 1: AÇÕES */}
              {valuationSubTab === 'acoes' && (
                <div className="space-y-5">
                  <div className="bg-[#0e1525] border border-violet-500/30 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <h3 className="text-sm font-bold text-violet-300 flex items-center gap-2">
                        <Calculator className="w-4 h-4" />
                        Teto Projetivo Bazin + Gordon IPCA+ (Planilha 1)
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Exibe lado a lado: <strong className="text-emerald-300">Bazin Projetivo</strong> (<code className="text-emerald-200">DPA_proj ÷ DY</code>), <strong className="text-amber-300">Gordon IPCA+ (planilha)</strong> (<code className="text-amber-200">(1+DY)×(1+g_real)−1</code>), <strong className="text-violet-300">Gordon Real (DDM corrigido)</strong> e <strong className="text-sky-300">Bazin Mod. Gordon</strong>.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 shrink-0">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">DY Bazin (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={settings.dyExigidoBazin}
                          onChange={(e) => setSettings((s) => ({ ...s, dyExigidoBazin: safeNum(e.target.value, 6) }))}
                          className="w-20 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">k Real (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={settings.spreadRealGordon}
                          onChange={(e) => setSettings((s) => ({ ...s, spreadRealGordon: safeNum(e.target.value, 6.5) }))}
                          className="w-20 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Teto g (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={settings.maxGRealGordon}
                          onChange={(e) => setSettings((s) => ({ ...s, maxGRealGordon: safeNum(e.target.value, 3) }))}
                          className="w-20 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <form
                      onSubmit={handleSaveValuation}
                      className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3 h-fit"
                    >
                      <h3 className="text-sm font-bold text-white">
                        {editingValId ? 'Editar Ação' : 'Adicionar Ação ao Valuation'}
                      </h3>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                          <input
                            type="text"
                            required
                            value={valForm.ticker}
                            onChange={(e) => setValForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                            placeholder="BBAS3"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Setor</label>
                          <input
                            type="text"
                            required
                            value={valForm.setor}
                            onChange={(e) => setValForm((f) => ({ ...f, setor: e.target.value }))}
                            placeholder="Bancos"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Cotação (R$)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={valForm.cotacao}
                            onChange={(e) => setValForm((f) => ({ ...f, cotacao: e.target.value }))}
                            placeholder="26,80"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">DY Exigido (%)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={valForm.dyExigido}
                            onChange={(e) => setValForm((f) => ({ ...f, dyExigido: e.target.value }))}
                            placeholder="6"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Lucro Proj. (M)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={valForm.lucroProj}
                            onChange={(e) => setValForm((f) => ({ ...f, lucroProj: e.target.value }))}
                            placeholder="37000"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Nº Papéis (M)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={valForm.papeis}
                            onChange={(e) => setValForm((f) => ({ ...f, papeis: e.target.value }))}
                            placeholder="5730"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Payout (0 a 1)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={valForm.payout}
                            onChange={(e) => setValForm((f) => ({ ...f, payout: e.target.value }))}
                            placeholder="0,40"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">ROE (0 a 1)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={valForm.roe}
                            onChange={(e) => setValForm((f) => ({ ...f, roe: e.target.value }))}
                            placeholder="0,20"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition"
                      >
                        {editingValId ? 'Atualizar Cálculo' : 'Calcular & Salvar'}
                      </button>
                    </form>

                    <div className="xl:col-span-8 space-y-5">
                      <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5">
                        <h3 className="text-sm font-bold text-white mb-3">Cotação vs Bazin Proj. vs Bazin Mod. Gordon</h3>
                        {valuationRows.length === 0 ? (
                          <EmptyChartState
                            icon={Calculator}
                            title="Sem ações no radar"
                            description="Cadastre ao lado, importe da planilha ou clique em Carregar 12 Ações & 6 FIIs Modelo."
                          />
                        ) : (
                          <ResponsiveContainer width="100%" height={240}>
                            <BarChart
                              data={valuationRows.map((v) => ({
                                ticker: v.ticker,
                                Cotação: Number(v.cotacao.toFixed(2)),
                                'Bazin Proj.': Number(v.calc.precoTetoBazin.toFixed(2)),
                                'Mod. Gordon': Number(v.calc.tetoModGordon.toFixed(2))
                              }))}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                              <XAxis dataKey="ticker" stroke="#64748b" tick={{ fontSize: 10 }} />
                              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                              <Tooltip content={<CustomChartTooltip />} />
                              <Bar dataKey="Cotação" fill="#64748b" radius={[5, 5, 0, 0]} />
                              <Bar dataKey="Bazin Proj." fill="#10b981" radius={[5, 5, 0, 0]} />
                              <Bar dataKey="Mod. Gordon" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        )}
                      </div>

                      <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[820px]">
                          <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                            <tr>
                              <th className="px-4 py-3">Ação / Setor</th>
                              <th className="px-4 py-3 text-right">DPA / DY</th>
                              <th className="px-4 py-3 text-right">Teto Proj. Bazin</th>
                              <th className="px-4 py-3 text-right">Mod. Gordon</th>
                              <th className="px-4 py-3 text-right">Gordon IPCA+</th>
                              <th className="px-4 py-3 text-center">Status</th>
                              <th className="px-4 py-3 text-right">Ações</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {[...valuationRows]
                              .sort((a, b) => b.calc.margemBazinPct - a.calc.margemBazinPct)
                              .map((v) => (
                                <tr key={v.id} className="hover:bg-slate-800/30">
                                  <td className="px-4 py-3">
                                    <div className="font-bold text-white">{v.ticker}</div>
                                    <div className="text-[10px] text-slate-400 tabular-nums">
                                      {v.setor} • Cot. {formatBRL(v.cotacao)}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    <div className="text-slate-200">{formatBRL(v.calc.dpa)}</div>
                                    <div className="text-[10px] text-amber-300">{v.calc.dyProjPct.toFixed(2)}%</div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    <div className="font-semibold text-emerald-400">{formatBRL(v.calc.precoTetoBazin)}</div>
                                    <div className={`text-[10px] ${v.calc.margemBazinPct >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                                      MS {formatPct(v.calc.margemBazinPct)}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    <div className="font-semibold text-violet-300">{formatBRL(v.calc.tetoModGordon)}</div>
                                    <div className={`text-[10px] ${v.calc.margemModGordonPct >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                                      MS {formatPct(v.calc.margemModGordonPct)}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    <div className={`font-semibold ${v.calc.passaFiltroGordon ? 'text-amber-300' : 'text-slate-400'}`}>
                                      {v.calc.gordonIpcaSheetPct.toFixed(2)}%
                                    </div>
                                    <div className="text-[10px] text-slate-500">
                                      DDM: {v.calc.precoGordonReal ? formatBRL(v.calc.precoGordonReal) : 'N/A'}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                        v.calc.verdict === 'FORTE COMPRA'
                                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                          : v.calc.verdict === 'COMPRA'
                                          ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                          : v.calc.verdict === 'ACIMA DO TETO'
                                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                          : 'bg-slate-800 text-slate-300 border-slate-700'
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
                                            setor: v.setor || 'Geral',
                                            cotacao: String(v.cotacao),
                                            lucroProj: String(v.lucroProj),
                                            papeis: String(v.papeis),
                                            payout: String(v.payout),
                                            roe: String(v.roe),
                                            dyExigido: String(v.dyExigido || settings.dyExigidoBazin || 6)
                                          });
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = valuationItems.filter((x) => x.id !== v.id);
                                          setValuationItems(next);
                                          persistDoc('valuation', { items: next }, 'Removido do valuation.');
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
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
                </div>
              )}

              {/* SUB-ABA 2: FIIs */}
              {valuationSubTab === 'fiis' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <form
                    onSubmit={handleSaveFiiValuation}
                    className="xl:col-span-4 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-400" />
                      {editingFiiId ? 'Editar FII' : 'Adicionar FII (Planilha 2)'}
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                        <input
                          type="text"
                          required
                          value={fiiForm.ticker}
                          onChange={(e) => setFiiForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                          placeholder="XPML11"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Segmento</label>
                        <input
                          type="text"
                          value={fiiForm.segmento}
                          onChange={(e) => setFiiForm((f) => ({ ...f, segmento: e.target.value }))}
                          placeholder="Shopping"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Cotação (R$)</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          value={fiiForm.cotacao}
                          onChange={(e) => setFiiForm((f) => ({ ...f, cotacao: e.target.value }))}
                          placeholder="104,50"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Div. Mensal (R$)</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          value={fiiForm.divMensalProj}
                          onChange={(e) => setFiiForm((f) => ({ ...f, divMensalProj: e.target.value }))}
                          placeholder="0,92"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">DY Alvo (% a.a.)</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={fiiForm.dyAlvo}
                          onChange={(e) => setFiiForm((f) => ({ ...f, dyAlvo: e.target.value }))}
                          placeholder="9,5"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">P/VP</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={fiiForm.pvp}
                          onChange={(e) => setFiiForm((f) => ({ ...f, pvp: e.target.value }))}
                          placeholder="0,95"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition"
                    >
                      {editingFiiId ? 'Atualizar FII' : 'Salvar FII'}
                    </button>
                  </form>

                  <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[680px]">
                      <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                        <tr>
                          <th className="px-4 py-3">FII / Segmento</th>
                          <th className="px-4 py-3 text-right">Cot. / P/VP</th>
                          <th className="px-4 py-3 text-right">Div. Mês / Ano</th>
                          <th className="px-4 py-3 text-right">DY Proj. / Alvo</th>
                          <th className="px-4 py-3 text-right">Preço-Teto</th>
                          <th className="px-4 py-3 text-center">Status</th>
                          <th className="px-4 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {fiiValuationRows.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                              Nenhum FII cadastrado. Adicione ao lado ou clique em Carregar 12 Ações &amp; 6 FIIs Modelo.
                            </td>
                          </tr>
                        ) : (
                          fiiValuationRows.map((f) => (
                            <tr key={f.id} className="hover:bg-slate-800/30">
                              <td className="px-4 py-3">
                                <div className="font-bold text-white">{f.ticker}</div>
                                <div className="text-[10px] text-slate-400">{f.segmento}</div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                <div className="text-slate-200">{formatBRL(f.cotacao)}</div>
                                <div className="text-[10px] text-slate-400">P/VP {safeNum(f.pvp, 1).toFixed(2)}</div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                <div className="text-slate-200">{formatBRL(f.divMensalProj)}</div>
                                <div className="text-[10px] text-slate-400">{formatBRL(f.calc.divAnual)}/ano</div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                <div className="text-amber-300 font-semibold">{f.calc.dyProjPct.toFixed(2)}%</div>
                                <div className="text-[10px] text-slate-500">Alvo {f.calc.dyAlvoPct.toFixed(1)}%</div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                <div className="font-semibold text-emerald-400">{formatBRL(f.calc.precoTeto)}</div>
                                <div className={`text-[10px] ${f.calc.margemPct >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                                  MS {formatPct(f.calc.margemPct)}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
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
                                        segmento: f.segmento,
                                        cotacao: String(f.cotacao),
                                        divMensalProj: String(f.divMensalProj),
                                        dyAlvo: String(f.dyAlvo),
                                        pvp: String(f.pvp ?? 1)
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
                                      persistDoc('fiis_valuation', { items: next }, 'FII removido.');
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
              )}

              {/* SUB-ABA 3: ETFs INTERNACIONAIS */}
              {valuationSubTab === 'etfs' && (
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-6 max-w-3xl space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Globe className="w-4 h-4 text-amber-400" />
                      ETFs Internacionais (Alvo: VOO 60% / SCHD 40%)
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Atualize as cotações em dólar (US$) ou os pesos internos da fatia internacional (15% do seu aporte).
                    </p>
                  </div>
                  <div className="space-y-3">
                    {(settings.etfsIntConfig || DEFAULT_ETFS_INT).map((etf, idx) => (
                      <div
                        key={etf.id || etf.ticker}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-4"
                      >
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Ticker</label>
                          <input
                            type="text"
                            value={etf.ticker}
                            onChange={(e) => {
                              const nextEtfs = [...(settings.etfsIntConfig || DEFAULT_ETFS_INT)];
                              nextEtfs[idx] = { ...nextEtfs[idx], ticker: e.target.value.toUpperCase() };
                              setSettings((s) => ({ ...s, etfsIntConfig: nextEtfs }));
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Peso na Fatia (%)</label>
                          <input
                            type="number"
                            value={etf.peso}
                            onChange={(e) => {
                              const nextEtfs = [...(settings.etfsIntConfig || DEFAULT_ETFS_INT)];
                              nextEtfs[idx] = { ...nextEtfs[idx], peso: safeNum(e.target.value, 0) };
                              setSettings((s) => ({ ...s, etfsIntConfig: nextEtfs }));
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Cotação (US$)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={etf.cotacaoUsd}
                            onChange={(e) => {
                              const nextEtfs = [...(settings.etfsIntConfig || DEFAULT_ETFS_INT)];
                              nextEtfs[idx] = { ...nextEtfs[idx], cotacaoUsd: safeNum(e.target.value, 0) };
                              setSettings((s) => ({ ...s, etfsIntConfig: nextEtfs }));
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col justify-center text-right">
                          <span className="text-[10px] text-slate-400">Em Reais (est.)</span>
                          <span className="text-sm font-bold text-amber-300 tabular-nums">
                            {formatBRL(safeNum(etf.cotacaoUsd) * safeNum(settings.usdBrl, 5.75))}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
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
                        persistDoc('settings', next, 'ETFs restaurados para VOO 60% / SCHD 40%!');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                    >
                      Restaurar VOO 60% / SCHD 40%
                    </button>
                  </div>
                </div>
              )}

              {/* SUB-ABA 4: IMPORTAR DAS 2 PLANILHAS */}
              {valuationSubTab === 'importar' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-xs text-slate-300 px-1">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={csvValReplace}
                        onChange={(e) => setCsvValReplace(e.target.checked)}
                        className="rounded accent-emerald-500"
                      />
                      Substituir lista atual ao importar (desmarque para apenas mesclar/atualizar tickers)
                    </label>
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                      <h3 className="text-sm font-bold text-emerald-300">Planilha 1 — Ações (12 Empresas)</h3>
                      <p className="text-[11px] text-slate-400">
                        Cole direto do Google Sheets (aceita TAB, `;` ou `,`):<br />
                        <code className="text-emerald-200">TICKER,SETOR,COTACAO,LUCRO_PROJ,PAPEIS,PAYOUT,ROE,DY_EXIGIDO</code>
                      </p>
                      <textarea
                        rows={7}
                        value={csvValStocks}
                        onChange={(e) => setCsvValStocks(e.target.value)}
                        placeholder={'BBAS3,Bancos,26.80,37000,5730,0.40,0.20,6.0\nBBSE3,Seguros,35.50,8200,1940,0.85,0.72,6.0'}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        onClick={handleImportValuationStocksCsv}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                      >
                        Importar Ações
                      </button>
                    </div>

                    <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                      <h3 className="text-sm font-bold text-sky-300">Planilha 2 — FIIs (6 Fundos)</h3>
                      <p className="text-[11px] text-slate-400">
                        Cole direto do Google Sheets (aceita TAB, `;` ou `,`):<br />
                        <code className="text-sky-200">TICKER,SEGMENTO,COTACAO,DIV_MENSAL,DY_ALVO,PVP</code>
                      </p>
                      <textarea
                        rows={7}
                        value={csvValFiis}
                        onChange={(e) => setCsvValFiis(e.target.value)}
                        placeholder={'XPML11,Shopping,104.50,0.92,9.0,0.93\nMXRF11,Papel,9.75,0.10,11.0,1.02'}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        onClick={handleImportValuationFiisCsv}
                        className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition"
                      >
                        Importar FIIs
                      </button>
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
                <h3 className="text-sm font-bold text-white">
                  {editingTxId ? 'Editar Ordem' : 'Registrar Compra / Venda'}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={txForm.tipo}
                    onChange={(e) => setTxForm((f) => ({ ...f, tipo: e.target.value }))}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="COMPRA">COMPRA</option>
                    <option value="VENDA">VENDA</option>
                  </select>
                  <input
                    type="date"
                    value={txForm.data}
                    onChange={(e) => setTxForm((f) => ({ ...f, data: e.target.value }))}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    value={txForm.ticker}
                    onChange={(e) => setTxForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                    placeholder="Ticker (ex.: PETR4)"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <select
                    value={txForm.classe}
                    onChange={(e) => setTxForm((f) => ({ ...f, classe: e.target.value }))}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    {ASSET_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={txForm.corretora}
                    onChange={(e) => setTxForm((f) => ({ ...f, corretora: e.target.value }))}
                    placeholder="Corretora"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={txForm.qtd}
                    onChange={(e) => setTxForm((f) => ({ ...f, qtd: e.target.value }))}
                    placeholder="Qtd"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={txForm.preco}
                    onChange={(e) => setTxForm((f) => ({ ...f, preco: e.target.value }))}
                    placeholder="Preço unitário"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={txForm.taxas}
                    onChange={(e) => setTxForm((f) => ({ ...f, taxas: e.target.value }))}
                    placeholder="Taxas (R$)"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  value={txForm.obs}
                  onChange={(e) => setTxForm((f) => ({ ...f, obs: e.target.value }))}
                  placeholder="Observação (opcional)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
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
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                >
                  {editingTxId ? 'Atualizar Ordem' : 'Registrar Ordem'}
                </button>
              </form>

              <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">Histórico de Ordens</h3>
                  <div className="flex gap-1.5">
                    {['TODAS', 'COMPRA', 'VENDA'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTxFilter(t)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          txFilter === t
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[650px]">
                    <thead className="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3">Ativo</th>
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
                        transactions
                          .filter((t) => txFilter === 'TODAS' || t.tipo === txFilter)
                          .map((t) => {
                            const total = safeNum(t.qtd) * safeNum(t.preco) + safeNum(t.taxas);
                            return (
                              <tr key={t.id} className="hover:bg-slate-800/30">
                                <td className="px-4 py-3 text-slate-400 tabular-nums">{formatDateBR(t.data)}</td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      t.tipo === 'COMPRA'
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : 'bg-rose-500/15 text-rose-300'
                                    }`}
                                  >
                                    {t.tipo}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-bold text-white">{t.ticker}</div>
                                  <div className="text-[10px] text-slate-400">{t.classe} • {t.corretora}</div>
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums text-slate-200">{t.qtd}</td>
                                <td className="px-4 py-3 text-right tabular-nums text-slate-300">{formatBRL(t.preco, maskValues)}</td>
                                <td className="px-4 py-3 text-right tabular-nums font-semibold text-white">{formatBRL(total, maskValues)}</td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = transactions.filter((x) => x.id !== t.id);
                                      setTransactions(next);
                                      persistDoc('transactions', { items: next }, 'Ordem removida.');
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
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
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiCard
                  title={`Proventos Recebidos (${divYearFilter})`}
                  value={formatBRL(divSummary.recebidos, maskValues)}
                  subtitle="Dividendos, JCP e rendimentos creditados"
                  icon={CheckCircle2}
                  valueClass="text-emerald-400"
                  accentClass="text-emerald-400"
                />
                <KpiCard
                  title={`Proventos Projetados (${divYearFilter})`}
                  value={formatBRL(divSummary.projetados, maskValues)}
                  subtitle="Provisionados aguardando data-com/pagamento"
                  icon={Clock}
                  valueClass="text-sky-300"
                  accentClass="text-sky-400"
                  glowClass="from-sky-500/15"
                />
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Isenção IR Ações ({formatMonthLabel(currentMonthKey)})
                    </span>
                    <ShieldCheck className={`w-4 h-4 ${irSalesSummary.ultrapassou ? 'text-rose-400' : 'text-emerald-400'}`} />
                  </div>
                  <div className={`text-xl font-bold tabular-nums ${irSalesSummary.ultrapassou ? 'text-rose-400' : 'text-white'}`}>
                    {formatBRL(irSalesSummary.vendasAcoesMes, maskValues)}{' '}
                    <span className="text-xs font-normal text-slate-500">/ R$ 20.000</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        irSalesSummary.ultrapassou
                          ? 'bg-rose-500'
                          : irSalesSummary.pct >= 80
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${irSalesSummary.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {irSalesSummary.ultrapassou
                      ? 'Limite mensal ultrapassado: apurar DARF sobre eventual lucro.'
                      : `Folga restante de ${formatBRL(irSalesSummary.restante, maskValues)} em vendas de ações.`}
                  </p>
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
                    <input
                      type="date"
                      value={divForm.data}
                      onChange={(e) => setDivForm((f) => ({ ...f, data: e.target.value }))}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <input
                      type="text"
                      required
                      value={divForm.ticker}
                      onChange={(e) => setDivForm((f) => ({ ...f, ticker: e.target.value.toUpperCase() }))}
                      placeholder="Ticker"
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <select
                      value={divForm.tipo}
                      onChange={(e) => setDivForm((f) => ({ ...f, tipo: e.target.value }))}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="DIVIDENDO">DIVIDENDO</option>
                      <option value="JCP">JCP</option>
                      <option value="RENDIMENTO">RENDIMENTO (FII)</option>
                      <option value="AMORTIZAÇÃO">AMORTIZAÇÃO</option>
                    </select>
                    <select
                      value={divForm.status}
                      onChange={(e) => setDivForm((f) => ({ ...f, status: e.target.value }))}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="RECEBIDO">RECEBIDO</option>
                      <option value="PROJETADO">PROJETADO</option>
                    </select>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={divForm.valor}
                      onChange={(e) => setDivForm((f) => ({ ...f, valor: e.target.value }))}
                      placeholder="Valor líquido (R$)"
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                    <input
                      type="text"
                      value={divForm.corretora}
                      onChange={(e) => setDivForm((f) => ({ ...f, corretora: e.target.value }))}
                      placeholder="Corretora"
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                  >
                    {editingDivId ? 'Atualizar' : 'Salvar Provento'}
                  </button>
                </form>

                <div className="xl:col-span-8 bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Calendário Mensal (Recebidos vs Projetados)</h3>
                    <select
                      value={divYearFilter}
                      onChange={(e) => setDivYearFilter(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      {divYearsList.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={divSummary.monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 11 }} width={56} />
                      <Tooltip content={<CustomChartTooltip maskValues={maskValues} />} />
                      <Bar dataKey="Recebido" stackId="a" fill="#10b981" />
                      <Bar dataKey="Projetado" stackId="a" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>

                  {divSummary.items.length > 0 && (
                    <div className="max-h-[220px] overflow-y-auto border-t border-slate-800 pt-3 space-y-1.5">
                      {divSummary.items.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/70 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-slate-500 tabular-nums">{formatDateBR(d.data)}</span>
                            <span className="font-bold text-white">{d.ticker}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">{d.tipo}</span>
                            <span className={`text-[10px] font-semibold ${d.status === 'PROJETADO' ? 'text-sky-400' : 'text-emerald-400'}`}>
                              {d.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-emerald-300 tabular-nums">{formatBRL(d.valor, maskValues)}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const next = dividends.filter((x) => x.id !== d.id);
                                setDividends(next);
                                persistDoc('dividends', { items: next }, 'Provento removido.');
                              }}
                              className="text-slate-500 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
                <div>
                  <h3 className="text-sm font-bold text-white">Importar Carteira via CSV</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Formato: <code className="text-emerald-300">TICKER,CLASSE,CORRETORA,QTD,PM,ATUAL,DY,TETO</code> (aceita vírgula, ponto e vírgula ou TAB).
                  </p>
                </div>
                <textarea
                  rows={8}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={'PETR4,AÇÃO,XP,100,34.50,38.20,11.4,40.00\nHGLG11,FII,NuInvest,10,158.00,154.50,8.6,162.00'}
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-3 text-xs text-slate-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="csvMode"
                        checked={csvMode === 'merge'}
                        onChange={() => setCsvMode('merge')}
                        className="accent-emerald-500"
                      />
                      Mesclar / Atualizar
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="csvMode"
                        checked={csvMode === 'replace'}
                        onChange={() => setCsvMode('replace')}
                        className="accent-rose-500"
                      />
                      Substituir carteira
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={handleImportCsv}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 transition"
                  >
                    <Upload className="w-4 h-4" />
                    Importar CSV
                  </button>
                </div>
              </div>

              <div className="xl:col-span-5 space-y-4">
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">Backup &amp; Portabilidade</h3>
                  <p className="text-xs text-slate-400">
                    Baixe uma cópia de segurança completa (ativos, ordens, proventos, títulos, valuation e marcos).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="py-2.5 px-4 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center justify-center gap-2 transition"
                    >
                      <Download className="w-4 h-4" />
                      Exportar JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      Exportar CSV
                    </button>
                  </div>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJsonFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <Upload className="w-4 h-4" />
                    Restaurar Backup JSON
                  </button>
                </div>

                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">Ponte Oficial B3 (/api/b3-sync)</h3>
                  <p className="text-xs text-slate-400">
                    Testa a função serverless opcional caso você configure <code className="text-slate-200">B3_API_BASE_URL</code> e <code className="text-slate-200">B3_API_TOKEN</code> na Vercel.
                  </p>
                  <button
                    type="button"
                    onClick={handleSyncB3}
                    disabled={syncingB3}
                    className="w-full py-2.5 px-4 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 text-xs font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncingB3 ? 'animate-spin' : ''}`} />
                    Testar Sincronização B3
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 7: DÓLAR & CONFIG                                          */}
          {/* ============================================================== */}
          {activeTab === 'config' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* Conta Google & Status Firebase */}
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-white">Conta Google &amp; Sincronização</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Banco em nuvem:{' '}
                        <span
                          className={
                            cloudStatus === 'connected'
                              ? 'text-emerald-400 font-semibold'
                              : cloudStatus === 'error'
                              ? 'text-rose-400 font-semibold'
                              : 'text-amber-300 font-semibold'
                          }
                        >
                          {cloudStatus === 'connected'
                            ? 'Conectado (salva entre deploys)'
                            : cloudStatus === 'syncing'
                            ? 'Sincronizando...'
                            : cloudStatus === 'error'
                            ? 'Erro de permissão'
                            : 'Aguardando'}
                        </span>
                      </p>
                      <p className="text-xs text-slate-300 mt-1">
                        Logado como: <strong>{user.email || user.uid}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGoogleLogout}
                      className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sair e zerar dados
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={fetchUsdBrl}
                      disabled={fetchingUsd}
                      className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center gap-2 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${fetchingUsd ? 'animate-spin' : ''}`} />
                      Puxar USD/BRL ao vivo
                    </button>
                    <button
                      type="button"
                      onClick={fetchIpca12m}
                      disabled={fetchingIpca}
                      className="px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center gap-2 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${fetchingIpca ? 'animate-spin' : ''}`} />
                      Puxar IPCA 12m ao vivo
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">USD/BRL</label>
                      <input
                        type="number"
                        step="0.01"
                        value={settings.usdBrl}
                        onChange={(e) => setSettings((s) => ({ ...s, usdBrl: safeNum(e.target.value, 5.75) }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">IPCA 12m (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={settings.ipca12m}
                        onChange={(e) => setSettings((s) => ({ ...s, ipca12m: safeNum(e.target.value, 4.5) }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">CDI a.a. (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={settings.cdiAnual}
                        onChange={(e) => setSettings((s) => ({ ...s, cdiAnual: safeNum(e.target.value, 12.15) }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">IBOV 12m (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={settings.ibov12m}
                        onChange={(e) => setSettings((s) => ({ ...s, ibov12m: safeNum(e.target.value, 8.5) }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.autoSnapshotOnOpen)}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, autoSnapshotOnOpen: e.target.checked }))
                      }
                      className="rounded accent-emerald-500"
                    />
                    Auto-registrar marco 1x ao dia quando eu abrir o app (sem precisar de Cron)
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Salvar Configurações
                    </button>
                    <button
                      type="button"
                      onClick={handleResetPortfolio}
                      className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
                    >
                      Zerar Carteira
                    </button>
                  </div>
                </div>

                {/* Metas de Alocação (%) */}
                <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">Metas de Alocação por Classe (%)</h3>
                      <p className="text-xs text-slate-400">Usado no Rebalanceamento &amp; Novos Aportes</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border tabular-nums ${
                        Math.abs(targetSumPct - 100) < 0.05
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      Soma: {targetSumPct}%
                    </span>
                  </div>

                  {/* Detalhamento das classes > 0% */}
                  <div className="text-[11px] bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-300 tabular-nums">
                    {targetBreakdown.entries.length > 0
                      ? targetBreakdown.entries.map((e) => `${e.label} ${e.val}%`).join(' + ')
                      : 'Nenhuma meta definida'}
                    {Math.abs(targetSumPct - 100) >= 0.05 && (
                      <span className="text-amber-300 font-semibold ml-2">
                        ({targetSumPct > 100 ? `+${(targetSumPct - 100).toFixed(0)}% acima` : `${(100 - targetSumPct).toFixed(0)}% faltando`})
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ASSET_CLASSES.map((classe) => (
                      <div key={classe}>
                        <label className="text-[10px] font-semibold uppercase text-slate-400 block mb-1 truncate">
                          {CLASS_LABELS[classe] || classe}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={settings.targets?.[classe] ?? 0}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(100, safeNum(e.target.value, 0)));
                            setSettings((s) => ({
                              ...s,
                              targets: { ...(s.targets || DEFAULT_TARGETS), [classe]: val }
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="px-4 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition"
                    >
                      Salvar Metas
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyStrategyTargets}
                      className="px-4 py-2 rounded-xl bg-sky-600/15 hover:bg-sky-600/25 border border-sky-500/40 text-sky-300 text-xs font-semibold transition"
                    >
                      Aplicar 25 / 25 / 15 / 35
                    </button>
                    {Math.abs(targetSumPct - 100) >= 0.05 && (
                      <button
                        type="button"
                        onClick={handleNormalizeTargets}
                        className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-semibold transition"
                      >
                        Normalizar p/ 100%
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Gerenciar Marcos Históricos (Snapshots) */}
              <div className="bg-[#0e1525] border border-slate-800/80 rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-white">Marcos Históricos de Patrimônio (Snapshots)</h3>
                <form onSubmit={handleAddManualSnapshot} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Data</label>
                    <input
                      type="date"
                      value={manualSnapForm.date}
                      onChange={(e) => setManualSnapForm((f) => ({ ...f, date: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Patrimônio (R$)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={manualSnapForm.total}
                      onChange={(e) => setManualSnapForm((f) => ({ ...f, total: e.target.value }))}
                      placeholder="1807,35"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Investido (R$)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualSnapForm.invested}
                      onChange={(e) => setManualSnapForm((f) => ({ ...f, invested: e.target.value }))}
                      placeholder="1829,88"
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