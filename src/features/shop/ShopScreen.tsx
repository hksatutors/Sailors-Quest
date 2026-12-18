import React, { useState } from 'react';
import { ArrowLeft, Gift, ShieldCheck, Ticket } from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { RollingNumber } from '../../components/RollingNumber';
import { SUPPLY_STORE_ITEMS } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import { haptics } from '../../utils/haptics';

/**
 * 🏪 行動補給站 2.0（軍用實體補給登機證核銷憑證＋嚴格後端扣幣校驗）
 */
export const ShopScreen: React.FC = () => {
  const {
    user,
    vouchers,
    setView,
    setCoinsExact,
    updateCoinsAndExp,
    addVoucher,
    grantStreakFreeze,
    grantOverclockChip,
    unlockFeaturedNextSkin,
    showToast,
  } = useGameStore();

  const [tab, setTab] = useState<'real' | 'virtual' | 'vouchers'>('real');
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  const handleRedeem = async (item: { id: string; name: string; cost: number }) => {
    if (!user) return;
    if (user.coins < item.cost) {
      haptics.warning();
      audioEngine.playSfx('wrong');
      showToast(`⚠️ 信用點不足！需要 ${item.cost} 點。`, true);
      return;
    }
    if (!window.confirm(`確定消耗 ${item.cost} 信用點兌換【${item.name}】嗎？`)) return;

    setRedeemingId(item.id);
    haptics.tap();
    audioEngine.playSfx('click');

    try {
      const res = await apiClient.redeemShopItem({
        studentId: user.studentId,
        itemId: item.id,
        itemName: item.name,
        cost: item.cost,
        isGuest: Boolean(user.isGuest),
      });
      setRedeemingId(null);

      if (!res.success) {
        haptics.warning();
        audioEngine.playSfx('wrong');
        if (res.remainingCoins !== undefined) setCoinsExact(res.remainingCoins);
        showToast(res.message || '❌ 兌換失敗，信用點未扣除', true);
        return;
      }

      haptics.unlock();
      audioEngine.playSfx('clear');
      if (res.remainingCoins !== undefined) setCoinsExact(res.remainingCoins);
      else updateCoinsAndExp(-item.cost, 0);

      if (item.id === 'STREAK_FREEZE') {
        grantStreakFreeze(1);
        showToast('🛡️ 已入帳 1 枚斷簽保護罩！');
      } else if (item.id === 'VIRT_OVERCLOCK') {
        grantOverclockChip();
        showToast('⚡ 開局全隊滿載晶片已就緒！');
      } else if (item.id === 'VIRT_SKIN') {
        const ok = unlockFeaturedNextSkin();
        showToast(ok ? '🎨 已解鎖目前看板幹員的下一套特典造型！' : '🎨 已記錄特典造型解鎖憑證！');
      } else {
        addVoucher({
          itemName: item.name,
          code: res.code || 'NOAH-OK',
          time: res.time || new Date().toLocaleString(),
          isVirtual: false,
        });
        setTab('vouchers');
        showToast(`🎁 兌換成功！防偽核銷碼：${res.code}`);
      }
    } catch {
      setRedeemingId(null);
      audioEngine.playSfx('wrong');
      showToast('🚨 網絡連線異常，已取消本次兌換以保障點數安全。', true);
    }
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#050a12] overflow-hidden">
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />

      <header className="relative z-20 px-4 py-3 safe-top border-b border-amber-400/30 bg-black/65 backdrop-blur-md flex items-center justify-between">
        <button onClick={() => setView('lobby')} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <ArrowLeft className="w-4 h-4" /> 返回艦橋
        </button>
        <div className="font-display text-xs font-black tracking-[0.18em] text-amber-300">SUPPLY DEPOT</div>
        <div className="font-display text-xs font-black text-amber-300">
          CR <RollingNumber value={user?.coins || 0} />
        </div>
      </header>

      <div className="relative z-10 px-4 pt-3 max-w-2xl w-full mx-auto">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'real' as const, label: '實體獎品' },
            { id: 'virtual' as const, label: '戰術晶片' },
            { id: 'vouchers' as const, label: `補給券 (${vouchers.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                audioEngine.playSfx('ui_tab');
                setTab(t.id);
              }}
              className={`clip-chamfer-sm py-2.5 text-[11px] font-black border ${
                tab === t.id
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'border-white/10 bg-black/50 text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-3 max-w-2xl w-full mx-auto pb-12">
        {tab === 'vouchers' ? (
          vouchers.length === 0 ? (
            <div className="clip-chamfer border border-slate-800 bg-black/50 p-8 text-center text-xs text-slate-400">
              尚未有實體補給核銷券。完成每日執勤與星圖遠征賺取信用點即可兌換！
            </div>
          ) : (
            vouchers.map((v, i) => (
              /* 🎟️ 軍用實體補給登機證樣式 */
              <div
                key={i}
                className="clip-chamfer border-2 border-amber-400/70 bg-gradient-to-r from-[#191206] via-[#0c1524] to-[#08101c] overflow-hidden shadow-[0_0_24px_rgba(241,196,15,0.18)]"
              >
                <div className="h-2.5 hazard-stripe" />
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-tech text-[10px] tracking-[0.22em] text-emerald-300 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> N.O.A.H. OFFICIAL REQUISITION PASS
                    </div>
                    <div className="text-base font-black text-amber-300 flex items-center gap-1.5">
                      <Ticket className="w-4 h-4" /> {v.itemName}
                    </div>
                    <div className="font-tech text-[11px] text-slate-400">
                      ISSUED TO: {user?.name} ({user?.studentId}) • {v.time}
                    </div>
                  </div>

                  {/* 虛線撕裂口＋防偽條碼核銷區 */}
                  <div className="sm:border-l-2 sm:border-dashed sm:border-amber-400/40 sm:pl-4 flex flex-col items-start sm:items-end">
                    <div className="font-display text-xl font-black text-cyan-300 tracking-widest">{v.code}</div>
                    <div className="flex gap-[2px] h-5 mt-1 opacity-75">
                      {[3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 2].map((w, bi) => (
                        <span key={bi} className="bg-amber-200/80 h-full inline-block" style={{ width: `${w}px` }} />
                      ))}
                    </div>
                    <span className="font-tech text-[9px] text-amber-200/75 mt-1">請向中心導師出示此券核銷</span>
                  </div>
                </div>
              </div>
            ))
          )
        ) : (
          (tab === 'real' ? SUPPLY_STORE_ITEMS.real : SUPPLY_STORE_ITEMS.virtual).map((item) => (
            <div
              key={item.id}
              className="clip-chamfer-sm border-l-[3px] border-amber-400 bg-[#081322]/90 border-y border-r border-white/10 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-black text-white flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-amber-400 shrink-0" /> {item.name}
                </div>
                <div className="text-xs text-slate-400 mt-1">{item.desc}</div>
              </div>
              <button
                disabled={redeemingId === item.id}
                onClick={() => handleRedeem(item)}
                className="clip-chamfer-sm shrink-0 bg-amber-400 px-4 py-2.5 font-display text-xs font-black text-slate-950 disabled:opacity-50"
              >
                {redeemingId === item.id ? '核銷中...' : `CR ${item.cost}`}
              </button>
            </div>
          ))
        )}
      </main>
    </div>
  );
};
