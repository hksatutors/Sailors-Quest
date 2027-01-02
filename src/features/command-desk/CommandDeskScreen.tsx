import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Disc,
  Flag,
  Heart,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import {
  BossFinisherOverlay,
  CrimsonSlashSentence,
  DragSnapBlankZone,
  MechanicalDialPicker,
  RadarSniperPad,
  SemanticWireBoard,
} from '../../components/TactileGestures';
import {
  ADAPTIVE_TIMER_CONFIG,
  FACTION_META,
  getEnemyByMode,
  getOperatorDisplayUrl,
  MEDIA_ASSETS,
  STANCE_CONFIG,
} from '../../config/assets';
import { tickSkillCooldowns } from '../../config/operatorSkills';
import { TACTICAL_RELICS, type RelicId } from '../../config/roguelite';
import { useGameStore } from '../../stores/useGameStore';
import type { CombatStance, DialogueLine, Operator, QuestionItem } from '../../types/game';
import { haptics } from '../../utils/haptics';
import { BossArenaPanel, FreeCommandFinale } from './BossArenaPanel';

interface AnswerRecord {
  qId: string;
  isCorrect: boolean;
  doubleScore?: boolean;
  isNemesis?: boolean;
}

export const CommandDeskScreen: React.FC = () => {
  const {
    user,
    levelGroup,
    inventory,
    squadPresets,
    progress,
    activeLaunch,
    activeRun,
    rememberedStance,
    setRememberedStance,
    setView,
    recordEnemyKill,
    recordMissionCompletion,
    completeRunCombatNode,
    updateCoinsAndExp,
    consumeOverclockChip,
    applyServerUserSnapshot,
    refreshAllData,
    showToast,
  } = useGameStore();

  const mode = activeLaunch?.mode || 'vocab';
  const isBossMission = Boolean(activeLaunch?.isBossNode);
  const isEliteMission = Boolean(activeLaunch?.isEliteNode);
  const isRoguelite = Boolean(activeLaunch?.fromRogueliteRun && activeRun);
  const effectiveLevel = activeLaunch?.sector?.levelGroup || levelGroup || 'JS';
  const isSP = effectiveLevel === 'SP';
  const isWarmVocabSP = mode === 'vocab' && isSP;
  const isLightPaper = mode === 'grammar' || mode === 'listening' || isWarmVocabSP;

  const activeRelics: RelicId[] = isRoguelite && activeRun ? activeRun.relics : [];
  const hasRelic = (rid: RelicId) => activeRelics.includes(rid);
  const isGuardLocked = Boolean((isRoguelite && activeRun?.guardLocked) || hasRelic('berserker_chip'));

  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<QuestionItem[]>([]);
  const [showVocabPreview, setShowVocabPreview] = useState(false);

  const [idx, setIdx] = useState(0);
  const [playerHp, setPlayerHp] = useState(isRoguelite && activeRun ? activeRun.hullHp : isSP ? 4 : 3);
  const [shields, setShields] = useState(
    (activeLaunch?.startWithShield ? 1 : 0) + (isRoguelite && activeRun ? activeRun.shields : 0)
  );
  const [combo, setCombo] = useState(0);
  const [correctStreakForBattery, setCorrectStreakForBattery] = useState(0);
  const [timeAnchorUsed, setTimeAnchorUsed] = useState(false);
  const [results, setResults] = useState<AnswerRecord[]>([]);
  const [bonusCoins, setBonusCoins] = useState(0);
  const [squadSp, setSquadSp] = useState<Record<string, number>>({});
  const [skillCooldowns, setSkillCooldowns] = useState<Record<string, number>>({});
  const [skillUsedThisTurn, setSkillUsedThisTurn] = useState(false);
  const [prunedOptions, setPrunedOptions] = useState<string[]>([]);
  const [skillHint, setSkillHint] = useState<string | null>(null);
  const [relicFlash, setRelicFlash] = useState<string | null>(null);
  const [cutinOp, setCutinOp] = useState<Operator | null>(null);

  const [locked, setLocked] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [stampOverlay, setStampOverlay] = useState<string | null>(null);
  const [enemyHit, setEnemyHit] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [unscramblePicked, setUnscramblePicked] = useState<string[]>([]);
  const [forgeIndex, setForgeIndex] = useState(0);
  const [showBossFinisher, setShowBossFinisher] = useState(false);
  const [showSquadDeploy, setShowSquadDeploy] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);
  const [damagePop, setDamagePop] = useState<{ id: number; text: string; tone: 'crit' | 'hit' | 'miss' | 'shield' } | null>(null);

  const [showReportDrawer, setShowReportDrawer] = useState(false);
  const [reportNote, setReportNote] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioHasPlayedOnce, setAudioHasPlayedOnce] = useState(false);

  const [phase, setPhase] = useState<'playing' | 'free_command' | 'summary'>('playing');
  const [summaryData, setSummaryData] = useState<{
    earnedCoins: number;
    earnedExp: number;
    accuracy: number;
    grade: 'S' | 'A' | 'B';
    unlockedAchievements: string[];
  } | null>(null);

  const [timeLeft, setTimeLeft] = useState(30);
  const [maxTime, setMaxTime] = useState(30);
  const timerRef = useRef<number | null>(null);

  const effectiveStance: CombatStance =
    isGuardLocked && rememberedStance === 'guard' ? 'normal' : rememberedStance;

  const triggerRelicNotice = (msg: string) => {
    setRelicFlash(msg);
    setTimeout(() => setRelicFlash(null), 2600);
  };

  const battleSquad = useMemo(() => {
    const ids =
      squadPresets.activeIndex === 2
        ? squadPresets.preset2
        : squadPresets.activeIndex === 3
        ? squadPresets.preset3
        : squadPresets.preset1;
    const mapped = ids
      .map((cid) => inventory.find((o) => o.cardId === cid))
      .filter((o): o is Operator => Boolean(o));
    return mapped.length > 0 ? mapped.slice(0, 5) : inventory.slice(0, 5);
  }, [inventory, squadPresets]);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    setLoading(true);
    const desiredCount = isBossMission ? 4 : isEliteMission ? 5 : 4;
    apiClient
      .fetchMissionQuestions({
        studentId: user.studentId,
        mode,
        count: desiredCount,
        ignoreSRS: !activeLaunch?.isUrgentNemesis,
        moduleFilter: activeLaunch?.moduleFilter || '',
        isGuest: Boolean(user.isGuest),
        levelGroup: effectiveLevel,
      })
      .then((res) => {
        if (!mounted) return;
        const list = res.missionData || [];
        setQueue(list);
        setLoading(false);
        if (mode === 'vocab' && list.length > 0) setShowVocabPreview(true);
        else if (list.length > 0) {
          setShowSquadDeploy(true);
          setTimeout(() => setShowSquadDeploy(false), 900);
        }

        if (isBossMission) {
          // 預留 Boss 出場挑釁語音掛載位（檔案未上傳時優雅靜音不報錯）
          audioEngine.playDirectUrl(MEDIA_ASSETS.bossVoices[mode], 1.0);
        }

        const overclock = consumeOverclockChip();
        const extraSp = activeLaunch?.startWithExtraSp || 0;
        const initSp: Record<string, number> = {};
        battleSquad.forEach((op) => {
          initSp[op.cardId] = overclock ? op.chargeCost : Math.min(op.chargeCost, extraSp);
        });
        setSquadSp(initSp);
        if (battleSquad.some((o) => o.factionKey === 'Prometheus')) setShields((s) => s + 1);
      });
    return () => {
      mounted = false;
      audioEngine.stopVoice();
    };
  }, [user?.studentId, mode, isBossMission]);

  const currentQ = queue[idx] || null;
  const currentEnemy = useMemo(
    () => getEnemyByMode(mode, isBossMission ? 'boss' : 'minion', idx),
    [mode, isBossMission, idx]
  );

  const parsedQ = useMemo(() => {
    if (!currentQ) return null;
    const rawType = String(currentQ.Type || currentQ.type || (mode === 'vocab' ? 'VOCAB_PLAN' : 'MCQ'))
      .trim()
      .toUpperCase();
    const rawQText = String(currentQ.Question || currentQ.question || '').trim();
    const targetAnswer = String(
      mode === 'vocab' ? currentQ.Vocabulary || currentQ.Answer || '' : currentQ.Answer || currentQ.answer || ''
    ).trim();

    let exampleEn = '';
    let exampleZh = '';
    if (currentQ.Example) {
      try {
        const parsed = JSON.parse(currentQ.Example);
        exampleEn = parsed.en || '';
        exampleZh = parsed.zh || '';
      } catch {
        exampleEn = currentQ.Example;
      }
    }

    let dialogue: DialogueLine[] = [];
    const rawDiag = currentQ.Dialogue || currentQ.dialogue || '';
    if (rawDiag) {
      try {
        const d = JSON.parse(rawDiag);
        if (Array.isArray(d)) dialogue = d;
      } catch {}
    }

    const rawDist = String(currentQ.Distractors || currentQ.distractors || '').trim();
    let distArr: string[] = [];
    if (rawDist) {
      distArr = rawDist
        .split(rawDist.includes('|') ? '|' : ',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (mode === 'vocab') {
      distArr = queue
        .map((item) => String(item.Vocabulary || '').trim())
        .filter((w) => w && w.toLowerCase() !== targetAnswer.toLowerCase())
        .slice(0, 3);
      if (distArr.length < 3) distArr = [...distArr, 'adaptable', 'temporary', 'fragile'].slice(0, 3);
    }

    const options = Array.from(new Set([targetAnswer, ...distArr].filter(Boolean)))
      .slice(0, 4)
      .sort(() => 0.5 - Math.random());

    // 🕸️ 語境神經網（Semantic Web）：於生字第 2 / 4 題若有搭配詞時啟動，跳脫純選擇題！
    const collocList = String(currentQ.Collocation || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const useSemanticWeb = mode === 'vocab' && !isBossMission && idx % 2 === 1 && collocList.length >= 2;
    const semanticNodes = useSemanticWeb
      ? [
          { text: collocList[0], isCorrect: true },
          { text: collocList[1], isCorrect: true },
          { text: `forget ${targetAnswer} easily`, isCorrect: false },
          { text: `unrelated noise signal`, isCorrect: false },
        ].sort(() => 0.5 - Math.random())
      : [];

    const isLongQuestion =
      rawType === 'MINI_CLOZE' || rawType === 'PARAPHRASE_MATCH' || rawQText.length > 90 || dialogue.length > 2;

    return {
      rawType,
      rawQText,
      targetAnswer,
      exampleEn,
      exampleZh,
      dialogue,
      options,
      isLongQuestion,
      useSemanticWeb,
      semanticNodes,
    };
  }, [currentQ, mode, queue, idx, isBossMission]);

  useEffect(() => {
    if (!parsedQ || showVocabPreview || phase !== 'playing') return;
    setLocked(false);
    setLastCorrect(null);
    setStampOverlay(null);
    setEnemyHit(false);
    setSkillHint(null);
    setTypedAnswer('');
    setUnscramblePicked([]);
    setForgeIndex(0);
    setShowReportDrawer(false);
    setReportSent(false);
    setReportNote('');
    setAudioHasPlayedOnce(mode !== 'listening');

    // ✂️ 遺物「司書紅筆・過載版」自動排除 1 個錯誤選項
    if (hasRelic('crimson_pen') && parsedQ.options.length > 2) {
      const firstWrong = parsedQ.options.find(
        (o) => o.toLowerCase() !== parsedQ.targetAnswer.toLowerCase()
      );
      setPrunedOptions(firstWrong ? [firstWrong] : []);
      if (firstWrong) triggerRelicNotice('✂️ 司書紅筆觸發：已自動排除 1 個錯項！');
    } else {
      setPrunedOptions([]);
    }

    // 分齡動態限時 + 精英/事件/遺物調整
    const cfg = ADAPTIVE_TIMER_CONFIG[effectiveLevel];
    const baseSec = parsedQ.isLongQuestion ? cfg.longSec : cfg.normalSec;
    const moodMult = user?.mood === '攰到抽筋' || user?.mood === '壓力爆煲' ? 1.3 : 1.0;
    const stanceMult = STANCE_CONFIG[effectiveStance].timeMult;
    const eliteMult = isEliteMission ? 0.8 : 1.0;
    const eventPenalty = isRoguelite && activeRun?.nextTimePenalty ? 1 - activeRun.nextTimePenalty : 1.0;
    let finalSec = Math.round(baseSec * moodMult * stanceMult * eliteMult * eventPenalty);
    if (hasRelic('crimson_pen')) finalSec -= 4;
    if (hasRelic('retro_head') && mode === 'listening') finalSec += 4;
    finalSec = Math.max(10, finalSec);
    setMaxTime(finalSec);
    setTimeLeft(finalSec);
  }, [idx, showVocabPreview, phase, parsedQ?.targetAnswer]);

  useEffect(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (loading || showVocabPreview || locked || phase !== 'playing' || !parsedQ) return;
    if (mode === 'listening' && (!audioHasPlayedOnce || audioPlaying)) return;

    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [loading, showVocabPreview, locked, phase, mode, audioHasPlayedOnce, audioPlaying, idx]);

  const handleTimeout = () => {
    if (locked || !parsedQ) return;
    if (hasRelic('time_anchor') && !timeAnchorUsed) {
      setTimeAnchorUsed(true);
      setTimeLeft(Math.round(maxTime * 0.6));
      haptics.unlock();
      audioEngine.playSfx('skill_cast');
      triggerRelicNotice('⏳ 時間錨定儀觸發！時光倒流延長作答時間！');
      return;
    }
    if (effectiveStance === 'guard' || shields > 0 || isSP) {
      if (shields > 0 && effectiveStance !== 'guard') setShields((s) => s - 1);
      haptics.warning();
      audioEngine.playSfx('shield_block');
      showToast(isSP ? '⏳ 時間到了！高小保護盾擋下攻擊，睇下解釋再繼續！' : '🛡️ 護盾／穩守章擋下超時反擊！');
      finalizeTurn(false, 0, true);
    } else {
      finalizeTurn(false, 0, false);
    }
  };

  const finalizeTurn = (isCorrect: boolean, extraTurnCoins = 0, shieldAbsorbed = false) => {
    if (locked || !currentQ || !parsedQ) return;

    // ⏳ 遺物「時間錨定儀」：首次答錯免費重答一次！
    if (!isCorrect && !shieldAbsorbed && hasRelic('time_anchor') && !timeAnchorUsed) {
      setTimeAnchorUsed(true);
      haptics.unlock();
      audioEngine.playSfx('skill_cast');
      triggerRelicNotice('⏳ 時間錨定儀觸發！時光倒流免費重答一次！');
      showToast('⏳ 時間錨定儀已抵消失誤，請重新作答！');
      return;
    }

    setLocked(true);
    setLastCorrect(isCorrect);
    audioEngine.stopVoice();

    const cfg = ADAPTIVE_TIMER_CONFIG[effectiveLevel];
    const isCounterWindow = timeLeft >= maxTime - cfg.counterSec;

    if (isCorrect) {
      const isCrit = isCounterWindow || effectiveStance === 'overcharge' || hasRelic('berserker_chip');
      if (isCrit) {
        haptics.critical();
        audioEngine.playSfx('hit_critical');
      } else {
        haptics.stamp();
        audioEngine.playSfx('hit_normal');
      }
      audioEngine.playSfx('stamp');
      setEnemyHit(true);
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 350);
      const dmgVal = (isCrit ? 420 : 240) + combo * 45;
      setDamagePop({
        id: Date.now(),
        text: isCrit ? `-${dmgVal} CRIT!` : `-${dmgVal}`,
        tone: isCrit ? 'crit' : 'hit',
      });
      setTimeout(() => setDamagePop(null), 950);
      setStampOverlay(STANCE_CONFIG[effectiveStance].stampText);

      const killRes = recordEnemyKill(currentEnemy.id);
      if (killRes.isFirstKill) {
        showToast(`📖 圖鑑首殺解鎖【${currentEnemy.name}】！額外 +${killRes.reward} 信用點！`);
      }

      let gained = extraTurnCoins;
      if (effectiveStance === 'overcharge') gained += 12;
      else if (isCounterWindow) gained += 4;
      if (hasRelic('berserker_chip')) gained += 18;
      if (hasRelic('retro_head') && mode === 'listening') gained += 10;
      if (hasRelic('sonar_lens') && isCounterWindow) gained += 10;
      if (currentQ._isNemesis) {
        gained += 30;
        showToast('💥 VENGEANCE EXECUTED！宿敵清算成功 (+30 賞金)！');
      }
      if (gained > 0) setBonusCoins((b) => b + gained);
      if (effectiveStance !== 'guard') setCombo((c) => c + 1);

      // 🔋 遺物「超導電池」：每對 2 題隨機 1 名幹員滿 SP
      const nextStreak = correctStreakForBattery + 1;
      setCorrectStreakForBattery(nextStreak);
      const spGain = effectiveStance === 'hack' ? 2 : 1;
      setSquadSp((prev) => {
        const next = { ...prev };
        battleSquad.forEach((op) => {
          if ((skillCooldowns[op.cardId] || 0) <= 0) {
            next[op.cardId] = Math.min(op.chargeCost, (next[op.cardId] || 0) + spGain);
          }
        });
        if (hasRelic('super_battery') && nextStreak % 2 === 0 && battleSquad.length > 0) {
          const readyPool = battleSquad.filter((op) => (skillCooldowns[op.cardId] || 0) <= 0);
          const lucky = (readyPool.length > 0 ? readyPool : battleSquad)[
            Math.floor(Math.random() * Math.max(1, readyPool.length || battleSquad.length))
          ];
          next[lucky.cardId] = lucky.chargeCost;
          triggerRelicNotice(`🔋 超導電池觸發！${lucky.nameZh} SP 直接回滿！`);
        }
        return next;
      });
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      setCombo(0);
      setStampOverlay('REJECTED');
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 350);
      if (!shieldAbsorbed && effectiveStance !== 'guard') {
        if (shields > 0) {
          setShields((s) => s - 1);
          setDamagePop({ id: Date.now(), text: '🛡️ SHIELD BLOCK', tone: 'shield' });
          setTimeout(() => setDamagePop(null), 950);
          showToast('🛡️ 重工護盾抵消了本次傷害！');
        } else {
          setDamageFlash(true);
          setTimeout(() => setDamageFlash(false), 450);
          setDamagePop({ id: Date.now(), text: 'MISS! -1 HP', tone: 'miss' });
          setTimeout(() => setDamagePop(null), 950);
          const dmg = effectiveStance === 'overcharge' || hasRelic('berserker_chip') ? 2 : 1;
          setPlayerHp((hp) => Math.max(0, hp - dmg));
        }
      } else {
        setDamagePop({ id: Date.now(), text: '🛡️ GUARDED', tone: 'shield' });
        setTimeout(() => setDamagePop(null), 950);
      }
    }

    setResults((prev) => [
      ...prev,
      {
        qId: currentQ.Question_ID,
        isCorrect,
        doubleScore: isCorrect && (effectiveStance === 'overcharge' || Boolean(currentQ._isNemesis)),
        isNemesis: Boolean(currentQ._isNemesis),
      },
    ]);
  };

  const handleSubmitOption = (val: string) => {
    if (locked || !parsedQ) return;
    const cleanVal = val.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '').trim().toLowerCase();
    const cleanTarget = parsedQ.targetAnswer.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '').trim().toLowerCase();
    finalizeTurn(cleanVal === cleanTarget);
  };

  const castOperatorSkill = (op: Operator) => {
    if (locked || !parsedQ) return;
    const cd = skillCooldowns[op.cardId] || 0;
    if (cd > 0) {
      showToast(`⏳ ${op.nameZh} 技能冷卻中（尚餘 ${cd} 回合）`);
      return;
    }
    if (skillUsedThisTurn) {
      showToast('⚠️ 本題已施放過主動技，下一題可再使用！');
      return;
    }
    const curSp = squadSp[op.cardId] || 0;
    if (curSp < op.chargeCost) {
      showToast(`⚡ ${op.nameZh} SP 充能中 (${curSp}/${op.chargeCost})：${FACTION_META[op.factionKey].dossierAbility}`);
      return;
    }
    haptics.critical();
    audioEngine.playSfx('skill_cast');
    setSquadSp((prev) => ({ ...prev, [op.cardId]: 0 }));
    setSkillCooldowns((prev) => ({ ...prev, [op.cardId]: op.factionKey === 'Guild' ? 3 : 2 }));
    setSkillUsedThisTurn(true);
    setCutinOp(op);
    setTimeout(() => setCutinOp(null), 1150);

    if (op.factionKey === 'URC') {
      const hint =
        currentQ?.Root ||
        currentQ?.Explanation ||
        `首字母 ${parsedQ.targetAnswer.slice(0, 1).toUpperCase()}...（共 ${parsedQ.targetAnswer.length} 字母）`;
      setSkillHint(`🏛️ URC 情報共振：${hint}`);
    } else if (op.factionKey === 'Scribes') {
      const wrongs = parsedQ.options.filter((o) => o.toLowerCase() !== parsedQ.targetAnswer.toLowerCase());
      setPrunedOptions(wrongs.slice(0, 2));
      setSkillHint('📜 司書誤差校對：已剔除 2 個干擾選項！');
    } else if (op.factionKey === 'Guild') {
      setSkillHint(`⚔️ 傭兵戰術狙擊：目標鎖定【${parsedQ.targetAnswer}】！`);
      setTimeout(() => finalizeTurn(true, 8), 450);
    } else {
      setShields((s) => s + 1);
      setSkillHint('⚙️ 重工裝甲共振：展開 1 層容錯保護封條！');
    }
  };

  const handleNext = () => {
    audioEngine.playSfx('next');
    setSkillCooldowns((prev) => tickSkillCooldowns(prev));
    setSkillUsedThisTurn(false);
    if (playerHp <= 0 && isRoguelite) {
      completeMission(false);
      return;
    }
    if (idx + 1 < queue.length) setIdx((i) => i + 1);
    else if (isBossMission) setShowBossFinisher(true);
    else completeMission(false);
  };

  const completeMission = async (freeCmdPassed: boolean) => {
    if (!user) return;
    setPhase('summary');
    audioEngine.playSfx('clear');
    const correctCount = results.filter((r) => r.isCorrect).length;
    const total = Math.max(1, results.length);
    const accuracy = Math.round((correctCount / total) * 100);
    const grade: 'S' | 'A' | 'B' = accuracy >= 90 ? 'S' : accuracy >= 70 ? 'A' : 'B';
    const nemesisCleared = results.filter((r) => r.isCorrect && r.isNemesis).length;

    const submitRes = await apiClient.submitMissionResults({
      studentId: user.studentId,
      results: results.map((r) => ({ qId: r.qId, isCorrect: r.isCorrect, doubleScore: r.doubleScore })),
      missionType: mode === 'vocab' ? 'vocab_basic' : mode,
      resonance: {
        coinMult: activeLaunch?.coinBonusMult || 1.0,
        expMult: isBossMission ? 1.25 : 1.0,
        isDailyShift: Boolean(activeLaunch?.isDailyShift),
      },
      isGuest: Boolean(user.isGuest),
    });

    const totalEarnedCoins = (submitRes.earnedCoins || correctCount * 15) + bonusCoins + (freeCmdPassed ? 35 : 0);
    const totalEarnedExp = (submitRes.earnedExp || correctCount * 50) + (freeCmdPassed ? 80 : 0);

    // 若來自 Roguelite 遠征，將本戰結果回傳遠征狀態（觸發 3 選 1 遺物與倍率推進）
    if (isRoguelite && activeLaunch?.nodeId) {
      updateCoinsAndExp(0, totalEarnedExp);
      completeRunCombatNode(activeLaunch.nodeId, {
        earnedCoins: totalEarnedCoins,
        remainingHp: playerHp,
        isBoss: isBossMission,
        isElite: isEliteMission,
      });
    } else {
      updateCoinsAndExp(totalEarnedCoins, totalEarnedExp);
    }

    if (submitRes.updatedUser) {
      applyServerUserSnapshot(submitRes.updatedUser);
    }
    if (!user.isGuest) {
      void refreshAllData();
    }

    const unlocked = recordMissionCompletion({
      sectorId: activeLaunch?.sector?.sectorId,
      nodeId: activeLaunch?.nodeId,
      accuracy,
      isBoss: isBossMission,
      nemesisCleared,
      freeCommandPassed: freeCmdPassed,
    });

    setSummaryData({ earnedCoins: totalEarnedCoins, earnedExp: totalEarnedExp, accuracy, grade, unlockedAchievements: unlocked });
  };

  const handlePlayListening = (rate: number) => {
    if (!currentQ || !parsedQ) return;
    setAudioPlaying(true);
    audioEngine.playListeningTrack(currentQ.audioUrl, parsedQ.dialogue, rate, Boolean(user?.isGuest), () => {
      setAudioPlaying(false);
      setAudioHasPlayedOnce(true);
    });
  };

  const handleReportIssue = async (issueType: string) => {
    if (!user || !currentQ || !parsedQ) return;
    await apiClient.reportQuestionIssue({
      studentId: user.studentId,
      studentName: user.name,
      missionType: mode,
      badgeType: parsedQ.rawType,
      questionId: currentQ.Question_ID,
      questionText: parsedQ.rawQText || parsedQ.exampleEn || currentQ.Vocabulary || '',
      targetAnswer: parsedQ.targetAnswer,
      issueType,
      note: reportNote,
      isGuest: Boolean(user.isGuest),
    });
    setReportSent(true);
    showToast('🚩 已回報至導師試算表！');
  };

  // === 世界背景：支援 SP 高小溫暖明亮繪本配色 ===
  const worldBgClass = isWarmVocabSP
    ? 'bg-gradient-to-b from-[#0f3458] via-[#174870] to-[#0c2640]'
    : mode === 'vocab'
    ? 'world-vocab-bg'
    : mode === 'grammar'
    ? 'world-grammar-bg'
    : 'world-listening-bg';

  const worldVideoSrc =
    mode === 'vocab'
      ? MEDIA_ASSETS.videos.vocab
      : mode === 'grammar'
      ? MEDIA_ASSETS.videos.grammar
      : MEDIA_ASSETS.videos.listening;

  if (loading) {
    return (
      <div className={`h-full w-full flex flex-col items-center justify-center ${worldBgClass} text-cyan-300 font-tech`}>
        <div className="w-10 h-10 rounded-full border-4 border-cyan-400/20 border-t-cyan-400 animate-spin mb-3" />
        <div className="text-xs tracking-[0.25em]">DECRYPTING TACTICAL FEED...</div>
      </div>
    );
  }

  if (queue.length === 0) {
    return (
      <div className={`h-full w-full flex flex-col items-center justify-center ${worldBgClass} p-6 text-center`}>
        <h2 className="font-display text-xl font-black text-white mb-2">SECTOR CLEARED</h2>
        <p className="text-xs text-slate-300 mb-4">此戰區今日已清空所有待複習數據碎片。</p>
        <button
          onClick={() => setView('starmap')}
          className="clip-chamfer-sm bg-cyan-400 px-6 py-3 text-xs font-display font-black text-slate-950"
        >
          返回死海星圖
        </button>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full flex flex-col overflow-hidden ${worldBgClass} ${screenShake ? 'animate-screen-shake' : ''}`}>
      {/* 受擊紅邊閃光 */}
      {damageFlash && (
        <div className="pointer-events-none fixed inset-0 z-50 border-[8px] border-rose-500/80 bg-rose-600/20" />
      )}

      {/* ⚡ 0.85s 小隊列陣出擊閃屏（強化抽卡幹員存在感） */}
      <AnimatePresence>
        {showSquadDeploy && battleSquad.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-50 bg-[#040a14]/88 backdrop-blur-sm flex flex-col items-center justify-center px-4"
          >
            <div className="font-tech text-[11px] tracking-[0.35em] text-cyan-300 font-black mb-3">
              N.O.A.H. TACTICAL SQUAD DEPLOYED
            </div>
            <div className="flex items-end justify-center gap-2 max-w-md">
              {battleSquad.slice(0, 4).map((op, oi) => (
                <motion.div
                  key={op.cardId}
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: oi * 0.06 }}
                  className="clip-chamfer-sm w-20 h-28 border border-cyan-400/60 bg-slate-950 overflow-hidden shadow-[0_0_20px_rgba(0,229,255,0.35)]"
                >
                  <img
                    src={getOperatorDisplayUrl(op, progress.operatorTrust[op.cardId]?.equippedSkin || 'DEFAULT')}
                    alt={op.nameZh}
                    className="w-full h-full object-cover object-top"
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <video
        autoPlay
        loop
        muted
        playsInline
        className={`fixed inset-0 h-full w-full object-cover pointer-events-none ${
          mode === 'grammar' ? 'opacity-15 mix-blend-screen' : mode === 'listening' ? 'opacity-20 sepia' : 'opacity-25'
        }`}
        src={worldVideoSrc}
      />

      {/* 遺物即時觸發橫幅 */}
      <AnimatePresence>
        {relicFlash && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-14 left-1/2 -translate-x-1/2 z-40 bg-amber-400 text-slate-950 px-4 py-1.5 font-bold text-xs shadow-xl border border-white"
          >
            {relicFlash}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 全屏幹員技能 Cut-in */}
      <AnimatePresence>
        {cutinOp && (
          <motion.div
            initial={{ opacity: 0, x: 90 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -90 }}
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/75 backdrop-blur-sm"
          >
            <div className="relative w-full max-w-lg h-56 overflow-hidden border-y-2 border-amber-400 bg-gradient-to-r from-slate-950 via-cyan-950 to-slate-950 flex items-center px-6">
              <img
                src={cutinOp.skillImageUrl || cutinOp.imageUrl}
                alt={cutinOp.nameZh}
                className="h-52 object-contain drop-shadow-[0_0_24px_rgba(0,229,255,0.7)]"
              />
              <div className="ml-4">
                <div className="font-tech text-[11px] text-amber-300 font-bold tracking-[0.2em]">
                  {FACTION_META[cutinOp.factionKey].icon} OVERDRIVE SKILL
                </div>
                <div className="font-display text-2xl font-black text-white mt-0.5">{cutinOp.activeSkill}</div>
                <div className="text-xs text-cyan-200 mt-1">{cutinOp.nameZh}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 💀 Boss 破防終結技：2 秒全屏「SLICE!」橫斬處決 */}
      {showBossFinisher && (
        <BossFinisherOverlay
          bossName={currentEnemy.name}
          bossImg={currentEnemy.imageUrl}
          onComplete={(finisherBonus) => {
            setShowBossFinisher(false);
            if (finisherBonus > 0) setBonusCoins((b) => b + finisherBonus);
            setPhase('free_command');
          }}
        />
      )}

      {/* 頂部戰術 HUD（含本局遺物小圖標列） */}
      <header className="relative z-20 px-4 py-2.5 safe-top border-b border-white/10 bg-black/55 backdrop-blur-md flex items-center justify-between gap-2">
        <button
          onClick={() => {
            audioEngine.stopVoice();
            setView('starmap');
          }}
          className="inline-flex items-center gap-1 text-xs font-bold text-rose-300"
        >
          <ArrowLeft className="w-4 h-4" /> 撤退
        </button>

        <div className="flex items-center gap-2 font-tech text-xs">
          <span className="font-display font-black text-cyan-300">
            0{idx + 1}/0{queue.length}
          </span>
          <span className="flex items-center gap-0.5 text-rose-400">
            <Heart className="w-3.5 h-3.5 fill-rose-400" /> {playerHp}
          </span>
          {shields > 0 && (
            <span className="flex items-center gap-0.5 text-sky-300">
              <Shield className="w-3.5 h-3.5" /> {shields}
            </span>
          )}
          <span className="text-amber-300 font-bold">x{combo}</span>
          {activeRelics.length > 0 && (
            <span className="hidden sm:inline-flex gap-0.5 border-l border-white/15 pl-2">
              {activeRelics.map((rid) => (
                <span key={rid} title={TACTICAL_RELICS.find((r) => r.id === rid)?.name}>
                  {TACTICAL_RELICS.find((r) => r.id === rid)?.icon}
                </span>
              ))}
            </span>
          )}
        </div>

        <div
          className={`flex items-center gap-1 px-2.5 py-1 font-tech text-xs font-black border ${
            mode === 'listening' && !audioHasPlayedOnce
              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
              : timeLeft <= 7
              ? 'border-rose-500 bg-rose-500/30 text-rose-100 animate-pulse'
              : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          {mode === 'listening' && !audioHasPlayedOnce ? '待機' : `${timeLeft}s`}
        </div>
      </header>

      {/* 📡 戰前敵情生字攻略本 */}
      {showVocabPreview && (
        <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4 max-w-xl w-full mx-auto">
          <div
            className={`clip-chamfer p-5 space-y-3 ${
              isWarmVocabSP
                ? 'bg-[#fffaf0]/95 text-[#13293d] border-2 border-amber-400 shadow-2xl'
                : 'desk-vocab-surface text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between border-b border-current/20 pb-2">
              <span className="font-tech text-[11px] tracking-[0.2em] text-amber-500 font-black flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> ENEMY WEAKNESS INTEL // 戰前生字攻略
              </span>
              <span className="font-tech text-[10px] font-bold">{isSP ? '🌞 高小清晰版' : `${queue.length} KEYS`}</span>
            </div>
            <p className="text-xs opacity-80">開戰前 20 秒速覽敵方詞彙弱點，記熟即可一擊批簽擊破！</p>

            <div className="space-y-2 max-h-[54vh] overflow-y-auto pr-1">
              {queue.map((item) => (
                <div
                  key={item.Question_ID}
                  className={`border-l-4 border-cyan-500 px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                    isWarmVocabSP ? 'bg-sky-50/90' : 'bg-black/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-display font-black tracking-wide ${isSP ? 'text-base text-sky-700' : 'text-sm text-cyan-300'}`}>
                        {item.Vocabulary}
                      </span>
                      <span className="font-tech text-[10px] opacity-65">{item.POS || item.Part_of_Speech || 'word'}</span>
                      {item._isNemesis && (
                        <span className="bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold text-white">🔴 宿敵</span>
                      )}
                    </div>
                    <div className={`${isSP ? 'text-sm font-bold' : 'text-xs'} mt-0.5`}>{item.Meaning}</div>
                    {item.Root && <div className="text-[10px] text-amber-600 dark:text-amber-300 mt-0.5">🧬 {item.Root}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSpeechSmart(item.Vocabulary || '', {
                        directUrl: item.audioUrl,
                        isWord: true,
                        rate: 0.96,
                        gender: 'Female',
                      });
                    }}
                    className="p-2 border border-cyan-500/40 bg-cyan-500/15 text-cyan-500 shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                haptics.tap();
                audioEngine.playSfx('click');
                setShowVocabPreview(false);
                setShowSquadDeploy(true);
                setTimeout(() => setShowSquadDeploy(false), 850);
              }}
              className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 to-sky-400 py-3.5 font-display text-xs font-black tracking-[0.2em] text-slate-950"
            >
              DEPLOY ORDERS // 開始批簽作戰計劃書
            </button>
          </div>
        </main>
      )}

      {/* === 主戰鬥舞台＋三科世界工作台 === */}
      {!showVocabPreview && phase === 'playing' && currentQ && parsedQ && (
        <main className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-2.5 space-y-2.5 max-w-2xl w-full mx-auto pb-10 safe-bottom">
          {/* 1. 前線實時觀景窗（手機短屏自動收斂高度，確保下方選項與解析一覽無遺） */}
          <div className="relative h-28 sm:h-40 bg-black/75 border-y border-white/20 overflow-hidden flex items-center justify-center">
            {currentQ.ImageUrl && (
              <img src={currentQ.ImageUrl} alt="Scene" className="absolute inset-0 w-full h-full object-cover opacity-40" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/50" />
            <div className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-400/70" />
            <div className="pointer-events-none absolute top-2 right-14 w-4 h-4 border-t-2 border-r-2 border-cyan-400/70" />

            <div className="absolute top-2.5 left-4 z-10 flex items-center gap-1.5">
              <span className="font-tech text-[10px] font-bold bg-black/75 border-l-2 border-rose-500 px-2 py-0.5 text-white">
                {isBossMission ? 'BOSS' : isEliteMission ? 'ELITE' : currentEnemy.code} // {currentEnemy.name}
              </span>
              {currentQ._isNemesis && (
                <span className="bg-rose-600 px-1.5 py-0.5 font-tech text-[9px] font-black text-white animate-pulse">
                  NEMESIS 2x
                </span>
              )}
            </div>

            <img
              src={currentEnemy.imageUrl}
              alt={currentEnemy.name}
              className={`relative z-10 h-24 sm:h-36 object-contain transition-all duration-300 ${
                enemyHit ? 'scale-125 opacity-10 -translate-y-4' : 'animate-enemy-hover'
              }`}
            />

            {/* 暴擊傷害浮字彈出 */}
            {damagePop && (
              <div
                key={damagePop.id}
                className={`animate-damage-float pointer-events-none absolute z-30 font-display text-2xl font-black tracking-wider drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] ${
                  damagePop.tone === 'crit'
                    ? 'text-amber-300'
                    : damagePop.tone === 'hit'
                    ? 'text-cyan-300'
                    : damagePop.tone === 'shield'
                    ? 'text-sky-300'
                    : 'text-rose-400'
                }`}
              >
                {damagePop.text}
              </div>
            )}

            {stampOverlay && (
              <div
                className={`animate-stamp-slam absolute z-20 border-4 px-5 py-1.5 font-display text-sm font-black tracking-[0.2em] backdrop-blur-sm ${
                  lastCorrect ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100' : 'border-rose-400 bg-rose-500/30 text-rose-100'
                }`}
              >
                {stampOverlay}
              </div>
            )}

            <div className="absolute right-1.5 top-1.5 bottom-1.5 z-20 flex flex-col justify-center gap-1">
              {battleSquad.slice(0, 4).map((op) => {
                const sp = squadSp[op.cardId] || 0;
                const cd = skillCooldowns[op.cardId] || 0;
                const ready = cd <= 0 && !skillUsedThisTurn && sp >= op.chargeCost;
                const skin = progress.operatorTrust[op.cardId]?.equippedSkin || 'DEFAULT';
                return (
                  <button
                    key={op.cardId}
                    type="button"
                    onClick={() => castOperatorSkill(op)}
                    className={`relative w-11 h-9 overflow-hidden border transition ${
                      ready
                        ? 'border-amber-400 shadow-[0_0_14px_rgba(241,196,15,0.9)] -translate-x-1'
                        : cd > 0
                        ? 'border-slate-700 opacity-50 grayscale'
                        : 'border-white/20 opacity-85'
                    }`}
                  >
                    <img src={getOperatorDisplayUrl(op, skin)} alt={op.nameZh} className="w-full h-full object-cover object-top" />
                    <div className="absolute inset-x-0 bottom-0 bg-black/80 font-tech text-[8px] text-center text-amber-300">
                      {cd > 0 ? `CD ${cd}` : ready ? '⚡CAST' : `${sp}/${op.chargeCost}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. 記憶戰術授權章切換條 */}
          <div className="flex gap-1 overflow-x-auto">
            {(['normal', 'overcharge', 'guard', 'hack'] as CombatStance[]).map((st) => {
              const disabledStance = locked || (st === 'guard' && isGuardLocked);
              const active = effectiveStance === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={disabledStance}
                  onClick={() => {
                    haptics.tap();
                    audioEngine.playSfx('click');
                    setRememberedStance(st);
                  }}
                  className={`shrink-0 px-2.5 py-1 text-[10px] font-bold border transition ${
                    active
                      ? 'border-amber-400 bg-amber-400 text-slate-950 font-black'
                      : 'border-white/15 bg-black/50 text-slate-300'
                  } disabled:opacity-35`}
                >
                  {STANCE_CONFIG[st].label} {st === 'guard' && isGuardLocked ? '🔒' : ''}
                </button>
              );
            })}
          </div>

          {skillHint && (
            <div className="border-l-4 border-amber-400 bg-amber-950/85 px-3 py-2 text-xs font-bold text-amber-100">
              {skillHint}
            </div>
          )}

          {/* 3. 三科視覺世界工作台（含高小 SP 溫暖明亮主題） */}
          <div
            className={`relative p-4 space-y-3 ${
              isWarmVocabSP
                ? 'clip-chamfer bg-[#fffaf0]/96 text-[#102a43] border-2 border-amber-400 shadow-2xl'
                : mode === 'vocab'
                ? 'clip-chamfer desk-vocab-surface text-slate-100'
                : mode === 'grammar'
                ? 'desk-grammar-blueprint'
                : 'desk-listening-paper'
            }`}
          >
            {/* 專屬標頭 */}
            {mode === 'vocab' && (
              <div className={`flex items-center justify-between border-b pb-2 ${isWarmVocabSP ? 'border-amber-300' : 'border-cyan-400/25'}`}>
                <div>
                  <div className={`font-tech text-[9px] tracking-[0.22em] font-bold ${isWarmVocabSP ? 'text-amber-600' : 'text-cyan-300'}`}>
                    {isWarmVocabSP ? 'STORYBOOK RECON // 溫暖高小版' : 'ENDFIELD TACTICAL ORDER'}
                  </div>
                  <div className="font-display text-sm font-black">
                    {parsedQ.useSemanticWeb ? '🕸️ 語境神經網連線' : '📡 偵察作戰計劃書'}
                  </div>
                </div>
                <span className={`font-tech text-[10px] px-2 py-0.5 border ${isWarmVocabSP ? 'border-sky-400 bg-sky-100 text-sky-800' : 'border-cyan-400/40 bg-cyan-400/15 text-cyan-200'}`}>
                  {parsedQ.useSemanticWeb ? 'SEMANTIC WEB' : parsedQ.rawType}
                </span>
              </div>
            )}

            {mode === 'grammar' && (
              <div className="flex items-center justify-between border-b-2 border-[#0284c7] pb-2">
                <div>
                  <div className="font-tech text-[9px] tracking-[0.2em] text-[#0369a1] font-bold">
                    ARCHITECTURAL BLUEPRINT // DWG {currentQ.Question_ID}
                  </div>
                  <div className="font-serif-tc text-base font-black text-[#0c2340]">
                    {parsedQ.rawType === 'SENTENCE_FORGE' ? '🎛️ 活體語句組裝台（時態調頻）' : '🏛️ 火力協議除錯藍圖'}
                  </div>
                </div>
                <div className="border border-[#0284c7] px-2 py-0.5 font-tech text-[10px] font-bold text-[#0369a1]">
                  {parsedQ.rawType}
                </div>
              </div>
            )}

            {mode === 'listening' && (
              <div className="flex items-center justify-between border-b-2 border-dashed border-[#9a6b38] pb-2">
                <div>
                  <div className="font-dossier text-[10px] tracking-[0.18em] text-[#7c4a1d]">
                    CLASSIFIED INTERCEPT // FILE #{currentQ.Question_ID}
                  </div>
                  <div className="font-serif-tc text-base font-black text-[#2b1d12]">📁 記憶終端絕密截聽卷宗</div>
                </div>
                <span className="border-2 border-[#b91c1c] text-[#b91c1c] px-2 py-0.5 font-dossier text-[10px] font-black -rotate-6">
                  TOP SECRET
                </span>
              </div>
            )}

            {/* 📼 Listening 復古雙輪旋轉卡帶機 */}
            {mode === 'listening' && (
              <div className="bg-[#241911] text-[#f3e6cc] border-2 border-[#7c5329] p-3 space-y-2 shadow-inner">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc className={`w-6 h-6 text-amber-400 ${audioPlaying ? 'animate-tape-spin' : ''}`} />
                    <div className="h-3 w-20 bg-black/60 border border-amber-700/60 flex items-center justify-center font-tech text-[8px] text-amber-300">
                      {audioPlaying ? '● PLAYING' : currentQ.audioUrl ? 'R2 TAPE' : 'SYNTH LOG'}
                    </div>
                    <Disc className={`w-6 h-6 text-amber-400 ${audioPlaying ? 'animate-tape-spin' : ''}`} />
                  </div>
                  <span className="font-tech text-[9px] text-amber-300/80">播完開始計時</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      audioEngine.stopVoice();
                      setAudioPlaying(false);
                      handlePlayListening(1.0);
                    }}
                    className="bg-[#513521] border border-amber-400/70 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-600/30 flex items-center justify-center gap-1"
                    title="即時回帶重播"
                  >
                    <RotateCcw className="w-3 h-3" /> 回帶
                  </button>
                  {[
                    { label: '1.0x', rate: 1.0 },
                    { label: '0.85x', rate: 0.85 },
                    { label: '0.7x', rate: 0.7 },
                  ].map((b) => (
                    <button
                      key={b.rate}
                      type="button"
                      disabled={audioPlaying}
                      onClick={() => handlePlayListening(b.rate)}
                      className="bg-[#3d291a] border border-amber-500/60 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-600/30 disabled:opacity-45 flex items-center justify-center gap-1"
                    >
                      <Play className="w-3 h-3" /> {b.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 題幹呈現區（生字拖曳／拉線組件已內建專屬題幹，其餘題型顯示於此） */}
            {!(mode === 'vocab' && !isBossMission && !locked) && (
              <div className={`${isSP ? 'text-base' : 'text-sm'} leading-relaxed ${mode === 'listening' ? 'font-dossier' : 'font-medium'}`}>
                {mode === 'vocab' ? (
                  <div className="space-y-1.5">
                    <div className={`text-xs font-bold ${isWarmVocabSP ? 'text-amber-700' : 'text-amber-300'}`}>
                      目標詞義弱點：{currentQ.Meaning}（{currentQ.POS || currentQ.Part_of_Speech || 'word'}）
                    </div>
                    <div className={`p-3 border-l-2 border-cyan-500 ${isWarmVocabSP ? 'bg-sky-50 text-[#0c2340] font-semibold' : 'bg-black/45 text-white'}`}>
                      {(parsedQ.exampleEn || `Select the English cipher for "${currentQ.Meaning}".`).replace(/\[.*?\]/g, ' ______ ')}
                    </div>
                  </div>
                ) : parsedQ.rawType === 'PARAPHRASE_MATCH' ? (
                  <div className={`p-3 border ${mode === 'grammar' ? 'bg-white/85 border-[#0284c7]/40 text-[#0c2340]' : 'bg-[#f8efe0] border-[#b48a54] text-[#2b1d12]'}`}>
                    {parsedQ.rawQText.split(/(\[.*?\])/g).map((part, i) =>
                      part.startsWith('[') && part.endsWith(']') ? (
                        <span key={i} className="underline decoration-rose-600 decoration-2 text-rose-700 font-black px-1">
                          {part.slice(1, -1)}
                        </span>
                      ) : (
                        <span key={i}>{part}</span>
                      )
                    )}
                  </div>
                ) : (
                  <div className={`p-3 border ${mode === 'grammar' ? 'bg-white/90 border-[#0284c7]/40 text-[#0c2340] font-semibold' : 'bg-[#f9f1e2] border-[#b48a54] text-[#2b1d12]'}`}>
                    {parsedQ.rawType === 'EXTRA_WORD_STRIKE' || parsedQ.rawType === 'BUG_HUNTER'
                      ? '✂️ 發現語法入侵贅字！請於下方用朱砂紅筆一刀劃除多餘字詞：'
                      : parsedQ.rawType === 'SENTENCE_FORGE'
                      ? parsedQ.rawQText.replace(/\[.*?\]/g, `【 ${parsedQ.options[forgeIndex % parsedQ.options.length]} 】`)
                      : parsedQ.rawQText.replace(/\[.*?\]/g, ' ______ ')}
                  </div>
                )}
              </div>
            )}

            {/* 互動答題操作區（全手勢升級！） */}
            {!locked && (
              <>
                {isBossMission ? (
                  <BossArenaPanel
                    key={currentQ.Question_ID}
                    mode={mode}
                    question={currentQ}
                    questionType={parsedQ.rawType}
                    rawQuestionText={parsedQ.rawQText}
                    options={parsedQ.options.filter((o) => !prunedOptions.includes(o))}
                    prunedOptions={prunedOptions}
                    correctAnswer={parsedQ.targetAnswer}
                    forgeIndex={forgeIndex}
                    onChangeForgeIndex={(nextIdx) => setForgeIndex(nextIdx)}
                    bossArmorLeft={Math.max(1, queue.length - results.filter((r) => r.isCorrect).length)}
                    bossArmorMax={queue.length}
                    bossTaunt={activeLaunch?.sector?.arc?.bossTaunt}
                    isSP={isSP}
                    onResolve={(ok, extra) => finalizeTurn(ok, extra)}
                  />
                ) : parsedQ.useSemanticWeb ? (
                  /* 🕸️ 生字招牌互動：真・手指拉線連線 (Draw-to-Link) */
                  <SemanticWireBoard
                    key={currentQ.Question_ID}
                    targetWord={parsedQ.targetAnswer}
                    meaning={currentQ.Meaning || ''}
                    nodes={parsedQ.semanticNodes}
                    isWarmSP={isWarmVocabSP}
                    onSubmitLinks={(linkedTexts) => {
                      const allCorrect =
                        linkedTexts.length >= 2 &&
                        linkedTexts.every((txt) => parsedQ.semanticNodes.find((n) => n.text === txt)?.isCorrect);
                      finalizeTurn(allCorrect, allCorrect ? 8 : 0);
                    }}
                  />
                ) : mode === 'vocab' ? (
                  /* 📡 生字招牌互動：真・戰術晶片拖曳嵌入空位 (Drag & Snap) */
                  <DragSnapBlankZone
                    key={currentQ.Question_ID}
                    sentence={parsedQ.exampleEn || `Select the English cipher for "${currentQ.Meaning}".`}
                    meaning={currentQ.Meaning || ''}
                    pos={currentQ.POS || currentQ.Part_of_Speech || 'word'}
                    options={parsedQ.options}
                    prunedOptions={prunedOptions}
                    isWarmSP={isWarmVocabSP}
                    onSelectWord={(word) => handleSubmitOption(word)}
                  />
                ) : parsedQ.rawType === 'SENTENCE_FORGE' ? (
                  /* 🎛️ 文法工程藍圖招牌互動：真・機械密碼滾輪 (Drag-to-Dial) */
                  <MechanicalDialPicker
                    key={currentQ.Question_ID}
                    options={parsedQ.options}
                    valueIndex={forgeIndex}
                    onChangeIndex={(nextIdx) => setForgeIndex(nextIdx)}
                    onConfirm={(selectedVal) => handleSubmitOption(selectedVal)}
                  />
                ) : parsedQ.rawType === 'EXTRA_WORD_STRIKE' || parsedQ.rawType === 'BUG_HUNTER' ? (
                  /* 🖌️ 文法招牌互動：真・朱砂筆一刀橫劃切除 (Swipe-to-Slash) */
                  <CrimsonSlashSentence
                    key={currentQ.Question_ID}
                    sentence={parsedQ.rawQText}
                    onStrikeWord={(word) => handleSubmitOption(word)}
                  />
                ) : parsedQ.rawType === 'TFNG' || parsedQ.rawType === 'T/F/NG' ? (
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { val: 'True', label: 'CONFIRMED // 情報屬實 (TRUE)', cls: 'border-[#15803d] text-[#14532d] bg-[#dcfce7]/80 hover:bg-[#bbf7d0]' },
                      { val: 'False', label: 'COMPROMISED // 情報造假 (FALSE)', cls: 'border-[#b91c1c] text-[#7f1d1d] bg-[#fee2e2]/80 hover:bg-[#fecaca]' },
                      { val: 'Not Given', label: 'UNVERIFIED // 無從考證 (NOT GIVEN)', cls: 'border-[#57534e] text-[#292524] bg-[#e7e5e4]/80 hover:bg-[#d6d3d1]' },
                    ].map((st) => (
                      <button
                        key={st.val}
                        type="button"
                        onClick={() => handleSubmitOption(st.val)}
                        className={`border-2 py-3 px-4 text-left font-dossier text-xs font-black tracking-wider active:scale-[0.98] transition ${st.cls}`}
                      >
                        🔖 蓋章：{st.label}
                      </button>
                    ))}
                  </div>
                ) : parsedQ.rawType === 'UNSCRAMBLE' ? (
                  <div className="space-y-2.5">
                    <div className="min-h-12 border-2 border-dashed border-[#0284c7]/50 bg-white/80 p-2 flex flex-wrap gap-1.5">
                      {unscramblePicked.map((w, wi) => (
                        <button
                          key={wi}
                          type="button"
                          onClick={() => setUnscramblePicked((prev) => prev.filter((_, i) => i !== wi))}
                          className="bg-[#0284c7] px-2.5 py-1 text-xs font-bold text-white"
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedQ.targetAnswer
                        .split(/\s+/)
                        .sort()
                        .map((w, wi) => (
                          <button
                            key={wi}
                            type="button"
                            onClick={() => setUnscramblePicked((prev) => [...prev, w])}
                            className="border border-[#0284c7]/40 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0c2340]"
                          >
                            {w}
                          </button>
                        ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSubmitOption(unscramblePicked.join(' '))}
                      className="w-full bg-[#0284c7] py-2.5 text-xs font-display font-black text-white tracking-widest"
                    >
                      CONFIRM BLUEPRINT // 確認重組
                    </button>
                  </div>
                ) : mode === 'listening' ? (
                  /* 🎯 聆聽招牌互動：真・拖曳雷達準星瞄準狙擊 (Drag Crosshair) */
                  <RadarSniperPad
                    key={currentQ.Question_ID}
                    options={parsedQ.options}
                    prunedOptions={prunedOptions}
                    isSP={isSP}
                    onFireOption={(opt) => handleSubmitOption(opt)}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {parsedQ.options.map((opt, oIdx) => {
                      const isPruned = prunedOptions.includes(opt);
                      const letters = ['A', 'B', 'C', 'D'];
                      const btnTheme = isPruned
                        ? 'opacity-30 line-through border-slate-500/30'
                        : 'border-2 border-[#0284c7]/40 bg-white/90 text-[#0c2340] hover:border-[#0284c7] hover:bg-sky-50';
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={isPruned}
                          onClick={() => handleSubmitOption(opt)}
                          className={`px-3.5 py-3 text-left ${isSP ? 'text-sm' : 'text-xs'} font-bold flex items-center gap-2.5 transition active:scale-[0.98] ${btnTheme}`}
                        >
                          <span className="w-6 h-6 font-tech text-[11px] font-black flex items-center justify-center shrink-0 bg-[#0284c7] text-white">
                            {letters[oIdx] || oIdx + 1}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {mode === 'vocab' && !isBossMission && !parsedQ.useSemanticWeb && (
                  <div className="pt-1 flex gap-2">
                    <input
                      type="text"
                      value={typedAnswer}
                      onChange={(e) => setTypedAnswer(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && typedAnswer.trim() && handleSubmitOption(typedAnswer)}
                      placeholder="或手動輸入英文密鑰拼寫..."
                      className={`flex-1 border-b px-3 py-2 text-xs font-tech focus:outline-none ${
                        isWarmVocabSP ? 'border-sky-400 bg-white text-[#0c2340]' : 'border-cyan-400/40 bg-black/45 text-white'
                      }`}
                    />
                    {typedAnswer.trim() && (
                      <button
                        type="button"
                        onClick={() => handleSubmitOption(typedAnswer)}
                        className="bg-cyan-400 px-4 text-xs font-display font-black text-slate-950"
                      >
                        SEND
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {/* 結算覆盤與錯題回報 */}
            {locked && (
              <motion.div
                ref={(el) => {
                  if (el) {
                    window.requestAnimationFrame(() =>
                      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                    );
                  }
                }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`border-l-4 p-3.5 space-y-2.5 ${
                  lastCorrect
                    ? isLightPaper
                      ? 'border-emerald-600 bg-emerald-100/90 text-emerald-950'
                      : 'border-emerald-400 bg-emerald-950/60 text-emerald-100'
                    : isLightPaper
                    ? 'border-rose-600 bg-rose-100/90 text-rose-950'
                    : 'border-rose-500 bg-rose-950/60 text-rose-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-black">
                    {lastCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>{lastCorrect ? '指令核准・目標擊破！' : '指令偏差・已收入覆盤'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSpeechSmart(parsedQ.targetAnswer, {
                        directUrl: mode === 'vocab' ? currentQ.audioUrl : undefined,
                        isWord: mode === 'vocab',
                        rate: 0.94,
                        gender: 'Female',
                      });
                    }}
                    className="border border-current px-2 py-0.5 text-[11px] font-bold flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" /> 發音
                  </button>
                </div>

                <div className="text-xs font-bold">
                  標準密鑰：<span className="underline">{parsedQ.targetAnswer}</span>
                </div>
                {(currentQ.Explanation || currentQ.explanation || parsedQ.exampleZh) && (
                  <div className="text-xs leading-relaxed opacity-90">
                    {currentQ.Explanation || currentQ.explanation || parsedQ.exampleZh}
                  </div>
                )}

                {mode === 'listening' && parsedQ.dialogue.length > 0 && (
                  <div className="bg-black/10 p-2.5 space-y-1 max-h-32 overflow-y-auto text-xs">
                    <div className="font-tech text-[10px] font-bold opacity-75">點擊任意一句重播：</div>
                    {parsedQ.dialogue.map((l, li) => (
                      <div
                        key={li}
                        onClick={() =>
                          audioEngine.playSpeechSmart(l.text_en, {
                            rate: 0.94,
                            gender: l.role.toLowerCase().includes('f') ? 'Female' : 'Male',
                          })
                        }
                        className="cursor-pointer hover:underline py-0.5"
                      >
                        <strong>{l.role}:</strong> {l.text_en.replace(/[\[\]]/g, '')}
                        {l.text_zh && <span className="block text-[11px] opacity-75">{l.text_zh}</span>}
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-1 border-t border-current/15">
                  {reportSent ? (
                    <div className="text-[11px] font-bold">✅ 已回報至導師試算表</div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowReportDrawer((v) => !v)}
                        className="text-[11px] font-bold opacity-80 hover:opacity-100 flex items-center gap-1"
                      >
                        <Flag className="w-3 h-3" /> 回報此題異常 ({currentQ.Question_ID})
                      </button>
                      {showReportDrawer && (
                        <div className="mt-2 space-y-1.5 bg-black/15 p-2">
                          <input
                            type="text"
                            value={reportNote}
                            onChange={(e) => setReportNote(e.target.value)}
                            placeholder="補充備註（選填）"
                            className="w-full border border-current/30 bg-white/85 text-slate-900 px-2.5 py-1 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-1">
                            {['答案或解釋有誤', '題目形式不符', '語音或圖片異常', '其他顯示 Bug'].map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => handleReportIssue(t)}
                                className="border border-current/40 py-1 text-[10px] font-bold"
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="clip-chamfer-sm w-full bg-slate-950 text-cyan-300 border border-cyan-400/60 py-3 font-display text-xs font-black tracking-[0.18em]"
                >
                  {idx + 1 < queue.length ? 'NEXT ORDER // 下一份指令 ➔' : isBossMission ? 'FINAL AI COMMAND ➔' : 'COMPLETE SHIFT // 結算 ➔'}
                </button>
              </motion.div>
            )}
          </div>
        </main>
      )}

      {/* Boss 壓軸：艦長自由英文指令 */}
      {phase === 'free_command' && user && (
        <main className="relative z-10 flex-1 overflow-y-auto px-4 py-6 max-w-xl w-full mx-auto flex items-center">
          <FreeCommandFinale
            studentId={user.studentId}
            levelGroup={effectiveLevel}
            isGuest={Boolean(user.isGuest)}
            targetKeywords={queue
              .map((q) => String(q.Vocabulary || q.Answer || '').trim())
              .filter((w) => w.length > 2 && !w.includes(' '))}
            theme={activeLaunch?.sector?.theme || 'DeadNet_Sector'}
            onComplete={(passed) => completeMission(passed)}
          />
        </main>
      )}

      {/* 收工打卡評級單 */}
      {phase === 'summary' && summaryData && (
        <main className="relative z-10 flex-1 overflow-y-auto px-4 py-6 max-w-md w-full mx-auto flex items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="clip-chamfer w-full border border-amber-400/55 bg-[#081322]/95 p-6 text-center space-y-4 shadow-2xl"
          >
            <div className="font-tech text-[11px] tracking-[0.25em] text-cyan-300 font-bold">
              {isRoguelite ? 'NODE CLEARED // 返回星圖抽遺物' : 'SHIFT COMPLETE // 執勤評級單'}
            </div>
            <div className="inline-flex items-center justify-center w-24 h-24 border-4 border-amber-400 bg-amber-400/15 font-display text-5xl font-black text-amber-300">
              {summaryData.grade}
            </div>
            <div className="text-sm text-slate-300">
              指令準確率 <strong className="text-white font-tech">{summaryData.accuracy}%</strong> • 今日紅印已蓋章
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="border-l-2 border-amber-400 bg-black/50 p-3 text-left">
                <div className="font-tech text-[10px] text-amber-300">{isRoguelite ? '遠征累積幣' : 'CREDITS EARNED'}</div>
                <div className="font-display text-2xl font-black text-amber-300">+{summaryData.earnedCoins}</div>
              </div>
              <div className="border-l-2 border-cyan-400 bg-black/50 p-3 text-left">
                <div className="font-tech text-[10px] text-cyan-300">SYNC EXP</div>
                <div className="font-display text-2xl font-black text-cyan-300">+{summaryData.earnedExp}</div>
              </div>
            </div>

            {summaryData.unlockedAchievements.length > 0 && (
              <div className="border border-emerald-400/45 bg-emerald-500/15 p-2.5 text-xs text-emerald-200 flex items-center justify-center gap-1.5 font-bold">
                <Sparkles className="w-4 h-4 text-amber-300" /> 解鎖 {summaryData.unlockedAchievements.length} 枚新成就勳章！
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => setView('starmap')}
                className="clip-chamfer-sm bg-cyan-400 py-3 font-display text-xs font-black text-slate-950"
              >
                {isRoguelite ? '✨ 返回星圖揀遺物' : '繼續深潛推關'}
              </button>
              <button
                onClick={() => setView('lobby')}
                className="border border-white/20 bg-black/50 py-3 text-xs font-bold text-white"
              >
                返回艦橋大廳
              </button>
            </div>
          </motion.div>
        </main>
      )}
    </div>
  );
};
