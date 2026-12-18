import React, { useMemo, useRef, useState } from 'react';
import { Flame, Mic, Send, Shield, Swords, Zap } from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import {
  CrimsonSlashSentence,
  MechanicalDialPicker,
  RadarSniperPad,
} from '../../components/TactileGestures';
import type { LevelGroup, QuestionItem, SubjectMode } from '../../types/game';
import { haptics } from '../../utils/haptics';

interface BossArenaPanelProps {
  mode: SubjectMode;
  question: QuestionItem;
  questionType: string;
  rawQuestionText: string;
  options: string[];
  prunedOptions: string[];
  correctAnswer: string;
  forgeIndex: number;
  onChangeForgeIndex: (nextIdx: number) => void;
  bossArmorLeft: number;
  bossArmorMax: number;
  bossTaunt?: string;
  isSP?: boolean;
  onResolve: (correct: boolean, bonusCoins?: number) => void;
}

/**
 * 💀 2.0 重製版：多階段破盾 Boss 戰 (Multi-Phase Boss Raid)
 * - 100% 依題型動態匹配破防手勢，徹底杜絕「題幹指示同面板唔夾」：
 *   - 生字 Boss：⚔️ 真・左右滑動格擋斬擊（左滑舉盾彈開干擾詞 +4幣 / 右滑一閃斬擊正解）
 *   - 文法 Boss：EXTRA_WORD_STRIKE ➔ 朱砂橫劃切病毒；SENTENCE_FORGE ➔ 機械滾輪解鎖；其餘 ➔ 四色陣營符文矩陣
 *   - 聆聽 Boss：TFNG ➔ 機密蓋章；其餘 ➔ 拖曳雷達準星軌砲狙擊
 * - 支援多格裝甲血條與最後 1 格狂暴警報（Enrage Phase）
 */
