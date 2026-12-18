import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  Compass,
  Crosshair,
  Gavel,
  Radio,
  ShieldAlert,
  Sparkles,
  Wine,
  X,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import type { LevelGroup } from '../types/game';
import { haptics } from '../utils/haptics';

export type TutorialModeKey = 'starmap' | 'radio' | 'gate' | 'lounge' | 'detective';

export function hasSeenModeTutorial(mode: TutorialModeKey): boolean {
  try {
    return localStorage.getItem(`noah3_tut_${mode}`) === '1';
  } catch {
    return false;
  }
}

export function markModeTutorialSeen(mode: TutorialModeKey) {
  try {
    localStorage.setItem(`noah3_tut_${mode}`, '1');
  } catch {}
}

interface TutorialStep {
  code: string;
  titleZh: string;
  titleEn: string;
  bodySP: string;
  bodySec: string;
  gestureTag: string;
}

const TUTORIAL_CONTENT: Record<TutorialModeKey, { header: string; accent: string; steps: TutorialStep[] }> = {
  starmap: {
    header: 'ROGUELITE EXPEDITION MANUAL',
    accent: 'text-cyan-300 border-cyan-400',
    steps: [
      {
        code: '01 // FOG OF WAR',
        titleZh: '迷霧分岔航道與深度倍率',
        titleEn: 'BRANCHING DEPTH ROUTES',
        bodySP: '每層星圖都有唔同路線（無線電、閘口、吧檯、隨機事件、補給站）。每打通一層，周圍迷霧就會散開，賞金倍率亦會越潛越高！',
        bodySec: 'Navigate branching nodes across 4 depths. Clearing each layer lifts the Fog of War and increases your expedition credit multiplier.',
        gestureTag: 'TAP NODE TO CHART ROUTE',
      },
      {
        code: '02 // RISK vs REWARD',
        titleZh: '隨機事件、遺物三選一與安全撤離',
        titleEn: 'RELICS & SAFE EXTRACTION',
        bodySP: '遇到「？」隨機事件要權衡風險與獎勵；打完戰鬥可 3 選 1 拎戰術遺物！覺得耐久唔夠時可隨時按頂部「帶賞撤離」，全額拎走信用點！',
        bodySec: 'Random "?" encounters offer real risk-reward trade-offs (including rapid English gambles). Draft tactical relics after combat, or extract anytime to lock in your banked credits.',
        gestureTag: 'EXTRACT ANYTIME TO KEEP LOOT',
      },
    ],
  },
  radio: {
    header: 'LIVE RADIO COMMS MANUAL',
    accent: 'text-cyan-300 border-cyan-400',
    steps: [
      {
        code: '01 // INTEL PREP',
        titleZh: '先記生字卡，開戰無中文劇透',
        titleEn: 'MEMORIZE BEFORE DEPLOY',
        bodySP: '開戰前先聽熟 4 張英文生字卡嘅發音同意思！正式接通無線電後，手牌只會顯示英文生字，考你真功夫！',
        bodySec: 'Review the 4 target words during briefing. Once live comms open, Chinese meanings are hidden so you match vocabulary purely from English context.',
        gestureTag: 'LISTEN & MEMORIZE FIRST',
      },
      {
        code: '02 // DRAG TO BROADCAST',
        titleZh: '拖曳生字卡空投至前線頻道',
        titleEn: 'DRAG OR TAP TO DEPLOY',
        bodySP: '閱讀前線幹員嘅求救英文句，將啱用嘅生字卡直接拖上螢幕（或短按）空投指令！Boss 戰會同時響起 3 條頻道，要逐條拖入對應頻道救援！',
        bodySec: 'Drag the matching tactical word card directly onto the incoming radio screen (or tap). In Boss Raid, clear all 3 simultaneous Mayday channels to shatter the Boss shield.',
        gestureTag: 'DRAG CARD UP TO CHANNEL',
      },
    ],
  },
  gate: {
    header: 'AIRLOCK CHECKPOINT MANUAL',
    accent: 'text-sky-300 border-sky-400',
    steps: [
      {
        code: '01 // SPOT IMPOSTORS',
        titleZh: '核對歸艦英文戰報捉假幹員',
        titleEn: 'INSPECT MISSION REPORTS',
        bodySP: '返到方舟閘口嘅幹員有真有假！真幹員份英文報告完全無文法錯；巴別塔偽裝假幹員一定會寫錯文法（例如多咗字、時態錯）。',
        bodySec: 'Returning operatives hand in English mission logs behind bulletproof glass. Genuine agents write clean grammar; Babel Doppelgangers always slip up in tense, agreement, or extra words.',
        gestureTag: 'CHECK GRAMMAR CAREFULLY',
      },
      {
        code: '02 // MARK & STAMP',
        titleZh: '紅筆劃破綻，再拍下海關印章',
        titleEn: 'SLASH FLAW & STAMP VERDICT',
        bodySP: '見到錯字可以直接用手指喺紙上橫劃標記（標中額外加賞金！），再拍落【ARREST 拘捕】降下鋼鐵閘門；如果報告完全無錯就拍【APPROVE 放行】！',
        bodySec: 'Swipe crimson ink across the grammatical flaw for bonus credits, then slam ARREST to lock the steel shutters. If the report is flawless, stamp APPROVE.',
        gestureTag: 'SWIPE FLAW + SLAM STAMP',
      },
    ],
  },
  lounge: {
    header: 'NEURAL LOUNGE BAR MANUAL',
    accent: 'text-amber-300 border-amber-400',
    steps: [
      {
        code: '01 // LISTEN FOR TRAPS',
        titleZh: '留心客人改口陷阱同語氣',
        titleEn: 'CATCH SELF-CORRECTIONS & TONE',
        bodySP: '客人坐喺吧檯會用英文講出想要嘅特調！好似香港聆聽考試一樣，佢哋有時講到一半會改口，或者講反話，聽清最後決定！可按 0.82x 慢速重聽。',
        bodySec: 'Listen to the guest order carefully (1.0x or 0.82x). Watch out for mid-sentence self-corrections and sarcastic tone—always brew what they actually ask for.',
        gestureTag: '1.0x / 0.82x AUDIO REPLAY',
      },
      {
        code: '02 // MIX & SLIDE UP',
        titleZh: '倒入三層原料，向上滑推上酒',
        titleEn: 'MIX 3 LAYERS & SLIDE GLASS',
        bodySP: '順序揀齊【01 BASE 基底】、【02 EFFECT 功效】同【03 SPEC 冰熱規格】，睇住水晶杯入滿液體後，手指向上推隻杯（或撳下方掣）遞俾客人解鎖隱藏故事！',
        bodySec: 'Select Base, Effect, and Spec from the illuminated shelf to fill the crystal tumbler, then swipe UP on the glass to slide the drink across the walnut counter.',
        gestureTag: 'SWIPE UP ON GLASS TO SERVE',
      },
    ],
  },
  detective: {
    header: 'WEEKLY DETECTIVE CASE MANUAL',
    accent: 'text-amber-300 border-amber-400',
    steps: [
      {
        code: '01 // SCENE & BLACK-BOX',
        titleZh: '現場點擊搜證 ＋ 紅筆修復黑盒',
        titleEn: 'INVESTIGATE & RESTORE',
        bodySP: '第 1 幕先喺案發現場點擊 3 個發光十字準星收集英文證物；第 2 幕用紅筆劃走黑盒報告入面嘅偽造贅字並填返證物詞！',
        bodySec: 'Act 1: Tap the glowing crosshairs on the crime scene to collect English evidence cards. Act 2: Slash forged words and restore the tampered black-box report.',
        gestureTag: 'TAP HOTSPOTS -> REPAIR LOG',
      },
      {
        code: '02 // OBJECTION!',
        titleZh: '審訊室找出說謊句，出示證物拍案',
        titleEn: 'EXPOSE CONTRADICTION',
        bodySP: '第 3 幕聽嫌犯口供，揀出同現場證物自相矛盾嗰一句，再揀啱張打臉證物卡，一嘢拍落【OBJECTION!】拘捕真兇推進全班進度！',
        bodySec: 'Act 3: Listen to the suspect testimony, select the sentence that contradicts your collected evidence, present the matching evidence card, and hit OBJECTION!',
        gestureTag: 'SELECT LIE + EVIDENCE + OBJECTION',
      },
    ],
  },
};

