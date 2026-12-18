import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Heart,
  HelpCircle,
  Paperclip,
  ScanLine,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { MissionCutInBanner } from '../../components/AmbientHudFx';
import { AirlockShutterOverlay, TacticalRubberStamp } from '../../components/GameProps';
import { RollingNumber } from '../../components/RollingNumber';
import {
  hasSeenModeTutorial,
  ModeTutorialOverlay,
} from '../../components/ModeTutorialOverlay';
import { BossFinisherOverlay } from '../../components/TactileGestures';
import { getEnemyByMode } from '../../config/assets';
import { getFullModePack } from '../../config/episodesData';
import { useGameStore } from '../../stores/useGameStore';
import type { GateEpisode, GateVisitorCase } from '../../types/episodes';
import { haptics } from '../../utils/haptics';

/**
 * 方向 E（商業手遊美術重製版）：N.O.A.H. 防彈玻璃安檢亭 ＋ 實體紙張戰報 ＋ 橡皮印章
 * - 全屏手繪工業防彈安檢亭 (./scenes/airlock_booth.jpg)＋鋼鐵百葉氣密閘門動畫
 * - 歸艦幹員大半身立於防彈玻璃之後，揭穿偽裝時 Glitch 碎裂變出病毒真身並降下封鎖閘門
 * - 下半部為微傾實體米色紙質檔案（紅筆劃線圈出文法破綻）＋ 兩枚立體海關印章（零原生 Emoji！）
 */