export const BossArenaPanel: React.FC<BossArenaPanelProps> = ({
  mode,
  questionType,
  rawQuestionText,
  options,
  prunedOptions,
  correctAnswer,
  forgeIndex,
  onChangeForgeIndex,
  bossArmorLeft,
  bossArmorMax,
  bossTaunt,
  isSP = false,
  onResolve,
}) => {
  const safeOpts = useMemo(() => {
    const uniq = Array.from(new Set(options.filter(Boolean)));
    return uniq.length > 0 ? uniq : [correctAnswer];
  }, [options, correctAnswer]);

  // Vocab Swipe-to-Parry state
  const [parryIdx, setParryIdx] = useState(0);
  const [parryCoins, setParryCoins] = useState(0);
  const [deflectedCount, setDeflectedCount] = useState(0);
  const [swipeDx, setSwipeDx] = useState(0);
  const swipeStartX = useRef<number | null>(null);

  const isEnraged = bossArmorLeft <= 1;
  const cleanType = questionType.trim().toUpperCase();

  const normalizeVal = (val: string) =>
    val
      .replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '')
      .trim()
      .toLowerCase();
  const isTarget = (val: string) => normalizeVal(val) === normalizeVal(correctAnswer);

  // Boss 頂部裝甲血條與狂暴預告列
  const BossArmorHeader = () => (
    <div
      className={`border px-3 py-2 space-y-1.5 ${
        isEnraged
          ? 'border-rose-500 bg-rose-950/70 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
          : 'border-amber-400/45 bg-slate-950/85'
      }`}
    >
      <div className="flex items-center justify-between gap-2 font-tech text-[10px]">
        <span className={`font-black flex items-center gap-1 ${isEnraged ? 'text-rose-300 animate-pulse' : 'text-amber-300'}`}>
          <Flame className="w-3.5 h-3.5" />
          {isEnraged ? 'BOSS ENRAGE // 最終裝甲・破盾處決！' : 'BOSS RAID // 多段裝甲破防協議'}
        </span>
        <span className="text-slate-300 font-bold">
          裝甲 {bossArmorLeft}/{bossArmorMax}
        </span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(1, bossArmorMax)}, minmax(0, 1fr))` }}>
        {Array.from({ length: Math.max(1, bossArmorMax) }).map((_, i) => {
          const intact = i < bossArmorLeft;
          return (
            <div
              key={i}
              className={`h-2 transition-all duration-300 ${
                intact
                  ? isEnraged
                    ? 'bg-gradient-to-r from-rose-500 to-amber-400 shadow-[0_0_10px_#f43f5e]'
                    : 'bg-gradient-to-r from-cyan-400 to-amber-300'
                  : 'bg-white/10'
              }`}
            />
          );
        })}
      </div>
      {isEnraged && bossTaunt && (
        <div className="text-[11px] italic text-rose-200 border-t border-rose-500/30 pt-1">
          💀 {bossTaunt}
        </div>
      )}
    </div>
  );

  // 1. ⚔️ 生字領主：真・左右滑動「神盾格擋 ⇄ 破綻一閃」
  if (mode === 'vocab') {
    const currentOpt = safeOpts[parryIdx % safeOpts.length];

    const doParryLeft = () => {
      if (!isTarget(currentOpt)) {
        haptics.tap();
        audioEngine.playSfx('parry_clang');
        setParryCoins((c) => c + 4);
        setDeflectedCount((d) => d + 1);
        setParryIdx((i) => i + 1);
      } else {
        haptics.warning();
        audioEngine.playSfx('wrong');
        onResolve(false, 0);
      }
    };

    const doSlashRight = () => {
      if (isTarget(currentOpt)) {
        haptics.critical();
        audioEngine.playSfx('counter_slash');
        onResolve(true, parryCoins + 12);
      } else {
        haptics.warning();
        audioEngine.playSfx('wrong');
        onResolve(false, 0);
      }
    };

    return (
      <div className="space-y-2.5">
        <BossArmorHeader />

        <div className="border border-rose-400/50 bg-slate-950/90 p-3.5 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-tech">
            <span className="text-rose-400 font-black">⚔️ 左右滑動劍氣卡：左滑格擋 / 右滑一閃</span>
            <span className="text-amber-300">
              劍氣 {(parryIdx % safeOpts.length) + 1}/{safeOpts.length} • +{parryCoins}CR
            </span>
          </div>

          {/* 可左右滑動的劍氣卡 */}
          <div
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              swipeStartX.current = e.clientX;
              setSwipeDx(0);
            }}
            onPointerMove={(e) => {
              if (swipeStartX.current === null) return;
              const dx = e.clientX - swipeStartX.current;
              setSwipeDx(Math.max(-96, Math.min(96, dx)));
            }}
            onPointerUp={() => {
              if (swipeStartX.current === null) return;
              const dx = swipeDx;
              swipeStartX.current = null;
              setSwipeDx(0);
              if (dx <= -48) doParryLeft();
              else if (dx >= 48) doSlashRight();
            }}
            onPointerCancel={() => {
              swipeStartX.current = null;
              setSwipeDx(0);
            }}
            className="relative h-24 touch-none select-none cursor-grab active:cursor-grabbing border-2 border-cyan-400/45 bg-gradient-to-r from-sky-950/75 via-slate-900 to-rose-950/75 flex items-center justify-center overflow-hidden"
          >
            <div className="pointer-events-none absolute left-2 text-[10px] font-tech font-bold text-sky-300/75">
              ← 🛡️ 彈開干擾
            </div>
            <div className="pointer-events-none absolute right-2 text-[10px] font-tech font-bold text-amber-300/75">
              ⚔️ 斬擊正解 →
            </div>

            <div
              style={{
                transform: `translateX(${swipeDx}px) rotate(${swipeDx * 0.08}deg)`,
              }}
              className={`px-5 py-2.5 border-2 font-display text-lg font-black tracking-wide transition-colors ${
                swipeDx < -32
                  ? 'border-sky-400 bg-sky-500/30 text-sky-100'
                  : swipeDx > 32
                  ? 'border-amber-400 bg-rose-500/35 text-amber-200'
                  : 'border-cyan-400/60 bg-black/60 text-white'
              }`}
            >
              {currentOpt}
            </div>

            {deflectedCount > 0 && (
              <div className="absolute top-1.5 right-2 text-[10px] font-tech text-emerald-400 font-bold">
                PARRIED x{deflectedCount}
              </div>
            )}
          </div>

          {/* 點擊輔助鍵（方便單手或低年級） */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={doParryLeft}
              className="border border-sky-400 bg-sky-500/20 py-2.5 text-xs font-black text-sky-200 flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Shield className="w-4 h-4" /> 左滑／舉盾 (+4幣)
            </button>
            <button
              type="button"
              onClick={doSlashRight}
              className="bg-gradient-to-r from-amber-400 to-rose-500 py-2.5 text-xs font-black text-slate-950 flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Swords className="w-4 h-4" /> 右滑／一閃斬擊！
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. 🏛️ 文法領主：完全貼合題型（贅字用朱砂橫劃、句構用機械滾輪、其餘用四色陣營符文）
  if (mode === 'grammar') {
    if (cleanType === 'EXTRA_WORD_STRIKE' || cleanType === 'BUG_HUNTER') {
      return (
        <div className="space-y-2.5">
          <BossArmorHeader />
          <CrimsonSlashSentence
            sentence={rawQuestionText}
            onStrikeWord={(word) => {
              const ok = isTarget(word);
              onResolve(ok, ok ? 12 : 0);
            }}
          />
        </div>
      );
    }

    if (cleanType === 'SENTENCE_FORGE') {
      return (
        <div className="space-y-2.5">
          <BossArmorHeader />
          <MechanicalDialPicker
            options={safeOpts}
            valueIndex={forgeIndex}
            onChangeIndex={onChangeForgeIndex}
            onConfirm={(selectedVal) => {
              const ok = isTarget(selectedVal);
              onResolve(ok, ok ? 12 : 0);
            }}
          />
        </div>
      );
    }

    const runes = [
      { label: '🏛️ URC 符文', cls: 'border-cyan-400 bg-cyan-950/90 text-cyan-200' },
      { label: '📜 司書符文', cls: 'border-purple-400 bg-purple-950/90 text-purple-200' },
      { label: '⚔️ 傭兵符文', cls: 'border-rose-400 bg-rose-950/90 text-rose-200' },
      { label: '⚙️ 重工符文', cls: 'border-amber-400 bg-amber-950/90 text-amber-200' },
    ];
    return (
      <div className="space-y-2.5">
        <BossArmorHeader />
        <div className="border-2 border-[#0284c7] bg-[#07162a] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-tech">
            <span className="text-sky-300 font-black">🔮 四色陣營符文矩陣</span>
            <span className="text-amber-300">擊中正確符文瓦解 Boss 裝甲</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {safeOpts.slice(0, 4).map((opt, idx) => {
              const rune = runes[idx % runes.length];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const ok = isTarget(opt);
                    audioEngine.playSfx(ok ? 'rune_match' : 'wrong');
                    onResolve(ok, ok ? 12 : 0);
                  }}
                  className={`clip-chamfer-sm border-2 p-3 text-left transition active:scale-95 hover:brightness-125 ${rune.cls}`}
                >
                  <div className="text-[10px] font-tech opacity-85 mb-1">{rune.label}</div>
                  <div className={`${isSP ? 'text-sm' : 'text-xs'} font-black text-white leading-snug`}>{opt}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. 🎯 聆聽領主：TFNG 機密蓋章 / 其餘全息雷達準星狙擊
  if (cleanType === 'TFNG' || cleanType === 'T/F/NG') {
    return (
      <div className="space-y-2.5">
        <BossArmorHeader />
        <div className="grid grid-cols-1 gap-2">
          {[
            { val: 'True', label: 'CONFIRMED // 情報屬實 (TRUE)', cls: 'border-[#15803d] text-[#14532d] bg-[#dcfce7]/90 hover:bg-[#bbf7d0]' },
            { val: 'False', label: 'COMPROMISED // 情報造假 (FALSE)', cls: 'border-[#b91c1c] text-[#7f1d1d] bg-[#fee2e2]/90 hover:bg-[#fecaca]' },
            { val: 'Not Given', label: 'UNVERIFIED // 無從考證 (NOT GIVEN)', cls: 'border-[#57534e] text-[#292524] bg-[#e7e5e4]/90 hover:bg-[#d6d3d1]' },
          ].map((st) => (
            <button
              key={st.val}
              type="button"
              onClick={() => {
                const ok = isTarget(st.val);
                onResolve(ok, ok ? 12 : 0);
              }}
              className={`border-2 py-3 px-4 text-left font-dossier text-xs font-black tracking-wider active:scale-[0.98] transition ${st.cls}`}
            >
              🔖 蓋章破盾：{st.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <BossArmorHeader />
      <RadarSniperPad
        options={safeOpts}
        prunedOptions={prunedOptions}
        isSP={isSP}
        onFireOption={(opt) => {
          const ok = isTarget(opt);
          onResolve(ok, ok ? 14 : 0);
        }}
      />
    </div>
  );
};

interface FreeCommandModalProps {
  studentId: string;
  levelGroup: LevelGroup;
  isGuest: boolean;
  targetKeywords: string[];
  theme: string;
  onComplete: (passed: boolean) => void;
}

/**
 * 🗣️ 2.0 革新 5：艦長自由英文指令（AI 即時評核・支援打字或語音輸入）
 */
export const FreeCommandFinale: React.FC<FreeCommandModalProps> = ({
  studentId,
  levelGroup,
  isGuest,
  targetKeywords,
  theme,
  onComplete,
}) => {
  const [input, setInput] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [listeningMic, setListeningMic] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    correctedSentence: string;
    feedbackZh: string;
    operatorReaction: string;
  } | null>(null);

  const keywords = targetKeywords.filter(Boolean).slice(0, 2);
  const scenario = `Final Boss Break in ${theme.replace(/_/g, ' ')}: Issue one clear tactical English command to your squad using the target keyword(s).`;

  const startVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      const rec = new SpeechRec() as {
        lang: string;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onend: () => void;
        start: () => void;
      };
      rec.lang = 'en-US';
      setListeningMic(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) setInput(transcript);
      };
      rec.onend = () => setListeningMic(false);
      rec.start();
    } catch {
      setListeningMic(false);
    }
  };

  const handleSubmit = async () => {
    if (!input.trim()) return;
    setEvaluating(true);
    audioEngine.playSfx('stamp');
    const res = await apiClient.evaluateFreeCommand({
      studentId,
      scenario,
      targetKeywords: keywords,
      studentCommand: input.trim(),
      levelGroup,
      isGuest,
    });
    setEvaluating(false);
    if (res.success) {
      audioEngine.playSfx(res.passed ? 'hit_critical' : 'shield_block');
      setResult({
        score: res.score || 75,
        passed: Boolean(res.passed),
        correctedSentence: res.correctedSentence || input,
        feedbackZh: res.feedbackZh || '指令已送達！',
        operatorReaction: res.operatorReaction || 'Copy that, Captain!',
      });
    }
  };

  return (
    <div className="clip-chamfer border-2 border-amber-400/60 bg-[#0b1526] p-4 space-y-3 shadow-[0_0_32px_rgba(241,196,15,0.2)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-tech font-black text-amber-300 flex items-center gap-1.5">
          <Zap className="w-4 h-4" /> FINAL ORDER // 艦長自由英文指令壓軸
        </span>
        <span className="text-[10px] font-tech text-cyan-300">AI 即時評核</span>
      </div>

      <p className="text-xs text-slate-200 leading-relaxed">
        Boss 防線已被你親手斬破！請用英文寫出（或按咪講出）一句收尾指令俾前線幹員，用上以下核心詞可獲額外暴擊獎賞：
      </p>

      <div className="flex flex-wrap gap-1.5">
        {(keywords.length > 0 ? keywords : ['evacuate', 'immediately']).map((kw) => (
          <button
            key={kw}
            type="button"
            onClick={() => setInput((prev) => (prev ? `${prev} ${kw}` : kw))}
            className="border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 text-xs font-tech font-bold text-cyan-200"
          >
            + {kw}
          </button>
        ))}
      </div>

      {!result ? (
        <>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                levelGroup === 'SP'
                  ? '例如：Be brave and protect the robot!'
                  : '例如：Squad, stay resilient and strike now!'
              }
              className="flex-1 border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={startVoiceInput}
              className={`border px-3 ${
                listeningMic ? 'border-rose-400 bg-rose-500/30 text-rose-200' : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300'
              }`}
              title="英文語音輸入"
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={evaluating || !input.trim()}
              onClick={handleSubmit}
              className="clip-chamfer-sm flex-1 bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-xs font-black text-slate-950 flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Send className="w-3.5 h-3.5" /> {evaluating ? '司書 AI 評核中...' : '⚡ 下達終極英文指令'}
            </button>
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="border border-slate-700 px-3 text-xs text-slate-400"
            >
              略過
            </button>
          </div>
        </>
      ) : (
        <div className="space-y-2.5">
          <div className="border-l-4 border-emerald-400 bg-emerald-950/35 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-black">
              <span className={result.passed ? 'text-emerald-300' : 'text-amber-300'}>
                {result.passed ? '💥 完美指令・全隊暴擊處決！' : '🛡️ 司書修正輔助通關'}
              </span>
              <span className="font-tech text-amber-300">SCORE: {result.score}/100</span>
            </div>
            <div className="text-xs italic text-cyan-200">&ldquo;{result.operatorReaction}&rdquo;</div>
            <div className="text-xs text-slate-200">{result.feedbackZh}</div>
            <div className="text-[11px] text-slate-400">
              地道參考句：<span className="text-white font-semibold">{result.correctedSentence}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onComplete(result.passed)}
            className="clip-chamfer-sm w-full bg-cyan-400 py-3 text-xs font-black text-slate-950"
          >
            進入戰役結算評級 ➔
          </button>
        </div>
      )}
    </div>
  );
};
