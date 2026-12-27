import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Crown, Shield, Sparkles, Star, Zap } from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { FACTION_META, getOperatorDisplayUrl, MEDIA_ASSETS } from '../../config/assets';
import {
  computeSquadBuffs,
  getActiveBattleSquad,
  resolveOperatorKit,
} from '../../config/operatorSkills';
import { useGameStore } from '../../stores/useGameStore';
import type { Operator, SkinSlot } from '../../types/game';

/**
 * 🛡️ 幹員宿舍、信賴造型衣櫥（Skin 1–3）、大廳看板設定與 5 人小隊編成
 * 100% 數據驅動：未來於 Operator_Pool 新增任何立繪與角色均自動出現！
 */
export const OperatorsScreen: React.FC = () => {
  const {
    inventory,
    squadPresets,
    progress,
    setView,
    updateSquadPresets,
    setFeaturedOperator,
    showToast,
  } = useGameStore();

  const [selectedOp, setSelectedOp] = useState<Operator | null>(inventory[0] || null);

  useEffect(() => {
    if (inventory.length === 0) return;
    if (!selectedOp) {
      setSelectedOp(inventory[0]);
    } else {
      const fresh = inventory.find((o) => o.cardId === selectedOp.cardId);
      if (fresh && fresh !== selectedOp) setSelectedOp(fresh);
    }
  }, [inventory, selectedOp]);

  const activeKey = squadPresets.activeIndex === 2 ? 'preset2' : squadPresets.activeIndex === 3 ? 'preset3' : 'preset1';
  const activeIds = squadPresets[activeKey] || [];

  const activeSquadOps = useMemo(() => getActiveBattleSquad(inventory, squadPresets), [inventory, squadPresets]);
  const squadBuffSummary = useMemo(() => computeSquadBuffs(activeSquadOps, 'vocab'), [activeSquadOps]);
  const selectedKit = useMemo(() => (selectedOp ? resolveOperatorKit(selectedOp) : null), [selectedOp]);

  const setAsSquadLeader = async (cardId: string) => {
    audioEngine.playSfx('clear');
    const rest = activeIds.filter((id) => id !== cardId);
    const nextIds = [cardId, ...rest].slice(0, 5);
    await updateSquadPresets({ ...squadPresets, [activeKey]: nextIds });
    showToast('👑 已設為小隊 1 號隊長位！（SSR 幹員將即時啟動全隊隊長光環）');
  };

  const toggleSquadMember = async (cardId: string) => {
    audioEngine.playSfx('click');
    let nextIds: string[];
    if (activeIds.includes(cardId)) {
      nextIds = activeIds.filter((id) => id !== cardId);
    } else {
      if (activeIds.length >= 5) {
        showToast('⚠️ 每支作戰小隊最多編入 5 名幹員！', true);
        return;
      }
      nextIds = [...activeIds, cardId];
    }
    await updateSquadPresets({ ...squadPresets, [activeKey]: nextIds });
  };

  const switchPreset = async (n: 1 | 2 | 3) => {
    audioEngine.playSfx('click');
    await updateSquadPresets({ ...squadPresets, activeIndex: n });
  };

  const trust = selectedOp
    ? progress.operatorTrust[selectedOp.cardId] || { xp: 0, level: 1, unlockedSkins: ['DEFAULT'], equippedSkin: 'DEFAULT' }
    : null;

  const skinOptions: Array<{ slot: SkinSlot; label: string; url: string; reqLevel: number }> = selectedOp
    ? (
        [
          { slot: 'DEFAULT' as SkinSlot, label: '標準立繪', url: selectedOp.imageUrl, reqLevel: 1 },
          { slot: 'SKILL' as SkinSlot, label: '戰術差分', url: selectedOp.skillImageUrl, reqLevel: 1 },
          { slot: 'SKIN1' as SkinSlot, label: '特典造型 I', url: selectedOp.skin1Url, reqLevel: 3 },
          { slot: 'SKIN2' as SkinSlot, label: '特典造型 II', url: selectedOp.skin2Url, reqLevel: 6 },
          { slot: 'SKIN3' as SkinSlot, label: '特典造型 III', url: selectedOp.skin3Url, reqLevel: 9 },
        ]
      ).filter((s) => Boolean(s.url))
    : [];

  return (
    <div className="relative h-full w-full flex flex-col bg-[#050a12] overflow-hidden">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 h-full w-full object-cover opacity-30 pointer-events-none"
        src={MEDIA_ASSETS.videos.briefing}
      />
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />

      <header className="relative z-20 px-4 py-3 safe-top border-b border-cyan-500/25 bg-black/60 backdrop-blur-md flex items-center justify-between">
        <button onClick={() => setView('lobby')} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-cyan-300">
          <ArrowLeft className="w-4 h-4" /> 返回艦橋
        </button>
        <div className="font-display text-xs font-black tracking-[0.2em] text-cyan-300">OPERATORS &amp; SQUAD</div>
        <button
          onClick={() => setView('gacha')}
          className="clip-chamfer-sm bg-amber-400 px-3 py-1 font-display text-[11px] font-black text-slate-950"
        >
          🎲 招募
        </button>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-4 max-w-2xl w-full mx-auto pb-12">
        {/* 小隊 Preset 切換與目前 5 人陣容 */}
        <div className="clip-chamfer bg-[#071324]/90 backdrop-blur-md border-l-[3px] border-cyan-400 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-cyan-300">⚔️ 5 人出戰小隊編成</span>
            <div className="flex gap-1">
              {([1, 2, 3] as const).map((n) => (
                <button
                  key={n}
                  onClick={() => switchPreset(n)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    squadPresets.activeIndex === n
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  小隊 {n}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((slotIdx) => {
              const cid = activeIds[slotIdx];
              const op = inventory.find((o) => o.cardId === cid);
              return (
                <div
                  key={slotIdx}
                  onClick={() => op && setSelectedOp(op)}
                  className={`h-24 rounded-xl border overflow-hidden relative flex items-center justify-center bg-slate-950 cursor-pointer ${
                    slotIdx === 0 ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]' : 'border-slate-700'
                  }`}
                >
                  {slotIdx === 0 && (
                    <span className="absolute top-0.5 left-0.5 z-10 bg-amber-400 text-slate-950 font-tech text-[8px] font-black px-1">
                      隊長
                    </span>
                  )}
                  {op ? (
                    <>
                      <img src={op.imageUrl} alt={op.nameZh} className="w-full h-full object-cover object-top" />
                      <div className="absolute inset-x-0 bottom-0 bg-black/80 px-1 py-0.5 text-[9px] font-bold text-white truncate text-center">
                        {op.nameZh}
                      </div>
                    </>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-600">{slotIdx === 0 ? '隊長位' : '空位'}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* 🆕 即時小隊技能與隊長光環總覽 */}
          <div className="bg-black/55 border border-cyan-400/25 px-3 py-2 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              {squadBuffSummary.leaderAura ? (
                <span className="font-bold text-amber-300 flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  隊長技【{squadBuffSummary.leaderAura.nameZh}】生效中
                </span>
              ) : (
                <span className="text-slate-400 text-[10px]">
                  💡 將 SSR 幹員放到「1 號隊長位」即可啟動全隊 SSR 隊長光環！
                </span>
              )}
              <div className="flex items-center gap-1.5 font-tech text-[10px]">
                {squadBuffSummary.startShields > 0 && (
                  <span className="text-sky-300 flex items-center gap-0.5">
                    <Shield className="w-3 h-3" /> +{squadBuffSummary.startShields}
                  </span>
                )}
                {squadBuffSummary.startSp > 0 && (
                  <span className="text-amber-300 flex items-center gap-0.5">
                    <Zap className="w-3 h-3" /> 開局SP+{squadBuffSummary.startSp}
                  </span>
                )}
                <span className="text-emerald-300">
                  EXP x{squadBuffSummary.expMult} · CR x{squadBuffSummary.coinMult}
                </span>
              </div>
            </div>
            {squadBuffSummary.activePassiveLabels.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {squadBuffSummary.activePassiveLabels.slice(0, 5).map((lbl) => (
                  <span
                    key={lbl}
                    className="bg-white/5 border border-white/10 px-1.5 py-0.5 font-tech text-[9px] text-slate-200"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 選定幹員詳情＋信賴衣櫥＋設為看板 */}
        {selectedOp && trust && (
          <div className="rounded-3xl border border-amber-400/40 bg-[#091628] p-4 flex flex-col sm:flex-row gap-4">
            <div className="w-full sm:w-40 h-56 rounded-2xl bg-slate-950 border border-white/10 overflow-hidden shrink-0">
              <img
                src={getOperatorDisplayUrl(
                  selectedOp,
                  progress.featuredOperatorId === selectedOp.cardId ? progress.featuredSkinId : trust.equippedSkin
                )}
                alt={selectedOp.nameZh}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex-1 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-mono font-black text-amber-300 mr-1.5">
                    {selectedOp.rarity}
                  </span>
                  <span className="text-base font-black text-white">{selectedOp.nameZh}</span>
                </div>
                <span className="text-xs font-mono text-cyan-300">
                  {FACTION_META[selectedOp.factionKey].icon} {FACTION_META[selectedOp.factionKey].nameZh}
                </span>
              </div>

              {/* 完整分階技能欄（SSR 隊長＋主動＋被動 / SR 常駐被動 / R 快充主動） */}
              {selectedKit && (
                <div className="space-y-1.5 text-xs">
                  {selectedKit.leaderAura && (
                    <div className="bg-amber-400/10 border-l-2 border-amber-400 px-2.5 py-1.5">
                      <div className="font-black text-amber-300 flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5" /> SSR 隊長技：{selectedKit.leaderAura.nameZh}
                      </div>
                      <div className="text-[11px] text-amber-100/90 mt-0.5">{selectedKit.leaderAura.descZh}</div>
                    </div>
                  )}

                  {selectedKit.active && (
                    <div className="bg-cyan-500/10 border-l-2 border-cyan-400 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-cyan-300 flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" /> 主動技：{selectedKit.active.nameZh}
                        </span>
                        <span className="font-tech text-[10px] text-amber-300 font-bold">
                          {selectedKit.effectiveCost} SP
                          {selectedKit.stars >= 2 && selectedKit.effectiveCost < selectedKit.active.baseCost ? ' (★2減費)' : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-200 mt-0.5">{selectedKit.active.descZh}</div>
                    </div>
                  )}

                  {selectedKit.passive && (
                    <div className="bg-purple-500/10 border-l-2 border-purple-400 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-purple-300 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> 常駐被動：{selectedKit.passive.nameZh}
                        </span>
                        {selectedKit.stars >= 2 && (
                          <span className="font-tech text-[10px] text-amber-300 font-bold">★{selectedKit.stars} 強化+25%</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-200 mt-0.5">{selectedKit.passive.descZh}</div>
                    </div>
                  )}
                </div>
              )}

              {/* 信賴進度條 */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-pink-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> 信賴等級 Lv.{trust.level} / 10
                  </span>
                  <span className="text-slate-400">出戰累積解鎖 Skin 1–3</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-pink-400 to-amber-400" style={{ width: `${Math.min(100, trust.level * 10)}%` }} />
                </div>
              </div>

              {/* 造型衣櫥 */}
              <div className="flex flex-wrap gap-1.5">
                {skinOptions.map((sk) => {
                  const unlocked = sk.reqLevel === 1 || trust.unlockedSkins.includes(sk.slot) || trust.level >= sk.reqLevel;
                  const active = progress.featuredOperatorId === selectedOp.cardId && progress.featuredSkinId === sk.slot;
                  return (
                    <button
                      key={sk.slot}
                      disabled={!unlocked}
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setFeaturedOperator(selectedOp.cardId, sk.slot);
                        showToast(`✨ 已套用【${sk.label}】並設為艦橋看板！`);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${
                        active
                          ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                          : unlocked
                          ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-800 bg-slate-900 text-slate-600'
                      }`}
                    >
                      {sk.label} {!unlocked && `(Lv.${sk.reqLevel})`}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  onClick={() => toggleSquadMember(selectedOp.cardId)}
                  className={`rounded-xl py-2 text-[11px] font-black ${
                    activeIds.includes(selectedOp.cardId)
                      ? 'border border-rose-400 bg-rose-500/20 text-rose-200'
                      : 'bg-cyan-400 text-slate-950'
                  }`}
                >
                  {activeIds.includes(selectedOp.cardId) ? '移出小隊' : '+ 編入小隊'}
                </button>
                <button
                  onClick={() => setAsSquadLeader(selectedOp.cardId)}
                  className="rounded-xl border border-amber-400/70 bg-amber-400/20 py-2 text-[11px] font-black text-amber-200 flex items-center justify-center gap-1"
                >
                  <Crown className="w-3 h-3" /> 設為隊長
                </button>
                <button
                  onClick={() => {
                    setFeaturedOperator(selectedOp.cardId, trust.equippedSkin || 'DEFAULT');
                    showToast(`👑 已將【${selectedOp.nameZh}】設為大廳駐艦看板！`);
                  }}
                  className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 py-2 text-[11px] font-black text-cyan-200 flex items-center justify-center gap-1"
                >
                  設為看板
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 全體已招募幹員名冊 */}
        <div>
          <div className="text-xs font-mono text-slate-400 mb-2">已招募幹員 ({inventory.length})</div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {inventory.map((op) => {
              const inSquad = activeIds.includes(op.cardId);
              const isSelected = selectedOp?.cardId === op.cardId;
              return (
                <button
                  key={op.cardId}
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setSelectedOp(op);
                  }}
                  className={`relative rounded-2xl border p-1.5 text-left transition ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-950/50'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <img src={op.imageUrl} alt={op.nameZh} className="w-full h-28 object-cover object-top rounded-xl bg-slate-950" />
                  {inSquad && (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-emerald-500 p-0.5 text-slate-950">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                  <div className="text-[11px] font-bold text-white truncate mt-1">{op.nameZh}</div>
                  <div className="flex items-center justify-between text-[9px] font-mono">
                    <span className="text-amber-300">{op.rarity}</span>
                    <span className="text-slate-400 flex items-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {op.duplicateCount || 0}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
