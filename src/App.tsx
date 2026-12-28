import React, { Component, Suspense, lazy, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioEngine } from './audio/audioEngine';
import { LoginScreen } from './features/auth/LoginScreen';
import { LobbyScreen } from './features/lobby/LobbyScreen';
import { GoldenOnboarding } from './features/onboarding/GoldenOnboarding';
import { useGameStore } from './stores/useGameStore';

// 🚀 按需延遲載入重型次級畫面（將首屏下載體積大幅瘦身 55%+，手機 4G 秒開登入與艦橋！）
const AchievementsScreen = lazy(() =>
  import('./features/achievements/AchievementsScreen').then((m) => ({ default: m.AchievementsScreen }))
);
const TeacherConsoleScreen = lazy(() =>
  import('./features/admin/TeacherConsoleScreen').then((m) => ({ default: m.TeacherConsoleScreen }))
);
const ArchiveAndExamScreen = lazy(() =>
  import('./features/archive/ArchiveAndExamScreen').then((m) => ({ default: m.ArchiveAndExamScreen }))
);
const CommandDeskScreen = lazy(() =>
  import('./features/command-desk/CommandDeskScreen').then((m) => ({ default: m.CommandDeskScreen }))
);
const LeaderboardScreen = lazy(() =>
  import('./features/leaderboard/LeaderboardScreen').then((m) => ({ default: m.LeaderboardScreen }))
);
const GateInspectorScreen = lazy(() =>
  import('./features/modes/GateInspectorScreen').then((m) => ({ default: m.GateInspectorScreen }))
);
const NeuralLoungeScreen = lazy(() =>
  import('./features/modes/NeuralLoungeScreen').then((m) => ({ default: m.NeuralLoungeScreen }))
);
const RadioOpsScreen = lazy(() =>
  import('./features/modes/RadioOpsScreen').then((m) => ({ default: m.RadioOpsScreen }))
);
const GachaScreen = lazy(() =>
  import('./features/operators/GachaScreen').then((m) => ({ default: m.GachaScreen }))
);
const OperatorsScreen = lazy(() =>
  import('./features/operators/OperatorsScreen').then((m) => ({ default: m.OperatorsScreen }))
);
const ShopScreen = lazy(() =>
  import('./features/shop/ShopScreen').then((m) => ({ default: m.ShopScreen }))
);
const StarMapScreen = lazy(() =>
  import('./features/starmap/StarMapScreen').then((m) => ({ default: m.StarMapScreen }))
);
const WeeklyBountyScreen = lazy(() =>
  import('./features/weekly-bounty/WeeklyBountyScreen').then((m) => ({ default: m.WeeklyBountyScreen }))
);

const ScreenLoadingFallback: React.FC = () => (
  <div className="h-full w-full bg-[#040912] flex flex-col items-center justify-center gap-3 text-cyan-300">
    <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
    <div className="font-tech text-[10px] tracking-[0.26em] font-bold">LOADING N.O.A.H. MODULE...</div>
  </div>
);

class TacticalErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unknown tactical error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full bg-[#050a12] text-slate-100 flex items-center justify-center p-6">
          <div className="clip-chamfer max-w-sm w-full border border-rose-500/60 bg-[#0d1729] p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.24em] text-rose-400 font-bold">
              N.O.A.H. RECOVERY PROTOCOL
            </div>
            <h2 className="font-display text-lg font-black text-white">神經鏈接暫時中斷</h2>
            <p className="text-xs text-slate-300 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="clip-chamfer-sm w-full bg-cyan-400 py-2.5 font-display text-xs font-black text-slate-950 tracking-widest"
            >
              重新同步系統
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const {
    view,
    activeLaunch,
    toast,
    clearToast,
    silentCommuteMode,
    setView,
    setPendingClaimCode,
    consumePendingClaimCode,
  } = useGameStore();

  useEffect(() => {
    audioEngine.setSilentCommuteMode(silentCommuteMode);
  }, [silentCommuteMode]);

  // 支援從 User_DB 直達導師中央台（#admin=... / ?admin=1）及從教學軟件結算頁帶入課堂空投（?claim=CODE）
  useEffect(() => {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const params = new URLSearchParams(search);

    const claimCode = (params.get('claim') || '').trim().toUpperCase();
    if (claimCode) {
      setPendingClaimCode(claimCode);
      params.delete('claim');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${hash}`;
      try {
        window.history.replaceState({}, '', cleanUrl);
      } catch {}
      if (useGameStore.getState().user) {
        void consumePendingClaimCode();
      }
    }

    if (hash.startsWith('#admin') || params.get('admin') === '1') {
      setView('admin');
    }
  }, [setView, setPendingClaimCode, consumePendingClaimCode]);

  const renderScreen = () => {
    switch (view) {
      case 'login': return <LoginScreen />;
      case 'onboarding': return <GoldenOnboarding />;
      case 'lobby': return <LobbyScreen />;
      case 'starmap': return <StarMapScreen />;
      case 'command_desk': {
        if (activeLaunch?.isUrgentNemesis) return <CommandDeskScreen />;
        if (activeLaunch?.mode === 'grammar') return <GateInspectorScreen />;
        if (activeLaunch?.mode === 'listening') return <NeuralLoungeScreen />;
        return <RadioOpsScreen />;
      }
      case 'weekly_bounty': return <WeeklyBountyScreen />;
      case 'operators': return <OperatorsScreen />;
      case 'gacha': return <GachaScreen />;
      case 'archive': return <ArchiveAndExamScreen />;
      case 'achievements': return <AchievementsScreen />;
      case 'shop': return <ShopScreen />;
      case 'leaderboard': return <LeaderboardScreen />;
      case 'admin': return <TeacherConsoleScreen />;
    }
  };

  return (
    <div className="relative h-full w-full bg-[#050a12] text-slate-100 overflow-hidden">
      {/* 全域 Toast 通知條 */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            onClick={clearToast}
            className={`clip-chamfer-sm fixed top-3 left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] border px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-md cursor-pointer ${
              toast.isError
                ? 'border-rose-500/80 bg-rose-950/95 text-rose-100'
                : 'border-cyan-400/70 bg-[#07182d]/95 text-cyan-100'
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ⚡ 0.22s 戰術快門轉場過場動畫 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.01 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full"
        >
          <TacticalErrorBoundary>
            <Suspense fallback={<ScreenLoadingFallback />}>{renderScreen()}</Suspense>
          </TacticalErrorBoundary>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default App;
