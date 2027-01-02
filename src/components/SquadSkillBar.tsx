import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Shield, Sparkles, X, Zap } from 'lucide-react';
import { FACTION_META, getOperatorDisplayUrl, OP_PLACEHOLDER } from '../config/assets';
import {
  resolveOperatorKit,
  type ActiveSkillMeta,
  type ComputedSquadBuffs,
} from '../config/operatorSkills';
import { useGameStore } from '../stores/useGameStore';
import type { Operator } from '../types/game';

export interface SkillCutInState {
  operator: Operator;
  skill: ActiveSkillMeta;
  effectLog: string;
}

function hasSeenSpSkillHint(studentId: string): boolean {
  try {
    return localStorage.getItem(`noah3_sp_hint_seen_${studentId}`) === '1';
  } catch {
    return false;
  }
}

function markSpSkillHintSeen(studentId: string) {
  try {
    localStorage.setItem(`noah3_sp_hint_seen_${studentId}`, '1');
  } catch {}
}

/**
 * ⚔️ 3.0 實戰小隊技能條 ＋ 《明日方舟》式全屏半身大招 Cut-in 橫幅
 * - 超緊湊單排高度（~54px），專為手機直屏優化，絕不遮擋主舞台！
 * - SSR 顯示「👑 隊長光環＋主動＋被動」、SR 顯示常駐「🔮 被動生效中」、R 顯示快充「⚡ 主動技」！
 * - 新手首次滿 SP 時自動浮現輕量氣泡提示，引導點選發光幹員施放主動技（施放即自動收起並記錄）！
 */
