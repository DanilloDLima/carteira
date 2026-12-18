// ... existing code ...
  useEffect(() => {
    if (!auth || !db) return;

    let unsubAuth = () => {};
    let active = true;

    const loadUserPortfolio = async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'carteiras', uid));
        if (!active || !snap.exists()) return;
        const data = snap.data();
        if (Array.isArray(data.assets)) setAssets(data.assets);
        if (Array.isArray(data.transactions)) setTransactions(data.transactions);
        if (Array.isArray(data.history) && data.history.length) setHistory(data.history);
        if (Array.isArray(data.proventos)) setProventos(data.proventos);
        setCloudStatus('Conectado');
      } catch (err) {
        if (active) setCloudStatus('Erro ao carregar nuvem');
      }
    };

    try {
      unsubAuth = onAuthStateChanged(auth, (user) => {
        if (!active) return;
        if (user) {
          setUserId(user.uid);
          void loadUserPortfolio(user.uid);
        } else {
          signInAnonymously(auth).catch(() => {
            if (active) setCloudStatus('Auth pendente');
          });
        }
      });
    } catch {
      setCloudStatus('Erro auth');
    }

    return () => {
      active = false;
      unsubAuth();
    };
  }, []);
// ... existing code ...