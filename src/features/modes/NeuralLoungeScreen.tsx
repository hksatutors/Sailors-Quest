import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUp,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Heart,
  HelpCircle,
  Play,
  RotateCcw,
  Shield,
  Snowflake,
  Volume2,
  Zap,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { AmbientLightMotes, MissionCutInBanner } from '../../components/AmbientHudFx';
import {
  CombatJuiceOverlay,
  ThreatIntegrityBar,
  type HitBurstEvent,
} from '../../components/CombatJuiceFx';
import { CrystalTumblerSvg } from '../../components/GameProps';
import { RollingNumber } from '../../components/RollingNumber';
import { ModeTutorialOverlay } from '../../components/ModeTutorialOverlay';
import {
  OperatorSkillCutIn,
  SquadSkillBar,
  type SkillCutInState,
} from '../../components/SquadSkillBar';
import { BossFinisherOverlay } from '../../components/TactileGestures';
import { getEnemyByMode } from '../../config/assets';
import { getFullModePack } from '../../config/episodesData';
import {
  computeSquadBuffs,
  getActiveBattleSquad,
  getSkillCooldownTurns,
  resolveOperatorKit,
  tickSkillCooldowns,
  type ActiveSkillMeta,
} from '../../config/operatorSkills';
import { useGameStore } from '../../stores/useGameStore';
import type { LoungeCustomerOrder, LoungeEpisode } from '../../types/episodes';
import type { Operator } from '../../types/game';
import { haptics } from '../../utils/haptics';
import { useViewportLayout } from '../../utils/useViewportLayout';

/**
 * 方向 F（商業手遊美術強化版）：深夜霓虹神經調配吧檯
 * - 01 BASE：手繪商業級發光飲劑原畫卡（elixir_cyan / elixir_amber / elixir_berry）
 * - 02 EFFECT：科幻神經能量注入核心（LED 能量條）
 * - 03 SPEC：工業冷熱／急件撥動模組（冰塊／熱氣／無糖）
 * - 每次點選即時觸發發光注液流（Pour Stream）灌入水晶杯；SP 保留中文輔助，JS/HS 全英語沉浸無劇透！
 */
