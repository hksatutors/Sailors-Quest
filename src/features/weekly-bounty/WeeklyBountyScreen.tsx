import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Crosshair,
  Gavel,
  HelpCircle,
  Lock,
  Paperclip,
  Play,
  Shield,
  Users,
  Volume2,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { MissionCutInBanner } from '../../components/AmbientHudFx';
import { ModeTutorialOverlay } from '../../components/ModeTutorialOverlay';
import { CrimsonSlashSentence } from '../../components/TactileGestures';
import { getFullModePack } from '../../config/episodesData';
import { useGameStore } from '../../stores/useGameStore';
import type { DetectiveCaseEpisode } from '../../types/episodes';
import type { ClassCoopInfo } from '../../types/game';
import { haptics } from '../../utils/haptics';

/**
 * 方向 A（商業手遊美術重製版）：《N.O.A.H. 檔案重案組・每週偵探懸案》
 * - Act 1：全幅手繪科幻星港案發現場實景 (./scenes/crime_scene_starport.jpg)＋全息精準十字熱點搜證
 * - Act 2：實體米色紙質黑盒紀錄修復台（紅筆橫劃贅字 ＋ 鑲嵌證物卡）
 * - Act 3：《逆轉裁判》式大半身嫌犯對峙大特寫＋底部劇院口供框＋全屏 OBJECTION! 拍案處決（零原生 Emoji！）
 */
