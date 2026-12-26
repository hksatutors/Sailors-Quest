import React, { useState } from 'react';
import { ArrowLeft, Award, Download, Pin, Share2, Sparkles } from 'lucide-react';
import { audioEngine } from '../../audio/audioEngine';
import { ACHIEVEMENTS_CATALOG, calculateRank, getOperatorDisplayUrl } from '../../config/assets';
import { useGameStore } from '../../stores/useGameStore';
import type { AchievementDef } from '../../types/game';
import { haptics } from '../../utils/haptics';

/**
 * 🏆 成就勳章與稱號系統 2.0 + 支援合成看板幹員立繪的可分享圖卡（9:16 IG Story & 1:1 WhatsApp）
 */
export const AchievementsScreen: React.FC = () => {
  const { user, inventory, progress, setView, equipTitleAndMedals, showToast } = useGameStore();
  const [shareTarget, setShareTarget] = useState<AchievementDef | null>(null);
  const [aspect, setAspect] = useState<'story' | 'square'>('story');

  if (!user) return null;
  const rank = calculateRank(user.totalExp);
  const unlockedIds = progress.achievements.unlockedIds || [];
  const pinned = progress.pinnedMedals || [];

  const featuredOp = inventory.find((o) => o.cardId === progress.featuredOperatorId) || inventory[0] || null;
  const featuredImgUrl = getOperatorDisplayUrl(featuredOp, progress.featuredSkinId);

  const togglePin = (id: string) => {
    haptics.tap();
    audioEngine.playSfx('click');
    if (pinned.includes(id)) {
      equipTitleAndMedals(progress.equippedTitle, pinned.filter((x) => x !== id));
    } else {
      if (pinned.length >= 3) {
        showToast('⚠️ 最多可置頂 3 枚勳章顯示於排行榜！', true);
        return;
      }
      equipTitleAndMedals(progress.equippedTitle, [...pinned, id]);
    }
  };

  const loadImageSafe = (url: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const renderShareCanvas = async (ach: AchievementDef, ratio: 'story' | 'square'): Promise<HTMLCanvasElement> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = ratio === 'story' ? 1920 : 1080;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bg.addColorStop(0, '#040914');
    bg.addColorStop(0.5, '#0b1e38');
    bg.addColorStop(1, '#040812');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 細網格線
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x < canvas.width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // 嘗試合成看板幹員半透明氛圍立繪（若 R2 允許 CORS 即完整繪入，否則安全略過）
    const opImg = await loadImageSafe(featuredImgUrl);
    if (opImg) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const drawH = ratio === 'story' ? 1280 : 880;
      const drawW = (opImg.width / Math.max(1, opImg.height)) * drawH;
      ctx.drawImage(opImg, canvas.width - drawW + 80, canvas.height - drawH, drawW, drawH);
      ctx.restore();
    }

    ctx.strokeStyle = ach.accent || '#00e5ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

    const centerY = ratio === 'story' ? 620 : 350;
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText("N.O.A.H. // SAILORS' QUEST 3.0", canvas.width / 2, 130);

    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('ACHIEVEMENT MEDAL UNLOCKED', canvas.width / 2, 180);

    ctx.beginPath();
    ctx.arc(canvas.width / 2, centerY, 150, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = ach.accent || '#f1c40f';
    ctx.stroke();

    ctx.font = '130px serif';
    ctx.fillText(ach.icon, canvas.width / 2, centerY + 45);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(ach.title, canvas.width / 2, centerY + 245);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '32px sans-serif';
    ctx.fillText(ach.desc, canvas.width / 2, centerY + 305);

    const cardY = ratio === 'story' ? 1140 : 730;
    ctx.fillStyle = 'rgba(6, 15, 30, 0.88)';
    ctx.fillRect(96, cardY, canvas.width - 192, 240);
    ctx.strokeStyle = 'rgba(241, 196, 15, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(96, cardY, canvas.width - 192, 240);

    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(`艦長 ${user.name} 【${ach.captainTitleReward}】`, canvas.width / 2, cardY + 78);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 30px monospace';
    ctx.fillText(
      `RANK Lv.${rank.level} ${rank.title}  •  連勝 ${progress.attendance.streak} 日  •  圖鑑 ${Object.keys(progress.compendium.defeatedEnemies).length}/21`,
      canvas.width / 2,
      cardY + 148
    );

    ctx.fillStyle = '#00e5ff';
    ctx.font = '28px sans-serif';
    ctx.fillText('每日 3 分鐘死海深潛・玩住學英文', canvas.width / 2, cardY + 205);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('SAILING ADVENTURE EDUCATION CENTRE • N.O.A.H. HUB', canvas.width / 2, canvas.height - 90);

    return canvas;
  };

  const handleExportCard = async (mode: 'download' | 'share') => {
    if (!shareTarget) return;
    const canvas = await renderShareCanvas(shareTarget, aspect);
    let dataUrl = '';
    try {
      dataUrl = canvas.toDataURL('image/png');
    } catch {
      showToast('⚠️ 圖片匯出受瀏覽器限制，請截圖分享！', true);
      return;
    }

    if (mode === 'share' && navigator.share) {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `NOAH_${shareTarget.id}.png`, { type: 'image/png' });
        await navigator.share({
          title: `我在 Sailors' Quest 解鎖了【${shareTarget.title}】！`,
          text: `⚓ N.O.A.H. 艦長 ${user.name} 剛解鎖成就【${shareTarget.title}】！`,
          files: [file],
        });
        return;
      } catch {}
    }

    const link = document.createElement('a');
    link.download = `NOAH_${shareTarget.id}_${aspect}.png`;
    link.href = dataUrl;
    link.click();
    haptics.unlock();
    audioEngine.playSfx('clear');
    showToast('📸 勳章戰報圖卡已儲存！可以直接分享到 IG Story 或 WhatsApp！');
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-[#050a12] overflow-hidden">
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none" />

      <header className="relative z-20 px-4 py-3 safe-top border-b border-amber-400/25 bg-black/65 backdrop-blur-md flex items-center justify-between">
        <button onClick={() => setView('lobby')} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <ArrowLeft className="w-4 h-4" /> 返回艦橋
        </button>
        <div className="font-display text-xs font-black tracking-[0.18em] text-amber-300 flex items-center gap-1">
          <Award className="w-4 h-4" /> MEDALS &amp; SHARE CARDS
        </div>
        <span className="font-tech text-[11px] text-cyan-300">
          {unlockedIds.length}/{ACHIEVEMENTS_CATALOG.length}
        </span>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-4 max-w-2xl w-full mx-auto pb-12">
        <div className="clip-chamfer border-l-[3px] border-amber-400 bg-[#081526]/90 p-3.5 flex items-center justify-between gap-2">
          <div>
            <div className="font-tech text-[10px] text-amber-300 font-bold">EQUIPPED CAPTAIN TITLE</div>
            <div className="font-display text-base font-black text-white mt-0.5">🎖️ {progress.equippedTitle}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">置頂勳章（顯示於排行榜）：{pinned.length} / 3</div>
          </div>
          <button
            onClick={() => setShareTarget(ACHIEVEMENTS_CATALOG.find((a) => unlockedIds.includes(a.id)) || ACHIEVEMENTS_CATALOG[0])}
            className="clip-chamfer-sm bg-amber-400 px-3.5 py-2 font-display text-xs font-black text-slate-950 flex items-center gap-1.5 shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" /> 生成分享卡
          </button>
        </div>

        <div className="space-y-2.5">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const unlocked = unlockedIds.includes(ach.id);
            const isPinned = pinned.includes(ach.id);
            const isEquippedTitle = progress.equippedTitle === ach.captainTitleReward;
            return (
              <div
                key={ach.id}
                className={`clip-chamfer-sm border p-3.5 transition ${
                  unlocked ? 'border-amber-400/45 bg-[#091526]/90' : 'border-slate-800 bg-black/50 opacity-65'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 border flex items-center justify-center text-2xl shrink-0"
                    style={{
                      borderColor: unlocked ? ach.accent : '#334155',
                      backgroundColor: unlocked ? `${ach.accent}22` : '#0f172a',
                    }}
                  >
                    {ach.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-white">{ach.title}</span>
                      <span className="font-tech text-[10px] text-amber-300">+{ach.rewardCoins} CR</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">{ach.desc}</p>
                    <div className="text-[11px] text-cyan-300 mt-1">稱號獎勵：「{ach.captainTitleReward}」</div>

                    {unlocked && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        <button
                          onClick={() => {
                            haptics.tap();
                            audioEngine.playSfx('click');
                            equipTitleAndMedals(ach.captainTitleReward, pinned);
                            showToast(`🎖️ 已裝備艦長稱號【${ach.captainTitleReward}】！`);
                          }}
                          className={`px-2.5 py-1 text-[10px] font-bold border ${
                            isEquippedTitle ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200' : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                          }`}
                        >
                          {isEquippedTitle ? '✔ 稱號裝備中' : '裝備稱號'}
                        </button>
                        <button
                          onClick={() => togglePin(ach.id)}
                          className={`px-2.5 py-1 text-[10px] font-bold border inline-flex items-center gap-1 ${
                            isPinned ? 'border-amber-400 bg-amber-400/20 text-amber-200' : 'border-slate-700 bg-slate-800/80 text-slate-300'
                          }`}
                        >
                          <Pin className="w-3 h-3" /> {isPinned ? '已置頂' : '置頂排行'}
                        </button>
                        <button
                          onClick={() => setShareTarget(ach)}
                          className="border border-pink-400/50 bg-pink-500/15 px-2.5 py-1 text-[10px] font-bold text-pink-200 inline-flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" /> 分享圖卡
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* 分享圖卡預覽 Modal（含看板幹員背景預覽） */}
      {shareTarget && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="clip-chamfer w-full max-w-sm border border-amber-400/50 bg-[#081426] p-5 space-y-4">
            <div className="text-center">
              <div className="font-tech text-[10px] text-amber-300 font-bold">SHAREABLE ACHIEVEMENT CARD</div>
              <h3 className="font-display text-lg font-black text-white mt-0.5">
                {shareTarget.icon} {shareTarget.title}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setAspect('story')}
                className={`border py-2 text-xs font-bold ${
                  aspect === 'story' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'
                }`}
              >
                📱 9:16 IG Story
              </button>
              <button
                onClick={() => setAspect('square')}
                className={`border py-2 text-xs font-bold ${
                  aspect === 'square' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 text-slate-400'
                }`}
              >
                💬 1:1 WhatsApp
              </button>
            </div>

            <div className="relative overflow-hidden border border-cyan-400/35 bg-gradient-to-br from-[#061122] to-[#0f2544] p-4 text-center space-y-1.5">
              {featuredOp && (
                <img
                  src={featuredImgUrl}
                  alt={featuredOp.nameZh}
                  className="pointer-events-none absolute -right-4 bottom-0 h-36 object-contain opacity-30"
                />
              )}
              <div className="relative z-10 text-4xl">{shareTarget.icon}</div>
              <div className="relative z-10 text-sm font-black text-white">{shareTarget.title}</div>
              <div className="relative z-10 text-xs text-amber-300">
                艦長 {user.name} 【{shareTarget.captainTitleReward}】
              </div>
              <div className="relative z-10 font-tech text-[11px] text-cyan-300">
                Lv.{rank.level} {rank.title} • 連勝 {progress.attendance.streak} 日
              </div>
              <div className="relative z-10 font-tech text-[9px] text-slate-400 pt-1">
                SAILING ADVENTURE EDUCATION CENTRE • N.O.A.H.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleExportCard('download')}
                className="clip-chamfer-sm bg-cyan-400 py-3 font-display text-xs font-black text-slate-950 flex items-center justify-center gap-1"
              >
                <Download className="w-4 h-4" /> 下載 PNG
              </button>
              <button
                onClick={() => handleExportCard('share')}
                className="clip-chamfer-sm bg-amber-400 py-3 font-display text-xs font-black text-slate-950 flex items-center justify-center gap-1"
              >
                <Share2 className="w-4 h-4" /> 立即分享
              </button>
            </div>
            <button onClick={() => setShareTarget(null)} className="w-full py-1.5 text-xs text-slate-400">
              關閉
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
