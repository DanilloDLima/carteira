<<<<<<< SEARCH
    try {
      let rate = NaN;

      // Fonte 1: ExchangeRate-API pública (sem chave)
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
=======
    try {
      if (typeof fetch !== 'function') {
        throw new Error('fetch indisponível');
      }
      let rate = NaN;

      // Fonte 1: ExchangeRate-API pública (sem chave)
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
>>>>>>> REPLACE