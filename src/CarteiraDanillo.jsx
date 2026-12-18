// ... existing code ...
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [assets, setAssets] = useState(INITIAL_ASSETS);
  const [transactions, setTransactions] = useState([]);
  const [dividends, setDividends] = useState([]);
  const [portfolioSnapshots, setPortfolioSnapshots] = useState([]);
  const [toast, setToast] = useState(null);
// ... existing code ...
  const clearLocalSessionData = useCallback(() => {
    setSettings(INITIAL_SETTINGS);
    setAssets(INITIAL_ASSETS);
    setTransactions([]);
    setDividends([]);
    setPortfolioSnapshots([]);
    setEditingTxId(null);
    setEditingDivId(null);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        for (const key of Object.values(STORAGE_KEYS)) {
          window.localStorage.removeItem(key);
        }
      } catch (err) {
        console.warn('Erro ao limpar localStorage:', err);
      }
    }
  }, []);

  // Autenticação Firebase (sem login anônimo automático)
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    let cancelled = false;

    const initCustomTokenIfPresent = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        }
      } catch (err) {
        console.warn('Erro ao aplicar token inicial:', err);
      }
    };
    initCustomTokenIfPresent();

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (!cancelled) {
            setUser(nextUser);
            setAuthLoading(false);
            if (!nextUser) {
              clearLocalSessionData();
            } else {
              setSettings({
                ...INITIAL_SETTINGS,
                ...readLocalStorage(STORAGE_KEYS.settings, {})
              });
              setAssets(readLocalStorage(STORAGE_KEYS.assets, INITIAL_ASSETS));
              setTransactions(readLocalStorage(STORAGE_KEYS.transactions, []));
              setDividends(readLocalStorage(STORAGE_KEYS.dividends, []));
              setPortfolioSnapshots(readLocalStorage(STORAGE_KEYS.snapshots, []));
            }
          }
        },
        (err) => {
          console.warn('Erro no listener de auth:', err);
          if (!cancelled) setAuthLoading(false);
        }
      );
    } catch (err) {
      console.warn('Falha ao registrar onAuthStateChanged:', err);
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

  const handleGoogleLogin = useCallback(async () => {
    if (!auth) {
      showToast('Firebase Auth não configurado.', 'error');
      return;
    }
    setAuthLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      showToast('Login com Google realizado!', 'success');
    } catch (err) {
      console.warn('Erro no login Google:', err);
      showToast('Não foi possível entrar com o Google.', 'warning');
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const handleGoogleLogout = useCallback(async () => {
    if (!auth) return;
    setAuthLoading(true);
    try {
      await signOut(auth);
      clearLocalSessionData();
      showToast('Você saiu e os dados locais foram zerados.', 'success');
    } catch (err) {
      console.warn('Erro ao sair:', err);
      showToast('Erro ao sair da conta.', 'error');
    } finally {
      setAuthLoading(false);
    }
  }, [clearLocalSessionData, showToast]);
// ... existing code ...
  const saveStateDoc = async (docName, payload, msg) => {
    if (!user) {
      showToast('Entre com o Google para salvar ativos ou alterações.', 'warning');
      return;
    }
    if (docName === 'settings') writeLocalStorage(STORAGE_KEYS.settings, payload);
    if (docName === 'assets' && Array.isArray(payload?.items)) {
      writeLocalStorage(STORAGE_KEYS.assets, payload.items);
    }
    if (db) {
      try {
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'state', docName), payload);
      } catch (err) {
        console.warn(`Erro ao salvar ${docName}:`, err);
      }
    }
    if (msg) showToast(msg, 'success');
  };
// ... existing code ...
      <main className="flex-1 px-5 py-6 sm:px-8 lg:px-10 overflow-y-auto">
        <div className="max-w-[1600px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
// ... existing code ...
            </div>
          </div>

          {!user && !authLoading ? (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-10 text-center space-y-4 max-w-xl mx-auto">
              <Wallet className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-xl font-bold text-white">Acesso restrito à conta Google</h3>
              <p className="text-sm text-slate-400">
                Entre com sua conta Google para visualizar, editar e sincronizar seus ativos. Ao sair, tudo é zerado neste navegador.
              </p>
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
              >
                Entrar com Google
              </button>
            </div>
          ) : (
            <>
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
// ... existing code ...
          {activeTab === 'config' && (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Conta Google &amp; Sincronização</h3>
                  <p className="text-xs text-slate-400">
                    {user ? `Conectado como ${user.email || user.uid}` : 'Desconectado'}
                  </p>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={handleGoogleLogout}
                    className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-semibold transition"
                  >
                    Sair e zerar dados
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                  >
                    Entrar com Google
                  </button>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}