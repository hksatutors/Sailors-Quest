import React, { useEffect, useState } from 'react';
import { ArrowLeft, Trophy } from 'lucide-react';
import { apiClient } from '../../api/client';
import { ACHIEVEMENTS_CATALOG } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import type { LeaderboardEntry } from '../../types/game';

export const LeaderboardScreen: React.FC = () => {
  const { user, setView } = useGameStore();
  const [mode, setMode] = useState<'weekly' | 'sameRank'>('weekly');
  const [loading, setLoading] = useState(true);
  const [weekly, setWeekly] = useState<LeaderboardEntry[]>([]);
  const [sameRank, setSameRank] = useState<LeaderboardEntry[]>([]);
  const [userRankName, setUserRankName] = useState('同階');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiClient.fetchLeaderboard(user.studentId, Boolean(user.isGuest)).then((res) => {
      setWeekly(res.weekly || []);
      setSameRank(res.sameRank || []);
      setUserRankName(res.userRankName || '同階');
      setLoading(false);
    });
  }, [user?.studentId]);

  const list = mode === 'weekly' ? weekly : sameRank;

  return (
    <div className="h-full w-full flex flex-col bg-[#050b14] overflow-hidden">
      <header className="px-4 py-3 safe-top border-b border-emerald-400/25 bg-[#081322]/95 flex items-center justify-between">
        <button onClick={() => setView('lobby')} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <ArrowLeft className="w-4 h-4" /> 返回艦橋
        </button>
        <div className="text-xs font-mono font-black text-emerald-300 flex items-center gap-1">
          <Trophy className="w-4 h-4" /> NEURAL RANKING
        </div>
        <span className="w-12" />
      </header>

      <div className="px-4 pt-3 max-w-2xl w-full mx-auto">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
          <button
            onClick={() => setMode('weekly')}
            className={`rounded-xl py-2 text-xs font-black ${
              mode === 'weekly' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            🔥 本週衝刺榜
          </button>
          <button
            onClick={() => setMode('sameRank')}
            className={`rounded-xl py-2 text-xs font-black ${
              mode === 'sameRank' ? 'bg-cyan-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            🎖️ {userRankName}排行
          </button>
        </div>
      </div>

      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-2 max-w-2xl w-full mx-auto pb-12">
        {loading ? (
          <div className="text-center py-12 text-xs font-mono text-slate-400">載入戰績數據中...</div>
        ) : (
          list.map((p, idx) => {
            const isMe = p.id === user?.studentId;
            return (
              <div
                key={`${p.id}_${idx}`}
                className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                  isMe
                    ? 'border-cyan-400 bg-cyan-950/45'
                    : idx < 3
                    ? 'border-amber-400/40 bg-amber-950/15'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-black/50 flex items-center justify-center text-sm font-black text-amber-300 shrink-0">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-white truncate">{p.name}</span>
                      {p.equippedTitle && (
                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-mono text-cyan-300 shrink-0">
                          {p.equippedTitle}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                      <span>{p.rankData?.icon} {p.rankData?.title}</span>
                      {(p.pinnedMedals || []).map((mid) => {
                        const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === mid);
                        return def ? <span key={mid} title={def.title}>{def.icon}</span> : null;
                      })}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-mono font-black text-amber-300">
                    {mode === 'weekly' ? p.weeklyExp : p.totalExp}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500">EXP</div>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
};