export const ModeTutorialOverlay: React.FC<{
  mode: TutorialModeKey;
  levelGroup: LevelGroup;
  open: boolean;
  onClose: () => void;
}> = ({ mode, levelGroup, open, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const cfg = TUTORIAL_CONTENT[mode];
  const step = cfg.steps[stepIdx] || cfg.steps[0];
  const isLast = stepIdx + 1 >= cfg.steps.length;
  const isSP = levelGroup === 'SP';

  const ModeIcon =
    mode === 'radio'
      ? Radio
      : mode === 'gate'
      ? ShieldAlert
      : mode === 'lounge'
      ? Wine
      : mode === 'detective'
      ? Gavel
      : Compass;

  const finish = () => {
    markModeTutorialSeen(mode);
    haptics.tap();
    audioEngine.playSfx('click');
    setStepIdx(0);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-black/82 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="clip-chamfer w-full max-w-md brushed-steel border-t-4 border-cyan-400 p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <ModeIcon className={`w-4 h-4 ${cfg.accent.split(' ')[0]}`} />
                <span className="font-tech text-[10px] tracking-[0.22em] text-slate-300 font-bold">
                  {cfg.header}
                </span>
              </div>
              <button type="button" onClick={finish} className="text-slate-400 hover:text-white p-1" aria-label="Skip">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-tech text-[10px] text-amber-400 font-black tracking-widest">{step.code}</span>
                <span className="font-tech text-[10px] text-slate-400">
                  {stepIdx + 1} / {cfg.steps.length}
                </span>
              </div>
              <h3 className="font-display text-lg font-black text-white">
                {isSP ? step.titleZh : `${step.titleEn} // ${step.titleZh}`}
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {isSP ? step.bodySP : step.bodySec}
              </p>
              {!isSP && (
                <p className="text-[11px] text-slate-400 leading-relaxed border-l-2 border-white/15 pl-2.5">
                  {step.bodySP}
                </p>
              )}

              <div className="bg-black/55 border border-cyan-400/35 px-3 py-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-tech text-[10px] text-cyan-300 font-bold">
                  <Crosshair className="w-3.5 h-3.5" /> {step.gestureTag}
                </span>
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={finish}
                className="border border-white/15 px-3.5 py-2.5 font-tech text-[10px] font-bold text-slate-400 hover:text-white"
              >
                SKIP
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.tap();
                  audioEngine.playSfx('click');
                  if (isLast) finish();
                  else setStepIdx((s) => s + 1);
                }}
                className="clip-chamfer-sm flex-1 bg-cyan-400 hover:bg-cyan-300 py-2.5 font-display text-xs font-black tracking-[0.2em] text-slate-950 flex items-center justify-center gap-1"
              >
                {isLast ? 'DEPLOY NOW' : 'NEXT STEP'} <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
