import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, Crosshair, Highlighter, Link2, Sliders, Zap } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { haptics } from '../utils/haptics';

/* ============================================================================
 * 1. 🏛️ 真・朱砂筆橫劃切除 (Swipe-to-Slash) — EXTRA_WORD_STRIKE / BUG_HUNTER
 * ========================================================================== */
export const CrimsonSlashSentence: React.FC<{
  sentence: string;
  onStrikeWord: (word: string) => void;
}> = ({ sentence, onStrikeWord }) => {
  const words = sentence
    .replace(/\[(.*?)\]/g, '$1')
    .split(/\s+/)
    .filter(Boolean);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [trail, setTrail] = useState<Array<{ x: number; y: number }>>([]);
  const [isSlashing, setIsSlashing] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [slicedIdx, setSlicedIdx] = useState<number | null>(null);
  const crossedIdxRef = useRef<number | null>(null);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);

  const findWordAtClientPoint = (clientX: number, clientY: number): number | null => {
    for (let i = 0; i < wordRefs.current.length; i++) {
      const el = wordRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left - 4 && clientX <= r.right + 4 && clientY >= r.top - 4 && clientY <= r.bottom + 4) {
        return i;
      }
    }
    return null;
  };

  const triggerWordSlice = (wIdx: number) => {
    if (slicedIdx !== null) return;
    const word = words[wIdx];
    if (!word) return;
    setSlicedIdx(wIdx);
    haptics.critical();
    audioEngine.playSfx('hit_critical');
    setTimeout(() => {
      onStrikeWord(word);
    }, 320);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (slicedIdx !== null) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const localPt = { x: e.clientX - box.left, y: e.clientY - box.top };
    startPtRef.current = localPt;
    setIsSlashing(true);
    setTrail([localPt]);
    const hit = findWordAtClientPoint(e.clientX, e.clientY);
    crossedIdxRef.current = hit;
    setHoverIdx(hit);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSlashing || slicedIdx !== null) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    const localPt = { x: e.clientX - box.left, y: e.clientY - box.top };
    setTrail((prev) => [...prev.slice(-18), localPt]);
    const hit = findWordAtClientPoint(e.clientX, e.clientY);
    if (hit !== null) {
      if (crossedIdxRef.current !== hit) {
        haptics.tap();
      }
      crossedIdxRef.current = hit;
      setHoverIdx(hit);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSlashing) return;
    setIsSlashing(false);
    const box = containerRef.current?.getBoundingClientRect();
    const start = startPtRef.current;
    const end = box ? { x: e.clientX - box.left, y: e.clientY - box.top } : null;
    const dist = start && end ? Math.hypot(end.x - start.x, end.y - start.y) : 0;

    const targetIdx = crossedIdxRef.current ?? findWordAtClientPoint(e.clientX, e.clientY);
    setTimeout(() => setTrail([]), 240);
    setHoverIdx(null);

    if (targetIdx !== null && (dist >= 16 || dist < 10)) {
      triggerWordSlice(targetIdx);
    }
  };

  const polyPoints = trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-300 px-3 py-1.5">
        <span>🖌️ 手指在多餘字上「橫劃一刀」即時切除（亦支援點擊）</span>
        <span className="font-tech text-[10px] text-rose-500">SWIPE SLASH</span>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          setIsSlashing(false);
          setTrail([]);
          setHoverIdx(null);
        }}
        className="relative select-none touch-none border-2 border-dashed border-rose-400/60 bg-white/95 p-3.5 shadow-inner"
      >
        <div className="flex flex-wrap gap-2 relative z-10">
          {words.map((word, wIdx) => {
            const isSliced = slicedIdx === wIdx;
            const isHovered = hoverIdx === wIdx;
            return (
              <button
                key={wIdx}
                ref={(el) => {
                  wordRefs.current[wIdx] = el;
                }}
                type="button"
                className={`relative px-3 py-2 text-sm font-black border-2 transition ${
                  isSliced
                    ? 'border-transparent bg-transparent text-transparent'
                    : isHovered
                    ? 'border-rose-600 bg-rose-100 text-rose-800 scale-105 shadow-[0_0_16px_rgba(225,29,72,0.45)]'
                    : 'border-[#0369a1]/45 bg-sky-50/70 text-[#0c2340] shadow-sm'
                }`}
              >
                {word}
                {/* 🔪 一刀兩斷裂開飛散動畫 */}
                {isSliced && (
                  <>
                    <motion.span
                      initial={{ y: 0, rotate: 0, opacity: 1 }}
                      animate={{ y: -22, x: -8, rotate: -14, opacity: 0 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                      style={{ clipPath: 'inset(0 0 50% 0)' }}
                      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-rose-100 border-2 border-rose-600 text-rose-800 font-black"
                    >
                      {word}
                    </motion.span>
                    <motion.span
                      initial={{ y: 0, rotate: 0, opacity: 1 }}
                      animate={{ y: 24, x: 10, rotate: 16, opacity: 0 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                      style={{ clipPath: 'inset(50% 0 0 0)' }}
                      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-rose-200 border-2 border-rose-600 text-rose-900 font-black"
                    >
                      {word}
                    </motion.span>
                    <motion.span
                      initial={{ scaleX: 0, opacity: 1 }}
                      animate={{ scaleX: 1.4, opacity: 0 }}
                      transition={{ duration: 0.28 }}
                      className="pointer-events-none absolute left-0 right-0 top-1/2 h-1 -rotate-6 bg-rose-600 shadow-[0_0_12px_#e11d48]"
                    />
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* 朱砂筆墨水／雷射劃痕軌跡 SVG */}
        {trail.length > 1 && (
          <svg className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible">
            <polyline
              points={polyPoints}
              fill="none"
              stroke="rgba(225,29,72,0.4)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#e11d48"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#fecdd3"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. 🏛️ 真・機械密碼滾輪 (Drag-to-Dial) — SENTENCE_FORGE
 * ========================================================================== */
export const MechanicalDialPicker: React.FC<{
  options: string[];
  valueIndex: number;
  onChangeIndex: (nextIdx: number) => void;
  onConfirm: (selectedVal: string) => void;
}> = ({ options, valueIndex, onChangeIndex, onConfirm }) => {
  const safeLen = Math.max(1, options.length);
  const activeIdx = ((valueIndex % safeLen) + safeLen) % safeLen;
  const prevIdx = (activeIdx - 1 + safeLen) % safeLen;
  const nextIdx = (activeIdx + 1) % safeLen;

  const dragStartY = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const stepDial = (delta: number) => {
    const target = (activeIdx + delta + safeLen) % safeLen;
    haptics.tap();
    audioEngine.playSfx('node_rotate');
    onChangeIndex(target);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartY.current = e.clientY;
    setDragOffset(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const dy = e.clientY - dragStartY.current;
    setDragOffset(Math.max(-34, Math.min(34, dy)));
    if (dy <= -28) {
      stepDial(1);
      dragStartY.current = e.clientY;
      setDragOffset(0);
    } else if (dy >= 28) {
      stepDial(-1);
      dragStartY.current = e.clientY;
      setDragOffset(0);
    }
  };

  const handlePointerUp = () => {
    dragStartY.current = null;
    setDragOffset(0);
  };

  return (
    <div className="space-y-2.5 border-2 border-[#0284c7] bg-sky-50/95 p-3">
      <div className="flex items-center justify-between font-tech text-[10px] font-black text-[#0369a1]">
        <span className="flex items-center gap-1">
          <Sliders className="w-3.5 h-3.5" /> 上下撥動機械滾輪調頻
        </span>
        <span>
          檔位 {activeIdx + 1}/{safeLen}
        </span>
      </div>

      {/* 3D 機械滾輪筒 */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => stepDial(-1)}
          className="w-9 h-24 border-2 border-[#0284c7]/50 bg-white text-[#0369a1] flex items-center justify-center active:scale-95"
          aria-label="上一檔"
        >
          <ChevronUp className="w-5 h-5" />
        </button>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative flex-1 h-28 overflow-hidden select-none touch-none border-2 border-[#0c2340] bg-gradient-to-b from-[#081526] via-[#0f2947] to-[#081526] cursor-ns-resize flex flex-col items-center justify-center shadow-inner"
        >
          {/* 左側與右側機械齒輪刻度 */}
          <div className="pointer-events-none absolute left-1.5 inset-y-2 w-1.5 flex flex-col justify-between opacity-45">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={i} className="h-[2px] w-full bg-cyan-300" />
            ))}
          </div>
          <div className="pointer-events-none absolute right-1.5 inset-y-2 w-1.5 flex flex-col justify-between opacity-45">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={i} className="h-[2px] w-full bg-cyan-300" />
            ))}
          </div>

          {/* 中央鎖定高亮槽 */}
          <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-10 border-y-2 border-amber-400 bg-cyan-400/15 shadow-[0_0_18px_rgba(0,229,255,0.25)]" />

          <div
            style={{ transform: `translateY(${dragOffset * 0.65}px)` }}
            className="transition-transform duration-75 flex flex-col items-center gap-1.5 w-full px-6"
          >
            <div className="text-[11px] font-bold text-slate-400/65 scale-90 truncate max-w-full">
              {options[prevIdx]}
            </div>
            <div className="text-sm font-black text-amber-300 tracking-wide truncate max-w-full py-1">
              ▸ {options[activeIdx]} ◂
            </div>
            <div className="text-[11px] font-bold text-slate-400/65 scale-90 truncate max-w-full">
              {options[nextIdx]}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => stepDial(1)}
          className="w-9 h-24 border-2 border-[#0284c7]/50 bg-white text-[#0369a1] flex items-center justify-center active:scale-95"
          aria-label="下一檔"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          haptics.stamp();
          onConfirm(options[activeIdx]);
        }}
        className="w-full bg-[#0c2340] border border-cyan-400/60 py-2.5 font-display text-xs font-black tracking-widest text-cyan-300 active:scale-[0.98]"
      >
        🔓 鎖定鑄造：【 {options[activeIdx]} 】
      </button>
    </div>
  );
};

/* ============================================================================
 * 3. 📡 真・戰術晶片拖曳嵌入空位 (Drag & Snap) — VOCAB_PLAN
 * ========================================================================== */
export const DragSnapBlankZone: React.FC<{
  sentence: string;
  meaning: string;
  pos: string;
  options: string[];
  prunedOptions: string[];
  isWarmSP: boolean;
  onSelectWord: (word: string) => void;
}> = ({ sentence, meaning, pos, options, prunedOptions, isWarmSP, onSelectWord }) => {
  const dropSlotRef = useRef<HTMLSpanElement | null>(null);
  const [draggingWord, setDraggingWord] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isOverSlot, setIsOverSlot] = useState(false);
  const [snappedWord, setSnappedWord] = useState<string | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const parts = sentence.split(/\[.*?\]/g);
  const hasBlank = parts.length > 1;

  const checkNearSlot = (clientX: number, clientY: number) => {
    const slot = dropSlotRef.current;
    if (!slot) return false;
    const r = slot.getBoundingClientRect();
    const pad = 44;
    return clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad;
  };

  const commitWord = (word: string) => {
    if (snappedWord) return;
    setSnappedWord(word);
    haptics.stamp();
    audioEngine.playSfx('click');
    setTimeout(() => onSelectWord(word), 200);
  };

  const handleChipPointerDown = (e: React.PointerEvent<HTMLButtonElement>, opt: string) => {
    if (prunedOptions.includes(opt) || snappedWord) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setDraggingWord(opt);
    setDragPos({ x: e.clientX, y: e.clientY });
    setIsOverSlot(false);
    haptics.tap();
  };

  const handleChipPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingWord) return;
    setDragPos({ x: e.clientX, y: e.clientY });
    const near = checkNearSlot(e.clientX, e.clientY);
    if (near && !isOverSlot) haptics.tap();
    setIsOverSlot(near);
  };

  const handleChipPointerUp = (e: React.PointerEvent<HTMLButtonElement>, opt: string) => {
    if (!draggingWord) return;
    const dist = Math.hypot(e.clientX - dragOriginRef.current.x, e.clientY - dragOriginRef.current.y);
    const landedOnSlot = checkNearSlot(e.clientX, e.clientY);
    setDraggingWord(null);
    setIsOverSlot(false);

    // 拖入磁吸槽，或者短按直接飛入空位（確保單手操作零卡手）
    if (landedOnSlot || dist < 12) {
      commitWord(opt);
    }
  };

  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-3">
      {/* 句子與磁吸插槽 */}
      <div className="space-y-1.5">
        <div className={`flex items-center justify-between text-xs font-bold ${isWarmSP ? 'text-amber-700' : 'text-amber-300'}`}>
          <span>
            目標詞義弱點：{meaning}（{pos}）
          </span>
          <span className="font-tech text-[9px] opacity-80">🧲 拖曳晶片或點擊嵌入</span>
        </div>

        <div
          className={`p-3.5 border-l-4 border-cyan-500 leading-8 ${
            isWarmSP ? 'bg-sky-50 text-[#0c2340] text-base font-semibold' : 'bg-black/50 text-white text-sm font-medium'
          }`}
        >
          {hasBlank ? (
            parts.map((seg, i) => (
              <React.Fragment key={i}>
                <span>{seg}</span>
                {i < parts.length - 1 && (
                  <span
                    ref={i === 0 ? dropSlotRef : undefined}
                    className={`inline-flex items-center justify-center mx-1 px-3 py-0.5 border-2 font-display font-black transition-all ${
                      snappedWord
                        ? 'border-emerald-400 bg-emerald-400/25 text-emerald-300 scale-105'
                        : isOverSlot
                        ? 'border-amber-400 bg-amber-400/30 text-amber-200 scale-110 shadow-[0_0_18px_rgba(251,191,36,0.7)]'
                        : 'border-dashed border-cyan-400 bg-cyan-400/10 text-cyan-300'
                    }`}
                  >
                    {snappedWord || (isOverSlot ? '🧲 放手鎖定！' : '拖入晶片槽')}
                  </span>
                )}
              </React.Fragment>
            ))
          ) : (
            <div className="space-y-2">
              <div>{sentence}</div>
              <span
                ref={dropSlotRef}
                className={`inline-flex items-center justify-center px-4 py-1 border-2 font-display text-xs font-black ${
                  snappedWord
                    ? 'border-emerald-400 bg-emerald-400/25 text-emerald-300'
                    : isOverSlot
                    ? 'border-amber-400 bg-amber-400/30 text-amber-200 scale-105'
                    : 'border-dashed border-cyan-400 bg-cyan-400/10 text-cyan-300'
                }`}
              >
                {snappedWord || (isOverSlot ? '🧲 放手鎖定！' : '拖入生字晶片')}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 可拖曳戰術晶片庫 */}
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt, oIdx) => {
          const isPruned = prunedOptions.includes(opt);
          const isBeingDragged = draggingWord === opt;
          return (
            <button
              key={oIdx}
              type="button"
              disabled={isPruned || Boolean(snappedWord)}
              onPointerDown={(e) => handleChipPointerDown(e, opt)}
              onPointerMove={handleChipPointerMove}
              onPointerUp={(e) => handleChipPointerUp(e, opt)}
              onPointerCancel={() => {
                setDraggingWord(null);
                setIsOverSlot(false);
              }}
              className={`touch-none select-none px-3 py-3 text-left font-bold flex items-center gap-2 transition ${
                isWarmSP ? 'text-sm' : 'text-xs'
              } ${
                isPruned
                  ? 'opacity-25 line-through border border-slate-500/30'
                  : isBeingDragged
                  ? 'opacity-35 scale-95 border-2 border-dashed border-amber-400'
                  : isWarmSP
                  ? 'border-2 border-sky-300 bg-white text-[#102a43] hover:border-amber-500 shadow-sm'
                  : 'clip-chamfer-sm border border-cyan-400/40 bg-black/60 text-white hover:border-cyan-300'
              }`}
            >
              <span
                className={`w-6 h-6 font-tech text-[11px] font-black flex items-center justify-center shrink-0 ${
                  isWarmSP ? 'bg-amber-400 text-slate-950' : 'bg-cyan-400/20 border border-cyan-400 text-cyan-300'
                }`}
              >
                {letters[oIdx] || oIdx + 1}
              </span>
              <span className="truncate">{opt}</span>
            </button>
          );
        })}
      </div>

      {/* 跟隨手指浮動的磁吸晶片幻影 */}
      {draggingWord && (
        <div
          style={{ left: dragPos.x, top: dragPos.y }}
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 clip-chamfer-sm border-2 border-amber-400 bg-[#081b33]/95 px-4 py-2 font-display text-sm font-black text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.75)]"
        >
          ⚡ {draggingWord}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. 📡 真・手指拉線連線 (Draw-to-Link) — SEMANTIC WEB
 * ========================================================================== */
export const SemanticWireBoard: React.FC<{
  targetWord: string;
  meaning: string;
  nodes: Array<{ text: string; isCorrect: boolean }>;
  isWarmSP: boolean;
  onSubmitLinks: (linkedTexts: string[]) => void;
}> = ({ targetWord, meaning, nodes, isWarmSP, onSubmitLinks }) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const hubRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [linked, setLinked] = useState<string[]>([]);
  const [draggingPt, setDraggingPt] = useState<{ x: number; y: number } | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [, forceTick] = useState(0);

  useEffect(() => {
    const onResize = () => forceTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    const timer = setTimeout(() => forceTick((t) => t + 1), 80);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
    };
  }, [targetWord]);

  const getLocalCenter = (el: HTMLElement | null): { x: number; y: number } | null => {
    const board = boardRef.current;
    if (!board || !el) return null;
    const br = board.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    return {
      x: er.left - br.left + er.width / 2,
      y: er.top - br.top + er.height / 2,
    };
  };

  const toggleLink = (text: string) => {
    haptics.tap();
    audioEngine.playSfx('click');
    setLinked((prev) => {
      if (prev.includes(text)) return prev.filter((t) => t !== text);
      if (prev.length >= 2) return [prev[1], text];
      return [...prev, text];
    });
  };

  const findNodeAtClient = (clientX: number, clientY: number): number | null => {
    for (let i = 0; i < nodeRefs.current.length; i++) {
      const el = nodeRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
        return i;
      }
    }
    return null;
  };

  const handleHubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const br = boardRef.current?.getBoundingClientRect();
    if (!br) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    haptics.tap();
    setDraggingPt({ x: e.clientX - br.left, y: e.clientY - br.top });
  };

  const handleHubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingPt) return;
    const br = boardRef.current?.getBoundingClientRect();
    if (!br) return;
    setDraggingPt({ x: e.clientX - br.left, y: e.clientY - br.top });
    const hit = findNodeAtClient(e.clientX, e.clientY);
    if (hit !== hoverIdx && hit !== null) haptics.tap();
    setHoverIdx(hit);
  };

  const handleHubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingPt) return;
    const hit = findNodeAtClient(e.clientX, e.clientY);
    setDraggingPt(null);
    setHoverIdx(null);
    if (hit !== null && nodes[hit]) {
      if (!linked.includes(nodes[hit].text)) {
        haptics.stamp();
        audioEngine.playSfx('node_rotate');
      }
      toggleLink(nodes[hit].text);
    }
  };

  const hubCenter = getLocalCenter(hubRef.current);

  const buildCurve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const midX = (a.x + b.x) / 2;
    return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
  };

  return (
    <div className="space-y-3">
      <div className={`text-xs font-bold flex items-center justify-between ${isWarmSP ? 'text-sky-800' : 'text-cyan-200'}`}>
        <span>⚡ 從左側生字核心「拖拉電路」接通 2 個正確搭配詞（亦可直接點擊）</span>
      </div>

      <div
        ref={boardRef}
        className={`relative grid grid-cols-[120px_1fr] sm:grid-cols-[150px_1fr] gap-4 items-center p-3 border select-none ${
          isWarmSP ? 'border-sky-300 bg-sky-50/90' : 'border-cyan-400/30 bg-black/50'
        }`}
      >
        {/* 全息電路連線 SVG 層 */}
        <svg className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible">
          {hubCenter &&
            linked.map((txt) => {
              const idx = nodes.findIndex((n) => n.text === txt);
              const pt = idx >= 0 ? getLocalCenter(nodeRefs.current[idx]) : null;
              if (!pt) return null;
              return (
                <g key={txt}>
                  <path d={buildCurve(hubCenter, pt)} fill="none" stroke="rgba(0,229,255,0.35)" strokeWidth="7" />
                  <path d={buildCurve(hubCenter, pt)} fill="none" stroke="#00e5ff" strokeWidth="2.5" />
                </g>
              );
            })}
          {hubCenter && draggingPt && (
            <path
              d={buildCurve(hubCenter, draggingPt)}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
          )}
        </svg>

        {/* 左側：可拉出電路的目標生字核心 */}
        <div
          ref={hubRef}
          onPointerDown={handleHubPointerDown}
          onPointerMove={handleHubPointerMove}
          onPointerUp={handleHubPointerUp}
          onPointerCancel={() => {
            setDraggingPt(null);
            setHoverIdx(null);
          }}
          className="relative z-20 touch-none cursor-grab active:cursor-grabbing border-2 border-cyan-400 bg-[#08203a] text-white p-3 text-center shadow-[0_0_20px_rgba(0,229,255,0.35)]"
        >
          <div className="font-tech text-[9px] text-amber-300 mb-1">DRAG WIRE ➔</div>
          <div className="font-display text-sm sm:text-base font-black text-cyan-300 break-words">{targetWord}</div>
          <div className="text-[10px] text-slate-300 mt-0.5">{meaning}</div>
          <div className="mt-2 inline-flex items-center gap-1 bg-cyan-400/20 border border-cyan-400 px-1.5 py-0.5 font-tech text-[9px] text-cyan-200">
            <Link2 className="w-3 h-3" /> {linked.length}/2
          </div>
        </div>

        {/* 右側：4 個語意接點 */}
        <div className="relative z-20 space-y-2">
          {nodes.map((node, ni) => {
            const isLinked = linked.includes(node.text);
            const isHovered = hoverIdx === ni;
            return (
              <button
                key={ni}
                ref={(el) => {
                  nodeRefs.current[ni] = el;
                }}
                type="button"
                onClick={() => toggleLink(node.text)}
                className={`w-full px-3 py-2.5 border-2 text-left text-xs font-bold flex items-center gap-2 transition ${
                  isLinked
                    ? 'border-cyan-400 bg-cyan-500/25 text-white shadow-[0_0_14px_rgba(0,229,255,0.4)]'
                    : isHovered
                    ? 'border-amber-400 bg-amber-400/25 text-amber-100 scale-[1.03]'
                    : isWarmSP
                    ? 'border-slate-300 bg-white text-[#0c2340]'
                    : 'border-white/15 bg-black/60 text-slate-200'
                }`}
              >
                <span
                  className={`w-3 h-3 rounded-full border shrink-0 ${
                    isLinked ? 'bg-cyan-400 border-white shadow-[0_0_8px_#00e5ff]' : 'border-cyan-400/60 bg-transparent'
                  }`}
                />
                <span>{node.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        disabled={linked.length < 2}
        onClick={() => onSubmitLinks(linked)}
        className="clip-chamfer-sm w-full bg-cyan-400 py-3 font-display text-xs font-black text-slate-950 disabled:opacity-35"
      >
        ⚡ 通電鎖定神經連線（已接通 {linked.length}/2）
      </button>
    </div>
  );
};

/* ============================================================================
 * 5. 💾 真・拖曳雷達準星瞄準鎖定 (Drag Crosshair) — LISTENING SNIPER
 * ========================================================================== */
export const RadarSniperPad: React.FC<{
  options: string[];
  prunedOptions: string[];
  isSP: boolean;
  onFireOption: (opt: string) => void;
}> = ({ options, prunedOptions, isSP, onFireOption }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const optRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [reticle, setReticle] = useState<{ x: number; y: number } | null>(null);
  const [lockedIdx, setLockedIdx] = useState<number | null>(null);
  const [firingIdx, setFiringIdx] = useState<number | null>(null);

  const hitTestOption = (clientX: number, clientY: number): number | null => {
    for (let i = 0; i < optRefs.current.length; i++) {
      if (prunedOptions.includes(options[i])) continue;
      const el = optRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return i;
      }
    }
    return null;
  };

  const fireAt = (idx: number) => {
    if (firingIdx !== null) return;
    const opt = options[idx];
    if (!opt || prunedOptions.includes(opt)) return;
    setFiringIdx(idx);
    haptics.critical();
    audioEngine.playSfx('railgun_fire');
    setTimeout(() => onFireOption(opt), 220);
  };

  const handleScopeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pad = padRef.current?.getBoundingClientRect();
    if (!pad) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setReticle({ x: e.clientX - pad.left, y: e.clientY - pad.top });
    const hit = hitTestOption(e.clientX, e.clientY);
    setLockedIdx(hit);
    haptics.tap();
  };

  const handleScopeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!reticle) return;
    const pad = padRef.current?.getBoundingClientRect();
    if (!pad) return;
    setReticle({ x: e.clientX - pad.left, y: e.clientY - pad.top });
    const hit = hitTestOption(e.clientX, e.clientY);
    if (hit !== lockedIdx) {
      if (hit !== null) haptics.tap();
      setLockedIdx(hit);
    }
  };

  const handleScopeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!reticle) return;
    const hit = hitTestOption(e.clientX, e.clientY);
    setReticle(null);
    setLockedIdx(null);
    if (hit !== null) {
      fireAt(hit);
    }
  };

  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div ref={padRef} className="relative space-y-2.5 select-none">
      {/* 拖曳準星發射台 */}
      <div
        onPointerDown={handleScopeDown}
        onPointerMove={handleScopeMove}
        onPointerUp={handleScopeUp}
        onPointerCancel={() => {
          setReticle(null);
          setLockedIdx(null);
        }}
        className="touch-none cursor-crosshair flex items-center justify-between bg-[#2b1d12] border-2 border-[#b48a54] px-3 py-2 text-[#f6e8cf]"
      >
        <div className="flex items-center gap-2 text-xs font-bold">
          <Crosshair className={`w-4 h-4 ${lockedIdx !== null ? 'text-rose-400 animate-spin' : 'text-amber-400'}`} />
          <span>按住此處「拖動雷達準星」瞄準下方選項，放手狙擊！（或直接點選項）</span>
        </div>
        <span className={`font-tech text-[10px] font-black px-1.5 py-0.5 ${lockedIdx !== null ? 'bg-rose-600 text-white' : 'bg-amber-500/20 text-amber-300'}`}>
          {lockedIdx !== null ? 'LOCKED!' : 'DRAG AIM'}
        </span>
      </div>

      {/* 選項區 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((opt, oIdx) => {
          const isPruned = prunedOptions.includes(opt);
          const isLocked = lockedIdx === oIdx;
          const isFired = firingIdx === oIdx;
          return (
            <button
              key={oIdx}
              ref={(el) => {
                optRefs.current[oIdx] = el;
              }}
              type="button"
              disabled={isPruned || firingIdx !== null}
              onClick={() => fireAt(oIdx)}
              className={`relative px-3.5 py-3 text-left ${isSP ? 'text-sm' : 'text-xs'} font-bold flex items-center gap-2.5 border-2 transition ${
                isPruned
                  ? 'opacity-25 line-through border-[#9a6b38]/30 bg-[#f5e7d0]'
                  : isFired
                  ? 'border-rose-600 bg-rose-200 text-rose-950 scale-[0.98]'
                  : isLocked
                  ? 'border-rose-600 bg-rose-100 text-rose-950 shadow-[0_0_18px_rgba(225,29,72,0.5)] scale-[1.02]'
                  : 'border-[#9a6b38]/65 bg-[#faf2e4] text-[#2b1d12] hover:border-[#7c4a1d]'
              }`}
            >
              <span
                className={`w-6 h-6 font-tech text-[11px] font-black flex items-center justify-center shrink-0 ${
                  isLocked || isFired ? 'bg-rose-600 text-white' : 'bg-[#7c4a1d] text-[#f8efe0]'
                }`}
              >
                {letters[oIdx] || oIdx + 1}
              </span>
              <span className="leading-snug flex-1">{opt}</span>
              {isLocked && <span className="font-tech text-[9px] text-rose-600 font-black animate-pulse">🎯 LOCK</span>}
            </button>
          );
        })}
      </div>

      {/* 浮動全息雷達準星 */}
      {reticle && (
        <div
          style={{ left: reticle.x, top: reticle.y }}
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
        >
          <div
            className={`w-16 h-16 rounded-full border-2 flex items-center justify-center transition-transform ${
              lockedIdx !== null
                ? 'border-rose-500 bg-rose-500/20 scale-90 shadow-[0_0_24px_rgba(225,29,72,0.8)]'
                : 'border-cyan-400 bg-cyan-400/15 scale-105'
            }`}
          >
            <Crosshair className={`w-6 h-6 ${lockedIdx !== null ? 'text-rose-500' : 'text-cyan-400'}`} />
          </div>
          {lockedIdx !== null && (
            <div className="mt-1 text-center font-tech text-[9px] font-black bg-rose-600 text-white px-1.5">
              RELEASE TO FIRE
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 6. 📜 真・螢光筆橫拉劃線標記 (Drag-to-Highlight) — WEEKLY BOUNTY EVIDENCE
 * ========================================================================== */
export const HighlighterEvidencePassage: React.FC<{
  sentences: string[];
  selectedIndex: number | null;
  onSelectSentence: (sIdx: number) => void;
}> = ({ sentences, selectedIndex, onSelectSentence }) => {
  const [swipingIdx, setSwipingIdx] = useState<number | null>(null);
  const [fillPct, setFillPct] = useState(0);
  const startXRef = useRef(0);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 bg-amber-400/10 border border-amber-400/40 px-2.5 py-1.5">
        <span className="flex items-center gap-1.5">
          <Highlighter className="w-3.5 h-3.5" /> 用手指在證據句子上「橫拉劃螢光筆」標記（亦可點擊）
        </span>
        <span className="font-tech text-[9px]">HIGHLIGHT</span>
      </div>

      <div className="space-y-1.5">
        {sentences.map((sent, sIdx) => {
          const isSelected = selectedIndex === sIdx;
          const isSwiping = swipingIdx === sIdx;
          const barWidth = isSelected ? 100 : isSwiping ? fillPct : 0;

          return (
            <div
              key={sIdx}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                startXRef.current = e.clientX;
                setSwipingIdx(sIdx);
                setFillPct(18);
                haptics.tap();
              }}
              onPointerMove={(e) => {
                if (swipingIdx !== sIdx) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const delta = Math.abs(e.clientX - startXRef.current);
                const pct = Math.min(100, Math.max(18, Math.round((delta / Math.max(80, rect.width * 0.55)) * 100)));
                setFillPct(pct);
              }}
              onPointerUp={(e) => {
                if (swipingIdx !== sIdx) return;
                const delta = Math.abs(e.clientX - startXRef.current);
                setSwipingIdx(null);
                setFillPct(0);
                // 橫拉 >= 24px 或直接點擊均鎖定螢光筆標記
                if (delta >= 24 || delta < 12) {
                  haptics.stamp();
                  audioEngine.playSfx('stamp');
                  onSelectSentence(sIdx);
                }
              }}
              onPointerCancel={() => {
                setSwipingIdx(null);
                setFillPct(0);
              }}
              className={`relative overflow-hidden touch-none select-none cursor-pointer rounded-xl border p-2.5 text-xs leading-relaxed transition ${
                isSelected
                  ? 'border-amber-400 text-white font-bold shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                  : 'border-slate-700 bg-slate-900/75 text-slate-300'
              }`}
            >
              {/* 螢光筆實時上色層 */}
              <div
                style={{ width: `${barWidth}%` }}
                className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-amber-400/40 via-yellow-300/35 to-amber-400/20 transition-all duration-75"
              />
              <div className="relative z-10">
                <span className="text-amber-300 font-mono font-black mr-1.5">[S{sIdx + 1}]</span>
                <span>{sent}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. 💀 Boss 破防終結技：2 秒全屏「SLICE!」橫斬處決
 * ========================================================================== */
export const BossFinisherOverlay: React.FC<{
  bossName: string;
  bossImg: string;
  onComplete: (bonusCoins: number) => void;
}> = ({ bossName, bossImg, onComplete }) => {
  const [trail, setTrail] = useState<Array<{ x: number; y: number }>>([]);
  const [executed, setExecuted] = useState(false);
  const [countdown, setCountdown] = useState(4.0);
  const draggingRef = useRef(false);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const doneRef = useRef(false);

  const finishNow = (didSlash: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExecuted(true);
    haptics.critical();
    audioEngine.playSfx('hit_critical');
    setTimeout(() => onComplete(didSlash ? 25 : 10), 650);
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(id);
          finishNow(false);
          return 0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const polyPoints = trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onPointerDown={(e) => {
          if (executed) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          startRef.current = { x: e.clientX, y: e.clientY };
          setTrail([{ x: e.clientX, y: e.clientY }]);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || executed) return;
          setTrail((prev) => [...prev.slice(-24), { x: e.clientX, y: e.clientY }]);
          if (startRef.current) {
            const dist = Math.hypot(e.clientX - startRef.current.x, e.clientY - startRef.current.y);
            if (dist >= 95) {
              draggingRef.current = false;
              finishNow(true);
            }
          }
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        className="fixed inset-0 z-[90] touch-none select-none bg-[#030712]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 overflow-hidden"
      >
        {/* 閃白斬擊衝擊波 */}
        {executed && (
          <motion.div
            initial={{ opacity: 0.95 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="pointer-events-none fixed inset-0 bg-cyan-200 z-40"
          />
        )}

        <div className="font-tech text-xs tracking-[0.3em] text-rose-400 font-black animate-pulse mb-2">
          BOSS ARMOR SHATTERED // FINISHER WINDOW {countdown.toFixed(1)}s
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-black text-amber-300 tracking-wider mb-6">
          {executed ? '⚡ EXECUTED! +25 CR' : '橫劃劈斬・終結領主！'}
        </h2>

        {/* Boss 身體與對角斬擊虛線 */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          {!executed ? (
            <>
              <img src={bossImg} alt={bossName} className="w-56 h-56 object-contain drop-shadow-[0_0_28px_rgba(244,63,94,0.7)]" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-72 h-1 -rotate-25 border-t-4 border-dashed border-cyan-300 shadow-[0_0_16px_#00e5ff] animate-pulse" />
              </div>
              <div className="pointer-events-none absolute -bottom-2 bg-rose-600 px-3 py-1 font-display text-xs font-black text-white tracking-widest">
                SLICE ACROSS ➔
              </div>
            </>
          ) : (
            <>
              <motion.img
                src={bossImg}
                alt={bossName}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: -45, y: -35, rotate: -14, opacity: 0 }}
                transition={{ duration: 0.55 }}
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 42%, 0 68%)' }}
                className="absolute w-56 h-56 object-contain"
              />
              <motion.img
                src={bossImg}
                alt={bossName}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: 48, y: 38, rotate: 16, opacity: 0 }}
                transition={{ duration: 0.55 }}
                style={{ clipPath: 'polygon(0 68%, 100% 42%, 100% 100%, 0 100%)' }}
                className="absolute w-56 h-56 object-contain"
              />
            </>
          )}
        </div>

        {/* 點按保底按鈕（方便滑鼠或單手） */}
        {!executed && (
          <button
            type="button"
            onClick={() => finishNow(true)}
            className="mt-8 clip-chamfer-sm bg-gradient-to-r from-cyan-400 to-amber-300 px-6 py-2.5 font-display text-xs font-black text-slate-950 flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4" /> 手指橫劃螢幕（或點此發動終結斬）
          </button>
        )}

        {/* 全屏光刃軌跡 */}
        {trail.length > 1 && (
          <svg className="pointer-events-none fixed inset-0 w-full h-full z-30">
            <polyline points={polyPoints} fill="none" stroke="rgba(0,229,255,0.45)" strokeWidth="18" strokeLinecap="round" />
            <polyline points={polyPoints} fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          </svg>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
