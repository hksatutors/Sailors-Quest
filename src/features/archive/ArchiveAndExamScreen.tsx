import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, RotateCw, Skull, Volume2, Zap } from 'lucide-react';
import { apiClient } from '../../api/client';
import { audioEngine } from '../../audio/audioEngine';
import { ENEMY_COMPENDIUM } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import { haptics } from '../../utils/haptics';

/**
 * 📚 方舟檔案館 2.0：
 * - Tab 1：⚡ 考前急救艙（3D 可翻轉特務速記閃卡：點按翻面＋標記已記熟／再溫習＋計入出勤打卡）
 * - Tab 2：👾 死海威脅圖鑑（21 隻小怪與領主全息檔案櫃＋首殺紀錄）
 */
export const ArchiveAndExamScreen: React.FC = () => {
  const { user, levelGroup, progress, setView, markDailyAttendance, showToast } = useGameStore();
  const [tab, setTab] = useState<'exam' | 'compendium'>('exam');
  const [loading, setLoading] = useState(true);
  const [vocabCards, setVocabCards] = useState<
    Array<{ id: string; theme: string; word: string; pos: string; root: string; meaning: string; collocation: string; example: string; audioUrl?: string; isNemesis: boolean }>
  >([]);
  const [grammarNotes, setGrammarNotes] = useState<
    Array<{ id: string; theme: string; topic: string; question: string; answer: string; explanation: string }>
  >([]);
  const [onlyNemesis, setOnlyNemesis] = useState(false);

  // 3D Flashcard Deck state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiClient.fetchExamPrepVault(user.studentId, Boolean(user.isGuest), levelGroup).then((res) => {
      setVocabCards(res.vocabCards || []);
      setGrammarNotes(res.grammarNotes || []);
      setLoading(false);
    });
  }, [user?.studentId]);

  const defeatedMap = progress.compendium.defeatedEnemies || {};
  const unlockedEnemyCount = ENEMY_COMPENDIUM.filter((e) => (defeatedMap[e.id] || 0) > 0).length;
  const filteredVocab = onlyNemesis ? vocabCards.filter((v) => v.isNemesis) : vocabCards;
  const activeCard = filteredVocab.length > 0 ? filteredVocab[cardIdx % filteredVocab.length] : null;

  const parseExample = (raw?: string) => {
    if (!raw) return '';
    try {
      const obj = JSON.parse(raw);
      return String(obj.en || raw).replace(/[\[\]]/g, '');
    } catch {
      return raw.replace(/[\[\]]/g, '');
    }
  };

  const advanceCard = (markKnown: boolean) => {
    haptics.tap();
    audioEngine.playSfx(markKnown ? 'correct' : 'click');
    if (markKnown && activeCard && !masteredIds.includes(activeCard.id)) {
      setMasteredIds((prev) => [...prev, activeCard.id]);
    }
    setFlipped(false);
    setCardIdx((i) => i + 1);
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#050a12] overflow-hidden">
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />

      <header className="relative z-20 px-4 py-3 safe-top border-b border-purple-500/30 bg-black/65 backdrop-blur-md flex items-center justify-between">
        <button onClick={() => setView('lobby')} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <ArrowLeft className="w-4 h-4" /> 返回艦橋
        </button>
        <div className="font-display text-xs font-black tracking-[0.18em] text-purple-300">BABEL ARCHIVE</div>
        <span className="font-tech text-[10px] text-cyan-300">
          圖鑑 {unlockedEnemyCount}/{ENEMY_COMPENDIUM.length}
        </span>
      </header>

      <div className="relative z-10 px-4 pt-3 max-w-2xl w-full mx-auto">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setTab('exam')}
            className={`clip-chamfer-sm py-2.5 font-display text-xs font-black flex items-center justify-center gap-1.5 border ${
              tab === 'exam'
                ? 'border-purple-400 bg-purple-500/25 text-white'
                : 'border-white/10 bg-black/45 text-slate-400'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> ⚡ 考前 3D 急救卡
          </button>
          <button
            onClick={() => setTab('compendium')}
            className={`clip-chamfer-sm py-2.5 font-display text-xs font-black flex items-center justify-center gap-1.5 border ${
              tab === 'compendium'
                ? 'border-cyan-400 bg-cyan-500/25 text-white'
                : 'border-white/10 bg-black/45 text-slate-400'
            }`}
          >
            <Skull className="w-3.5 h-3.5" /> 👾 死海威脅圖鑑
          </button>
        </div>
      </div>

      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-3 space-y-4 max-w-2xl w-full mx-auto pb-12">
        {tab === 'exam' ? (
          <>
            <div className="border-l-4 border-purple-400 bg-purple-950/35 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="text-xs text-purple-100">
                已速記 <strong className="text-amber-300 font-tech">{masteredIds.length}/{filteredVocab.length}</strong> 字 • 溫習同樣計入每日出勤！
              </div>
              <button
                onClick={() => {
                  markDailyAttendance();
                  haptics.unlock();
                  audioEngine.playSfx('clear');
                  showToast('✅ 考前速溫打卡成功！今日紅印已蓋章！');
                }}
                className="clip-chamfer-sm shrink-0 bg-purple-400 px-3 py-1.5 font-display text-[10px] font-black text-slate-950"
              >
                溫習打卡
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-tech text-[11px] text-cyan-300 font-bold">
                FLASHCARD {(cardIdx % Math.max(1, filteredVocab.length)) + 1} / {filteredVocab.length}
              </span>
              <button
                onClick={() => {
                  setOnlyNemesis((v) => !v);
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`border px-2.5 py-1 text-[10px] font-bold ${
                  onlyNemesis ? 'border-rose-400 bg-rose-500/20 text-rose-200' : 'border-slate-700 text-slate-400'
                }`}
              >
                {onlyNemesis ? '🔴 只看宿敵錯字' : '篩選：只看宿敵錯字'}
              </button>
            </div>

            {loading ? (
              <div className="text-center py-10 font-tech text-xs text-slate-400">LOADING EXAM VAULT...</div>
            ) : activeCard ? (
              <div className="space-y-3">
                {/* 🃏 3D 翻轉特務速記卡 */}
                <motion.div
                  key={`${activeCard.id}_${flipped}`}
                  initial={{ rotateY: flipped ? -90 : 90, opacity: 0.4 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  onClick={() => {
                    haptics.tap();
                    setFlipped((f) => !f);
                  }}
                  className={`clip-chamfer cursor-pointer min-h-[220px] p-6 border-2 flex flex-col items-center justify-center text-center relative shadow-2xl ${
                    flipped
                      ? 'border-amber-400 bg-gradient-to-br from-[#1b1408] to-[#080f1c]'
                      : 'border-cyan-400 bg-gradient-to-br from-[#071a2f] to-[#050b16]'
                  }`}
                >
                  <div className="absolute top-3 left-3 font-tech text-[10px] text-slate-400">
                    {flipped ? 'BACK // 解析與語境' : 'FRONT // 點擊翻卡'}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      audioEngine.playSpeechSmart(activeCard.word, {
                        directUrl: activeCard.audioUrl,
                        isWord: true,
                        rate: 0.94,
                        gender: 'Female',
                      });
                    }}
                    className="absolute top-3 right-3 border border-cyan-400/50 bg-cyan-500/15 p-2 text-cyan-300 hover:bg-cyan-400 hover:text-slate-950 transition"
                    title="播放單字發音"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>

                  {!flipped ? (
                    <div className="space-y-2">
                      {activeCard.isNemesis && (
                        <span className="inline-block bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          🔴 宿敵高頻錯字
                        </span>
                      )}
                      <div className="font-display text-3xl font-black text-white tracking-wider">
                        {activeCard.word}
                      </div>
                      <div className="font-tech text-xs text-cyan-300">({activeCard.pos || 'word'})</div>
                      <div className="pt-3 text-[11px] text-slate-400 flex items-center justify-center gap-1">
                        <RotateCw className="w-3 h-3" /> 點擊翻轉檢視中文釋義、詞根與例句
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 max-w-md">
                      <div className="text-xl font-black text-amber-300">{activeCard.meaning}</div>
                      {activeCard.root && <div className="text-xs text-cyan-200">🧬 詞根：{activeCard.root}</div>}
                      {activeCard.collocation && <div className="text-xs text-slate-300">🔗 搭配：{activeCard.collocation}</div>}
                      {activeCard.example && (
                        <div className="text-xs italic text-slate-200 bg-black/45 p-2.5 border-l-2 border-amber-400 mt-1 flex items-center justify-between gap-2 text-left">
                          <span>&ldquo;{parseExample(activeCard.example)}&rdquo;</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              audioEngine.playSpeechSmart(parseExample(activeCard.example), {
                                rate: 0.96,
                                gender: 'Female',
                              });
                            }}
                            className="shrink-0 border border-amber-400/50 bg-amber-400/15 p-1.5 text-amber-300 hover:bg-amber-400 hover:text-slate-950 transition"
                            title="播放例句發音"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => advanceCard(false)}
                    className="border border-rose-400/50 bg-rose-950/35 py-3 text-xs font-black text-rose-200"
                  >
                    🔁 仲未熟・陣間再溫
                  </button>
                  <button
                    onClick={() => advanceCard(true)}
                    className="clip-chamfer-sm bg-emerald-400 py-3 text-xs font-display font-black text-slate-950 flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-4 h-4" /> 已記熟・下一張 ➔
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-400">目前篩選條件下沒有生字卡。</div>
            )}

            {grammarNotes.length > 0 && (
              <div className="pt-3 space-y-2">
                <div className="font-tech text-xs font-bold text-sky-300 tracking-wider">
                  🏛️ 文法考前重點速覽 ({grammarNotes.length})
                </div>
                {grammarNotes.slice(0, 15).map((g) => (
                  <div key={g.id} className="border-l-2 border-sky-400 bg-sky-950/25 p-3 text-xs space-y-1">
                    <div className="font-tech text-[10px] text-sky-300">{g.topic || g.theme}</div>
                    <div className="text-white">{g.question.replace(/\[(.*?)\]/g, ' [$1] ')}</div>
                    <div className="text-amber-300 font-bold">正解：{g.answer}</div>
                    {g.explanation && <div className="text-slate-300">{g.explanation}</div>}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ENEMY_COMPENDIUM.map((enemy) => {
              const kills = defeatedMap[enemy.id] || 0;
              const unlocked = kills > 0;
              return (
                <div
                  key={enemy.id}
                  className={`clip-chamfer-sm border p-2.5 flex flex-col justify-between ${
                    unlocked
                      ? enemy.kind === 'boss'
                        ? 'border-amber-400/60 bg-amber-950/25'
                        : 'border-cyan-500/40 bg-[#081526]'
                      : 'border-slate-800 bg-slate-950/90 opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between font-tech text-[9px] mb-1">
                      <span className={enemy.kind === 'boss' ? 'text-amber-300 font-black' : 'text-cyan-300'}>
                        {enemy.code}
                      </span>
                      <span className="text-slate-400">{unlocked ? `x${kills}` : `+${enemy.firstKillReward}CR`}</span>
                    </div>
                    <div className="h-24 bg-black/55 flex items-center justify-center overflow-hidden mb-1.5">
                      <img
                        src={enemy.imageUrl}
                        alt={enemy.name}
                        className={`h-20 object-contain ${unlocked ? '' : 'brightness-0 opacity-35'}`}
                      />
                    </div>
                    <div className="text-xs font-black text-white truncate">{unlocked ? enemy.name : '???（未遭遇）'}</div>
                    <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                      {unlocked ? enemy.lore : '前往對應死海扇區擊敗此單位解鎖檔案與首殺信用點。'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