export const WeeklyBountyScreen: React.FC = () => {
  const { user, levelGroup, inventory, setView, updateCoinsAndExp, recordMissionCompletion, refreshAllData, showToast } = useGameStore();
  const [loading, setLoading] = useState(true);
  const [weekKey, setWeekKey] = useState('');
  const [completed, setCompleted] = useState(false);
  const [coop, setCoop] = useState<ClassCoopInfo | null>(null);

  const pack = useMemo(() => getFullModePack(levelGroup || 'JS'), [levelGroup]);
  const [caseData, setCaseData] = useState<DetectiveCaseEpisode>(pack.detectiveCase);
  const isSP = (levelGroup || 'JS') === 'SP';

  const [act, setAct] = useState<1 | 2 | 3 | 4>(1);
  // 已有開案簡報與每幕即時檢核清單，取消重複的阻斷式教學彈窗（頂部 ? 仍可重溫）
  const [showTutorial, setShowTutorial] = useState(false);
  const [foundHotspotIds, setFoundHotspotIds] = useState<string[]>([]);
  const [activeClueId, setActiveClueId] = useState<string | null>(null);

  const [repairedIds, setRepairedIds] = useState<string[]>([]);
  const [repairFeedback, setRepairFeedback] = useState<string | null>(null);

  const [pickedLineId, setPickedLineId] = useState<string | null>(null);
  const [pickedEvidenceWord, setPickedEvidenceWord] = useState<string | null>(null);
  const [objectionFlash, setObjectionFlash] = useState(false);
  const [culpritExposed, setCulpritExposed] = useState(false);
  const [submittingCase, setSubmittingCase] = useState(false);
  const [mistakes, setMistakes] = useState(0);

  const [urcHintOn, setUrcHintOn] = useState(false);
  const [guildUsed, setGuildUsed] = useState(false);
  const [prometheusShield, setPrometheusShield] = useState(false);
  const [showBriefing, setShowBriefing] = useState(true);
  const [earnedReward, setEarnedReward] = useState<{ coins: number; exp: number } | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setCaseData(pack.detectiveCase);
    apiClient.fetchWeeklyCase(user.studentId, Boolean(user.isGuest), levelGroup).then((res) => {
      if (cancelled) return;
      setWeekKey(res.weekKey || res.detectiveCase.weekKey);
      setCompleted(res.completedThisWeek);
      setCoop(res.classCoop);
      setCaseData(res.detectiveCase);
      setLoading(false);
    });
    return () => {
      cancelled = true;
      audioEngine.stopVoice();
    };
  }, [user?.studentId, user?.isGuest, levelGroup, pack.detectiveCase]);

  const hasFaction = (key: 'URC' | 'Guild' | 'Prometheus') => inventory.some((o) => o.factionKey === key);

  const playHotspotWord = (word: string, audioUrl?: string) => {
    audioEngine.playSpeechSmart(word, {
      directUrl: audioUrl,
      isWord: true,
      rate: 0.96,
      gender: 'Female',
    });
  };

  const handleInspectHotspot = (hid: string, word: string, audioUrl?: string) => {
    haptics.stamp();
    audioEngine.playSfx('click');
    playHotspotWord(word, audioUrl);
    setActiveClueId(hid);
    if (!foundHotspotIds.includes(hid)) {
      setFoundHotspotIds((prev) => [...prev, hid]);
    }
  };

  const handleRepairCheck = (repairId: string, submitted: string, expected: string, explanation: string) => {
    const clean = (s: string) => s.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '').trim().toLowerCase();
    if (clean(submitted) === clean(expected)) {
      haptics.critical();
      audioEngine.playSfx('clear');
      setRepairedIds((prev) => (prev.includes(repairId) ? prev : [...prev, repairId]));
      setRepairFeedback(`VERIFIED // ${explanation}`);
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
      setMistakes((m) => m + 1);
      setRepairFeedback('MISMATCH // 檔案仍存破綻，請重新核對線索');
    }
  };

  const playSuspectTestimony = () => {
    const full = caseData.testimony.map((t) => t.textEn).join('. ');
    audioEngine.playSpeechSmart(full, {
      directUrl: caseData.testimonyAudioUrl,
      rate: 1.0,
      gender: 'Male',
    });
  };

  const handleObjection = async () => {
    if (submittingCase || culpritExposed) return;
    if (!pickedLineId || !pickedEvidenceWord) {
      showToast('請先點選矛盾證詞句，再揀選對應證物卡', true);
      return;
    }
    const targetLine = caseData.testimony.find((t) => t.isContradiction);
    const ok =
      targetLine &&
      pickedLineId === targetLine.id &&
      pickedEvidenceWord.toLowerCase() === String(targetLine.requiredEvidenceWord || '').toLowerCase();

    if (!ok) {
      haptics.warning();
      audioEngine.playSfx('wrong');
      setMistakes((m) => m + 1);
      showToast('異議駁回：再核對嫌犯邊句口供與現場證物矛盾', true);
      return;
    }

    setSubmittingCase(true);
    audioEngine.stopVoice();
    haptics.critical();
    audioEngine.playSfx('hit_critical');
    setObjectionFlash(true);
    setCulpritExposed(true);
    setTimeout(() => setObjectionFlash(false), 1200);

    const effectiveMistakes = Math.max(0, mistakes - (prometheusShield ? 1 : 0));
    const acc = Math.max(60, 100 - effectiveMistakes * 10);
    const coins = caseData.rewardCoins;
    const exp = caseData.rewardExp;

    if (user) {
      try {
        const res = await apiClient.submitWeeklyBounty({
          studentId: user.studentId,
          studentName: user.name,
          bountyId: caseData.caseId,
          score: 4,
          totalTasks: 4,
          shieldForgiven: prometheusShield ? 1 : 0,
          baseRewardCoins: coins,
          baseRewardExp: exp,
          isGuest: Boolean(user.isGuest),
        });
        if (!res.success && !user.isGuest) {
          showToast(res.message || '本週懸賞已完成，無需重複領獎', true);
          setCompleted(true);
          setAct(4);
          setSubmittingCase(false);
          return;
        }
        if (res.classCoop) setCoop(res.classCoop);
        updateCoinsAndExp(res.earnedCoins || coins, res.earnedExp || exp);
        setEarnedReward({ coins: res.earnedCoins || coins, exp: res.earnedExp || exp });
        recordMissionCompletion({ accuracy: acc, bountyCleared: true });
        if (!user.isGuest) {
          void refreshAllData();
        }
        if (user.isGuest) {
          try {
            localStorage.setItem(`noah3_weekly_done_${user.studentId}_${weekKey || caseData.weekKey}`, 'true');
          } catch {}
        }
      } catch {
        showToast('連線異常，請稍後再試以保障本週獎勵結算', true);
        setCulpritExposed(false);
        setSubmittingCase(false);
        return;
      }
    }
    setTimeout(() => {
      audioEngine.playSfx('clear');
      setCompleted(true);
      setAct(4);
      setSubmittingCase(false);
    }, 1350);
  };

  const handleGuildSnipe = () => {
    if (guildUsed) return;
    setGuildUsed(true);
    haptics.critical();
    audioEngine.playSfx('railgun_fire');
    if (act === 1) {
      setFoundHotspotIds(caseData.hotspots.map((h) => h.id));
      showToast('GUILD RECON // 已自動標記全場證物');
    } else if (act === 2) {
      setRepairedIds(caseData.repairs.map((r) => r.id));
      showToast('GUILD RECON // 黑盒檔案已修復');
    } else if (act === 3) {
      const target = caseData.testimony.find((t) => t.isContradiction);
      if (target) {
        setPickedLineId(target.id);
        setPickedEvidenceWord(target.requiredEvidenceWord || null);
        showToast('GUILD RECON // 已鎖定矛盾句與證物，請拍下 OBJECTION!');
      }
    }
  };

  const activeClueObj = caseData.hotspots.find((h) => h.id === activeClueId) || null;
  const allHotspotsFound = foundHotspotIds.length >= caseData.hotspots.length;
  const allRepaired = repairedIds.length >= caseData.repairs.length;

  return (
    <div className="relative h-full w-full flex flex-col bg-[#08090e] overflow-hidden">
      {/* 全屏手繪星港案發現場氛圍背景 */}
      <img
        src="./scenes/crime_scene_starport.jpg"
        alt="Case Backdrop"
        className="fixed inset-0 h-full w-full object-cover opacity-25 blur-[2px] pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#07080d]/90 via-[#0a0c14]/75 to-[#06070b]/95 pointer-events-none" />
      <MissionCutInBanner code={`WEEKLY CASE // ${caseData.levelGroup}`} title={caseData.titleEn} />
      <ModeTutorialOverlay
        mode="detective"
        levelGroup={levelGroup || 'JS'}
        open={showTutorial}
        onClose={() => setShowTutorial(false)}
      />

      {/* 逆轉裁判式全屏 OBJECTION! 拍案處決 */}
      <AnimatePresence>
        {objectionFlash && (
          <motion.div
            initial={{ opacity: 0, scale: 1.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] pointer-events-none bg-black/85 backdrop-blur-sm flex items-center justify-center"
          >
            <div className="-rotate-6 border-y-4 border-amber-400 bg-rose-700 px-12 py-5 shadow-[0_0_80px_rgba(225,29,72,0.85)]">
              <div className="font-display text-4xl sm:text-5xl font-black text-amber-200 tracking-[0.2em]">
                OBJECTION!!
              </div>
              <div className="text-center font-tech text-xs font-black text-white mt-1 tracking-[0.35em]">
                CONTRADICTION EXPOSED
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 極簡重案組頂條 */}
      <header className="relative z-30 px-4 pt-3 pb-2 safe-top flex items-center justify-between gap-2">
        <button
          onClick={() => setView('lobby')}
          className="inline-flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-400"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> BRIDGE
        </button>

        {/* 3 幕極細章節指示器 */}
        <div className="flex items-center gap-1 bg-black/65 border border-white/15 px-2.5 py-1 font-tech text-[10px]">
          {[
            { n: 1 as const, label: '01 SCENE' },
            { n: 2 as const, label: '02 LOG' },
            { n: 3 as const, label: '03 TRIAL' },
          ].map((s) => (
            <span
              key={s.n}
              className={`px-2 py-0.5 font-black ${
                act === s.n ? 'bg-amber-400 text-slate-950' : act > s.n ? 'text-emerald-400' : 'text-slate-500'
              }`}
            >
              {s.label}
            </span>
          ))}
        </div>

        {/* 全班協作極簡條 ＋ 教學說明鍵 */}
        <div className="flex items-center gap-1.5">
          {coop && (
            <div className="hidden sm:flex items-center gap-2 bg-black/60 border border-amber-400/25 px-3 py-1.5 font-tech text-[10px] text-amber-300">
              <Users className="w-3.5 h-3.5" />
              <span>
                {coop.completedCount}/{coop.targetCount}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="bg-black/60 border border-white/15 p-1.5 text-slate-300 hover:text-amber-300"
            aria-label="Tutorial"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="relative z-20 flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 pb-10 safe-bottom max-w-2xl lg:max-w-4xl w-full mx-auto flex flex-col gap-3">
        {loading ? (
          <div className="my-auto text-center font-tech text-xs tracking-[0.3em] text-amber-300">
            LOADING CASE DOSSIER...
          </div>
        ) : completed && act !== 4 ? (
          <div className="my-auto clip-chamfer brushed-steel border-t-4 border-amber-400 p-6 text-center space-y-3">
            <Lock className="w-9 h-9 text-amber-400 mx-auto" />
            <h2 className="font-display text-lg font-black text-white">CASE {weekKey} CLOSED</h2>
            <p className="text-xs text-slate-300">本週重案已結案，下週一 00:00 解鎖全新卷宗。</p>
            <button
              onClick={() => setView('starmap')}
              className="clip-chamfer-sm bg-cyan-400 px-6 py-2.5 font-display text-xs font-black text-slate-950"
            >
              STAR MAP
            </button>
          </div>
        ) : act === 4 ? (
          <div className="my-auto clip-chamfer brushed-steel border-t-4 border-emerald-400 p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.28em] text-emerald-400 font-bold">CASE SOLVED</div>
            <h2 className="font-display text-xl font-black text-white">{caseData.titleZh}</h2>
            <p className="text-xs text-slate-200 leading-relaxed">{caseData.closingReportZh}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/50 border-l-2 border-amber-400 p-3 text-left">
                <div className="font-tech text-[9px] text-amber-300">BOUNTY</div>
                <div className="font-display text-2xl font-black text-amber-300">
                  +{earnedReward?.coins || caseData.rewardCoins}
                </div>
              </div>
              <div className="bg-black/50 border-l-2 border-cyan-400 p-3 text-left">
                <div className="font-tech text-[9px] text-cyan-300">EXP</div>
                <div className="font-display text-2xl font-black text-cyan-300">
                  +{earnedReward?.exp || caseData.rewardExp}
                </div>
              </div>
            </div>
            <button
              onClick={() => setView('lobby')}
              className="clip-chamfer-sm w-full bg-amber-400 py-3 font-display text-xs font-black text-slate-950 tracking-widest"
            >
              RETURN TO BRIDGE
            </button>
          </div>
        ) : (
          <>
            {/* 精簡案件標頭 ＋ 勢力支援微條 */}
            <div className="flex items-end justify-between gap-2 border-b border-white/10 pb-2">
              <div className="min-w-0">
                <div className="font-tech text-[9px] tracking-[0.24em] text-amber-400 font-bold">
                  CASE FILE // {caseData.titleEn}
                </div>
                <h1 className="font-serif-tc text-base sm:text-lg font-black text-white truncate">
                  {caseData.titleZh}
                </h1>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBriefing((v) => !v)}
                  className="border border-amber-400/50 bg-amber-400/15 px-2 py-1 font-tech text-[9px] font-bold text-amber-200"
                >
                  {showBriefing ? '收起案情' : '案情摘要'}
                </button>
                <button
                  type="button"
                  disabled={urcHintOn}
                  onClick={() => {
                    audioEngine.playSfx('skill_cast');
                    setUrcHintOn(true);
                  }}
                  className="border border-cyan-400/40 bg-cyan-500/10 px-2 py-1 font-tech text-[9px] font-bold text-cyan-200 disabled:opacity-35"
                >
                  URC HINT
                </button>
                <button
                  type="button"
                  disabled={guildUsed}
                  onClick={handleGuildSnipe}
                  className="border border-rose-400/40 bg-rose-500/10 px-2 py-1 font-tech text-[9px] font-bold text-rose-200 disabled:opacity-35"
                >
                  GUILD SNIPE
                </button>
                <button
                  type="button"
                  disabled={prometheusShield || (!hasFaction('Prometheus') && !user?.isGuest)}
                  onClick={() => {
                    audioEngine.playSfx('shield_block');
                    setPrometheusShield(true);
                  }}
                  className="border border-amber-400/40 bg-amber-500/10 p-1 text-amber-200 disabled:opacity-35"
                  title="重工護盾"
                >
                  <Shield className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 案情背景簡報 ＋ 該幕清晰操作指示（讓學生一眼睇明發生咩事＋要做咩！） */}
            {showBriefing && caseData.briefingZh && (
              <div className="bg-[#0d1524]/90 border-l-4 border-amber-400 px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed">
                <span className="font-tech text-[10px] font-black text-amber-300 mr-2">【案情背景】</span>
                {caseData.briefingZh}
              </div>
            )}

            <div className="bg-cyan-950/55 border border-cyan-400/40 px-3.5 py-2 text-xs text-cyan-100 leading-snug">
              {act === 1 && (
                <>
                  <strong className="text-amber-300 mr-1.5">第一幕目標（現場搜證）：</strong>
                  點擊下方案發現場中閃動嘅<strong>金色十字標記</strong>，逐一檢查並收齊全部{' '}
                  <strong>{caseData.hotspots.length} 件生字證物</strong>，收齊後按最底進入第二幕！
                </>
              )}
              {act === 2 && (
                <>
                  <strong className="text-amber-300 mr-1.5">第二幕目標（修復黑盒）：</strong>
                  下面有 {caseData.repairs.length} 份被篡改嘅黑盒日誌——<strong>「劃除贅字」</strong>請直接點擊／橫劃多餘錯字；
                  <strong>「填補證物」</strong>請揀選第一幕搵到嘅正確生字，全部修復後進入審訊室！
                </>
              )}
              {act === 3 && (
                <div className="space-y-1">
                  <div>
                    <strong className="text-rose-300 mr-1.5">第三幕目標（審訊破案）：</strong>
                    按順序完成下面步驟，用證物踢爆嫌犯大話！
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-tech text-[10px]">
                    <span className="px-2 py-0.5 bg-black/50 border border-white/15 text-amber-200">
                      ① 按 PLAY 聽口供
                    </span>
                    <span
                      className={`px-2 py-0.5 border ${
                        pickedLineId
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 font-black'
                          : 'border-white/15 bg-black/50 text-slate-200'
                      }`}
                    >
                      ② 揀矛盾口供句 {pickedLineId ? '✓' : ''}
                    </span>
                    <span
                      className={`px-2 py-0.5 border ${
                        pickedEvidenceWord
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 font-black'
                          : 'border-white/15 bg-black/50 text-slate-200'
                      }`}
                    >
                      ③ 揀打臉證物卡 {pickedEvidenceWord ? '✓' : ''}
                    </span>
                    <span className="px-2 py-0.5 bg-rose-600/35 border border-rose-400/60 text-rose-200 font-bold">
                      ④ 拍下 OBJECTION!!
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* === ACT 1：全幅手繪星港案發現場實景搜證 === */}
            {act === 1 && (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="relative flex-1 min-h-[200px] sm:min-h-[260px] border-2 border-amber-400/40 bg-black overflow-hidden shadow-2xl">
                  <img
                    src="./scenes/crime_scene_starport.jpg"
                    alt="Starport Crime Scene"
                    className="w-full h-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35" />

                  <div className="absolute top-2.5 left-3 bg-black/75 border-l-2 border-amber-400 px-2.5 py-1 font-tech text-[10px] text-amber-300 tracking-wider">
                    INSPECT SCENE // EVIDENCE {foundHotspotIds.length}/{caseData.hotspots.length}
                  </div>

                  {caseData.hotspots.map((hs) => {
                    const found = foundHotspotIds.includes(hs.id);
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => handleInspectHotspot(hs.id, hs.vocabWord, hs.audioUrl)}
                        style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                      >
                        <span
                          className={`w-11 h-11 rounded-full border-2 flex items-center justify-center backdrop-blur-sm transition ${
                            found
                              ? 'border-emerald-400 bg-emerald-950/75 text-emerald-300'
                              : 'border-amber-400 bg-black/55 text-amber-300 animate-pulse shadow-[0_0_24px_rgba(251,191,36,0.85)]'
                          }`}
                        >
                          {found ? <Check className="w-5 h-5" /> : <Crosshair className="w-5 h-5" />}
                        </span>
                        <span className="mt-1 bg-black/90 border border-white/20 px-2 py-0.5 font-tech text-[10px] font-bold text-white whitespace-nowrap">
                          {found
                            ? hs.vocabWord.toUpperCase()
                            : isSP
                            ? hs.objectNameZh
                            : hs.objectNameEn || hs.objectNameZh}
                        </span>
                      </button>
                    );
                  })}

                  {/* 底部疊加檢視證物卡片 */}
                  {activeClueObj && (
                    <div className="absolute bottom-2.5 inset-x-3 bg-[#090d16]/92 backdrop-blur-md border-l-4 border-cyan-400 p-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-display text-sm font-black text-cyan-300">
                            {activeClueObj.vocabWord}
                          </span>
                          <span className="font-tech text-[10px] text-slate-400">{activeClueObj.pos}</span>
                          {(isSP || urcHintOn) && (
                            <span className="text-xs font-bold text-white">{activeClueObj.meaningZh}</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-200 mt-0.5">
                          {isSP ? activeClueObj.clueNoteZh : activeClueObj.clueNoteEn || activeClueObj.clueNoteZh}
                        </div>
                        {!isSP && urcHintOn && (
                          <div className="text-[11px] text-cyan-300/80 mt-0.5">{activeClueObj.clueNoteZh}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => playHotspotWord(activeClueObj.vocabWord, activeClueObj.audioUrl)}
                        className="w-9 h-9 border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 flex items-center justify-center shrink-0"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!allHotspotsFound}
                  onClick={() => {
                    haptics.tap();
                    audioEngine.playSfx('paper_flip');
                    setAct(2);
                  }}
                  className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-3.5 font-display text-xs font-black tracking-[0.22em] text-slate-950 disabled:opacity-30 transition"
                >
                  {allHotspotsFound ? 'PROCEED TO BLACK-BOX REPAIR' : `COLLECT ${caseData.hotspots.length - foundHotspotIds.length} MORE EVIDENCE`}
                </button>
              </div>
            )}

            {/* === ACT 2：實體紙質黑盒紀錄修復台 === */}
            {act === 2 && (
              <div className="space-y-3">
                {repairFeedback && (
                  <div className="brushed-steel border-l-4 border-amber-400 px-3.5 py-2 font-tech text-xs text-amber-200">
                    {repairFeedback}
                  </div>
                )}

                {caseData.repairs.map((rep, rIdx) => {
                  const done = repairedIds.includes(rep.id);
                  return (
                    <div
                      key={rep.id}
                      className={`relative paper-dossier-surface text-[#1c1917] p-4 space-y-2.5 border ${
                        done ? 'border-emerald-600 opacity-85' : 'border-[#c8bca6]'
                      }`}
                    >
                      <Paperclip className="absolute -top-2.5 right-4 w-5 h-5 text-slate-600 rotate-12" />
                      <div className="flex items-center justify-between border-b border-[#1c1917]/15 pb-1.5 font-tech text-[10px] font-black">
                        <span className="text-[#57534e]">
                          LOG ENTRY 0{rIdx + 1} // {rep.kind === 'EXTRA_WORD' ? 'SLASH FORGED WORD' : 'RESTORE EVIDENCE'}
                        </span>
                        {done && <span className="text-emerald-700">RESTORED</span>}
                      </div>
                      {urcHintOn && <div className="text-xs font-bold text-sky-800">{rep.hintZh}</div>}

                      {done ? (
                        <div className="text-xs font-bold text-emerald-900">{rep.explanationZh}</div>
                      ) : rep.kind === 'EXTRA_WORD' ? (
                        <CrimsonSlashSentence
                          sentence={rep.sentence}
                          onStrikeWord={(word) => handleRepairCheck(rep.id, word, rep.answer, rep.explanationZh)}
                        />
                      ) : (
                        <div className="space-y-2.5">
                          <div className="font-dossier text-base font-bold text-[#1c1917] leading-relaxed">
                            {rep.sentence.replace('[___]', '________')}
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {(rep.options || caseData.hotspots.map((h) => h.vocabWord)).map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleRepairCheck(rep.id, opt, rep.answer, rep.explanationZh)}
                                className="border-2 border-[#1c1917] bg-[#1c1917] text-amber-300 py-2 font-display text-xs font-black tracking-wider hover:bg-amber-400 hover:text-slate-950 transition"
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  disabled={!allRepaired}
                  onClick={() => {
                    haptics.tap();
                    audioEngine.playSfx('boss_alarm');
                    setAct(3);
                  }}
                  className="clip-chamfer-sm w-full bg-rose-600 hover:bg-rose-500 py-3.5 font-display text-xs font-black tracking-[0.22em] text-white disabled:opacity-30 transition"
                >
                  ENTER INTERROGATION ROOM
                </button>
              </div>
            )}

            {/* === ACT 3：《逆轉裁判》式大半身嫌犯對峙大特寫＋拍案 OBJECTION! === */}
            {act === 3 && (
              <div className="flex-1 flex flex-col justify-between gap-3">
                {/* 嫌犯大特寫舞台 */}
                <div className="relative h-32 sm:h-44 border-2 border-rose-500/45 bg-[#12070c] overflow-hidden flex items-end justify-center">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(225,29,72,0.28),transparent_65%)]" />
                  <img
                    src={culpritExposed ? caseData.culpritMonsterUrl : caseData.suspectPortraitUrl}
                    alt={caseData.suspectNameZh}
                    className="relative z-10 h-28 sm:h-40 object-contain drop-shadow-[0_0_24px_rgba(225,29,72,0.55)]"
                  />
                  <div className="absolute top-2.5 left-3 z-20 bg-black/80 border-l-2 border-rose-500 px-2.5 py-1">
                    <div className="font-tech text-[9px] text-rose-400 font-bold">SUSPECT ON STAND</div>
                    <div className="text-xs font-black text-white">{caseData.suspectNameZh}</div>
                  </div>
                  <button
                    type="button"
                    onClick={playSuspectTestimony}
                    className="absolute top-2.5 right-3 z-20 bg-amber-400 px-3 py-1.5 font-tech text-[10px] font-black text-slate-950 flex items-center gap-1"
                  >
                    <Play className="w-3 h-3" /> TESTIMONY
                  </button>
                </div>

                {/* 嫌犯口供列表 */}
                <div className="space-y-1.5">
                  <div className="font-tech text-[9px] tracking-[0.2em] text-slate-400">
                    01 SELECT CONTRADICTORY TESTIMONY
                  </div>
                  {caseData.testimony.map((line, i) => {
                    const selected = pickedLineId === line.id;
                    return (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() => {
                          haptics.tap();
                          setPickedLineId(line.id);
                          audioEngine.playSpeechSmart(line.textEn, {
                            directUrl: line.audioUrl,
                            rate: 0.96,
                            gender: 'Male',
                          });
                        }}
                        className={`w-full text-left px-3.5 py-2.5 border-l-4 transition ${
                          selected
                            ? 'border-rose-500 bg-rose-950/65 text-white'
                            : 'border-white/20 bg-black/60 text-slate-200 hover:border-amber-400'
                        }`}
                      >
                        <div className="text-xs font-bold leading-snug">
                          <span className="font-tech text-[10px] text-amber-400 mr-2">0{i + 1}</span>
                          &ldquo;{line.textEn}&rdquo;
                        </div>
                        {(urcHintOn || levelGroup === 'SP') && (
                          <div className="text-[11px] text-slate-400 mt-0.5">{line.textZh}</div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 證物卡列 */}
                <div className="space-y-1.5">
                  <div className="font-tech text-[9px] tracking-[0.2em] text-slate-400">
                    02 PRESENT MATCHING EVIDENCE
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {caseData.hotspots.map((hs) => {
                      const selected = pickedEvidenceWord === hs.vocabWord;
                      return (
                        <button
                          key={hs.id}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            setPickedEvidenceWord(hs.vocabWord);
                          }}
                          className={`brushed-steel border-t-2 py-2.5 px-2 text-center transition ${
                            selected
                              ? 'border-t-amber-400 border-amber-400/60 bg-amber-400/15 text-white'
                              : 'border-t-cyan-400/50 border-white/10 text-slate-300'
                          }`}
                        >
                          <div className="font-display text-xs font-black tracking-wide">{hs.vocabWord}</div>
                          {(isSP || urcHintOn) && (
                            <div className="text-[10px] text-slate-400 mt-0.5">{hs.meaningZh}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleObjection}
                  className={`clip-chamfer w-full bg-rose-600 hover:bg-rose-500 border-t-2 border-amber-300 py-4 font-display text-sm font-black tracking-[0.26em] text-white shadow-[0_8px_28px_rgba(225,29,72,0.5)] flex items-center justify-center gap-2 active:scale-[0.98] transition ${
                    pickedLineId && pickedEvidenceWord ? 'ring-2 ring-amber-300 animate-pulse' : ''
                  }`}
                >
                  <Gavel className="w-5 h-5 text-amber-300" />
                  {pickedLineId && pickedEvidenceWord ? 'OBJECTION!!（立即拍案破案）' : 'OBJECTION!（請先完成步驟②與③）'}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
