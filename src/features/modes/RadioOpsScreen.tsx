import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Heart,
  HelpCircle,
  Radio,
  SignalHigh,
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
import { LiveOscilloscope } from '../../components/GameProps';
import { RollingNumber } from '../../components/RollingNumber';
import { ModeTutorialOverlay } from '../../components/ModeTutorialOverlay';
import {
  OperatorSkillCutIn,
  SquadSkillBar,
  type SkillCutInState,
} from '../../components/SquadSkillBar';
import { BossFinisherOverlay } from '../../components/TactileGestures';
import { getEnemyByMode, getOperatorDisplayUrl, MEDIA_ASSETS } from '../../config/assets';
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
import type { RadioCrisisCall, RadioOpEpisode, RadioWordCard } from '../../types/episodes';
import type { Operator } from '../../types/game';
import { haptics } from '../../utils/haptics';
import { useViewportLayout } from '../../utils/useViewportLayout';

/**
 * 方向 C（商業手遊美術重製版）：全息艦橋無線電實景指揮 ＋ 三線急電 Boss 戰
 * - 全屏手繪深海潛艇艦橋實景 (./scenes/radio_bridge.jpg)
 * - 大幅半身幹員全息投影＋實時動態聲波示波器 (LiveOscilloscope)＋CRT 掃描線
 * - 零原生 Emoji、零彩虹漸變掣、底部實體軍工編號戰術指令手牌（拖拽直投頻道或點擊廣播）
 */