export const NeuralLoungeScreen: React.FC = () => {
  const {
    user,
    levelGroup,
    inventory,
    squadPresets,
    activeLaunch,
    activeRun,
    setView,
    launchMission,
    completeRunCombatNode,
    recordMissionCompletion,
    recordEnemyKill,
    updateCoinsAndExp,
    applyServerUserSnapshot,
    refreshAllData,
  } = useGameStore();

  const effectiveLevel = activeLaunch?.sector?.levelGroup || levelGroup || 'JS';
  const isSP = effectiveLevel === 'SP';
  const { isLandscapeWide, isCompactHeight, isVeryShort } = useViewportLayout();
  const outcomeRef = useRef<HTMLDivElement | null>(null);
  const isBoss = Boolean(activeLaunch?.isBossNode);
  const isRoguelite = Boolean(activeLaunch?.fromRogueliteRun && activeRun);
  const chainCount = activeLaunch?.chainCount || 0;
  const moodExpMult = user?.mood === '好有鬥志' ? 1.2 : 1.0;

  const squad = useMemo(() => getActiveBattleSquad(inventory, squadPresets), [inventory, squadPresets]);
  const squadBuffs = useMemo(() => computeSquadBuffs(squad, 'listening'), [squad]);
  const expMult = Number(((activeLaunch?.expBonusMult || 1.0) * (1 + Math.min(3, chainCount) * 0.25) * moodExpMult * squadBuffs.expMult).toFixed(2));
  const coinMult = Number(((activeLaunch?.coinBonusMult || 1.0) * squadBuffs.coinMult).toFixed(2));

  const pack = useMemo(() => getFullModePack(effectiveLevel), [effectiveLevel]);
  const [episode, setEpisode] = useState<LoungeEpisode>(pack.lounge);
  const [loadingEpisode, setLoadingEpisode] = useState<boolean>(Boolean(user && !user.isGuest));
  const orders: LoungeCustomerOrder[] = isBoss ? episode.bossVipOrders : episode.customers;
  const bossEnemy = useMemo(() => getEnemyByMode('listening', 'boss', 0), []);
  const attemptResultsRef = useRef<Array<{ qId: string; isCorrect: boolean }>>([]);
  const outcomeOpenedAtRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    setEpisode(pack.lounge);
    if (!user || user.isGuest) {
      setLoadingEpisode(false);
      return;
    }
    setLoadingEpisode(true);
    apiClient
      .fetchLoungeEpisode(user.studentId, activeLaunch?.moduleFilter || '', false, effectiveLevel)
      .then((res) => {
        if (!cancelled) setEpisode(res.episode);
      })
      .finally(() => {
        if (!cancelled) setLoadingEpisode(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.studentId, user?.isGuest, activeLaunch?.moduleFilter, effectiveLevel, pack.lounge, chainCount]);

  const [phase, setPhase] = useState<'bar' | 'finisher' | 'summary'>('bar');
  // 取消阻斷式教學彈窗，改用關卡內 iOS 點擊播音提示＋推杯手勢指引（頂部 ? 掣隨時可開手冊）
  const [showTutorial, setShowTutorial] = useState(false);
  const [idx, setIdx] = useState(0);
  const [hp, setHp] = useState((isRoguelite && activeRun ? activeRun.hullHp : isSP ? 4 : 3) + squadBuffs.bonusHp);
  const [shields, setShields] = useState(
    (activeLaunch?.startWithShield ? 1 : 0) + (isRoguelite && activeRun ? activeRun.shields : 0) + squadBuffs.startShields
  );
  const [squadSp, setSquadSp] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    const baseSp = (activeLaunch?.startWithExtraSp || 0) + squadBuffs.startSp;
    squad.forEach((op) => {
      init[op.cardId] = baseSp;
    });
    return init;
  });
  const [skillCooldowns, setSkillCooldowns] = useState<Record<string, number>>({});
  const [skillUsedThisTurn, setSkillUsedThisTurn] = useState(false);
  const [overdriveNext, setOverdriveNext] = useState(false);
  const [freeSubThisOrder, setFreeSubThisOrder] = useState(false);
  const [skillIntel, setSkillIntel] = useState<string | null>(null);
  const [cutIn, setCutIn] = useState<SkillCutInState | null>(null);
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [earnedExp, setEarnedExp] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);
  const [hitBurst, setHitBurst] = useState<HitBurstEvent | null>(null);
  const [perfectCount, setPerfectCount] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioSource, setAudioSource] = useState<'r2' | 'tts' | 'tap' | null>(null);
  const [hasUserTappedAudio, setHasUserTappedAudio] = useState(false);
  const [showSubtitle, setShowSubtitle] = useState(isSP);

  const [shelfTab, setShelfTab] = useState<'BASE' | 'EFFECT' | 'MODIFIER'>('BASE');
  const [pickedBase, setPickedBase] = useState<string>('');
  const [pickedEffect, setPickedEffect] = useState<string>('');
  const [pickedModifier, setPickedModifier] = useState<string>('');
  const [pourStreamColor, setPourStreamColor] = useState<string | null>(null);

  const [slideY, setSlideY] = useState(0);
  const slideStartY = useRef<number | null>(null);

  const [outcome, setOutcome] = useState<{ ok: boolean; reply: string; story: string; clue: string } | null>(null);
  const [unlockedStories, setUnlockedStories] = useState<string[]>([]);

  const currentOrder = orders[idx] || null;
  const bases = episode.ingredients.filter((i) => i.slot === 'BASE');
  const effects = episode.ingredients.filter((i) => i.slot === 'EFFECT');
  const modifiers = episode.ingredients.filter((i) => i.slot === 'MODIFIER');

  const selectedBaseObj = bases.find((b) => b.id === pickedBase);
  const selectedEffectObj = effects.find((e) => e.id === pickedEffect);
  const selectedModObj = modifiers.find((m) => m.id === pickedModifier);
  const isCupReady = Boolean(pickedBase && pickedEffect && pickedModifier);

  const activeShelfItems = shelfTab === 'BASE' ? bases : shelfTab === 'EFFECT' ? effects : modifiers;

  const playOrderVoice = (rate = 1.0, fromUserTap = false) => {
    if (!currentOrder) return;
    if (fromUserTap) setHasUserTappedAudio(true);
    setAudioPlaying(true);
    audioEngine.playListeningTrack(
      currentOrder.audioUrl,
      currentOrder.dialogue,
      rate,
      Boolean(user?.isGuest),
      () => setAudioPlaying(false),
      (src) => setAudioSource(src)
    );
  };

  useEffect(() => {
    if (!loadingEpisode && phase === 'bar' && currentOrder && !showTutorial) {
      const t = setTimeout(() => playOrderVoice(1.0, false), 420);
      return () => {
        clearTimeout(t);
        audioEngine.stopVoice();
      };
    }
  }, [idx, phase, showTutorial, loadingEpisode, currentOrder?.id]);

  const selectIngredient = (slot: 'BASE' | 'EFFECT' | 'MODIFIER', id: string, colorHex: string) => {
    haptics.tap();
    if (id === 'iced_bay5') audioEngine.playSfx('ice_clink');
    else audioEngine.playSfx('pour_liquid');
    setPourStreamColor(colorHex);
    setTimeout(() => setPourStreamColor(null), 420);

    if (slot === 'BASE') {
      setPickedBase(id);
      if (!pickedEffect) setShelfTab('EFFECT');
    } else if (slot === 'EFFECT') {
      setPickedEffect(id);
      if (!pickedModifier) setShelfTab('MODIFIER');
    } else {
      setPickedModifier(id);
    }
  };

  const serveDrink = () => {
    if (!currentOrder || !isCupReady || outcome) return;
    audioEngine.stopVoice();
    audioEngine.playSfx('drink_slide');
    const ok =
      pickedBase === currentOrder.requiredBase &&
      pickedEffect === currentOrder.requiredEffect &&
      pickedModifier === currentOrder.requiredModifier;
    attemptResultsRef.current.push({ qId: currentOrder.id, isCorrect: ok });

    if (ok) {
      haptics.critical();
      audioEngine.playSfx('hit_critical');
      audioEngine.playSfx('clear');
      const nextCombo = combo + 1;
      const nextHits = correctHits + 1;
      const odCoin = overdriveNext ? 2 : 1;
      const odExp = overdriveNext ? 1.5 : 1;
      const subFree = isSP || squadBuffs.freeSubtitle || freeSubThisOrder;
      const tip = Math.round((showSubtitle && !subFree ? 30 : 44) * coinMult * odCoin);
      const expGain = Math.round((115 + nextCombo * 22) * expMult * odExp);
      setCombo(nextCombo);
      setCorrectHits(nextHits);
      setOverdriveNext(false);
      setEarnedCoins((c) => c + tip);
      setEarnedExp((e) => e + expGain);
      setPerfectCount((n) => n + 1);

      const bonusSp =
        ((squadBuffs.comboSpOn2 && nextCombo % 2 === 0) ? 1 : 0) +
        ((squadBuffs.extraSpEvery2Hits && nextHits % 2 === 0) ? 1 : 0);
      setSquadSp((prev) => {
        const next: Record<string, number> = { ...prev };
        squad.forEach((op) => {
          const kit = resolveOperatorKit(op);
          if (kit.active && (skillCooldowns[op.cardId] || 0) <= 0) {
            next[op.cardId] = Math.min(kit.effectiveCost, (next[op.cardId] || 0) + 1 + bonusSp);
          }
        });
        return next;
      });
      setHitBurst({
        id: Date.now(),
        headline: overdriveNext ? 'OVERDRIVE POUR!!' : isBoss ? 'VIP SATISFIED!!' : 'PERFECT POUR!!',
        damageText: isBoss ? `-${420 + nextCombo * 90} SHIELD` : undefined,
        expGain,
        coinGain: tip,
        combo: nextCombo,
        tone: 'amber',
      });
      setTimeout(() => setHitBurst(null), 600);
      setUnlockedStories((prev) => [...prev, currentOrder.happyStoryZh]);
      outcomeOpenedAtRef.current = Date.now();
      setOutcome({
        ok: true,
        reply: currentOrder.happyReplyEn,
        story: currentOrder.happyStoryZh,
        clue: currentOrder.clueExplainZh,
      });
    } else if (shields > 0) {
      haptics.stamp();
      audioEngine.playSfx('shield_block');
      setShields((s) => Math.max(0, s - 1));
      if (squadBuffs.shieldRefundCoins > 0) {
        setEarnedCoins((c) => c + squadBuffs.shieldRefundCoins);
      }
      outcomeOpenedAtRef.current = Date.now();
      setOutcome({
        ok: false,
        reply: `🛡️ 容錯護盾已擋下失誤（免扣血・連擊保留）！${currentOrder.failReplyEn}`,
        story: currentOrder.clueHighlightEn,
        clue: currentOrder.clueExplainZh,
      });
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      setCombo(0);
      setHp((h) => Math.max(1, h - 1));
      outcomeOpenedAtRef.current = Date.now();
      setOutcome({
        ok: false,
        reply: currentOrder.failReplyEn,
        story: currentOrder.clueHighlightEn,
        clue: currentOrder.clueExplainZh,
      });
    }
  };

  const nextCustomer = () => {
    haptics.tap();
    audioEngine.playSfx('next');
    setPickedBase('');
    setPickedEffect('');
    setPickedModifier('');
    setShelfTab('BASE');
    setSlideY(0);
    setOutcome(null);
    setFreeSubThisOrder(false);
    setSkillIntel(null);
    setSkillCooldowns((prev) => tickSkillCooldowns(prev));
    setSkillUsedThisTurn(false);

    if (idx + 1 < orders.length) {
      setIdx((i) => i + 1);
    } else if (isBoss) {
      setPhase('finisher');
    } else {
      finishNight(0);
    }
  };

  // ⚡ 施放幹員主動技（具冷卻 CD ＋ 每位客人限 1 招，防無腦連放！）
  const handleCastOperatorSkill = (op: Operator, skill: ActiveSkillMeta) => {
    if (!currentOrder || outcome || skillUsedThisTurn) return;
    if ((skillCooldowns[op.cardId] || 0) > 0) return;
    const kit = resolveOperatorKit(op);
    const cost = kit.effectiveCost || 2;
    if ((squadSp[op.cardId] || 0) < cost) return;

    const cdTurns = getSkillCooldownTurns(skill);
    haptics.critical();
    audioEngine.playSfx('skill_cast');
    setSquadSp((prev) => ({ ...prev, [op.cardId]: Math.max(0, (prev[op.cardId] || 0) - cost) }));
    setSkillCooldowns((prev) => ({ ...prev, [op.cardId]: cdTurns }));
    setSkillUsedThisTurn(true);

    let effectLog = skill.descZh;
    if (skill.kind === 'SNIPE_SOLVE') {
      setPickedBase(currentOrder.requiredBase);
      setPickedEffect(currentOrder.requiredEffect);
      setShelfTab('MODIFIER');
      audioEngine.playSfx('pour_liquid');
      effectLog = '已自動注入正確基底＋功效核心，只差最後一層冰熱規格！';
      setSkillIntel(`🎯 ${op.nameZh}【${skill.nameZh}】：已精準注入前兩層配方，確認 03 SPEC 即刻推杯！`);
    } else if (skill.kind === 'PRUNE_WRONG') {
      setPickedBase(currentOrder.requiredBase);
      setShelfTab('EFFECT');
      audioEngine.playSfx('pour_liquid');
      effectLog = '已自動鎖定並倒入正確 01 BASE 基底液！';
      setSkillIntel(`🧪 ${op.nameZh}【${skill.nameZh}】：01 BASE 已自動注入正確基底！`);
    } else if (skill.kind === 'DEEP_INTEL') {
      setFreeSubThisOrder(true);
      setShowSubtitle(true);
      effectLog = `關鍵線索：「${currentOrder.clueHighlightEn}」（免費開字幕）`;
      setSkillIntel(`🔍 ${op.nameZh}【${skill.nameZh}】：關鍵原句 — "${currentOrder.clueHighlightEn}"`);
    } else if (skill.kind === 'AUDIO_LOCK') {
      setFreeSubThisOrder(true);
      setShowSubtitle(true);
      playOrderVoice(0.8, true);
      effectLog = '已切換 0.80x 清晰慢速重播＋免費開啟字幕！';
      setSkillIntel(`🎧 ${op.nameZh}【${skill.nameZh}】：慢速清晰回放中 — "${currentOrder.clueHighlightEn}"`);
    } else if (skill.kind === 'AEGIS_SHIELD') {
      setShields((s) => Math.min(3, s + 1));
      setHp((h) => Math.min(6, h + 1));
      effectLog = '展開 +1 容錯護盾並回復 +1 耐久！';
    } else if (skill.kind === 'COMBO_OVERDRIVE') {
      setOverdriveNext(true);
      effectLog = '下一杯完美上桌啟動 2.0x 小費 ＋ 1.5x EXP 狂飆！';
    }

    setCutIn({ operator: op, skill, effectLog });
    setTimeout(() => setCutIn(null), 850);
  };

  const finishNight = (extraBonus = 0) => {
    const bossBounty = isBoss ? squadBuffs.bossKillCoins : 0;
    const finalCoins = earnedCoins + extraBonus + bossBounty + Math.round((isBoss ? 90 : 45) * coinMult);
    const completionBonusExp = Math.round((isBoss ? 250 : 130) * expMult);
    const finalExp = earnedExp + completionBonusExp;
    const acc = Math.round((perfectCount / Math.max(1, orders.length)) * 100);

    if (isRoguelite && activeLaunch?.nodeId) {
      updateCoinsAndExp(0, finalExp);
      completeRunCombatNode(activeLaunch.nodeId, {
        earnedCoins: finalCoins,
        remainingHp: hp,
        isBoss,
        isElite: Boolean(activeLaunch?.isEliteNode),
      });
    } else {
      updateCoinsAndExp(finalCoins, finalExp);
    }
    recordEnemyKill(bossEnemy.id);
    recordMissionCompletion({
      sectorId: activeLaunch?.sector?.sectorId,
      nodeId: activeLaunch?.nodeId,
      accuracy: acc,
      isBoss,
    });
    if (user && !user.isGuest && attemptResultsRef.current.length > 0) {
      apiClient
        .submitMissionResults({
          studentId: user.studentId,
          results: attemptResultsRef.current,
          missionType: 'listening',
          resonance: {
            expMult,
            coinMult: activeLaunch?.coinBonusMult || 1,
            isDailyShift: Boolean(activeLaunch?.isDailyShift),
          },
          isGuest: false,
        })
        .then((res) => {
          if (res?.updatedUser) applyServerUserSnapshot(res.updatedUser);
          void refreshAllData();
        })
        .catch(() => {
          void refreshAllData();
        });
    } else if (user && !user.isGuest) {
      void refreshAllData();
    }
    setEarnedCoins(finalCoins);
    setEarnedExp(finalExp);
    audioEngine.playSfx('clear');
    setPhase('summary');
  };

  const triggerChainNext = () => {
    audioEngine.stopVoice();
    audioEngine.playSfx('boss_alarm');
    attemptResultsRef.current = [];
    setPhase('bar');
    setIdx(0);
    setCombo(0);
    setCorrectHits(0);
    setHp((isSP ? 4 : 3) + squadBuffs.bonusHp);
    setShields((activeLaunch?.startWithShield ? 1 : 0) + squadBuffs.startShields);
    const resetSp: Record<string, number> = {};
    squad.forEach((op) => {
      resetSp[op.cardId] = squadBuffs.startSp;
    });
    setSquadSp(resetSp);
    setSkillCooldowns({});
    setSkillUsedThisTurn(false);
    setOverdriveNext(false);
    setFreeSubThisOrder(false);
    setSkillIntel(null);
    setAudioSource(null);
    setEarnedCoins(0);
    setEarnedExp(0);
    setPerfectCount(0);
    setUnlockedStories([]);
    setPickedBase('');
    setPickedEffect('');
    setPickedModifier('');
    setShelfTab('BASE');
    setOutcome(null);
    launchMission({
      ...(activeLaunch || { mode: 'listening' }),
      mode: 'listening',
      chainCount: chainCount + 1,
    });
  };

  const renderHardwareIcon = (id: string, colorHex: string) => {
    const style = { color: colorHex };
    if (id === 'alert_focus') return <Zap className="w-5 h-5" style={style} />;
    if (id === 'calm_warm') return <Flame className="w-5 h-5" style={style} />;
    if (id === 'shield_boost') return <Shield className="w-5 h-5" style={style} />;
    if (id === 'iced_bay5') return <Snowflake className="w-5 h-5" style={style} />;
    if (id === 'hot_deck2') return <Flame className="w-5 h-5" style={style} />;
    return <Crosshair className="w-5 h-5" style={style} />;
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#0d080c] overflow-hidden">
      <img
        src="./scenes/neural_lounge.jpg"
        alt="Neural Lounge"
        className={`fixed inset-0 h-full w-full object-cover pointer-events-none ${
          isBoss ? 'opacity-65 hue-rotate-[280deg] saturate-125' : 'opacity-85'
        }`}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-black/55 via-transparent to-[#090508]/95 pointer-events-none" />
      <AmbientLightMotes tone={isBoss ? 'crimson' : 'amber'} />
      <CombatJuiceOverlay burst={hitBurst} />
      <OperatorSkillCutIn cutIn={cutIn} />
      <MissionCutInBanner
        code={isBoss ? `聆聽領主 BOSS · LISTENING // ${effectiveLevel}` : `聆聽吧檯 LISTENING // ${effectiveLevel}`}
        title={isBoss ? '午夜 VIP 領主（聆聽）' : 'RECOVERY BAR SHIFT'}
        danger={isBoss}
      />
      <ModeTutorialOverlay
        mode="lounge"
        levelGroup={effectiveLevel}
        open={showTutorial}
        onClose={() => setShowTutorial(false)}
      />

      {phase === 'finisher' && (
        <BossFinisherOverlay
          bossName="PHANTOM VIP"
          bossImg={bossEnemy.imageUrl}
          onComplete={(bonus) => finishNight(bonus)}
        />
      )}

      {/* 極簡吧檯頂條 */}
      <header className={`relative z-30 shrink-0 px-4 ${isCompactHeight ? 'pt-2 pb-1' : 'pt-3 pb-2'} safe-top flex items-center justify-between`}>
        <button
          onClick={() => {
            audioEngine.stopVoice();
            setView(isRoguelite ? 'starmap' : 'lobby');
          }}
          className="inline-flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-amber-400/25 px-3 py-1.5 text-xs font-bold text-amber-100 hover:border-amber-400"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> LEAVE
        </button>

        <div className="bg-black/65 backdrop-blur-md border border-amber-400/25 px-3 py-1.5 font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
          {isBoss ? `PHANTOM VIP // ORDER ${idx + 1}/3` : `LOUNGE // GUEST ${idx + 1}/${orders.length}`}
        </div>

        <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md border border-amber-400/25 px-3 py-1.5 font-tech text-xs">
          <span className="flex items-center gap-1 text-rose-400 font-bold">
            <Heart className="w-3.5 h-3.5 fill-rose-400" /> {hp}
          </span>
          <span className="text-amber-300 font-black">
            <RollingNumber value={earnedCoins} prefix="+" />
          </span>
          <button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="text-amber-200 hover:text-white pl-1 border-l border-white/15"
            aria-label="Tutorial"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* === 遠端題庫同步過場（防閃題＋防雙重疊音！） === */}
      {loadingEpisode && (
        <main className="relative z-20 flex-1 flex items-center justify-center px-6">
          <div className="clip-chamfer brushed-steel border-t-4 border-amber-400 px-6 py-8 max-w-sm w-full text-center space-y-3">
            <Volume2 className="w-8 h-8 text-amber-400 mx-auto animate-pulse" />
            <div className="font-tech text-[10px] tracking-[0.26em] text-amber-300 font-black">
              SYNCING LOUNGE AUDIO...
            </div>
            <div className="text-xs text-slate-300">正在同步本班聆聽語音與客人點單，請稍候...</div>
          </div>
        </main>
      )}

      {/* === 深夜吧檯實景雙層舞台 === */}
      {!loadingEpisode && phase === 'bar' && currentOrder && (
        <>
        <ThreatIntegrityBar
          subjectTag={isBoss ? '聆聽領主 · LISTENING' : '聆聽調配 · LISTENING'}
          label={isBoss ? '午夜神秘 VIP（三杯試煉壓力條）' : `吧檯營業進度 // 客人 ${idx + 1}/${orders.length}`}
          hpPercent={((orders.length - idx - (outcome ? 0.5 : 0)) / Math.max(1, orders.length)) * 100}
          danger={isBoss}
          combo={combo}
        />
        <SquadSkillBar
          squad={squad}
          squadSp={squadSp}
          skillCooldowns={skillCooldowns}
          skillUsedThisTurn={skillUsedThisTurn}
          buffs={squadBuffs}
          shields={shields}
          overdriveNext={overdriveNext}
          disabled={Boolean(outcome)}
          onCastSkill={handleCastOperatorSkill}
        />
        {skillIntel && (
          <div className="relative z-20 shrink-0 px-3 max-w-2xl lg:max-w-5xl w-full mx-auto">
            <div className="bg-amber-400/15 border border-amber-400/60 px-3 py-1.5 text-[11px] font-bold text-amber-100">
              {skillIntel}
            </div>
          </div>
        )}
        <main
          className={
            isLandscapeWide
              ? 'relative z-20 flex-1 min-h-0 max-w-5xl w-full mx-auto px-4 pb-3 safe-bottom grid grid-cols-12 gap-4 items-stretch overflow-hidden'
              : 'relative z-20 flex-1 min-h-0 flex flex-col max-w-2xl w-full mx-auto overflow-y-auto overscroll-contain'
          }
        >
          {/* 上半屏／左欄：客人大半身立繪 ＋ 劇院語音對話條 */}
          <div
            className={`relative flex flex-col justify-end overflow-hidden ${
              isLandscapeWide
                ? 'col-span-5 h-full min-h-0 px-2 border border-amber-400/20 bg-black/25'
                : outcome || isVeryShort
                ? 'shrink-0 min-h-[120px] pt-14 px-3'
                : isCompactHeight || showSubtitle
                ? 'shrink-0 min-h-[150px] pt-16 px-3'
                : 'flex-1 min-h-[175px] px-3'
            }`}
          >
            <motion.div
              key={currentOrder.id}
              initial={{ opacity: 0, y: 18, scale: 1 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: outcome?.ok ? 1.06 : outcome?.ok === false ? 0.97 : 1,
              }}
              transition={{ duration: 0.35 }}
              className="pointer-events-none absolute inset-x-0 top-1 bottom-14 flex items-end justify-center"
            >
              <img
                src={currentOrder.portraitUrl}
                alt={currentOrder.customerNameZh}
                className={`h-full max-h-[295px] object-contain object-bottom transition-all duration-300 ${
                  outcome?.ok
                    ? 'drop-shadow-[0_0_36px_rgba(251,191,36,0.75)] brightness-105'
                    : outcome?.ok === false
                    ? 'drop-shadow-[0_0_28px_rgba(244,63,94,0.7)]'
                    : isBoss
                    ? 'drop-shadow-[0_0_32px_rgba(192,132,252,0.55)]'
                    : 'drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]'
                }`}
              />
            </motion.div>

            <div className="relative z-20 bg-[#120b10]/90 backdrop-blur-xl border-t-2 border-amber-400/70 px-4 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="bg-amber-400 px-2 py-0.5 font-display text-[10px] font-black text-slate-950 tracking-wider shrink-0">
                    {isSP ? currentOrder.customerNameZh : currentOrder.customerNameEn}
                  </span>
                  <span className="font-tech text-[9px] tracking-[0.16em] text-amber-200/80 truncate">
                    {currentOrder.orderTag}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {audioSource === 'r2' && (
                    <span className="border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-0.5 font-tech text-[8px] font-black text-emerald-300">
                      HD
                    </span>
                  )}
                  {audioSource === 'tts' && (
                    <span className="border border-slate-500/50 bg-slate-800/70 px-1.5 py-0.5 font-tech text-[8px] font-bold text-slate-300">
                      TTS
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => playOrderVoice(1.0, true)}
                    className={`border px-2.5 py-1 text-[10px] font-tech font-black flex items-center gap-1 transition ${
                      !hasUserTappedAudio && !audioPlaying
                        ? 'bg-amber-400 border-amber-300 text-slate-950 animate-pulse'
                        : 'bg-amber-400/20 border-amber-400/70 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                    }`}
                  >
                    <Play className="w-3 h-3" /> {audioPlaying ? 'PLAYING' : !hasUserTappedAudio ? '點此聽點單' : '1.0x'}
                  </button>
                  <button
                    type="button"
                    onClick={() => playOrderVoice(0.82, true)}
                    className="border border-white/20 bg-black/50 px-2 py-1 text-[10px] font-tech font-bold text-slate-200 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> 0.82x
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSubtitle((v) => !v)}
                    className="border border-white/20 bg-black/50 p-1 text-slate-200"
                    title="切換字幕"
                  >
                    {showSubtitle ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {showSubtitle ? (
                <div className="space-y-1 max-h-20 overflow-y-auto pr-1">
                  {currentOrder.dialogue.map((line, li) => (
                    <div key={li} className={`${isSP ? 'text-xs' : 'text-[11px]'} leading-relaxed text-amber-50/95`}>
                      <span className="font-tech text-[9px] text-amber-400 mr-1.5">[{line.role.toUpperCase()}]</span>
                      {line.text_en}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="font-tech text-[10px] text-amber-200/70 tracking-wider flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  LISTEN TO ORDER — TAP EYE ICON IF YOU NEED SCRIPT
                </div>
              )}
            </div>
          </div>

          {/* 下半屏／右欄：核桃木實體吧檯 ＋ 手繪發光瓶 ＋ 液體注流特效 */}
          <div
            className={
              isLandscapeWide
                ? 'col-span-7 min-h-0 overflow-y-auto overscroll-contain walnut-counter border border-amber-400/25 px-4 py-3 flex flex-col justify-center space-y-2.5'
                : 'shrink-0 walnut-counter px-3.5 pt-2.5 pb-5 safe-bottom space-y-2.5'
            }
          >
            {!outcome ? (
              <>
                <div className="flex items-center gap-3">
                  {/* 左側：水晶調酒杯 ＋ 實時注液光束 */}
                  <div
                    onPointerDown={(e) => {
                      if (!isCupReady) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      slideStartY.current = e.clientY;
                    }}
                    onPointerMove={(e) => {
                      if (!isCupReady || slideStartY.current === null) return;
                      const dy = Math.min(0, Math.max(-72, e.clientY - slideStartY.current));
                      setSlideY(dy);
                      if (dy <= -52) {
                        slideStartY.current = null;
                        setSlideY(0);
                        serveDrink();
                      }
                    }}
                    onPointerUp={() => {
                      slideStartY.current = null;
                      setSlideY(0);
                    }}
                    style={{ transform: `translateY(${slideY}px)` }}
                    className={`relative touch-none flex flex-col items-center justify-center px-1 transition-transform ${
                      isCupReady ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    <CrystalTumblerSvg
                      baseColor={selectedBaseObj?.colorHex}
                      effectColor={selectedEffectObj?.colorHex}
                      modColor={selectedModObj?.colorHex}
                      hasIce={pickedModifier === 'iced_bay5'}
                      isHot={pickedModifier === 'hot_deck2'}
                      isZeroSugar={pickedModifier === 'zero_sugar'}
                      pourColor={pourStreamColor}
                      isShaking={Boolean(pourStreamColor)}
                    />
                    {isCupReady && (
                      <div className="mt-1 flex items-center gap-0.5 font-tech text-[9px] text-amber-300 font-black animate-bounce">
                        <ArrowUp className="w-3 h-3" /> SLIDE UP
                      </div>
                    )}
                  </div>

                  {/* 右側：精簡三層調酒台（01 手繪原畫瓶 / 02 神經注入核心 / 03 冷熱規格開關） */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { key: 'BASE', label: '01 BASE', filled: Boolean(pickedBase) },
                          { key: 'EFFECT', label: '02 EFFECT', filled: Boolean(pickedEffect) },
                          { key: 'MODIFIER', label: '03 SPEC', filled: Boolean(pickedModifier) },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('ui_tab');
                            setShelfTab(tab.key);
                          }}
                          className={`py-1.5 font-tech text-[10px] font-black border-b-2 transition ${
                            shelfTab === tab.key
                              ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                              : tab.filled
                              ? 'border-emerald-400/60 bg-black/40 text-emerald-300'
                              : 'border-white/10 bg-black/35 text-slate-400'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {shelfTab === 'BASE' ? (
                      /* 01 BASE：3 張高級手繪發光瓶裝原畫卡 */
                      <div className="grid grid-cols-3 gap-2">
                        {bases.map((item) => {
                          const isSelected = pickedBase === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => selectIngredient('BASE', item.id, item.colorHex)}
                              className={`relative overflow-hidden border-2 bg-[#0b090e] text-left transition active:scale-95 ${
                                isSelected
                                  ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.4)] -translate-y-0.5'
                                  : 'border-white/15 hover:border-amber-400/50'
                              }`}
                            >
                              <div className={`${isCompactHeight && !isLandscapeWide ? 'h-16' : 'aspect-square'} w-full overflow-hidden bg-black relative`}>
                                {item.imageUrl ? (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.labelEn}
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                ) : null}
                                <div
                                  style={{ background: `radial-gradient(circle at 50% 60%, ${item.colorHex}45, transparent 70%)` }}
                                  className="pointer-events-none absolute inset-0"
                                />
                              </div>
                              <div className="p-1.5 bg-black/85 border-t border-white/10">
                                <div className="text-[10px] font-black text-white leading-tight truncate">
                                  {item.labelEn}
                                </div>
                                {isSP && (
                                  <div className="text-[9px] text-amber-200/75 truncate">{item.labelZh}</div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      /* 02 EFFECT & 03 SPEC：科幻工業硬件注入模組開關 */
                      <div className="space-y-1.5">
                        {activeShelfItems.map((item) => {
                          const isSelected =
                            (shelfTab === 'EFFECT' && pickedEffect === item.id) ||
                            (shelfTab === 'MODIFIER' && pickedModifier === item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => selectIngredient(shelfTab, item.id, item.colorHex)}
                              className={`w-full px-3 py-2.5 border-l-4 border-y border-r flex items-center gap-3 text-left transition active:scale-[0.98] ${
                                isSelected
                                  ? 'bg-amber-400/15 border-r-amber-400/60 border-y-amber-400/40'
                                  : 'bg-black/55 border-r-white/10 border-y-white/10 hover:bg-black/75'
                              }`}
                              style={{ borderLeftColor: item.colorHex }}
                            >
                              <div className="w-9 h-9 bg-black/70 border border-white/15 flex items-center justify-center shrink-0">
                                {renderHardwareIcon(item.id, item.colorHex)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-display text-xs font-black text-white tracking-wide truncate">
                                  {item.labelEn}
                                </div>
                                {isSP && (
                                  <div className="text-[10px] text-amber-100/75 truncate">{item.labelZh}</div>
                                )}
                              </div>
                              <span
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  isSelected ? 'shadow-[0_0_10px_currentColor]' : 'opacity-25'
                                }`}
                                style={{ backgroundColor: item.colorHex, color: item.colorHex }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isCupReady}
                  onClick={serveDrink}
                  className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-3 font-display text-xs font-black tracking-[0.22em] text-slate-950 disabled:opacity-30 transition"
                >
                  {isCupReady ? 'SERVE DRINK ACROSS COUNTER' : 'SELECT BASE · EFFECT · SPEC'}
                </button>
              </>
            ) : (
              <motion.div
                ref={outcomeRef}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                onAnimationComplete={() => {
                  outcomeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }}
                onClick={() => {
                  if (Date.now() - outcomeOpenedAtRef.current >= 350) {
                    nextCustomer();
                  }
                }}
                className={`cursor-pointer bg-black/75 border-l-4 p-4 space-y-2 ${
                  outcome.ok ? 'border-emerald-400' : 'border-rose-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`font-tech text-[10px] font-black tracking-[0.2em] ${outcome.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {outcome.ok ? 'PERFECT POUR // 客人滿意' : 'WRONG RECIPE // 聽漏關鍵細節'}
                  </div>
                  <span className="font-tech text-[9px] text-slate-400">點任意處繼續 ➔</span>
                </div>
                <p className="text-xs italic font-bold text-white">&ldquo;{outcome.reply}&rdquo;</p>
                <div className="text-xs text-amber-200 leading-relaxed">{outcome.story}</div>
                <div className="text-[11px] text-slate-300">{outcome.clue}</div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextCustomer();
                  }}
                  className="clip-chamfer-sm w-full bg-amber-400 py-2.5 font-display text-xs font-black text-slate-950 tracking-[0.2em]"
                >
                  {idx + 1 < orders.length ? 'NEXT GUEST' : isBoss ? 'EXECUTE FINISHER' : 'CLOSE LOUNGE'}
                </button>
              </motion.div>
            )}
          </div>
        </main>
        </>
      )}

      {/* === 打烊結算 === */}
      {phase === 'summary' && (
        <main className="relative z-20 flex-1 min-h-0 overflow-y-auto flex px-4 py-4 safe-bottom">
          <div className="my-auto mx-auto clip-chamfer w-full max-w-md brushed-steel border-t-4 border-amber-400 p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.26em] text-amber-300 font-bold">
              LOUNGE SHIFT CLOSED // {expMult > 1 ? `EXP BOOST x${expMult}` : 'LISTENING CLEAR'}
            </div>
            <h2 className="font-display text-2xl font-black text-white">
              {isBoss ? '聆聽領主擊破！' : 'ALL GUESTS SERVED'}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-black/50 border-l-2 border-amber-400 p-3 text-left">
                <div className="font-tech text-[9px] text-amber-300">TIPS</div>
                <div className="font-display text-xl font-black text-amber-300">+{earnedCoins}</div>
              </div>
              <div className="bg-black/50 border-l-2 border-emerald-400 p-3 text-left">
                <div className="font-tech text-[9px] text-emerald-300">EXP 經驗</div>
                <div className="font-display text-xl font-black text-emerald-300">+{earnedExp}</div>
              </div>
              <div className="bg-black/50 border-l-2 border-pink-400 p-3 text-left">
                <div className="font-tech text-[9px] text-pink-300">PERFECT</div>
                <div className="font-display text-xl font-black text-pink-300">
                  {perfectCount}/{orders.length}
                </div>
              </div>
            </div>

            {unlockedStories.length > 0 && (
              <div className="text-left border-t border-white/10 pt-3 space-y-1.5">
                <div className="font-tech text-[10px] text-amber-300 tracking-wider">UNLOCKED ARCHIVE NOTES</div>
                {unlockedStories.map((st, i) => (
                  <div key={i} className="bg-black/45 px-3 py-2 text-xs text-amber-100">
                    {st}
                  </div>
                ))}
              </div>
            )}

            {!isRoguelite && !activeLaunch?.isDailyShift && (
              <button
                onClick={triggerChainNext}
                className="clip-chamfer-sm w-full bg-gradient-to-r from-amber-400 to-orange-400 py-3 font-display text-xs font-black text-slate-950 tracking-wider shadow-[0_0_20px_rgba(251,191,36,0.35)]"
              >
                ⚡ 連戰下一輪深夜吧檯（下場 EXP +{Math.min(75, (chainCount + 1) * 25)}%！）
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => setView('starmap')}
                className="clip-chamfer-sm bg-cyan-400 py-3 font-display text-xs font-black text-slate-950 tracking-wider"
              >
                {isRoguelite ? 'CLAIM RELIC' : 'STAR MAP'}
              </button>
              <button
                onClick={() => setView('lobby')}
                className="border border-white/20 bg-black/50 py-3 font-display text-xs font-bold text-white tracking-wider"
              >
                BRIDGE
              </button>
            </div>
          </div>
        </main>
      )}
    </div>
  );
};