export const SquadSkillBar: React.FC<{
  squad: Operator[];
  squadSp: Record<string, number>;
  skillCooldowns?: Record<string, number>;
  skillUsedThisTurn?: boolean;
  buffs: ComputedSquadBuffs;
  shields: number;
  overdriveNext: boolean;
  disabled?: boolean;
  onCastSkill: (op: Operator, skill: ActiveSkillMeta) => void;
}> = ({
  squad,
  squadSp,
  skillCooldowns = {},
  skillUsedThisTurn = false,
  buffs,
  shields,
  overdriveNext,
  disabled = false,
  onCastSkill,
}) => {
  const studentId = useGameStore((s) => s.user?.studentId || 'GUEST_DEMO');
  const [hintDismissed, setHintDismissed] = useState(() => hasSeenSpSkillHint(studentId));

  if (!squad || squad.length === 0) return null;

  const firstReadyOp =
    !disabled && !skillUsedThisTurn
      ? squad.slice(0, 5).find((op) => {
          const kit = resolveOperatorKit(op);
          const cd = skillCooldowns[op.cardId] || 0;
          return Boolean(kit.active) && cd <= 0 && (squadSp[op.cardId] || 0) >= (kit.effectiveCost || 2);
        }) || null
      : null;
  const showSpHint = Boolean(firstReadyOp) && !hintDismissed;

  const dismissSpHint = () => {
    markSpSkillHintSeen(studentId);
    setHintDismissed(true);
  };

  return (
    <div className="relative z-30 shrink-0 px-3 pt-0.5 pb-1 max-w-2xl lg:max-w-5xl w-full mx-auto">
      <div className="bg-black/70 backdrop-blur-md border border-cyan-400/25 px-2 py-1 flex items-center justify-between gap-2">
        {/* 左側：小隊即時戰術狀態（隊長光環／護盾／2x 狂飆） */}
        <div className="flex flex-col justify-center gap-0.5 shrink-0 max-w-[116px]">
          {buffs.leaderAura ? (
            <div
              className="flex items-center gap-1 font-tech text-[9px] font-black text-amber-300 truncate"
              title={buffs.leaderAura.descZh}
            >
              <Crown className="w-3 h-3 shrink-0 text-amber-400" />
              <span className="truncate">{buffs.leaderAura.nameZh}</span>
            </div>
          ) : (
            <div className="font-tech text-[9px] text-cyan-300 font-bold tracking-wider">SQUAD SKILLS</div>
          )}

          <div className="flex items-center gap-1 flex-wrap">
            {shields > 0 && (
              <span className="inline-flex items-center gap-0.5 bg-sky-500/20 border border-sky-400/60 px-1 py-0.2 font-tech text-[9px] font-black text-sky-200">
                <Shield className="w-2.5 h-2.5" /> x{shields}
              </span>
            )}
            {overdriveNext && (
              <span className="inline-flex items-center gap-0.5 bg-amber-400 text-slate-950 px-1 py-0.2 font-tech text-[9px] font-black animate-pulse">
                <Zap className="w-2.5 h-2.5" /> 2x
              </span>
            )}
            {(buffs.expMult > 1 || buffs.coinMult > 1) && (
              <span className="font-tech text-[8px] text-emerald-300/90 font-bold">
                {buffs.expMult > 1 ? `E+${Math.round((buffs.expMult - 1) * 100)}%` : ''}
                {buffs.expMult > 1 && buffs.coinMult > 1 ? ' ' : ''}
                {buffs.coinMult > 1 ? `C+${Math.round((buffs.coinMult - 1) * 100)}%` : ''}
              </span>
            )}
          </div>
        </div>

        {/* 右側：5 人幹員技能格（橫向不換行，滿 SP 發光跳動即按即放！） */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {squad.slice(0, 5).map((op, idx) => {
            const kit = resolveOperatorKit(op);
            const sp = squadSp[op.cardId] || 0;
            const cd = skillCooldowns[op.cardId] || 0;
            const hasActive = Boolean(kit.active);
            const cost = kit.effectiveCost || 2;
            const spFull = hasActive && sp >= cost;
            const ready = spFull && cd <= 0 && !skillUsedThisTurn && !disabled;
            const isLeader = idx === 0 && Boolean(kit.leaderAura);

            const rarityRing =
              op.rarity === 'SSR'
                ? 'border-amber-400'
                : op.rarity === 'SR'
                ? 'border-purple-400/80'
                : 'border-cyan-400/55';

            return (
              <button
                key={op.cardId}
                type="button"
                disabled={!ready}
                onClick={() => {
                  if (ready && kit.active) {
                    dismissSpHint();
                    onCastSkill(op, kit.active);
                  }
                }}
                title={
                  kit.active
                    ? cd > 0
                      ? `${op.nameZh}｜技能冷卻中（尚餘 ${cd} 回合）`
                      : skillUsedThisTurn
                      ? `${op.nameZh}｜本題已施放過主動技，下一題可再用`
                      : `${op.nameZh}｜主動：${kit.active.nameZh} (${sp}/${cost} SP) — ${kit.active.descZh}`
                    : kit.passive
                    ? `${op.nameZh}｜常駐被動：${kit.passive.nameZh} — ${kit.passive.descZh}`
                    : op.nameZh
                }
                className={`relative w-10 h-10 sm:w-11 sm:h-11 shrink-0 border overflow-hidden transition bg-slate-950 ${
                  ready
                    ? 'border-amber-300 ring-2 ring-amber-400/70 shadow-[0_0_16px_rgba(251,191,36,0.65)] scale-[1.04] cursor-pointer active:scale-95'
                    : cd > 0
                    ? 'border-slate-700 opacity-55 grayscale-[45%] cursor-not-allowed'
                    : `${rarityRing} ${hasActive ? 'opacity-80' : 'opacity-90 cursor-default'}`
                }`}
              >
                <img
                  src={getOperatorDisplayUrl(op, op.equippedSkin || 'DEFAULT')}
                  onError={(e) => {
                    e.currentTarget.src = OP_PLACEHOLDER;
                  }}
                  alt={op.nameZh}
                  className="w-full h-full object-cover object-top"
                />

                {/* 隊長皇冠標記 */}
                {isLeader && (
                  <span className="absolute top-0 left-0 bg-amber-400 px-0.5 py-0.2 text-slate-950">
                    <Crown className="w-2.5 h-2.5" />
                  </span>
                )}

                {/* 稀有度微標 */}
                <span
                  className={`absolute top-0 right-0 px-1 font-tech text-[7px] font-black leading-tight ${
                    op.rarity === 'SSR'
                      ? 'bg-amber-400 text-slate-950'
                      : op.rarity === 'SR'
                      ? 'bg-purple-500 text-white'
                      : 'bg-slate-800/90 text-cyan-200'
                  }`}
                >
                  {op.rarity}
                </span>

                {/* 底部狀態條：冷卻 CD ／ 本題已放 ／ 主動技 SP 條 ／ SR 常駐被動標記 */}
                {hasActive ? (
                  cd > 0 ? (
                    <div className="absolute inset-x-0 bottom-0 px-0.5 py-0.5 text-center font-tech text-[8px] font-black leading-none bg-slate-900/95 text-slate-300 border-t border-slate-600/60">
                      CD {cd}
                    </div>
                  ) : spFull && skillUsedThisTurn ? (
                    <div className="absolute inset-x-0 bottom-0 px-0.5 py-0.5 text-center font-tech text-[7px] font-black leading-none bg-slate-900/95 text-amber-200/80">
                      本題已放
                    </div>
                  ) : (
                    <div
                      className={`absolute inset-x-0 bottom-0 px-0.5 py-0.5 text-center font-tech text-[8px] font-black leading-none ${
                        ready
                          ? 'bg-amber-400 text-slate-950 animate-pulse'
                          : 'bg-black/85 text-cyan-200'
                      }`}
                    >
                      {ready ? '⚡發動' : `SP ${Math.min(sp, cost)}/${cost}`}
                    </div>
                  )
                ) : (
                  <div className="absolute inset-x-0 bottom-0 px-0.5 py-0.5 text-center font-tech text-[7px] font-black leading-none bg-purple-950/90 text-purple-200 flex items-center justify-center gap-0.5">
                    <Sparkles className="w-2 h-2 shrink-0" /> 被動
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 💡 新手首次 SP 充能滿額教學提示條（懸浮覆蓋層，絕不撐開畫面高度或把下方選項推走！） */}
      <AnimatePresence>
        {showSpHint && firstReadyOp && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute left-3 right-3 top-full mt-1 z-40 bg-[#1a1306]/95 backdrop-blur-md border border-amber-400/85 px-2.5 py-1.5 flex items-center justify-between gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-100 leading-snug">
              <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0 animate-bounce" />
              <span>
                SP 已滿！點上方發光嘅 <strong className="text-amber-300">「⚡發動」</strong> 幹員頭像即時放技能（零扣分助破關）！
              </span>
            </div>
            <button
              type="button"
              onClick={dismissSpHint}
              className="text-amber-200/80 hover:text-white p-0.5 shrink-0"
              aria-label="關閉技能提示"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/**
 * 🎬 《明日方舟》式全屏半身幹員大招 Cut-in 特寫（0.85 秒超燃閃現，絕不卡操作！）
 */
export const OperatorSkillCutIn: React.FC<{
  cutIn: SkillCutInState | null;
}> = ({ cutIn }) => {
  return (
    <AnimatePresence>
      {cutIn && (
        <motion.div
          key={`${cutIn.operator.cardId}_${cutIn.skill.nameZh}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="pointer-events-none fixed inset-0 z-[88] flex items-center justify-center overflow-hidden"
        >
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" />

          <motion.div
            initial={{ x: '-100%', skewX: -8 }}
            animate={{ x: '0%', skewX: -8 }}
            exit={{ x: '100%', skewX: -8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-2xl bg-gradient-to-r from-[#040d1c]/95 via-[#0b2340]/95 to-[#1a1306]/95 border-y-2 border-amber-400 py-3 px-5 flex items-center justify-between gap-4 shadow-[0_0_50px_rgba(0,229,255,0.45)]"
          >
            <div className="skew-x-[8deg] min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 font-tech text-[10px] tracking-[0.22em] text-amber-300 font-black">
                <span>
                  {FACTION_META[cutIn.operator.factionKey]?.icon} {cutIn.operator.rarity} // {cutIn.operator.nameZh}
                </span>
              </div>
              <div className="font-display text-xl sm:text-2xl font-black text-white tracking-wider flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-400 shrink-0" />
                {cutIn.skill.nameZh}
              </div>
              <div className="text-xs font-bold text-cyan-200 leading-snug">{cutIn.effectLog}</div>
            </div>

            <img
              src={cutIn.operator.skillImageUrl || cutIn.operator.imageUrl}
              onError={(e) => {
                e.currentTarget.src = OP_PLACEHOLDER;
              }}
              alt={cutIn.operator.nameZh}
              className="skew-x-[8deg] h-28 sm:h-36 w-auto object-contain drop-shadow-[0_0_24px_rgba(251,191,36,0.75)] shrink-0"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
