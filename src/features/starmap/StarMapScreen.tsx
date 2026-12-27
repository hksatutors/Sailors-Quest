import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Flame,
  Headphones,
  Heart,
  HelpCircle,
  Lock,
  LogOut,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Star,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { ModeTutorialOverlay } from '../../components/ModeTutorialOverlay';
import { MEDIA_ASSETS, NAVIGATORS } from '../../config/assets';
import {
  ROGUELITE_EVENTS,
  TACTICAL_RELICS,
  type EventOutcome,
  type RogueliteMapNode,
  type RogueliteRandomEvent,
} from '../../config/roguelite';
import { useGameStore } from '../../stores/useGameStore';
import type { SubjectMode } from '../../types/game';
import { haptics } from '../../utils/haptics';

/**
 * 🌌 死海網域 Roguelite 深潛遠征星圖
 * - 動態 4 層分岔探索＋戰爭迷霧 (Fog of War)＋潛航深度尺色溫變化
 * - 10 種真・風險回報「不期而遇」電影決策事件（含英文快問快答賭局）
 * - 8 款戰術／雙刃劍遺物 3 選 1、緊急補給站、見好就收撤離倍率博弈
 */
export const StarMapScreen: React.FC = () => {
  const {
    sectors,
    progress,
    levelGroup,
    silentCommuteMode,
    activeRun,
    setView,
    launchMission,
    toggleSilentCommuteMode,
    startSectorRun,
    applyRunEventOutcome,
    buySupplyAction,
    pickRunRelic,
    extractRunAndCashOut,
    resetActiveRun,
    showToast,
  } = useGameStore();

  const [selectedSectorId, setSelectedSectorId] = useState<string>(activeRun?.sectorId || sectors[0]?.sectorId || '');
  const selectedSector = sectors.find((s) => s.sectorId === selectedSectorId) || sectors[0] || null;

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [bossMode, setBossMode] = useState<SubjectMode>('vocab');
  // 取消阻斷式彈窗，保留頂部 ? 手冊鍵隨時查閱
  const [showTutorial, setShowTutorial] = useState(false);

  // Event & Supply Modals
  const [activeEventModal, setActiveEventModal] = useState<{ nodeId: string; event: RogueliteRandomEvent } | null>(null);
  const [gambleActive, setGambleActive] = useState(false);
  const [eventResultText, setEventResultText] = useState<string | null>(null);
  const [supplyNodeId, setSupplyNodeId] = useState<string | null>(null);

  // Auto-start a Roguelite Run when entering a sector if none active for this sector
  useEffect(() => {
    if (selectedSector && (!activeRun || activeRun.sectorId !== selectedSector.sectorId)) {
      startSectorRun(selectedSector.sectorId);
    }
  }, [selectedSector?.sectorId]);

  const run = activeRun;
  const nodes = run?.nodes || [];

  // Determine which nodes are currently reachable from current progress
  const isNodeReachable = (node: RogueliteMapNode): boolean => {
    if (!run || run.runStatus !== 'active' || node.cleared) return false;
    if (run.currentLayer === -1) return node.layer === 0;
    const prevNode = nodes.find((n) => n.id === run.currentNodeId);
    if (!prevNode) return node.layer === run.currentLayer + 1;
    return prevNode.nextIds.includes(node.id);
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes.find((n) => isNodeReachable(n)) || null;

  // Depth ambient color shift (-200M cyan -> -900M indigo -> -1500M violet -> -2040M crimson)
  const depthLayer = Math.max(0, run ? run.currentLayer + 1 : 0);
  const depthInfo = [
    { meters: '-200M', label: '表層航道', bgGlow: 'from-cyan-950/50 via-[#040d1d]/80 to-[#030710]' },
    { meters: '-850M', label: '中層暗流', bgGlow: 'from-indigo-950/60 via-[#080d24]/85 to-[#040712]' },
    { meters: '-1520M', label: '高壓深溝', bgGlow: 'from-purple-950/60 via-[#120922]/85 to-[#070510]' },
    { meters: '-2040M', label: '領主深淵', bgGlow: 'from-rose-950/70 via-[#1b0816]/85 to-[#09040a]' },
  ][Math.min(3, depthLayer)];

  const handleEnterNode = (node: RogueliteMapNode) => {
    if (!selectedSector || !run) return;
    if (!isNodeReachable(node)) {
      showToast('🔒 請先完成上一層相連節點以推進聲納航道！', true);
      return;
    }

    haptics.tap();
    if (node.type === 'event') {
      audioEngine.playSfx('dossier_open');
      const unused = ROGUELITE_EVENTS.filter((e) => !run.usedEventIds.includes(e.id));
      const pool = unused.length > 0 ? unused : ROGUELITE_EVENTS;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setGambleActive(false);
      setEventResultText(null);
      setActiveEventModal({ nodeId: node.id, event: picked });
      return;
    }

    if (node.type === 'supply') {
      audioEngine.playSfx('click');
      setSupplyNodeId(node.id);
      return;
    }

    // Combat / Elite / Boss
    const isBoss = node.type === 'boss';
    const isElite = node.type === 'elite' || run.forceNextElite;
    const effectiveMode: SubjectMode = isBoss
      ? silentCommuteMode && bossMode === 'listening'
        ? 'vocab'
        : bossMode
      : node.mode;

    if (isElite || isBoss) audioEngine.playSfx('boss_alarm');
    else audioEngine.playSfx('click');

    launchMission({
      mode: effectiveMode,
      sector: selectedSector,
      nodeId: node.id,
      isBossNode: isBoss,
      isEliteNode: isElite,
      fromRogueliteRun: true,
      moduleFilter:
        effectiveMode === 'vocab'
          ? selectedSector.vocabModules[0]
          : effectiveMode === 'grammar'
          ? selectedSector.grammarModules[0]
          : selectedSector.listeningModules[0],
      coinBonusMult: run.multiplier * (isElite ? 1.5 : 1.0),
      expBonusMult: Number((run.multiplier * (isBoss ? 1.5 : isElite ? 1.35 : 1.15)).toFixed(2)),
      startWithShield: run.shields > 0 || run.relics.includes('aegis_plating'),
      startWithExtraSp: run.relics.includes('super_battery') ? 1 : 0,
    });
  };

  const resolveEventChoice = (choice: 'A' | 'B') => {
    if (!activeEventModal) return;
    const { nodeId, event } = activeEventModal;
    const picked = choice === 'A' ? event.choiceA : event.choiceB;

    if (picked.isGamble && event.gamble) {
      haptics.tap();
      setGambleActive(true);
      return;
    }

    const outcome: EventOutcome = picked.resolve();
    if (outcome.isRiskyResult) haptics.warning();
    else haptics.stamp();
    audioEngine.playSfx(outcome.isRiskyResult ? 'shield_block' : 'clear');
    applyRunEventOutcome(nodeId, event.id, outcome);
    setEventResultText(outcome.summaryText);
  };

  const resolveGambleAnswer = (opt: string) => {
    if (!activeEventModal) return;
    const { nodeId, event } = activeEventModal;
    const gamble = event.gamble;
    if (!gamble) return;
    const win = opt.toLowerCase() === gamble.answer.toLowerCase();
    const outcome = win ? gamble.winOutcome : gamble.loseOutcome;
    if (win) {
      haptics.critical();
      audioEngine.playSfx('clear');
    } else {
      haptics.warning();
      audioEngine.playSfx('wrong');
    }
    applyRunEventOutcome(nodeId, event.id, outcome);
    setGambleActive(false);
    setEventResultText(outcome.summaryText);
  };

  const handleExtract = () => {
    if (!run || run.currentLayer < 0) return;
    haptics.unlock();
    audioEngine.playSfx('clear');
    const payout = extractRunAndCashOut();
    showToast(`🚁 安全撤離成功！遠征賞金 +${payout} 信用點已全額入袋！`);
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#030811] overflow-hidden">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 h-full w-full object-cover opacity-30 pointer-events-none"
        src={MEDIA_ASSETS.videos.briefing}
      />
      <div className={`fixed inset-0 bg-gradient-to-b ${depthInfo.bgGlow} transition-colors duration-700 pointer-events-none`} />
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />
      <ModeTutorialOverlay
        mode="starmap"
        levelGroup={levelGroup}
        open={showTutorial}
        onClose={() => setShowTutorial(false)}
      />

      {/* 頂部導航＋扇區標籤＋本局 Roguelite 裝備欄 */}
      <header className="relative z-20 shrink-0 px-4 pt-3 pb-2 safe-top border-b border-cyan-500/20 bg-black/60 backdrop-blur-md space-y-2">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setView('lobby')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-cyan-300"
          >
            <ArrowLeft className="w-4 h-4" /> 艦橋大廳
          </button>
          <div className="font-display text-xs font-black tracking-[0.2em] text-cyan-300">
            ROGUELITE EXPEDITION
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleSilentCommuteMode}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-tech border ${
                silentCommuteMode ? 'border-rose-400 bg-rose-500/20 text-rose-200' : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
              }`}
            >
              {silentCommuteMode ? <VolumeX className="w-3 h-3" /> : <Headphones className="w-3 h-3" />}
              {silentCommuteMode ? '靜音' : '有聲'}
            </button>
            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              className="border border-white/15 bg-black/50 p-1 text-slate-300 hover:text-cyan-300"
              aria-label="StarMap Tutorial"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 扇區切換條 */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {sectors.map((sec) => {
            const sp = progress.sectorProgress[sec.sectorId];
            const active = selectedSector?.sectorId === sec.sectorId;
            return (
              <button
                key={sec.sectorId}
                onClick={() => {
                  audioEngine.playSfx('click');
                  setSelectedSectorId(sec.sectorId);
                  setSelectedNodeId(null);
                  startSectorRun(sec.sectorId);
                }}
                className={`clip-chamfer-sm shrink-0 px-3 py-1 border text-left transition ${
                  active ? 'border-cyan-400 bg-cyan-500/20 text-white' : 'border-white/10 bg-black/45 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-1.5 font-tech text-[9px] text-cyan-300">
                  <span>{sec.sectorCode}</span>
                  <span className="flex gap-0.5 text-amber-400">
                    {[1, 2, 3].map((n) => (
                      <Star key={n} className={`w-2.5 h-2.5 ${(sp?.stars || 0) >= n ? 'fill-amber-400' : 'opacity-25'}`} />
                    ))}
                  </span>
                </div>
                <div className="text-[11px] font-black truncate max-w-[130px]">
                  {sec.arc?.titleZh || sec.theme.replace(/_/g, ' ')}
                </div>
              </button>
            );
          })}
        </div>

        {/* 本局遠征裝備欄 (Run HUD Strip) */}
        {run && (
          <div className="flex items-center justify-between gap-2 bg-black/55 border-l-2 border-amber-400 px-2.5 py-1.5 text-[11px] font-tech">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="flex items-center gap-0.5 text-rose-400 font-black">
                <Heart className="w-3.5 h-3.5 fill-rose-400" /> {run.hullHp}/{run.maxHullHp}
              </span>
              {run.shields > 0 && (
                <span className="flex items-center gap-0.5 text-sky-300 font-bold">
                  <Shield className="w-3.5 h-3.5" /> {run.shields}
                </span>
              )}
              <span className="text-amber-300 font-black">
                💰{run.bankCoins} ×{run.multiplier.toFixed(2)}
              </span>
              {run.relics.length > 0 && (
                <span className="flex items-center gap-1">
                  {run.relics.map((rid) => {
                    const def = TACTICAL_RELICS.find((r) => r.id === rid);
                    return (
                      <button
                        key={rid}
                        onClick={() => def && showToast(`${def.icon} ${def.name}：${def.desc}${def.riskNote ? `（${def.riskNote}）` : ''}`)}
                        className="bg-white/10 border border-amber-400/40 px-1 rounded text-xs"
                        title={def?.name}
                      >
                        {def?.icon}
                      </button>
                    );
                  })}
                </span>
              )}
            </div>

            {run.currentLayer >= 0 && run.runStatus === 'active' && (
              <button
                onClick={handleExtract}
                className="shrink-0 bg-emerald-400/20 border border-emerald-400 px-2 py-0.5 text-[10px] font-bold text-emerald-200 flex items-center gap-1 hover:bg-emerald-400/35"
              >
                <LogOut className="w-3 h-3" /> 帶賞撤離
              </button>
            )}
          </div>
        )}
      </header>

      {/* 中央：戰爭迷霧雷達星軌圖 ＋ 左側潛航深度尺 */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center overflow-hidden px-3 py-2">
        {/* 左側潛航深度刻度尺 */}
        <div className="pointer-events-none absolute left-2 top-3 bottom-3 flex flex-col justify-between items-start font-tech text-[9px] text-cyan-300/65 z-20">
          {['-200M', '-850M', '-1520M', '-2040M'].map((m, i) => (
            <div key={m} className={`flex items-center gap-1 ${i === depthLayer ? 'text-amber-300 font-black scale-105' : ''}`}>
              <span className={`w-2 h-[2px] ${i === depthLayer ? 'bg-amber-400 w-3.5' : 'bg-cyan-400/40'}`} />
              <span>{m}</span>
            </div>
          ))}
        </div>

        <div className="relative w-full max-w-md h-full max-h-[400px] ml-6">
          {/* 背景同心圓雷達 */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-72 h-72 rounded-full border border-cyan-400/15" />
            <div className="absolute w-48 h-48 rounded-full border border-dashed border-cyan-400/20" />
            <div
              className="absolute w-72 h-72 rounded-full animate-radar-sweep opacity-25"
              style={{ background: 'conic-gradient(from 0deg, rgba(0,229,255,0.4) 0deg, transparent 55deg, transparent 360deg)' }}
            />
          </div>

          {/* 右上深度指示 */}
          <div className="pointer-events-none absolute top-0 right-1 text-right font-tech text-[9px] text-amber-300/80">
            DEPTH {depthInfo.meters} // {depthInfo.label}
            {run?.forceNextElite && <div className="text-rose-400 font-black animate-pulse">⚠️ 警報：下戰精英化</div>}
            {levelGroup === 'SP' && <div className="text-emerald-300">🛡️ 高小安全護航 (70%保底)</div>}
          </div>

          {/* SVG 連線層 */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
            {nodes.map((node) =>
              node.nextIds.map((tid) => {
                const target = nodes.find((n) => n.id === tid);
                if (!target) return null;
                const lit = node.cleared && target.revealed;
                return (
                  <line
                    key={`${node.id}_${tid}`}
                    x1={node.x}
                    y1={node.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={lit ? '#00e5ff' : 'rgba(148,163,184,0.22)'}
                    strokeWidth={lit ? '1.0' : '0.55'}
                    strokeDasharray={lit ? undefined : '2 1.8'}
                  />
                );
              })
            )}
          </svg>

          {/* 動態節點信標（含戰爭迷霧） */}
          {nodes.map((node) => {
            const reachable = isNodeReachable(node);
            const active = selectedNode?.id === node.id;
            const fogged = !node.revealed && !node.cleared && !reachable;

            const iconEl = fogged ? (
              <HelpCircle className="w-4 h-4 text-slate-500" />
            ) : node.type === 'boss' ? (
              <Skull className="w-5 h-5 text-rose-300" />
            ) : node.type === 'elite' ? (
              <Flame className="w-4 h-4 text-rose-300" />
            ) : node.type === 'event' ? (
              <Sparkles className="w-4 h-4 text-amber-300" />
            ) : node.type === 'supply' ? (
              <Wrench className="w-4 h-4 text-emerald-300" />
            ) : node.mode === 'vocab' ? (
              '📡'
            ) : node.mode === 'grammar' ? (
              '🏛️'
            ) : (
              '💾'
            );

            const colorCls = fogged
              ? 'border-slate-700 bg-slate-950/90 opacity-60'
              : node.type === 'boss'
              ? 'border-rose-500 bg-rose-950/90 shadow-[0_0_24px_rgba(255,51,102,0.5)]'
              : node.type === 'elite'
              ? 'border-orange-400 bg-orange-950/90'
              : node.type === 'event'
              ? 'border-amber-400 bg-amber-950/85'
              : node.type === 'supply'
              ? 'border-emerald-400 bg-emerald-950/85'
              : 'border-cyan-400 bg-[#07182b]/95';

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => {
                  haptics.tap();
                  setSelectedNodeId(node.id);
                }}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus:outline-none group"
              >
                <div className="relative">
                  {reachable && (
                    <span className="absolute -inset-2 rounded-full border-2 border-cyan-300 animate-ping opacity-55" />
                  )}
                  <div
                    className={`rotate-45 border-2 flex items-center justify-center transition-transform ${
                      node.type === 'boss' ? 'w-12 h-12' : 'w-10 h-10'
                    } ${colorCls} ${active ? 'scale-115 ring-2 ring-white/70' : 'group-hover:scale-105'}`}
                  >
                    <div className="-rotate-45 flex items-center justify-center text-sm">{iconEl}</div>
                  </div>
                  {node.cleared && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="mt-1.5 bg-black/80 px-1.5 py-0.5 border border-white/10 whitespace-nowrap">
                  <span className="text-[9px] font-bold text-white">
                    {fogged ? '??? 迷霧' : node.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* 底部滑出式節點行動列 */}
      {selectedNode && run && run.runStatus === 'active' && (
        <footer className="relative z-20 shrink-0 px-4 pt-3 pb-4 safe-bottom border-t border-cyan-400/35 bg-[#06101f]/95 backdrop-blur-xl">
          <div className="max-w-xl mx-auto space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                  {selectedNode.revealed || isNodeReachable(selectedNode)
                    ? `${selectedNode.code} // ${selectedNode.type.toUpperCase()}`
                    : 'FOG OF WAR // 未知領域'}
                </div>
                <div className="text-sm font-black text-white flex items-center gap-2 flex-wrap">
                  <span>{selectedNode.revealed || isNodeReachable(selectedNode) ? selectedNode.label : '待聲納掃描解鎖'}</span>
                  {(selectedNode.revealed || isNodeReachable(selectedNode)) &&
                    (selectedNode.type === 'combat' || selectedNode.type === 'elite' || selectedNode.type === 'boss') && (
                      <span className="font-tech text-[10px] px-2 py-0.5 border border-cyan-400/50 bg-cyan-500/15 text-cyan-200">
                        挑戰範疇：
                        {(selectedNode.type === 'boss' ? bossMode : selectedNode.mode) === 'vocab'
                          ? '英文生字 VOCAB'
                          : (selectedNode.type === 'boss' ? bossMode : selectedNode.mode) === 'grammar'
                          ? '英文文法 GRAMMAR'
                          : '英文聆聽 LISTENING'}
                      </span>
                    )}
                </div>
              </div>
              {selectedNode.type === 'elite' && (
                <span className="bg-rose-500/25 border border-rose-400 px-2 py-0.5 text-[10px] font-tech font-bold text-rose-200 shrink-0">
                  1.5x 賞金 • 1.35x EXP
                </span>
              )}
            </div>

            {selectedNode.type === 'boss' && isNodeReachable(selectedNode) && (
              <div className="space-y-1">
                <div className="font-tech text-[10px] text-rose-300 font-bold">
                  選擇要挑戰嘅領主範疇（不同領主對應不同英文科目）：
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['vocab', 'grammar', 'listening'] as SubjectMode[]).map((m) => {
                    const blocked = silentCommuteMode && m === 'listening';
                    const meta =
                      m === 'vocab'
                        ? { main: '📡 生字領主', sub: '三線急電 · VOCAB' }
                        : m === 'grammar'
                        ? { main: '🏛️ 文法領主', sub: '偽裝對質 · GRAMMAR' }
                        : { main: '💾 聆聽領主', sub: '午夜VIP · LISTENING' };
                    return (
                      <button
                        key={m}
                        disabled={blocked}
                        onClick={() => setBossMode(m)}
                        className={`py-2 px-1 text-center border transition ${
                          bossMode === m
                            ? 'border-rose-400 bg-rose-500/30 text-white shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                            : 'border-white/10 bg-black/45 text-slate-400 hover:border-white/30'
                        } disabled:opacity-30`}
                      >
                        <div className="text-[11px] font-black leading-tight">
                          {blocked && <Lock className="w-3 h-3 inline mr-0.5" />}
                          {meta.main}
                        </div>
                        <div className="font-tech text-[9px] text-amber-300/90 mt-0.5">{meta.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              disabled={!isNodeReachable(selectedNode)}
              onClick={() => handleEnterNode(selectedNode)}
              className="clip-chamfer-sm w-full bg-gradient-to-r from-cyan-400 to-sky-400 py-3 px-4 font-display text-xs font-black tracking-[0.18em] text-slate-950 flex items-center justify-between disabled:opacity-35"
            >
              <span>
                {!isNodeReachable(selectedNode)
                  ? '需先攻克上層節點解鎖'
                  : selectedNode.type === 'event'
                  ? '🎲 觸發不期而遇事件（風險與回報）'
                  : selectedNode.type === 'supply'
                  ? '🛠️ 進入深海戰術補給站'
                  : selectedNode.type === 'boss'
                  ? `💀 挑戰${bossMode === 'vocab' ? '【生字】三線急電' : bossMode === 'grammar' ? '【文法】偽裝對質' : '【聆聽】午夜 VIP'}領主！`
                  : `⚡ 潛入 ${selectedNode.label}`}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </footer>
      )}

      {/* === 🎬 電影感「不期而遇」10 大隨機事件決策幕 === */}
      <AnimatePresence>
        {activeEventModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between py-6 px-4"
          >
            <div className="max-w-lg w-full mx-auto flex items-center justify-between border-b border-amber-400/35 pb-2">
              <span className="font-tech text-[11px] tracking-[0.25em] text-amber-300 font-bold">
                {activeEventModal.event.code}
              </span>
              <span className="font-tech text-[10px] text-rose-300">RISK vs REWARD DECISION</span>
            </div>

            <div className="max-w-lg w-full mx-auto my-auto space-y-4">
              {/* 預留 Roguelite 事件氛圍橫圖掛載位（上傳 R2 /Events/evt_01..10.jpg 後自動顯示） */}
              <img
                src={`${MEDIA_ASSETS.eventBannerBase}${activeEventModal.event.id}.jpg`}
                alt={activeEventModal.event.title}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-36 object-cover border border-amber-400/45 shadow-lg"
              />
              <div className="flex items-end gap-3.5">
                <img
                  src={NAVIGATORS[activeEventModal.event.speaker].img}
                  alt={activeEventModal.event.speaker}
                  className="w-24 h-28 object-cover object-top border-2 border-amber-400/70 shrink-0 bg-slate-950"
                />
                <div>
                  <h2 className="font-display text-2xl font-black text-white">{activeEventModal.event.title}</h2>
                  <p className="text-xs text-slate-200 leading-relaxed mt-1.5">{activeEventModal.event.story}</p>
                </div>
              </div>

              {eventResultText ? (
                <div className="clip-chamfer border-l-4 border-cyan-400 bg-[#08192e] p-4 space-y-3">
                  <div className="text-sm font-bold text-white leading-relaxed">{eventResultText}</div>
                  <button
                    onClick={() => setActiveEventModal(null)}
                    className="clip-chamfer-sm w-full bg-cyan-400 py-3 font-display text-xs font-black text-slate-950 tracking-widest"
                  >
                    CONTINUE EXPEDITION // 繼續下潛 ➔
                  </button>
                </div>
              ) : gambleActive && activeEventModal.event.gamble ? (
                <div className="clip-chamfer border border-rose-500/60 bg-[#1a0b16] p-4 space-y-3">
                  <div className="font-tech text-[10px] text-rose-300 font-bold">🎲 HIGH-STAKES ENGLISH GAMBLE</div>
                  <div className="text-sm font-bold text-white">{activeEventModal.event.gamble.question}</div>
                  <div className="grid grid-cols-1 gap-2">
                    {activeEventModal.event.gamble.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => resolveGambleAnswer(opt)}
                        className="border border-amber-400/40 bg-black/55 px-3.5 py-2.5 text-left text-xs font-bold text-white hover:border-amber-300 hover:bg-amber-400/20"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(['A', 'B'] as const).map((k) => {
                    const ch = k === 'A' ? activeEventModal.event.choiceA : activeEventModal.event.choiceB;
                    const isRisky = k === 'A';
                    return (
                      <button
                        key={k}
                        onClick={() => resolveEventChoice(k)}
                        className={`clip-chamfer-sm w-full text-left p-3.5 border transition hover:brightness-115 ${
                          isRisky
                            ? 'border-rose-500/70 bg-gradient-to-r from-rose-950/75 to-[#120a18]'
                            : 'border-cyan-400/45 bg-gradient-to-r from-[#08192e] to-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-black text-white">{ch.label}</span>
                          <span
                            className={`font-tech text-[9px] font-black px-1.5 py-0.5 ${
                              isRisky ? 'bg-rose-500 text-white' : 'bg-cyan-500/25 text-cyan-200'
                            }`}
                          >
                            {ch.tag}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                          <span className="text-rose-300">⚠️ 代價：{ch.riskText}</span>
                          <span className="text-amber-300">✨ 回報：{ch.rewardText}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="max-w-lg w-full mx-auto border-t border-white/10 pt-2 font-tech text-[10px] text-slate-500 text-center">
              N.O.A.H. DEADNET ROGUELITE PROTOCOL
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === 🛠️ 緊急補給站 Modal === */}
      {supplyNodeId && run && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="clip-chamfer w-full max-w-sm border border-emerald-400/50 bg-[#07191d] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-black text-emerald-300">🛠️ 深海戰術補給站</h3>
              <span className="font-tech text-xs text-amber-300 font-black">本局遠征幣：💰{run.bankCoins}</span>
            </div>
            <p className="text-xs text-slate-300">花費本局遠征幣強化裝備，或直接免費整備繼續下潛：</p>
            <div className="space-y-2">
              <button
                onClick={() => {
                  if (buySupplyAction(supplyNodeId, 'heal')) {
                    audioEngine.playSfx('clear');
                    setSupplyNodeId(null);
                  }
                }}
                className="w-full border border-rose-400/50 bg-rose-950/35 p-3 text-left flex justify-between items-center text-xs font-bold text-white"
              >
                <span>❤️ 修復艦體耐久 +1</span>
                <span className="font-tech text-amber-300">💰 30</span>
              </button>
              <button
                onClick={() => {
                  if (buySupplyAction(supplyNodeId, 'shield')) {
                    audioEngine.playSfx('shield_block');
                    setSupplyNodeId(null);
                  }
                }}
                className="w-full border border-sky-400/50 bg-sky-950/35 p-3 text-left flex justify-between items-center text-xs font-bold text-white"
              >
                <span>🛡️ 補充重工護盾 +2</span>
                <span className="font-tech text-amber-300">💰 25</span>
              </button>
              <button
                onClick={() => {
                  if (buySupplyAction(supplyNodeId, 'relic')) {
                    audioEngine.playSfx('clear');
                    setSupplyNodeId(null);
                  }
                }}
                className="w-full border border-amber-400/50 bg-amber-950/35 p-3 text-left flex justify-between items-center text-xs font-bold text-white"
              >
                <span>✨ 抽取戰術遺物（3 選 1）</span>
                <span className="font-tech text-amber-300">💰 45</span>
              </button>
            </div>
            <button
              onClick={() => {
                applyRunEventOutcome(supplyNodeId, 'supply_skip', { summaryText: '快速通過補給站' });
                setSupplyNodeId(null);
              }}
              className="w-full py-2 text-xs text-slate-400 hover:text-white"
            >
              不購買・直接推進航道 ➔
            </button>
          </div>
        </div>
      )}

      {/* === ✨ 戰術遺物 3 選 1 Modal === */}
      {run?.pendingRelicChoices && run.pendingRelicChoices.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="clip-chamfer w-full max-w-md border border-amber-400/60 bg-[#081322] p-5 space-y-3">
            <div className="text-center">
              <div className="font-tech text-[10px] tracking-[0.24em] text-amber-300 font-bold">
                TACTICAL RELIC DRAFT // 3 選 1
              </div>
              <h3 className="font-display text-lg font-black text-white mt-0.5">揀選本局戰術插件</h3>
            </div>
            <div className="space-y-2">
              {run.pendingRelicChoices.map((relic) => (
                <button
                  key={relic.id}
                  onClick={() => {
                    haptics.unlock();
                    audioEngine.playSfx('clear');
                    pickRunRelic(relic.id);
                    showToast(`${relic.icon} 已裝備【${relic.name}】！`);
                  }}
                  className={`clip-chamfer-sm w-full text-left p-3 border transition hover:brightness-120 ${
                    relic.rarity === 'CURSED'
                      ? 'border-rose-500/65 bg-rose-950/35'
                      : relic.rarity === 'RARE'
                      ? 'border-amber-400/60 bg-amber-950/25'
                      : 'border-cyan-400/45 bg-cyan-950/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-white">
                      {relic.icon} {relic.name}
                    </span>
                    <span
                      className={`font-tech text-[9px] font-black px-1.5 py-0.5 ${
                        relic.rarity === 'CURSED'
                          ? 'bg-rose-500 text-white'
                          : relic.rarity === 'RARE'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-cyan-400/20 text-cyan-200'
                      }`}
                    >
                      {relic.rarity}
                    </span>
                  </div>
                  <div className="text-xs text-slate-200 mt-1">{relic.desc}</div>
                  {relic.riskNote && <div className="text-[11px] text-rose-300 font-bold mt-0.5">⚠️ {relic.riskNote}</div>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === 🏁 遠征結束結算 Modal（撤離 / 領主全破 / 緊急救援保底） === */}
      {run && run.runStatus !== 'active' && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="clip-chamfer w-full max-w-sm border-2 border-amber-400/60 bg-[#081322] p-6 text-center space-y-4">
            <div className="font-tech text-[10px] tracking-[0.24em] text-cyan-300 font-bold">
              {run.runStatus === 'victory'
                ? 'EXPEDITION CONQUERED'
                : run.runStatus === 'extracted'
                ? 'SAFE EXTRACTION COMPLETE'
                : 'EMERGENCY RESCUE PROTOCOL'}
            </div>
            <h2 className="font-display text-2xl font-black text-white">
              {run.runStatus === 'victory'
                ? '👑 深淵遠征全破！'
                : run.runStatus === 'extracted'
                ? '🚁 見好就收・滿載而歸！'
                : '🛡️ 緊急救援・保底回收'}
            </h2>
            <p className="text-xs text-slate-300">
              {run.runStatus === 'failed'
                ? `艦體耐久歸零，總部已啟動救援並保住 ${levelGroup === 'SP' ? '70%' : '50%'} 遠征信用點與全部學習 EXP！`
                : `本局遠征累積倍率 x${run.multiplier.toFixed(2)}，戰利品已安全匯入你的帳戶！`}
            </p>
            <div className="border-y border-amber-400/35 py-3">
              <div className="font-tech text-[10px] text-amber-300">EXPEDITION PAYOUT</div>
              <div className="font-display text-3xl font-black text-amber-300">+{run.bankCoins} CR</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  if (selectedSector) startSectorRun(selectedSector.sectorId);
                }}
                className="clip-chamfer-sm bg-cyan-400 py-3 font-display text-xs font-black text-slate-950 flex items-center justify-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> 再潛一局
              </button>
              <button
                onClick={() => {
                  resetActiveRun();
                  setView('lobby');
                }}
                className="border border-white/20 bg-black/50 py-3 text-xs font-bold text-white"
              >
                返回艦橋
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