export const GateInspectorScreen: React.FC = () => {
  const {
    user,
    levelGroup,
    activeLaunch,
    activeRun,
    setView,
    completeRunCombatNode,
    recordMissionCompletion,
    recordEnemyKill,
    updateCoinsAndExp,
  } = useGameStore();

  const effectiveLevel = activeLaunch?.sector?.levelGroup || levelGroup || 'JS';
  const isSP = effectiveLevel === 'SP';
  const isBoss = Boolean(activeLaunch?.isBossNode);
  const isRoguelite = Boolean(activeLaunch?.fromRogueliteRun && activeRun);

  const pack = useMemo(() => getFullModePack(effectiveLevel), [effectiveLevel]);
  const [episode, setEpisode] = useState<GateEpisode>(pack.gate);
  const cases: GateVisitorCase[] = isBoss ? episode.bossLayers : episode.visitors;
  const bossEnemy = useMemo(() => getEnemyByMode('grammar', 'boss', 0), []);
  const attemptResultsRef = useRef<Array<{ qId: string; isCorrect: boolean }>>([]);

  useEffect(() => {
    let cancelled = false;
    setEpisode(pack.gate);
    if (!user || user.isGuest) return;
    apiClient
      .fetchGateEpisode(user.studentId, activeLaunch?.moduleFilter || '', false, effectiveLevel)
      .then((res) => {
        if (!cancelled) setEpisode(res.episode);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.studentId, user?.isGuest, activeLaunch?.moduleFilter, effectiveLevel, pack.gate]);

  const [phase, setPhase] = useState<'inspect' | 'lever' | 'finisher' | 'summary'>('inspect');
  const [showTutorial, setShowTutorial] = useState(!hasSeenModeTutorial('gate'));
  const [idx, setIdx] = useState(0);
  const [hp, setHp] = useState(isRoguelite && activeRun ? activeRun.hullHp : isSP ? 4 : 3);
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [shake, setShake] = useState(false);

  const [taggedWordIdx, setTaggedWordIdx] = useState<number | null>(null);
  const [verdictStamp, setVerdictStamp] = useState<'APPROVED' | 'CAPTURED' | null>(null);
  const [shutterClosed, setShutterClosed] = useState(false);
  const [revealedMonster, setRevealedMonster] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{ ok: boolean; title: string; detail: string; reaction: string } | null>(null);
  const [debriefLog, setDebriefLog] = useState<Array<{ agent: string; note: string; ok: boolean }>>([]);

  const paperRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [trail, setTrail] = useState<Array<{ x: number; y: number }>>([]);
  const slashingRef = useRef(false);

  const [leverPull, setLeverPull] = useState(0);
  const leverStartY = useRef<number | null>(null);

  const currentCase = cases[idx] || null;
  const words = useMemo(
    () => (currentCase ? currentCase.reportSentence.split(/\s+/).filter(Boolean) : []),
    [currentCase]
  );

  const cleanWord = (w: string) => w.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '').toLowerCase();

  const findWordAt = (clientX: number, clientY: number): number | null => {
    for (let i = 0; i < wordRefs.current.length; i++) {
      const el = wordRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left - 3 && clientX <= r.right + 3 && clientY >= r.top - 3 && clientY <= r.bottom + 3) {
        return i;
      }
    }
    return null;
  };

  const handleVerdict = (decision: 'APPROVE' | 'CAPTURE') => {
    if (!currentCase || feedbackBanner) return;
    haptics.stamp();
    audioEngine.playSfx('stamp');

    const pickedWord = taggedWordIdx !== null ? words[taggedWordIdx] || '' : '';
    const isCorrectDecision =
      (decision === 'CAPTURE' && currentCase.isImpostor) || (decision === 'APPROVE' && !currentCase.isImpostor);

    const exactFlawTagged =
      currentCase.isImpostor &&
      currentCase.flawWord &&
      cleanWord(pickedWord) === cleanWord(currentCase.flawWord);

    setVerdictStamp(decision === 'CAPTURE' ? 'CAPTURED' : 'APPROVED');

    if (currentCase.isImpostor && decision === 'CAPTURE') {
      setRevealedMonster(true);
      setTimeout(() => {
        setShutterClosed(true);
        audioEngine.playSfx('shutter_slam');
      }, 240);
      setShake(true);
      setTimeout(() => setShake(false), 350);
      haptics.critical();
      audioEngine.playSfx('hit_critical');
      const bonus = exactFlawTagged ? 38 : 26;
      setEarnedCoins((c) => c + bonus);
      setCaughtCount((n) => n + 1);
      setFeedbackBanner({
        ok: true,
        title: exactFlawTagged ? `IMPOSTOR CAPTURED // 精準標記破綻 +${bonus} CR` : `IMPOSTOR CAPTURED // 成功攔截 +${bonus} CR`,
        detail: currentCase.explanationZh,
        reaction: currentCase.caughtReactionEn,
      });
    } else if (!currentCase.isImpostor && decision === 'APPROVE') {
      audioEngine.playSfx('clear');
      setEarnedCoins((c) => c + 24);
      setCaughtCount((n) => n + 1);
      setFeedbackBanner({
        ok: true,
        title: 'CLEARANCE GRANTED // 真幹員安全歸艦 +24 CR',
        detail: currentCase.explanationZh,
        reaction: currentCase.approvedReactionEn,
      });
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      setShake(true);
      setTimeout(() => setShake(false), 350);
      setHp((h) => Math.max(1, h - 1));
      if (currentCase.isImpostor) setRevealedMonster(true);
      setFeedbackBanner({
        ok: false,
        title: currentCase.isImpostor ? 'SECURITY BREACH // 漏放了偽裝假幹員' : 'FALSE ARREST // 誤攔了真正的友軍',
        detail: currentCase.explanationZh,
        reaction: currentCase.isImpostor ? currentCase.approvedReactionEn : currentCase.caughtReactionEn,
      });
    }

    attemptResultsRef.current.push({ qId: currentCase.id, isCorrect: isCorrectDecision });
    setDebriefLog((prev) => [
      ...prev,
      { agent: currentCase.agentNameZh, note: currentCase.explanationZh, ok: isCorrectDecision },
    ]);
  };

  const advanceNextVisitor = () => {
    haptics.tap();
    audioEngine.playSfx('paper_flip');
    setTaggedWordIdx(null);
    setVerdictStamp(null);
    setShutterClosed(false);
    setRevealedMonster(false);
    setFeedbackBanner(null);

    if (idx + 1 < cases.length) {
      setIdx((i) => i + 1);
    } else if (isBoss) {
      audioEngine.playSfx('boss_alarm');
      setPhase('lever');
    } else {
      finishShift(0);
    }
  };

  const finishShift = (extraBonus = 0) => {
    const finalCoins = earnedCoins + extraBonus + (isBoss ? 65 : 30);
    const finalExp = isBoss ? 230 : 150;
    const acc = Math.round((caughtCount / Math.max(1, cases.length)) * 100);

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
          missionType: 'grammar',
          isGuest: false,
        })
        .catch(() => {});
    }
    setEarnedCoins(finalCoins);
    audioEngine.playSfx('clear');
    setPhase('summary');
  };

  const polyPoints = trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className={`relative h-full w-full flex flex-col bg-[#080d14] overflow-hidden ${shake ? 'animate-screen-shake' : ''}`}>
      {/* 全屏手繪防彈玻璃安檢亭背景 */}
      <img
        src="./scenes/airlock_booth.jpg"
        alt="Airlock Booth"
        className="fixed inset-0 h-full w-full object-cover opacity-80 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-black/55 via-transparent to-[#060a10]/95 pointer-events-none" />
      <MissionCutInBanner
        code={isBoss ? 'SECURITY ALERT // BOSS' : `CHECKPOINT // ${episode.shiftCode}`}
        title={isBoss ? 'MASTER DOPPELGANGER' : 'AIRLOCK INSPECTION'}
        danger={isBoss}
      />
      <ModeTutorialOverlay
        mode="gate"
        levelGroup={effectiveLevel}
        open={showTutorial}
        onClose={() => setShowTutorial(false)}
      />

      {phase === 'finisher' && (
        <BossFinisherOverlay
          bossName={episode.bossDoppelgangerName}
          bossImg={episode.bossMonsterUrl}
          onComplete={(bonus) => finishShift(bonus)}
        />
      )}

      {/* 極簡安檢站頂條 */}
      <header className="relative z-30 px-4 pt-3 pb-2 safe-top flex items-center justify-between">
        <button
          onClick={() => setView(isRoguelite ? 'starmap' : 'lobby')}
          className="inline-flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> EXIT
        </button>

        <div className="bg-black/65 backdrop-blur-md border border-white/15 px-3 py-1.5 font-tech text-[10px] tracking-[0.2em] text-sky-300 font-bold flex items-center gap-1.5">
          <ScanLine className="w-3.5 h-3.5 text-amber-400" />
          {isBoss ? `DOPPELGANGER // LAYER ${idx + 1}/3` : `${episode.shiftCode} // ${idx + 1}/${cases.length}`}
        </div>

        <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1.5 font-tech text-xs">
          <span className="flex items-center gap-1 text-rose-400 font-bold">
            <Heart className="w-3.5 h-3.5 fill-rose-400" /> {hp}
          </span>
          <span className="text-amber-300 font-black">
            <RollingNumber value={earnedCoins} prefix="+" />
          </span>
          <button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="text-slate-300 hover:text-sky-300 pl-1 border-l border-white/15"
            aria-label="Tutorial"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* === 階段 1：上窗防彈玻璃安檢 ｜ 下桌實體檔案紙與橡皮印章 === */}
      {phase === 'inspect' && currentCase && (
        <main className="relative z-20 flex-1 flex flex-col justify-between max-w-2xl w-full mx-auto px-3 pb-4 safe-bottom overflow-hidden">
          {/* 上半屏：強化防彈觀察窗（大半身立繪站於窗後！） */}
          <div className="relative flex-1 min-h-[210px] max-h-[310px] border-2 border-slate-600/80 bg-black/35 overflow-hidden flex items-end justify-center shadow-[inset_0_0_40px_rgba(0,0,0,0.85)]">
            {/* 垂直掃描光束 */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-cyan-400/20 to-transparent animate-scan-beam" />

            {/* 左上金屬名牌 */}
            <div className="absolute top-3 left-3 z-20 bg-[#070e18]/85 border-l-2 border-amber-400 px-3 py-1.5 backdrop-blur-md">
              <div className="font-tech text-[9px] tracking-[0.2em] text-amber-300 font-bold">
                {currentCase.agentCode}
              </div>
              <div className="text-xs font-black text-white">{isSP ? currentCase.agentNameZh : currentCase.agentNameEn}</div>
              {isSP && <div className="text-[10px] text-slate-400">{currentCase.missionSummaryZh}</div>}
            </div>

            {/* 窗後大半身角色（Boss 模式雙生對質） */}
            {isBoss && !revealedMonster ? (
              <div className="relative z-10 flex items-end justify-center gap-4 h-full pt-4">
                <img
                  src={currentCase.portraitUrl}
                  alt="Twin A"
                  className="h-[92%] object-contain object-bottom opacity-85"
                />
                <div className="mb-20 bg-rose-600 px-2 py-0.5 font-display text-[10px] font-black text-white tracking-widest">
                  TWIN
                </div>
                <img
                  src={currentCase.portraitUrl}
                  alt="Twin B"
                  className="h-[92%] object-contain object-bottom scale-x-[-1] drop-shadow-[0_0_18px_rgba(244,63,94,0.65)]"
                />
              </div>
            ) : (
              <motion.img
                key={revealedMonster ? 'monster' : currentCase.id}
                initial={revealedMonster ? { scale: 1.25, opacity: 0 } : { y: 24, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={revealedMonster ? currentCase.disguiseMonsterUrl : currentCase.portraitUrl}
                alt={currentCase.agentNameZh}
                className={`relative z-10 h-[94%] object-contain object-bottom ${
                  revealedMonster ? 'drop-shadow-[0_0_28px_rgba(244,63,94,0.85)]' : 'drop-shadow-[0_8px_24px_rgba(0,0,0,0.9)]'
                }`}
              />
            )}

            {/* 工業鋼鐵百葉氣密閘門（拘捕時轟然降落！） */}
            <AirlockShutterOverlay closed={shutterClosed} label="IMPOSTOR CONTAINED" />

            {/* 窗沿對講字幕 */}
            <div className="absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-4 py-2 text-xs text-slate-200 italic">
              &ldquo;{feedbackBanner ? feedbackBanner.reaction : currentCase.agentLineEn}&rdquo;
            </div>

            {/* 紅綠實體印章蓋印動畫 */}
            {verdictStamp && (
              <div
                className={`animate-stamp-slam absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 border-4 px-6 py-2 font-display text-xl font-black tracking-[0.26em] ${
                  verdictStamp === 'APPROVED'
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-300'
                    : 'border-rose-500 bg-rose-950/80 text-rose-200'
                }`}
              >
                {verdictStamp}
              </div>
            )}
          </div>

          {/* 下半屏：安檢桌面（實體微斜米色檔案紙 ＋ 立體橡皮印章） */}
          <div className="pt-3 space-y-3">
            {/* 實體紙質報告（無 AI 框感，純打字機紙紋＋迴紋針） */}
            <div className="relative -rotate-[0.4deg] paper-dossier-surface text-[#1c1917] px-4 pt-3.5 pb-4 border border-[#c8bca6]">
              <Paperclip className="absolute -top-2.5 right-5 w-6 h-6 text-slate-600 rotate-12" />

              <div className="flex items-center justify-between border-b border-[#1c1917]/20 pb-1.5 mb-2.5">
                <span className="font-tech text-[9px] tracking-[0.22em] text-[#57534e] font-bold">
                  DEBRIEF LOG #{currentCase.agentCode} // SWIPE OR TAP FLAW
                </span>
                {taggedWordIdx !== null && !feedbackBanner && (
                  <button
                    type="button"
                    onClick={() => setTaggedWordIdx(null)}
                    className="font-tech text-[9px] font-black text-rose-700 underline"
                  >
                    CLEAR MARK ({words[taggedWordIdx]})
                  </button>
                )}
              </div>

              <div
                ref={paperRef}
                onPointerDown={(e) => {
                  if (feedbackBanner) return;
                  const box = paperRef.current?.getBoundingClientRect();
                  if (!box) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  slashingRef.current = true;
                  setTrail([{ x: e.clientX - box.left, y: e.clientY - box.top }]);
                  const hit = findWordAt(e.clientX, e.clientY);
                  if (hit !== null) {
                    haptics.tap();
                    setTaggedWordIdx((prev) => (prev === hit ? null : hit));
                  }
                }}
                onPointerMove={(e) => {
                  if (!slashingRef.current || feedbackBanner) return;
                  const box = paperRef.current?.getBoundingClientRect();
                  if (!box) return;
                  setTrail((prev) => [...prev.slice(-16), { x: e.clientX - box.left, y: e.clientY - box.top }]);
                  const hit = findWordAt(e.clientX, e.clientY);
                  if (hit !== null && hit !== taggedWordIdx) {
                    haptics.tap();
                    setTaggedWordIdx(hit);
                  }
                }}
                onPointerUp={() => {
                  slashingRef.current = false;
                  setTimeout(() => setTrail([]), 220);
                }}
                onPointerCancel={() => {
                  slashingRef.current = false;
                  setTrail([]);
                }}
                className="relative select-none touch-none py-1"
              >
                <div className="flex flex-wrap gap-x-1.5 gap-y-2 relative z-10 leading-snug">
                  {words.map((word, wIdx) => {
                    const isTagged = taggedWordIdx === wIdx;
                    const isActualFlaw =
                      Boolean(feedbackBanner) &&
                      currentCase.flawWord &&
                      cleanWord(word) === cleanWord(currentCase.flawWord);
                    return (
                      <button
                        key={wIdx}
                        ref={(el) => {
                          wordRefs.current[wIdx] = el;
                        }}
                        type="button"
                        className={`px-1.5 py-0.5 font-dossier font-bold transition ${
                          isSP ? 'text-lg' : 'text-base'
                        } ${
                          isActualFlaw
                            ? 'text-rose-700 line-through decoration-2 bg-rose-200/80'
                            : isTagged
                            ? 'text-rose-800 bg-rose-200/75 ring-2 ring-rose-600/80 -rotate-1'
                            : 'text-[#1c1917] hover:bg-amber-900/10'
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>

                {trail.length > 1 && (
                  <svg className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible">
                    <polyline points={polyPoints} fill="none" stroke="rgba(190,18,60,0.4)" strokeWidth="10" strokeLinecap="round" />
                    <polyline points={polyPoints} fill="none" stroke="#be123c" strokeWidth="3.5" strokeLinecap="round" />
                  </svg>
                )}
              </div>
            </div>

            {/* 實體橡皮印章控制列 ／ 審查後簡報 */}
            {!feedbackBanner ? (
              <div className="grid grid-cols-2 gap-3">
                {!isBoss && (
                  <TacticalRubberStamp
                    variant="approve"
                    title="APPROVE"
                    subtitle="報告無錯・准許歸艦"
                    onClick={() => handleVerdict('APPROVE')}
                  />
                )}
                <TacticalRubberStamp
                  variant="arrest"
                  title={isBoss ? 'EXPOSE LAYER' : 'ARREST'}
                  subtitle={isBoss ? '揭穿偽裝層・撕開面具' : '假幹員・拉閘拘捕'}
                  fullWidth={isBoss}
                  onClick={() => handleVerdict('CAPTURE')}
                />
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`brushed-steel border-l-4 p-3.5 space-y-2 ${
                  feedbackBanner.ok ? 'border-emerald-400' : 'border-rose-500'
                }`}
              >
                <div className={`font-tech text-[11px] font-black ${feedbackBanner.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {feedbackBanner.title}
                </div>
                <div className="text-xs text-slate-200 leading-relaxed">{feedbackBanner.detail}</div>
                {currentCase.fixSuggestion && (
                  <div className="font-tech text-[11px] text-amber-300">FIX: {currentCase.fixSuggestion}</div>
                )}
                <button
                  type="button"
                  onClick={advanceNextVisitor}
                  className="clip-chamfer-sm w-full bg-slate-100 hover:bg-white py-2.5 font-display text-xs font-black text-slate-950 tracking-[0.2em]"
                >
                  {idx + 1 < cases.length ? 'NEXT VISITOR' : isBoss ? 'LOCK AIRLOCK LEVER' : 'COMPLETE SHIFT'}
                </button>
              </motion.div>
            )}
          </div>
        </main>
      )}

      {/* === 階段 2 (Boss)：向下拉動重型紅色氣密閘拉桿 === */}
      {phase === 'lever' && (
        <main className="relative z-20 flex-1 flex items-center justify-center px-4">
          <div className="clip-chamfer max-w-sm w-full brushed-steel border-2 border-rose-500 p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.26em] text-rose-400 font-black flex items-center justify-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> DISGUISES SHATTERED
            </div>
            <h2 className="font-display text-xl font-black text-white">SEAL BLAST DOOR</h2>

            <div className="relative mx-auto w-24 h-44 border-2 border-slate-600 bg-[#050910] p-2 flex flex-col items-center">
              <div className="absolute inset-y-4 w-2 bg-slate-800" />
              <div
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  leverStartY.current = e.clientY;
                  haptics.tap();
                }}
                onPointerMove={(e) => {
                  if (leverStartY.current === null) return;
                  const dy = Math.max(0, Math.min(108, e.clientY - leverStartY.current));
                  setLeverPull(dy);
                  if (dy >= 96) {
                    leverStartY.current = null;
                    haptics.critical();
                    audioEngine.playSfx('hit_critical');
                    setPhase('finisher');
                  }
                }}
                onPointerUp={() => {
                  leverStartY.current = null;
                  setLeverPull(0);
                }}
                style={{ transform: `translateY(${leverPull}px)` }}
                className="relative z-10 touch-none cursor-ns-resize w-20 h-12 bg-rose-600 border-2 border-amber-300 flex items-center justify-center font-display text-xs font-black text-white shadow-xl"
              >
                PULL
              </div>
              <ArrowDown className="mt-auto w-5 h-5 text-rose-400 animate-bounce" />
            </div>

            <button
              type="button"
              onClick={() => setPhase('finisher')}
              className="w-full py-2 font-tech text-[10px] tracking-widest text-slate-400 hover:text-white underline"
            >
              OR TAP TO SLAM BLAST DOOR
            </button>
          </div>
        </main>
      )}

      {/* === 階段 3：值班結算 === */}
      {phase === 'summary' && (
        <main className="relative z-20 flex-1 flex items-center justify-center px-4">
          <div className="clip-chamfer w-full max-w-md brushed-steel border-t-4 border-sky-400 p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.26em] text-emerald-400 font-bold">
              AIRLOCK SECURED
            </div>
            <h2 className="font-display text-2xl font-black text-white">
              {isBoss ? 'DOPPELGANGER PURGED' : 'SHIFT COMPLETE'}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/50 border-l-2 border-amber-400 p-3 text-left">
                <div className="font-tech text-[9px] text-amber-300">BOUNTY</div>
                <div className="font-display text-2xl font-black text-amber-300">+{earnedCoins}</div>
              </div>
              <div className="bg-black/50 border-l-2 border-sky-400 p-3 text-left">
                <div className="font-tech text-[9px] text-sky-300">ACCURACY</div>
                <div className="font-display text-2xl font-black text-sky-300">
                  {caughtCount}/{cases.length}
                </div>
              </div>
            </div>

            <div className="text-left border-t border-white/10 pt-3 space-y-1.5 max-h-36 overflow-y-auto">
              {debriefLog.map((d, i) => (
                <div key={i} className="bg-black/45 px-3 py-2 text-xs text-slate-200">
                  <span className={`font-tech font-bold mr-1.5 ${d.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                    [{d.ok ? 'PASS' : 'MISS'}]
                  </span>
                  {d.note}
                </div>
              ))}
            </div>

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
