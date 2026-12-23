import React, { useEffect, useMemo } from 'react';
import {
  getTelegramUnsafeUser,
  initTelegramGameApp,
  isTelegramEnvironment,
} from './lib/telegram';

export const App: React.FC = () => {
  const isTelegram = useMemo(() => isTelegramEnvironment(), []);
  const tgUser = useMemo(() => getTelegramUnsafeUser(), []);

  useEffect(() => {
    initTelegramGameApp();
  }, []);

  const displayName = tgUser?.first_name || 'Браузер превью';

  return (
    <main
      style={{
        paddingTop: 'var(--app-safe-top)',
        paddingBottom: 'var(--app-safe-bottom)',
      }}
      className="flex h-[100dvh] w-full items-center justify-center bg-[#09090b] px-5 text-zinc-100"
    >
      <div className="w-full max-w-[360px] rounded-3xl border border-white/10 bg-zinc-900/75 p-6 text-center shadow-2xl backdrop-blur-md">
        <div className="mx-auto mb-3 inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
          {isTelegram ? 'Telegram WebApp' : 'Preview Mode'}
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">
          Чистый старт (0)
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">{displayName}</p>
        <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-xs font-medium text-zinc-300">
          Telegram + Vercel + Supabase готовы к новой игре
        </div>
      </div>
    </main>
  );
};

export default App;