export const RadioOpsScreen: React.FC = () => {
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
  const isBoss = Boolean(activeLaunch?.isBossNode);
  const isRoguelite = Boolean(activeLaunch?.fromRogueliteRun && activeRun);
  const chainCount = activeLaunch?.chainCount || 0;
  const moodExpMult = user?.mood === '好有鬥志' ? 1.2 : 1.0;

  const squad = useMemo(() => getActiveBattleSquad(inventory, squadPresets), [inventory, squadPresets]);
  const squadBuffs = useMemo(() => computeSquadBuffs(squad, 'vocab'), [squad]);
  const expMult = Number(((activeLaunch?.expBonusMult || 1.0) * (1 + Math.min(3, chainCount) * 0.25) * moodExpMult * squadBuffs.expMult).toFixed(2));
  const coinMult = Number(((activeLaunch?.coinBonusMult || 1.0) * squadBuffs.coinMult).toFixed(2));

  const pack = useMemo(() => getFullModePack(effectiveLevel), [effectiveLevel]);
  const [episode, setEpisode] = useState<RadioOpEpisode>(pack.radio);
  const [episodeSource, setEpisodeSource] = useState<string>('LocalPack');
  const [loadingEpisode, setLoadingEpisode] = useState<boolean>(Boolean(user && !user.isGuest));
  const bossEnemy = useMemo(() => getEnemyByMode('vocab', 'boss', 0), []);
  const attemptResultsRef = useRef<Map<string, boolean>>(new Map());

  const getOp = (idx: number) => squad[idx % Math.max(1, squad.length)] || null;

  const [phase, setPhase] = useState<'intel' | 'live' | 'finisher' | 'summary'>('intel');
  // 取消入關阻斷式教學框，改用關卡內零干擾動態手勢提示（頂部 ? 掣隨時可打開完整手冊）
  const [showTutorial, setShowTutorial] = useState(false);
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
  const [prunedWords, setPrunedWords] = useState<string[]>([]);
  const [skillIntel, setSkillIntel] = useState<string | null>(null);
  const [cutIn, setCutIn] = useState<SkillCutInState | null>(null);
  const [combo, setCombo] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);
  const [peakCombo, setPeakCombo] = useState(0);
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [earnedExp, setEarnedExp] = useState(0);
  const [hitBurst, setHitBurst] = useState<HitBurstEvent | null>(null);
  const [showQuickHint, setShowQuickHint] = useState(false);
  const [wrongNotes, setWrongNotes] = useState<Array<{ word: string; hint: string }>>([]);
  const [shake, setShake] = useState(false);

  const [waveIdx, setWaveIdx] = useState(0);
  const [replyFlash, setReplyFlash] = useState<{ en: string; zh: string; ok: boolean } | null>(null);
  const [resolving, setResolving] = useState(false);

  // Boss Triple-Channel state
  const [clearedChannels, setClearedChannels] = useState<string[]>([]);
  const [activeBossChannelId, setActiveBossChannelId] = useState<string>(episode.bossCalls[0]?.id || '');

  useEffect(() => {
    let cancelled = false;
    setEpisode(pack.radio);
    setActiveBossChannelId(pack.radio.bossCalls[0]?.id || '');
    if (!user || user.isGuest) {
      setLoadingEpisode(false);
      return;
    }
    setLoadingEpisode(true);
    apiClient
      .fetchRadioEpisode(user.studentId, activeLaunch?.moduleFilter || '', false, effectiveLevel)
      .then((res) => {
        if (cancelled) return;
        setEpisode(res.episode);
        setEpisodeSource(res.source);
        setActiveBossChannelId(res.episode.bossCalls[0]?.id || '');
      })
      .finally(() => {
        if (!cancelled) setLoadingEpisode(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.studentId, user?.isGuest, activeLaunch?.moduleFilter, effectiveLevel, pack.radio, chainCount]);

  useEffect(() => {
    return () => {
      audioEngine.stopVoice();
    };
  }, []);

  // Drag state
  const [draggingCard, setDraggingCard] = useState<RadioWordCard | null>(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [hoverTargetId, setHoverTargetId] = useState<string | null>(null);
  const dragOriginRef = useRef({ x: 0, y: 0 });
  const dropZoneRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const currentCrisis: RadioCrisisCall | null = isBoss
    ? episode.bossCalls.find((c) => c.id === activeBossChannelId && !clearedChannels.includes(c.id)) ||
      episode.bossCalls.find((c) => !clearedChannels.includes(c.id)) ||
      null
    : episode.crises[waveIdx] || null;

  const currentOp = currentCrisis ? getOp(currentCrisis.operatorIndex) : null;

  const playCardVoice = (card: RadioWordCard) => {
    audioEngine.playSpeechSmart(card.word, {
      directUrl: card.audioUrl,
      isWord: true,
      rate: 0.96,
      gender: 'Female',
    });
  };

  const playCrisisVoice = (crisis: RadioCrisisCall, rate = 0.98) => {
    const cleanScript = crisis.incomingLineEn.replace(/\[___\]/g, 'blank');
    audioEngine.playSpeechSmart(cleanScript, {
      directUrl: crisis.audioUrl,
      rate,
      gender: crisis.operatorIndex % 2 === 1 ? 'Male' : 'Female',
    });
  };

  const beginLiveComms = () => {
    haptics.tap();
    audioEngine.playSfx(isBoss ? 'boss_alarm' : 'click');
    if (isBoss) audioEngine.playDirectUrl(MEDIA_ASSETS.bossVoices.vocab, 1.0);
    const first = isBoss ? episode.bossCalls[0] : episode.crises[0];
    if (first) {
      playCrisisVoice(first, 0.98);
    }
    setPhase('live');
  };

  const finishMission = (bonusExtra = 0) => {
    const bossBounty = isBoss ? squadBuffs.bossKillCoins : 0;
    const finalCoins = earnedCoins + bonusExtra + bossBounty + Math.round((isBoss ? 85 : 45) * coinMult);
    const completionBonusExp = Math.round((isBoss ? 220 : 120) * expMult);
    const finalExp = earnedExp + completionBonusExp;
    const totalCalls = isBoss ? episode.bossCalls.length : episode.crises.length;
    const acc = Math.max(40, Math.round(((totalCalls - Math.min(totalCalls, wrongNotes.length)) / Math.max(1, totalCalls)) * 100));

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
    if (user && !user.isGuest) {
      const resultsArr = Array.from(attemptResultsRef.current.entries()).map(([qId, isCorrect]) => ({
        qId,
        isCorrect,
      }));
      if (resultsArr.length > 0) {
        apiClient
          .submitMissionResults({
            studentId: user.studentId,
            results: resultsArr,
            missionType: 'vocab_basic',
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
      } else {
        void refreshAllData();
      }
    }
    setEarnedCoins(finalCoins);
    setEarnedExp(finalExp);
    audioEngine.playSfx('clear');
    setPhase('summary');
  };

  const triggerChainNext = () => {
    audioEngine.stopVoice();
    audioEngine.playSfx('boss_alarm');
    attemptResultsRef.current.clear();
    setPhase('intel');
    setWaveIdx(0);
    setClearedChannels([]);
    setCombo(0);
    setCorrectHits(0);
    setPeakCombo(0);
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
    setPrunedWords([]);
    setSkillIntel(null);
    setEarnedCoins(0);
    setEarnedExp(0);
    setWrongNotes([]);
    setReplyFlash(null);
    setShowQuickHint(false);
    launchMission({
      ...(activeLaunch || { mode: 'vocab' }),
      mode: 'vocab',
      chainCount: chainCount + 1,
    });
  };

  const deployWordToCrisis = (card: RadioWordCard, targetCrisis: RadioCrisisCall | null) => {
    if (!targetCrisis || resolving) return;
    const isCorrect = card.word.toLowerCase() === targetCrisis.correctWord.toLowerCase();
    if (!attemptResultsRef.current.has(targetCrisis.id)) {
      attemptResultsRef.current.set(targetCrisis.id, isCorrect);
    } else if (!isCorrect) {
      attemptResultsRef.current.set(targetCrisis.id, false);
    }

    if (isCorrect) {
      setResolving(true);
      setShowQuickHint(false);
      haptics.critical();
      audioEngine.playSfx('hit_critical');
      if (combo >= 1) audioEngine.playSfx('railgun_fire');
      const nextCombo = combo + 1;
      const nextHits = correctHits + 1;
      const odCoin = overdriveNext ? 2 : 1;
      const odExp = overdriveNext ? 1.5 : 1;
      const gain = Math.round((28 + nextCombo * 8) * coinMult * odCoin);
      const expGain = Math.round((95 + nextCombo * 20) * expMult * odExp);
      const dmg = 340 + nextCombo * 120;
      setEarnedCoins((c) => c + gain);
      setEarnedExp((e) => e + expGain);
      setCombo(nextCombo);
      setCorrectHits(nextHits);
      setPeakCombo((p) => Math.max(p, nextCombo));
      setOverdriveNext(false);
      setPrunedWords([]);
      setSkillIntel(null);

      // 為全體小隊充能 SP（冷卻中的幹員暫停充能，下一波才減 CD！）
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
      setShake(true);
      setTimeout(() => setShake(false), 190);
      setHitBurst({
        id: Date.now(),
        headline: overdriveNext ? 'SKILL OVERDRIVE!!' : nextCombo >= 3 ? 'OVERDRIVE BLAST!!' : isBoss ? 'SIGNAL BREACH!!' : 'DIRECT HIT!',
        damageText: `-${dmg} DMG`,
        expGain,
        coinGain: gain,
        combo: nextCombo,
        tone: overdriveNext || nextCombo >= 3 ? 'amber' : 'cyan',
      });
      setTimeout(() => setHitBurst(null), 540);
      setReplyFlash({ en: targetCrisis.successReplyEn, zh: targetCrisis.successReplyZh, ok: true });

      setTimeout(() => {
        setResolving(false);
        setReplyFlash(null);
        setSkillCooldowns((prev) => tickSkillCooldowns(prev));
        setSkillUsedThisTurn(false);
        if (isBoss) {
          const nextCleared = [...clearedChannels, targetCrisis.id];
          setClearedChannels(nextCleared);
          const remaining = episode.bossCalls.filter((c) => !nextCleared.includes(c.id));
          if (remaining.length === 0) {
            setPhase('finisher');
          } else {
            setActiveBossChannelId(remaining[0].id);
          }
        } else if (waveIdx + 1 < episode.crises.length) {
          const nextC = episode.crises[waveIdx + 1];
          setWaveIdx((w) => w + 1);
          playCrisisVoice(nextC, 0.98);
        } else {
          finishMission(0);
        }
      }, 480);
    } else {
      if (shields > 0) {
        // 容錯護盾自動擋傷＋保連擊！
        haptics.stamp();
        audioEngine.playSfx('shield_block');
        setShields((s) => Math.max(0, s - 1));
        if (squadBuffs.shieldRefundCoins > 0) {
          setEarnedCoins((c) => c + squadBuffs.shieldRefundCoins);
        }
        setReplyFlash({
          en: 'AEGIS SHIELD ABSORBED IMPACT! COMBO SAFE!',
          zh: `🛡️ 護盾成功抵擋失誤並保住連擊！提示：${targetCrisis.wrongHintZh}`,
          ok: false,
        });
        return;
      }
      haptics.warning();
      audioEngine.playSfx('wrong');
      setCombo(0);
      setShake(true);
      setTimeout(() => setShake(false), 320);
      setHp((h) => Math.max(1, h - 1));
      setReplyFlash({ en: targetCrisis.wrongConsequenceEn, zh: targetCrisis.wrongHintZh, ok: false });
      setWrongNotes((prev) =>
        prev.some((w) => w.word === targetCrisis.correctWord)
          ? prev
          : [...prev, { word: targetCrisis.correctWord, hint: targetCrisis.wrongHintZh }]
      );
    }
  };

  // ⚡ 施放幹員主動技（具冷卻 CD ＋ 每題限 1 招，防無腦連放通關！）
  const handleCastOperatorSkill = (op: Operator, skill: ActiveSkillMeta) => {
    if (!currentCrisis || resolving || skillUsedThisTurn) return;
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
    const targetCard = episode.wordCards.find(
      (c) => c.word.toLowerCase() === currentCrisis.correctWord.toLowerCase()
    );

    if (skill.kind === 'SNIPE_SOLVE' && targetCard) {
      effectLog = `精準空投【${targetCard.word.toUpperCase()}】，直接貫穿前線干擾！`;
      setCutIn({ operator: op, skill, effectLog });
      setTimeout(() => {
        setCutIn(null);
        deployWordToCrisis(targetCard, currentCrisis);
      }, 720);
      return;
    } else if (skill.kind === 'PRUNE_WRONG') {
      const wrongs = episode.wordCards
        .filter((c) => c.word.toLowerCase() !== currentCrisis.correctWord.toLowerCase())
        .slice(0, 2)
        .map((c) => c.word.toLowerCase());
      setPrunedWords(wrongs);
      effectLog = `已清除 ${wrongs.length} 張錯誤干擾晶片！`;
    } else if (skill.kind === 'DEEP_INTEL' || skill.kind === 'AUDIO_LOCK') {
      if (skill.kind === 'AUDIO_LOCK') {
        playCrisisVoice(currentCrisis, 0.82);
      }
      const firstChar = currentCrisis.correctWord.slice(0, 1).toUpperCase();
      const clue = targetCard
        ? `首字母「${firstChar}...」(${targetCard.pos})｜釋義：${targetCard.meaningZh}${targetCard.rootHint ? `｜字根：${targetCard.rootHint}` : ''}`
        : `首字母「${firstChar}...」｜${currentCrisis.wrongHintZh}`;
      setSkillIntel(`🔍 ${op.nameZh}【${skill.nameZh}】：${clue}`);
      effectLog = clue;
    } else if (skill.kind === 'AEGIS_SHIELD') {
      setShields((s) => Math.min(3, s + 1));
      setHp((h) => Math.min(6, h + 1));
      effectLog = '展開 +1 容錯護盾並修復 +1 艦體耐久！';
    } else if (skill.kind === 'COMBO_OVERDRIVE') {
      setOverdriveNext(true);
      effectLog = '下次命中啟動 2.0x 信用點 ＋ 1.5x EXP 狂飆！';
    }

    setCutIn({ operator: op, skill, effectLog });
    setTimeout(() => setCutIn(null), 850);
  };

  const findDropTargetId = (clientX: number, clientY: number): string | null => {
    for (const [key, el] of Object.entries(dropZoneRefs.current)) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left - 24 && clientX <= r.right + 24 && clientY >= r.top - 24 && clientY <= r.bottom + 24) {
        return key;
      }
    }
    return null;
  };

  const handleCardDown = (e: React.PointerEvent<HTMLButtonElement>, card: RadioWordCard) => {
    if (resolving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setDraggingCard(card);
    setDragPos({ x: e.clientX, y: e.clientY });
    haptics.tap();
  };

  const handleCardMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingCard) return;
    setDragPos({ x: e.clientX, y: e.clientY });
    const hit = findDropTargetId(e.clientX, e.clientY);
    if (hit !== hoverTargetId && hit !== null) haptics.tap();
    setHoverTargetId(hit);
  };

  const handleCardUp = (e: React.PointerEvent<HTMLButtonElement>, card: RadioWordCard) => {
    if (!draggingCard) return;
    const dist = Math.hypot(e.clientX - dragOriginRef.current.x, e.clientY - dragOriginRef.current.y);
    const hitId = findDropTargetId(e.clientX, e.clientY);
    setDraggingCard(null);
    setHoverTargetId(null);

    if (hitId) {
      const target = isBoss
        ? episode.bossCalls.find((c) => c.id === hitId && !clearedChannels.includes(c.id)) || currentCrisis
        : currentCrisis;
      deployWordToCrisis(card, target);
    } else if (dist < 12) {
      deployWordToCrisis(card, currentCrisis);
    }
  };

  return (
    <div className={`relative h-full w-full flex flex-col bg-[#040912] overflow-hidden ${shake ? 'animate-screen-shake' : ''}`}>
      {/* 全屏手繪深海潛艇艦橋實景 */}
      <img
        src="./scenes/radio_bridge.jpg"
        alt="Bridge"
        className="fixed inset-0 h-full w-full object-cover opacity-75 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-t from-[#03070f] via-[#040c18]/55 to-[#03070f]/75 pointer-events-none" />
      <div className="fixed inset-0 crt-scanlines pointer-events-none" />
      <AmbientLightMotes tone={isBoss ? 'crimson' : 'cyan'} />
      <CombatJuiceOverlay burst={hitBurst} />
      <OperatorSkillCutIn cutIn={cutIn} />
      <MissionCutInBanner
        code={isBoss ? `生字領主 BOSS · VOCAB // ${effectiveLevel}` : `生字特訓 VOCAB // ${effectiveLevel}`}
        title={isBoss ? '三線急電領主（生字）' : episode.titleEn}
        danger={isBoss}
      />
      <ModeTutorialOverlay
        mode="radio"
        levelGroup={effectiveLevel}
        open={showTutorial}
        onClose={() => setShowTutorial(false)}
      />

      {phase === 'finisher' && (
        <BossFinisherOverlay
          bossName={bossEnemy.name}
          bossImg={bossEnemy.imageUrl}
          onComplete={(bonus) => finishMission(bonus)}
        />
      )}

      {/* 極簡浮動頂條（無背景重框） */}
      <header className={`relative z-30 shrink-0 px-4 ${isCompactHeight ? 'pt-2 pb-1' : 'pt-3 pb-2'} safe-top flex items-center justify-between`}>
        <button
          onClick={() => {
            audioEngine.stopVoice();
            setView(isRoguelite ? 'starmap' : 'lobby');
          }}
          className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-cyan-400"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> ABORT
        </button>

        <LiveOscilloscope
          active={phase === 'live'}
          danger={isBoss || replyFlash?.ok === false}
          label={isBoss ? 'TRIPLE MAYDAY' : `COMMS // ${effectiveLevel}`}
        />

        <div className="flex items-center gap-2 bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1.5 font-tech text-xs">
          <span className="flex items-center gap-1 text-rose-400 font-bold">
            <Heart className="w-3.5 h-3.5 fill-rose-400" /> {hp}
          </span>
          <span className="text-amber-300 font-black">
            <RollingNumber value={earnedCoins} prefix="+" />
          </span>
          <button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="text-slate-300 hover:text-cyan-300 pl-1 border-l border-white/15"
            aria-label="Tutorial"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* === 階段 1：極簡出擊前字庫裝備（軍工平板風格） === */}
      {phase === 'intel' && (
        <main className="relative z-20 flex-1 min-h-0 overflow-y-auto flex px-4 py-4 safe-bottom">
          <div className="my-auto mx-auto clip-chamfer w-full max-w-md brushed-steel border-l-4 border-cyan-400 p-5 space-y-4">
            <div className="flex items-end justify-between border-b border-white/10 pb-3">
              <div>
                <div className="font-tech text-[10px] tracking-[0.26em] text-cyan-400 font-bold">
                  FIELD RADIO BRIEFING // {effectiveLevel}
                </div>
                <h1 className="font-display text-xl font-black text-white mt-0.5 tracking-wide">
                  {isBoss ? 'TRIPLE-CHANNEL MAYDAY' : episode.titleZh}
                </h1>
              </div>
              <Radio className="w-5 h-5 text-amber-400" />
            </div>

            <div className="space-y-2">
              {episode.wordCards.map((card, i) => (
                <div
                  key={card.id}
                  className="bg-black/45 border border-white/10 border-l-2 border-l-amber-400 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-tech text-[10px] text-slate-500">0{i + 1}</span>
                      <span className={`font-display font-black text-white tracking-wide ${isSP ? 'text-base' : 'text-sm'}`}>
                        {card.word}
                      </span>
                      <span className="font-tech text-[10px] text-cyan-300/80 uppercase">{card.pos}</span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">{card.meaningZh}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => playCardVoice(card)}
                    className="w-9 h-9 border border-cyan-400/35 bg-cyan-400/10 text-cyan-300 flex items-center justify-center hover:bg-cyan-400 hover:text-slate-950 transition"
                    aria-label="Play pronunciation"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={beginLiveComms}
              disabled={loadingEpisode}
              className="clip-chamfer-sm w-full bg-cyan-400 hover:bg-cyan-300 py-3.5 font-display text-xs font-black tracking-[0.24em] text-slate-950 transition active:scale-[0.98] disabled:opacity-50"
            >
              {loadingEpisode
                ? 'SYNCING CLASSROOM SIGNAL...'
                : isBoss
                ? 'ENGAGE BOSS SIGNAL'
                : 'OPEN LIVE CHANNEL'}
            </button>
            {episodeSource === 'Vocab_Pool_AutoAdapter' && (
              <div className="text-center font-tech text-[9px] text-cyan-300/75 tracking-wider">
                SYNCED FROM CLASS VOCAB POOL (SRS PRIORITY)
              </div>
            )}
          </div>
        </main>
      )}

      {/* === 階段 2：全屏實景舞台（大幅半身幹員投影 ＋ 底部扇形實體手牌） === */}
      {phase === 'live' && currentCrisis && (
        <>
        <ThreatIntegrityBar
          subjectTag={isBoss ? '生字領主 · VOCAB' : '生字作戰 · VOCAB'}
          label={isBoss ? `${bossEnemy.name}（三線急電干擾核心）` : `訊號干擾核心 // ${waveIdx + 1}/${episode.crises.length}`}
          hpPercent={
            isBoss
              ? ((episode.bossCalls.length - clearedChannels.length) / Math.max(1, episode.bossCalls.length)) * 100
              : ((episode.crises.length - waveIdx) / Math.max(1, episode.crises.length)) * 100
          }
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
          disabled={resolving}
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
              : 'relative z-20 flex-1 min-h-0 flex flex-col justify-between overflow-y-auto overscroll-contain max-w-2xl w-full mx-auto px-3 pb-5 safe-bottom gap-2'
          }
        >
          {/* 上半屏／左欄：實景全息通話主舞台 */}
          {isBoss ? (
            <div className={`${isLandscapeWide ? 'col-span-7 h-full min-h-0' : 'flex-1 min-h-[150px]'} flex flex-col justify-center gap-2 py-1 overflow-y-auto`}>
              <div className="flex items-center justify-between px-1 font-tech text-[10px] tracking-[0.2em]">
                <span className="text-rose-400 font-black">
                  BOSS SHIELD CHANNELS: {episode.bossCalls.length - clearedChannels.length} / 3
                </span>
                <span className="text-slate-400">DROP CARD ONTO CHANNEL</span>
              </div>

              {episode.bossCalls.map((call) => {
                const done = clearedChannels.includes(call.id);
                const focused = currentCrisis.id === call.id;
                const hovered = hoverTargetId === call.id;
                const op = getOp(call.operatorIndex);
                return (
                  <div
                    key={call.id}
                    ref={(el) => {
                      dropZoneRefs.current[call.id] = el;
                    }}
                    onClick={() => {
                      if (!done) {
                        setActiveBossChannelId(call.id);
                        setPrunedWords([]);
                        setSkillIntel(null);
                      }
                    }}
                    className={`relative overflow-hidden border-l-4 p-3 flex items-center gap-3 backdrop-blur-md transition cursor-pointer ${
                      done
                        ? 'border-emerald-400 bg-emerald-950/35 opacity-55'
                        : hovered
                        ? 'border-amber-400 bg-amber-500/20 scale-[1.02] shadow-[0_0_24px_rgba(251,191,36,0.4)]'
                        : focused
                        ? 'border-rose-500 bg-[#140912]/88 shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                        : 'border-white/20 bg-black/60'
                    }`}
                  >
                    {op && (
                      <img
                        src={getOperatorDisplayUrl(op, 'DEFAULT')}
                        alt={op.nameZh}
                        className="w-14 h-16 object-cover object-top border border-white/20 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between font-tech text-[10px]">
                        <span className={done ? 'text-emerald-300 font-bold' : 'text-rose-300 font-black tracking-wider'}>
                          {call.channel} // {done ? 'SECURED' : call.urgencyLabel}
                        </span>
                        {done && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <p className={`${isSP ? 'text-sm' : 'text-xs'} font-bold text-white leading-snug mt-1`}>
                        {done ? call.incomingLineEn.replace('[___]', call.correctWord.toUpperCase()) : call.incomingLineEn}
                      </p>
                      {isSP && <p className="text-[11px] text-slate-300/80 mt-0.5">{call.incomingLineZh}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              ref={(el) => {
                dropZoneRefs.current[currentCrisis.id] = el;
              }}
              className={`relative flex flex-col justify-end overflow-hidden ${
                isLandscapeWide
                  ? 'col-span-7 h-full min-h-0'
                  : isVeryShort
                  ? 'flex-1 min-h-[135px]'
                  : isCompactHeight
                  ? 'flex-1 min-h-[160px]'
                  : 'flex-1 min-h-[190px]'
              }`}
            >
              {/* 波次進度極細線 */}
              <div className="absolute top-1 inset-x-1 z-20 flex gap-1.5">
                {episode.crises.map((c, i) => (
                  <div
                    key={c.id}
                    className={`h-[3px] flex-1 transition-all ${
                      i < waveIdx ? 'bg-cyan-400' : i === waveIdx ? 'bg-amber-400' : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>

              {/* 大幅半身幹員全息投影（真正成為畫面主角！） */}
              {currentOp && (
                <motion.div
                  key={currentCrisis.id}
                  initial={{ opacity: 0, y: 18, scale: 1 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: replyFlash?.ok ? 1.06 : replyFlash?.ok === false ? 0.97 : 1,
                  }}
                  transition={{ duration: 0.3 }}
                  className="pointer-events-none absolute inset-x-0 bottom-16 top-2 flex items-end justify-center"
                >
                  <img
                    src={getOperatorDisplayUrl(currentOp, 'DEFAULT')}
                    alt={currentOp.nameZh}
                    className={`h-full max-h-[340px] object-contain object-bottom transition-all duration-300 ${
                      replyFlash?.ok
                        ? 'drop-shadow-[0_0_36px_rgba(52,211,153,0.75)] brightness-105'
                        : replyFlash?.ok === false
                        ? 'drop-shadow-[0_0_28px_rgba(244,63,94,0.8)]'
                        : hoverTargetId === currentCrisis.id
                        ? 'drop-shadow-[0_0_32px_rgba(251,191,36,0.7)] scale-105'
                        : 'drop-shadow-[0_0_28px_rgba(34,211,238,0.4)]'
                    }`}
                  />
                </motion.div>
              )}

              {/* 劇院感底部半透明通訊對話框（壓在半身立繪下緣） */}
              <div
                className={`relative z-20 backdrop-blur-xl border-t-2 p-4 transition-all ${
                  hoverTargetId === currentCrisis.id
                    ? 'border-amber-400 bg-[#1a1508]/92 shadow-[0_-8px_32px_rgba(251,191,36,0.35)]'
                    : replyFlash
                    ? replyFlash.ok
                      ? 'border-emerald-400 bg-[#061e18]/92'
                      : 'border-rose-500 bg-[#220910]/92'
                    : 'border-cyan-400/80 bg-[#050e1c]/90'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="bg-cyan-400 px-2 py-0.5 font-display text-[10px] font-black text-slate-950 tracking-wider">
                      {currentOp?.nameZh || 'OPERATIVE'}
                    </span>
                    <span className="font-tech text-[10px] text-rose-300 font-bold tracking-wider flex items-center gap-1">
                      <SignalHigh className="w-3 h-3" /> {currentCrisis.channel} · {currentCrisis.urgencyLabel}
                    </span>
                  </div>
                    <button
                      type="button"
                      onClick={() => setShowQuickHint((v) => !v)}
                      className="border border-amber-400/45 bg-amber-400/15 px-2 py-0.5 font-tech text-[9px] font-black text-amber-200 hover:bg-amber-400 hover:text-slate-950 transition mr-1"
                    >
                      {showQuickHint ? '隱藏線索' : '⚡ 提示'}
                    </button>
                    <button
                      type="button"
                      onClick={() => playCrisisVoice(currentCrisis, 0.96)}
                      className="text-cyan-300 hover:text-white p-1"
                      aria-label="Replay voice"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                </div>

                {replyFlash ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div className={`text-sm font-black ${replyFlash.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                      &ldquo;{replyFlash.en}&rdquo;
                    </div>
                    <div className="text-xs text-slate-200 mt-0.5">{replyFlash.zh}</div>
                  </motion.div>
                ) : (
                  <>
                    <p className={`${isSP ? 'text-base' : 'text-sm'} font-bold text-white leading-relaxed`}>
                      {currentCrisis.incomingLineEn.split('[___]').map((part, idx) => (
                        <React.Fragment key={idx}>
                          <span>{part}</span>
                          {idx === 0 && (
                            <span
                              className={`inline-block mx-1.5 px-3 py-0.5 border-b-2 font-display text-xs tracking-wider ${
                                hoverTargetId === currentCrisis.id
                                  ? 'border-amber-300 bg-amber-400/25 text-amber-200'
                                  : 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                              }`}
                            >
                              {hoverTargetId === currentCrisis.id ? 'RELEASE' : '______'}
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </p>
                    {(isSP || showQuickHint) && <p className="text-xs text-amber-200/90 mt-1">{currentCrisis.incomingLineZh}</p>}
                  </>
                )}
              </div>

              {/* 關卡內零干擾手勢提示（第 1 題自動提示點擊或拖曳，答完即消失） */}
              {waveIdx === 0 && !replyFlash && (
                <div className="relative z-20 mt-1.5 flex justify-center pointer-events-none">
                  <div className="bg-cyan-500/20 border border-cyan-400/60 px-3 py-1 font-tech text-[10px] font-black text-cyan-200 tracking-wide animate-pulse">
                    👆 點擊或向上拖曳下方生字晶片空投指令
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 下半屏／右欄：實體軍工編號戰術手牌（微傾扇形擺放感；確保所有裝置 4 張手牌 100% 可見） */}
          <div
            className={
              isLandscapeWide
                ? 'col-span-5 min-h-0 overflow-y-auto flex flex-col justify-center space-y-2'
                : 'shrink-0 pt-1 space-y-1.5'
            }
          >
            <div className="flex items-center justify-between px-1 font-tech text-[9px] tracking-[0.2em] text-slate-400">
              <span>DRAG OR TAP TACTICAL WORD CARD</span>
              <span className="text-amber-300">COMBO x{combo}</span>
            </div>

            <div className={isLandscapeWide ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-2 sm:grid-cols-4 gap-2'}>
              {episode.wordCards.map((card, cIdx) => {
                const isDragging = draggingCard?.id === card.id;
                const isPruned = prunedWords.includes(card.word.toLowerCase());
                const tilt = cIdx % 2 === 0 ? '-rotate-[0.6deg]' : 'rotate-[0.6deg]';
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={resolving || isPruned}
                    onPointerDown={(e) => !isPruned && handleCardDown(e, card)}
                    onPointerMove={handleCardMove}
                    onPointerUp={(e) => !isPruned && handleCardUp(e, card)}
                    onPointerCancel={() => {
                      setDraggingCard(null);
                      setHoverTargetId(null);
                    }}
                    className={`touch-none select-none ${tilt} hover:rotate-0 relative overflow-hidden brushed-steel border-t-2 border-x border-b border-white/15 px-3 ${
                      isCompactHeight && !isLandscapeWide ? 'py-2' : 'py-3'
                    } text-left transition active:scale-95 ${
                      isPruned
                        ? 'opacity-25 line-through border-t-rose-500/40 cursor-not-allowed'
                        : isDragging
                        ? 'opacity-25 scale-95 border-amber-400 border-t-amber-400'
                        : 'border-t-cyan-400 hover:border-t-amber-400'
                    }`}
                  >
                    <div className="flex items-center justify-between font-tech text-[9px] text-slate-400 mb-1">
                      <span>CMD-0{cIdx + 1}</span>
                      <span className="text-amber-300 font-bold">{card.tag}</span>
                    </div>
                    <div className={`font-display font-black text-white tracking-wide ${isSP ? 'text-base' : 'text-sm'}`}>
                      {card.word}
                    </div>
                    <div className="font-tech text-[10px] text-cyan-300/80 uppercase mt-0.5">
                      {card.pos}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 拖拽中的實體浮動晶片卡 */}
          {draggingCard && (
            <div
              style={{ left: dragPos.x, top: dragPos.y }}
              className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 clip-chamfer-sm border-2 border-amber-400 bg-[#071525] px-5 py-2.5 shadow-[0_0_28px_rgba(251,191,36,0.75)] flex items-center gap-2"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="font-display text-sm font-black text-white tracking-wider">
                {draggingCard.word.toUpperCase()}
              </span>
            </div>
          )}
        </main>
        </>
      )}

      {/* === 階段 3：黑盒結算 === */}
      {phase === 'summary' && (
        <main className="relative z-20 flex-1 min-h-0 overflow-y-auto flex px-4 py-4 safe-bottom">
          <div className="my-auto mx-auto clip-chamfer w-full max-w-md brushed-steel border-t-4 border-cyan-400 p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.28em] text-emerald-400 font-bold">
              EXTRACTION CONFIRMED // {expMult > 1 ? `EXP BOOST x${expMult}` : 'VOCAB CLEAR'}
            </div>
            <h2 className="font-display text-2xl font-black text-white">
              {isBoss ? '生字領主擊破！' : 'ALL SQUADS SAFE'}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-black/50 border-l-2 border-amber-400 p-3 text-left">
                <div className="font-tech text-[9px] text-amber-300">CREDITS</div>
                <div className="font-display text-xl font-black text-amber-300">+{earnedCoins}</div>
              </div>
              <div className="bg-black/50 border-l-2 border-emerald-400 p-3 text-left">
                <div className="font-tech text-[9px] text-emerald-300">EXP 經驗</div>
                <div className="font-display text-xl font-black text-emerald-300">+{earnedExp}</div>
              </div>
              <div className="bg-black/50 border-l-2 border-cyan-400 p-3 text-left">
                <div className="font-tech text-[9px] text-cyan-300">PEAK COMBO</div>
                <div className="font-display text-xl font-black text-cyan-300">x{peakCombo}</div>
              </div>
            </div>

            {wrongNotes.length > 0 && (
              <div className="text-left border-t border-white/10 pt-3 space-y-1.5">
                <div className="font-tech text-[10px] text-amber-300 tracking-wider">DEBRIEF NOTES</div>
                {wrongNotes.map((w) => (
                  <div key={w.word} className="bg-black/45 px-3 py-2 text-xs text-slate-200">
                    <span className="font-display font-bold text-cyan-300 mr-2">{w.word}</span>
                    {w.hint}
                  </div>
                ))}
              </div>
            )}

            {!isRoguelite && !activeLaunch?.isDailyShift && (
              <button
                onClick={triggerChainNext}
                className="clip-chamfer-sm w-full bg-gradient-to-r from-amber-400 to-orange-400 py-3 font-display text-xs font-black text-slate-950 tracking-wider shadow-[0_0_20px_rgba(251,191,36,0.35)]"
              >
                ⚡ 連戰下一場生字作戰（下場 EXP +{Math.min(75, (chainCount + 1) * 25)}%！）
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
