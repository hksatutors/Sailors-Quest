import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  Coins,
  FileText,
  FileUp,
  Gift,
  KeyRound,
  Layers,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  Ticket,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  apiClient,
  type AdminOverviewData,
  type AudioAuditSheetName,
  type DemoAudioAuditResult,
  type ListeningAudioAuditResult,
} from '../../api/client';
import { useGameStore } from '../../stores/useGameStore';
import type { LevelGroup } from '../../types/game';

type ConsoleTab = 'classes' | 'factory' | 'reports' | 'inbox' | 'rewards';

const DEMO_OVERVIEW: AdminOverviewData = {
  todayStr: new Date().toISOString().slice(0, 10),
  weekKey: '2026-W51',
  classes: [
    { className: 'P6A_SP', modules: ['UNIT_Campus_Safety_SP', 'V_Space_Exploration_SP'] },
    { className: 'S2B_JS', modules: ['UNIT_Smart_City_JS', 'G_Passive_Voice_JS', 'L_Travel_JS'] },
    { className: 'S5A_HS', modules: ['UNIT_AI_Ethics_HS', 'G_Inversion_HS'] },
  ],
  availableModules: [
    { tag: 'UNIT_Campus_Safety_SP', kinds: ['V3_RADIO', 'V3_GATE', 'V3_LOUNGE'], totalRows: 12 },
    { tag: 'UNIT_Smart_City_JS', kinds: ['V3_RADIO', 'V3_GATE', 'V3_LOUNGE'], totalRows: 14 },
    { tag: 'UNIT_AI_Ethics_HS', kinds: ['V3_RADIO', 'V3_GATE', 'V3_LOUNGE'], totalRows: 13 },
    { tag: 'V_Space_Exploration_SP', kinds: ['LEGACY_VOCAB'], totalRows: 24 },
    { tag: 'G_Passive_Voice_JS', kinds: ['LEGACY_GRAMMAR'], totalRows: 18 },
    { tag: 'G_Inversion_HS', kinds: ['LEGACY_GRAMMAR'], totalRows: 16 },
    { tag: 'L_Travel_JS', kinds: ['LEGACY_LISTENING'], totalRows: 10 },
  ],
  students: [
    {
      studentId: 'S1001',
      name: '陳子朗 Jayden',
      className: 'S2B_JS',
      coins: 640,
      totalExp: 4820,
      lowMoodDays: 0,
      lastLoginDate: new Date().toISOString().slice(0, 10),
      isOnlineToday: true,
      whatsappUrl: 'https://api.whatsapp.com/send?phone=85290000001&text=NOAH',
    },
    {
      studentId: 'S1002',
      name: '林詩晴 Chloe',
      className: 'S2B_JS',
      coins: 410,
      totalExp: 3250,
      lowMoodDays: 3,
      lastLoginDate: '2026-12-16',
      isOnlineToday: false,
      whatsappUrl: 'https://api.whatsapp.com/send?phone=85290000002&text=NOAH',
    },
    {
      studentId: 'S1003',
      name: '黃浩然 Marcus',
      className: 'P6A_SP',
      coins: 520,
      totalExp: 2100,
      lowMoodDays: 0,
      lastLoginDate: '2026-12-17',
      isOnlineToday: false,
      whatsappUrl: 'https://api.whatsapp.com/send?phone=85290000003&text=NOAH',
    },
    {
      studentId: 'S1004',
      name: '張曉彤 Emily',
      className: 'S5A_HS',
      coins: 980,
      totalExp: 8900,
      lowMoodDays: 2,
      lastLoginDate: new Date().toISOString().slice(0, 10),
      isOnlineToday: true,
      whatsappUrl: 'https://api.whatsapp.com/send?phone=85290000004&text=NOAH',
    },
  ],
  classReports: [
    {
      className: 'S2B_JS',
      totalStudents: 12,
      onlineToday: 8,
      bountyDoneCount: 9,
      top5Wrong: [
        { qId: 'GAT_JS_N_02 (Passive Tense)', missionType: 'grammar', wrongCount: 14, studentCount: 6 },
        { qId: 'RAD_JS_01 (evacuate vs escape)', missionType: 'vocab_basic', wrongCount: 11, studentCount: 5 },
        { qId: 'LNG_JS_G_03 (Self-correction)', missionType: 'listening', wrongCount: 8, studentCount: 4 },
      ],
    },
    {
      className: 'P6A_SP',
      totalStudents: 10,
      onlineToday: 6,
      bountyDoneCount: 7,
      top5Wrong: [
        { qId: 'GAT_SP_N_01 (Extra word: did went)', missionType: 'grammar', wrongCount: 9, studentCount: 5 },
        { qId: 'V_Space_04 (gravity)', missionType: 'vocab_basic', wrongCount: 7, studentCount: 4 },
      ],
    },
    {
      className: 'S5A_HS',
      totalStudents: 9,
      onlineToday: 7,
      bountyDoneCount: 8,
      top5Wrong: [
        { qId: 'GAT_HS_B_01 (Negative Inversion)', missionType: 'grammar', wrongCount: 12, studentCount: 6 },
        { qId: 'LNG_HS_V_02 (Sarcastic Tone)', missionType: 'listening', wrongCount: 9, studentCount: 5 },
      ],
    },
  ],
  vouchers: [
    {
      rowIndex: 2,
      time: '2026-12-18 16:45',
      studentId: 'S1001',
      studentName: '陳子朗 Jayden',
      itemName: '中心零食補給券（$15）',
      cost: 300,
      status: 'PENDING',
      code: 'NOAH-8421',
    },
    {
      rowIndex: 3,
      time: '2026-12-17 18:10',
      studentId: 'S1004',
      studentName: '張曉彤 Emily',
      itemName: '功課免死金牌 x1',
      cost: 500,
      status: 'REDEEMED',
      code: 'NOAH-7910',
    },
  ],
  reports: [
    {
      rowIndex: 2,
      time: '2026-12-18 15:20',
      studentId: 'S1003',
      studentName: '黃浩然 Marcus',
      missionType: 'grammar',
      questionId: 'G_SP_014',
      issueType: '題目字句疑問',
      note: '呢句兩個選項好似都啱？',
      status: 'OPEN',
    },
  ],
};

export const TeacherConsoleScreen: React.FC = () => {
  const { setView, showToast } = useGameStore();

  const [pinInput, setPinInput] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const autoAuthAttemptedRef = useRef(false);

  const [activeTab, setActiveTab] = useState<ConsoleTab>('classes');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Tab 1: Class_Settings state
  const [selectedClass, setSelectedClass] = useState('');
  const [editingModules, setEditingModules] = useState<string[]>([]);
  const [moduleFilterKind, setModuleFilterKind] = useState<'ALL' | 'V3' | 'LEGACY'>('ALL');
  const [newClassName, setNewClassName] = useState('');
  const [savingClass, setSavingClass] = useState(false);

  // Tab 2: 3.0 AI Factory + PDF Upload + Legacy Migrator state
  const [genLevel, setGenLevel] = useState<LevelGroup>('JS');
  const [genTheme, setGenTheme] = useState('');
  const [genVocab, setGenVocab] = useState('');
  const [genGrammar, setGenGrammar] = useState('');
  const [genRawText, setGenRawText] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    sizeKb: number;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [extractingFile, setExtractingFile] = useState(false);
  const [extractSummary, setExtractSummary] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [genRadio, setGenRadio] = useState(true);
  const [genGate, setGenGate] = useState(true);
  const [genLounge, setGenLounge] = useState(true);
  const [genCase, setGenCase] = useState(false);
  const [genTargetClasses, setGenTargetClasses] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [migrateKind, setMigrateKind] = useState<'grammar' | 'listening'>('grammar');
  const [migrateModTag, setMigrateModTag] = useState('');
  const [migrating, setMigrating] = useState(false);
  const [dedupingGate, setDedupingGate] = useState(false);
  const [migrateListenTag, setMigrateListenTag] = useState('');
  const [migratingListen, setMigratingListen] = useState(false);

  // Tab 2: Listening ElevenLabs R2 Audio Audit & Backfill + 3.0 Demo R2 HEAD Audit
  const [audioAuditMode, setAudioAuditMode] = useState<'pool' | 'demo'>('pool');
  const [audioAudit, setAudioAudit] = useState<ListeningAudioAuditResult | null>(null);
  const [audioAuditError, setAudioAuditError] = useState<string>('');
  const [auditingAudio, setAuditingAudio] = useState(false);
  const [audioSheetFilter, setAudioSheetFilter] = useState<'ALL' | AudioAuditSheetName>('ALL');
  const [includeLegacyListening, setIncludeLegacyListening] = useState(false);
  const [backfillingAudio, setBackfillingAudio] = useState(false);
  const [demoAudioAudit, setDemoAudioAudit] = useState<DemoAudioAuditResult | null>(null);
  const [demoAudioError, setDemoAudioError] = useState<string>('');
  const [auditingDemoAudio, setAuditingDemoAudio] = useState(false);
  const [demoAudioScope, setDemoAudioScope] = useState<'ALL' | 'SP' | 'JS' | 'HS' | 'SYS'>('ALL');
  const [generatingDemoAudio, setGeneratingDemoAudio] = useState(false);

  // Tab 3: Pre-class report & WhatsApp / Push filters
  const [studentClassFilter, setStudentClassFilter] = useState('ALL');
  const [onlyOffline, setOnlyOffline] = useState(true);
  const [sendingPushBlast, setSendingPushBlast] = useState(false);

  // Tab 5: Coins & Promo
  const [studentSearch, setStudentSearch] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoCoins, setPromoCoins] = useState(150);
  const [promoNote, setPromoNote] = useState('今日課堂表現獎勵');
  const [creatingPromo, setCreatingPromo] = useState(false);

  const hydrateOverview = (data: AdminOverviewData) => {
    setOverview(data);
    if (data.classes.length > 0) {
      const keep = data.classes.find((c) => c.className === selectedClass) || data.classes[0];
      setSelectedClass(keep.className);
      setEditingModules([...keep.modules]);
    }
  };

  const loadLiveOverview = async (pin: string) => {
    setRefreshing(true);
    try {
      const res = await apiClient.adminGetOverview(pin);
      if (res.success && res.classes) {
        hydrateOverview({
          todayStr: res.todayStr || new Date().toISOString().slice(0, 10),
          weekKey: res.weekKey || '2026-W51',
          classes: res.classes || [],
          availableModules: res.availableModules || [],
          students: res.students || [],
          classReports: res.classReports || [],
          vouchers: res.vouchers || [],
          reports: res.reports || [],
        });
      } else {
        showToast(res.message || '載入總覽失敗（請確認已推送最新後端程式）', true);
      }
    } catch {
      showToast('無法連接後端 API，可先使用「預覽示範控制台」體驗介面', true);
    } finally {
      setRefreshing(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    await unlockWithPin(cleaned);
  };

  const unlockWithPin = async (cleaned: string) => {
    setAuthLoading(true);
    try {
      const res = await apiClient.adminVerifyPin(cleaned);
      if (res.success) {
        setAdminPin(cleaned);
        setIsDemo(false);
        setUnlocked(true);
        await loadLiveOverview(cleaned);
      } else {
        showToast(res.message || '導師管理密鑰不正確', true);
      }
    } catch {
      showToast('後端尚未部署中央管理台 API，可按下方「預覽示範控制台」先檢視介面', true);
    } finally {
      setAuthLoading(false);
    }
  };

  // 若由 User_DB 選單以 #admin=<pin> 開啟，自動完成認證並即時清除網址列中的 hash！
  useEffect(() => {
    if (autoAuthAttemptedRef.current || unlocked) return;
    const hash = window.location.hash || '';
    const m = hash.match(/^#admin=(.+)$/);
    if (!m) return;
    autoAuthAttemptedRef.current = true;
    const decodedPin = decodeURIComponent(m[1]).trim();
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}
    if (decodedPin) {
      setPinInput(decodedPin);
      unlockWithPin(decodedPin);
    }
  }, [unlocked]);

  const enterDemoPreview = () => {
    setIsDemo(true);
    setUnlocked(true);
    hydrateOverview(structuredClone(DEMO_OVERVIEW));
    showToast('已開啟導師中央管理台【本機預覽模式】');
  };

  const selectClassTab = (clsName: string) => {
    setSelectedClass(clsName);
    const found = overview?.classes.find((c) => c.className === clsName);
    setEditingModules(found ? [...found.modules] : []);
  };

  const toggleModuleTag = (tag: string) => {
    setEditingModules((prev) =>
      prev.includes(tag) ? prev.filter((m) => m !== tag) : [...prev, tag]
    );
  };

  const handleSaveClassModules = async () => {
    if (!selectedClass) return;
    setSavingClass(true);
    if (isDemo && overview) {
      const exists = overview.classes.some((c) => c.className === selectedClass);
      const nextClasses = exists
        ? overview.classes.map((c) => (c.className === selectedClass ? { ...c, modules: [...editingModules] } : c))
        : [...overview.classes, { className: selectedClass, modules: [...editingModules] }];
      setOverview({ ...overview, classes: nextClasses });
      setSavingClass(false);
      showToast(`[示範] 已同步班別 ${selectedClass} 開放單元 (${editingModules.length} 個)`);
      return;
    }
    const res = await apiClient.adminUpdateClassModules(adminPin, selectedClass, editingModules);
    setSavingClass(false);
    showToast(res.message || (res.success ? '已更新班別單元' : '更新失敗'), !res.success);
    if (res.success) await loadLiveOverview(adminPin);
  };

  const handleAuditListeningAudio = async (overrideLegacy?: boolean) => {
    const useLegacy = typeof overrideLegacy === 'boolean' ? overrideLegacy : includeLegacyListening;
    setAuditingAudio(true);
    setAudioAuditError('');
    if (isDemo) {
      setTimeout(() => {
        const baseSummary: ListeningAudioAuditResult['summary'] = [
          { sheetName: 'Lounge_Orders', displayName: '3.0 深夜調配室 (Lounge_Orders)', total: 10, r2Ok: 8, driveOnly: 0, missing: 2 },
          { sheetName: 'Weekly_Cases', displayName: '每週重案組口供 (Weekly_Cases)', total: 2, r2Ok: 1, driveOnly: 0, missing: 1 },
        ];
        const baseMissing: ListeningAudioAuditResult['missingItems'] = [
          { sheetName: 'Lounge_Orders', rowIndex: 9, id: 'LNG_JS_G_4102_0', level: 'JS', module: 'UNIT_Smart_City_JS', label: '戰術官・凱爾 (Self-Correction)', status: 'MISSING', hasDialogue: true },
          { sheetName: 'Lounge_Orders', rowIndex: 10, id: 'LNG_HS_V_4102_1', level: 'HS', module: 'UNIT_AI_Ethics_HS', label: '神秘評審 (Sarcastic Tone)', status: 'MISSING', hasDialogue: true },
          { sheetName: 'Weekly_Cases', rowIndex: 3, id: 'CASE_2026W51_JS_02', level: 'JS', module: 'CASE_Cyber_JS', label: '重案：通訊室失竊案', status: 'MISSING', hasDialogue: true },
        ];
        if (useLegacy) {
          baseSummary.push({ sheetName: 'Listening_Pool', displayName: '舊聆聽題庫 (Listening_Pool)', total: 6, r2Ok: 5, driveOnly: 1, missing: 0 });
          baseMissing.push({ sheetName: 'Listening_Pool', rowIndex: 5, id: 'L0005', level: 'Basic', module: 'L_Travel_JS', label: 'What time does the shuttle depart?', status: 'DRIVE_ONLY', hasDialogue: true });
        }
        setAudioAudit({
          success: true,
          r2Configured: true,
          totalR2Ok: useLegacy ? 14 : 9,
          totalDriveOnly: useLegacy ? 1 : 0,
          totalMissing: 3,
          summary: baseSummary,
          missingItems: baseMissing,
        });
        setAuditingAudio(false);
        showToast(`[示範] 已完成 3.0 聆聽音檔掃描：發現 ${baseMissing.length} 筆待補`);
      }, 450);
      return;
    }
    try {
      const res = await apiClient.adminAuditListeningAudio(adminPin, useLegacy);
      if (res.success) {
        setAudioAudit(res);
        if (!useLegacy && audioSheetFilter === 'Listening_Pool') {
          setAudioSheetFilter('ALL');
        }
        const needCount = (res.totalMissing || 0) + (res.totalDriveOnly || 0);
        showToast(
          needCount > 0
            ? `🔍 掃描完成：共有 ${needCount} 筆 3.0 聆聽題目未有 ElevenLabs R2 音檔`
            : '✅ 太棒了！全部 3.0 聆聽題目均已備齊 ElevenLabs R2 音檔！'
        );
      } else {
        const msg = res.message || '掃描音檔失敗';
        setAudioAuditError(msg);
        showToast(msg, true);
      }
    } catch (err) {
      const msg = '連線失敗，請確認已推送並發布最新 user-db Web App 版本' + (err instanceof Error ? ` (${err.message})` : '');
      setAudioAuditError(msg);
      showToast(msg, true);
    } finally {
      setAuditingAudio(false);
    }
  };

  const handleBackfillListeningAudio = async () => {
    setBackfillingAudio(true);
    if (isDemo) {
      setTimeout(() => {
        setBackfillingAudio(false);
        setAudioAudit((prev) =>
          prev
            ? {
                ...prev,
                totalR2Ok: prev.totalR2Ok + prev.missingItems.length,
                totalMissing: 0,
                totalDriveOnly: 0,
                summary: prev.summary.map((s) => ({ ...s, r2Ok: s.total, missing: 0, driveOnly: 0 })),
                missingItems: [],
              }
            : prev
        );
        showToast('[示範] 已一鍵補生 ElevenLabs R2 音檔並寫入 Content_DB！');
      }, 700);
      return;
    }
    try {
      const res = await apiClient.adminBackfillListeningAudio(adminPin, audioSheetFilter, 4);
      showToast(res.message || (res.success ? '已補生音檔' : '補生失敗'), !res.success);
      await handleAuditListeningAudio();
    } catch {
      showToast('補生逾時或連線異常，請再試一次（已補好的行會自動跳過）', true);
    } finally {
      setBackfillingAudio(false);
    }
  };

  const handleAuditDemoAudio = async () => {
    setAuditingDemoAudio(true);
    setDemoAudioError('');
    if (isDemo) {
      setTimeout(() => {
        setDemoAudioAudit({
          success: true,
          total: 30,
          totalExists: 12,
          totalMissing: 18,
          byLevel: [
            { level: 'SP', total: 10, exists: 4, missing: 6 },
            { level: 'JS', total: 10, exists: 4, missing: 6 },
            { level: 'HS', total: 10, exists: 4, missing: 6 },
          ],
          items: [
            { key: 'Questions/Audio/DEMO_SP_V_01.mp3', level: 'SP', category: 'VOCAB', label: 'SP 生字① brave', exists: true, httpCode: 200 },
            { key: 'Questions/Audio/DEMO3_SP_LNG_01.mp3', level: 'SP', category: 'LOUNGE', label: 'SP 調配室 1：萊拉改口', exists: false, httpCode: 404 },
            { key: 'Questions/Audio/DEMO3_SP_CASE_01.mp3', level: 'SP', category: 'CASE', label: 'SP 重案組口供', exists: false, httpCode: 404 },
            { key: 'Questions/Audio/DEMO3_JS_LNG_01.mp3', level: 'JS', category: 'LOUNGE', label: 'JS 調配室 1：凱爾改口', exists: false, httpCode: 404 },
            { key: 'Questions/Audio/DEMO3_HS_LNG_01.mp3', level: 'HS', category: 'LOUNGE', label: 'HS 調配室 1：萊拉反諷', exists: false, httpCode: 404 },
          ],
        });
        setAuditingDemoAudio(false);
        showToast('[示範] 已完成 R2 實時檢測：舊 12 段生字已有，新 18 段 3.0 調配室與重案組待補生');
      }, 450);
      return;
    }
    try {
      const res = await apiClient.adminAuditDemoAudio(adminPin);
      if (res.success) {
        setDemoAudioAudit(res);
        showToast(
          res.totalMissing > 0
            ? `🎙️ R2 實查完成：${res.totalExists}/${res.total} 已有，尚缺 ${res.totalMissing} 段 3.0 Demo 音檔`
            : `✅ 全部 ${res.total} 段 3.0 Demo 音檔均已存在於 Cloudflare R2！`
        );
      } else {
        const msg = res.message || '檢測 Demo 音檔失敗';
        setDemoAudioError(msg);
        showToast(msg, true);
      }
    } catch (err) {
      const msg = '連線失敗，請確認 user-db 已發布最新 Web App 版本' + (err instanceof Error ? ` (${err.message})` : '');
      setDemoAudioError(msg);
      showToast(msg, true);
    } finally {
      setAuditingDemoAudio(false);
    }
  };

  const handleGenerateDemoAudio = async () => {
    setGeneratingDemoAudio(true);
    if (isDemo) {
      setTimeout(() => {
        setGeneratingDemoAudio(false);
        setDemoAudioAudit((prev) =>
          prev
            ? {
                ...prev,
                totalExists: prev.total,
                totalMissing: 0,
                byLevel: prev.byLevel.map((b) => ({ ...b, exists: b.total, missing: 0 })),
                items: prev.items.map((it) => ({ ...it, exists: true, httpCode: 200 })),
              }
            : prev
        );
        showToast('[示範] 已批量生成 ElevenLabs 3.0 Demo 音檔並直傳 R2！');
      }, 650);
      return;
    }
    try {
      setDemoAudioError('');
      const res = await apiClient.adminGenerateDemoAudio(adminPin, demoAudioScope, 5);
      if (!res.success) setDemoAudioError(res.message || '補生失敗');
      showToast(res.message || (res.success ? '已補生 Demo 音檔' : '補生失敗'), !res.success);
      await handleAuditDemoAudio();
    } catch (err) {
      const msg = '補生逾時或連線異常，請再按一次繼續（已上 R2 的會自動跳過）' + (err instanceof Error ? ` (${err.message})` : '');
      setDemoAudioError(msg);
      showToast(msg, true);
    } finally {
      setGeneratingDemoAudio(false);
    }
  };

  const handleMigrateListening = async () => {
    setMigratingListen(true);
    if (isDemo && overview) {
      const nextPending = overview.availableModules.find(
        (m) => m.kinds.includes('LEGACY_LISTENING') && !m.kinds.includes('V3_LOUNGE')
      );
      const chosen = migrateListenTag || nextPending?.tag || '';
      if (!chosen) {
        setMigratingListen(false);
        showToast('全部舊聆聽模組均已升級至 Lounge_Orders！');
        return;
      }
      setTimeout(() => {
        setOverview({
          ...overview,
          availableModules: overview.availableModules.map((m) =>
            m.tag === chosen && !m.kinds.includes('V3_LOUNGE')
              ? { ...m, kinds: [...m.kinds, 'V3_LOUNGE'], totalRows: m.totalRows + 5 }
              : m
          ),
        });
        setMigrateListenTag('');
        setMigratingListen(false);
        showToast(`[示範] 舊聆聽模組 ${chosen} 已升級寫入 Lounge_Orders（5 單＋ElevenLabs R2 音檔）！`);
      }, 600);
      return;
    }
    try {
      const res = await apiClient.adminMigrateListeningV3(adminPin, migrateListenTag);
      showToast(res.message || (res.success ? '聆聽遷移完成' : '遷移失敗'), !res.success);
      if (res.success) {
        setMigrateListenTag('');
        await loadLiveOverview(adminPin);
      }
    } catch {
      showToast('遷移逾時或連線異常，請確認已發布最新 user-db 版本', true);
    } finally {
      setMigratingListen(false);
    }
  };

  const handleAddClass = () => {
    const clean = newClassName.trim().toUpperCase().replace(/\s+/g, '_');
    if (!clean || !overview) return;
    if (!overview.classes.some((c) => c.className === clean)) {
      setOverview({
        ...overview,
        classes: [...overview.classes, { className: clean, modules: [] }],
      });
    }
    setSelectedClass(clean);
    setEditingModules([]);
    setNewClassName('');
    showToast(`已新增班別 ${clean}，勾選單元後按「儲存並派發」即可寫入`);
  };

  const handleMaterialFilePick = (file: File | null) => {
    if (!file) return;
    const maxBytes = 12 * 1024 * 1024;
    if (file.size > maxBytes) {
      showToast('檔案大小超過 12 MB 上限，請壓縮 PDF 或拆頁後上傳', true);
      return;
    }
    const lowerName = file.name.toLowerCase();
    const isTxt = file.type === 'text/plain' || lowerName.endsWith('.txt');
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(lowerName);

    if (!isPdf && !isImage && !isTxt) {
      showToast('目前支援 PDF、圖片 (PNG/JPG/WEBP) 或 TXT 教材檔案', true);
      return;
    }

    if (isTxt) {
      const reader = new FileReader();
      reader.onload = () => {
        setGenRawText(String(reader.result || ''));
        setUploadedFile(null);
        setExtractSummary('');
        showToast(`已載入文字教材：${file.name}`);
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setUploadedFile({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType: isPdf ? 'application/pdf' : file.type || 'image/png',
        base64,
      });
      setExtractSummary('');
      showToast(`已載入教材檔案：${file.name}，可按「AI 掃描提取大綱」或直接出題`);
    };
    reader.readAsDataURL(file);
  };

  const handleExtractMaterial = async () => {
    if (!uploadedFile && !genRawText.trim()) {
      showToast('請先上傳教材 PDF／圖片，或貼上教材文字', true);
      return;
    }
    setExtractingFile(true);
    if (isDemo) {
      const baseTitle = (uploadedFile?.name || 'Smart_Energy_Notes')
        .replace(/\.[^.]+$/, '')
        .replace(/[^\w]+/g, '_')
        .slice(0, 28) || 'Classroom_Worksheet';
      setTimeout(() => {
        setGenTheme(baseTitle);
        setGenVocab(
          genLevel === 'SP'
            ? 'recycle, protect, energy, pollution, rescue, volunteer'
            : genLevel === 'HS'
            ? 'sustainable, mitigate, unprecedented, resilient, infrastructure, scrutinize'
            : 'evacuate, sustainable, monitor, precaution, broadcast, restore'
        );
        setGenGrammar(
          genLevel === 'SP'
            ? 'Simple Past Tense & Connectors'
            : genLevel === 'HS'
            ? 'Negative Inversion & Participle Clauses'
            : 'Passive Voice & Relative Clauses'
        );
        setExtractSummary(
          `[示範解析] 已從「${uploadedFile?.name || '貼上文字'}」自動抽取 6 個核心生字與單元文法重點，你可以微調後直接一鍵生成 3.0 關卡。`
        );
        setExtractingFile(false);
        showToast('[示範] AI 已掃描教材並自動填入大綱！');
      }, 650);
      return;
    }

    const res = await apiClient.adminExtractMaterialV3(adminPin, {
      levelGroup: genLevel,
      rawMaterialText: genRawText.trim(),
      fileBase64: uploadedFile?.base64,
      fileMimeType: uploadedFile?.mimeType,
    });
    setExtractingFile(false);
    if (res.success) {
      if (res.theme) setGenTheme(res.theme);
      if (res.vocabString) setGenVocab(res.vocabString);
      if (res.grammarTopic) setGenGrammar(res.grammarTopic);
      if (res.summaryZh) setExtractSummary(res.summaryZh);
      showToast(res.message || 'AI 已自動抽取教材重點並填入欄位！');
    } else {
      showToast(res.message || '教材解析失敗，請確認已推送最新後端程式', true);
    }
  };

  const handleGenerateV3 = async () => {
    if (!genTheme.trim() && !genRawText.trim() && !uploadedFile) {
      showToast('請上傳教材 PDF／圖片、填寫單元主題，或貼上堂上教材文字', true);
      return;
    }
    setGenerating(true);
    if (isDemo && overview) {
      const safeTheme = (
        genTheme.trim() ||
        uploadedFile?.name.replace(/\.[^.]+$/, '') ||
        'New_Unit'
      ).replace(/[^\w]+/g, '_');
      const newTag = `UNIT_${safeTheme}_${genLevel}`;
      const kinds: string[] = [];
      if (genRadio) kinds.push('V3_RADIO');
      if (genGate) kinds.push('V3_GATE');
      if (genLounge) kinds.push('V3_LOUNGE');
      const nextMods = [
        { tag: newTag, kinds, totalRows: 12 },
        ...overview.availableModules.filter((m) => m.tag !== newTag),
      ];
      const nextClasses = overview.classes.map((c) =>
        genTargetClasses.includes(c.className) && !c.modules.includes(newTag)
          ? { ...c, modules: [...c.modules, newTag] }
          : c
      );
      setTimeout(() => {
        setOverview({ ...overview, availableModules: nextMods, classes: nextClasses });
        setGenerating(false);
        showToast(`[示範] 已根據教材生成 3.0 單元 ${newTag} 並加入單元清單！`);
      }, 650);
      return;
    }

    const res = await apiClient.adminGenerateUnitV3(adminPin, {
      levelGroup: genLevel,
      theme: genTheme.trim() || 'DeadNet_Unit',
      vocabString: genVocab.trim(),
      grammarTopic: genGrammar.trim(),
      rawMaterialText: genRawText.trim(),
      fileBase64: uploadedFile?.base64,
      fileMimeType: uploadedFile?.mimeType,
      genRadio,
      genGate,
      genLounge,
      genCase,
      targetClasses: genTargetClasses,
    });
    setGenerating(false);
    showToast(res.message || (res.success ? '3.0 關卡生成完成！' : '生成失敗'), !res.success);
    if (res.success) await loadLiveOverview(adminPin);
  };

  const handleMigrateGrammar = async () => {
    setMigrating(true);
    if (isDemo && overview) {
      const nextPending = overview.availableModules.find(
        (m) => m.kinds.includes('LEGACY_GRAMMAR') && !m.kinds.includes('V3_GATE')
      );
      const chosen = migrateModTag || nextPending?.tag || '';
      if (!chosen) {
        setMigrating(false);
        showToast('全部舊文法模組均已完成遷移，無需重複轉換！');
        return;
      }
      setTimeout(() => {
        setOverview({
          ...overview,
          availableModules: overview.availableModules.map((m) =>
            m.tag === chosen && !m.kinds.includes('V3_GATE')
              ? { ...m, kinds: [...m.kinds, 'V3_GATE'], totalRows: m.totalRows + 7 }
              : m
          ),
        });
        setMigrateModTag('');
        setMigrating(false);
        showToast(`[示範] 舊文法模組 ${chosen} 已升級寫入 7 份 Gate_Reports 檔案！`);
      }, 600);
      return;
    }
    const res = await apiClient.adminMigrateGrammarV3(adminPin, migrateModTag);
    setMigrating(false);
    showToast(res.message || (res.success ? '遷移完成' : '遷移失敗'), !res.success);
    if (res.success) {
      setMigrateModTag('');
      await loadLiveOverview(adminPin);
    }
  };

  const handleDedupeGateReports = async () => {
    setDedupingGate(true);
    if (isDemo) {
      setTimeout(() => {
        setDedupingGate(false);
        showToast('[示範] Gate_Reports 已清理重複遷移紀錄，每個模組保留最新 7 份檔案！');
      }, 450);
      return;
    }
    const res = await apiClient.adminDedupeGateReports(adminPin);
    setDedupingGate(false);
    showToast(res.message || '清理完成', !res.success);
    if (res.success) await loadLiveOverview(adminPin);
  };

  const handleMarkVoucher = async (rowIndex: number) => {
    if (isDemo && overview) {
      setOverview({
        ...overview,
        vouchers: overview.vouchers.map((v) => (v.rowIndex === rowIndex ? { ...v, status: 'REDEEMED' } : v)),
      });
      showToast('[示範] 已標記實體獎品已派發');
      return;
    }
    const res = await apiClient.adminMarkVoucherUsed(adminPin, rowIndex);
    showToast(res.message || '已更新核銷狀態', !res.success);
    if (res.success) await loadLiveOverview(adminPin);
  };

  const handleResolveReport = async (rowIndex: number) => {
    if (isDemo && overview) {
      setOverview({
        ...overview,
        reports: overview.reports.map((r) => (r.rowIndex === rowIndex ? { ...r, status: 'RESOLVED' } : r)),
      });
      showToast('[示範] 已標記學生回報已處理');
      return;
    }
    const res = await apiClient.adminResolveReport(adminPin, rowIndex);
    showToast(res.message || '已更新回報狀態', !res.success);
    if (res.success) await loadLiveOverview(adminPin);
  };

  const handleSendPushBlast = async (urgent = false) => {
    setSendingPushBlast(true);
    if (isDemo) {
      setTimeout(() => {
        setSendingPushBlast(false);
        showToast(
          `[示範] 已向 ${studentClassFilter === 'ALL' ? '全體' : studentClassFilter} 未完成學生發送${urgent ? '凱爾緊急斷簽' : '萊拉溫馨'}鎖屏推送！`
        );
      }, 450);
      return;
    }
    const res = await apiClient.adminSendPushReminder(adminPin, studentClassFilter, urgent);
    setSendingPushBlast(false);
    showToast(res.message || (res.success ? '推送已發送' : '推送失敗'), !res.success);
  };

  const handleAdjustCoins = async (studentId: string, delta: number) => {
    if (isDemo && overview) {
      setOverview({
        ...overview,
        students: overview.students.map((s) =>
          s.studentId === studentId ? { ...s, coins: Math.max(0, s.coins + delta) } : s
        ),
      });
      showToast(`[示範] ${studentId} 信用點已調整 ${delta > 0 ? `+${delta}` : delta} CR`);
      return;
    }
    const res = await apiClient.adminAdjustCoins(adminPin, studentId, delta);
    showToast(res.message || '已調整信用點', !res.success);
    if (res.success) await loadLiveOverview(adminPin);
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setCreatingPromo(true);
    if (isDemo) {
      setTimeout(() => {
        setCreatingPromo(false);
        showToast(`[示範] 課堂空投密令【${promoCode.trim().toUpperCase()}】(+${promoCoins} CR) 已生效！`);
        setPromoCode('');
      }, 400);
      return;
    }
    const res = await apiClient.adminCreatePromoCode(adminPin, promoCode.trim(), promoCoins, promoNote.trim());
    setCreatingPromo(false);
    showToast(res.message || '已建立密令', !res.success);
    if (res.success) setPromoCode('');
  };

  const filteredModules = useMemo(() => {
    if (!overview) return [];
    return overview.availableModules.filter((m) => {
      const hasV3 = m.kinds.some((k) => k.startsWith('V3_'));
      if (moduleFilterKind === 'V3') return hasV3;
      if (moduleFilterKind === 'LEGACY') return !hasV3;
      return true;
    });
  }, [overview, moduleFilterKind]);

  const legacyGrammarModules = useMemo(
    () => (overview?.availableModules || []).filter((m) => m.kinds.includes('LEGACY_GRAMMAR')),
    [overview]
  );

  const pendingLegacyGrammarCount = useMemo(
    () => legacyGrammarModules.filter((m) => !m.kinds.includes('V3_GATE')).length,
    [legacyGrammarModules]
  );

  const legacyListeningModules = useMemo(
    () => (overview?.availableModules || []).filter((m) => m.kinds.includes('LEGACY_LISTENING')),
    [overview]
  );

  const pendingLegacyListeningCount = useMemo(
    () => legacyListeningModules.filter((m) => !m.kinds.includes('V3_LOUNGE')).length,
    [legacyListeningModules]
  );

  const pendingVoucherCount = (overview?.vouchers || []).filter((v) => v.status !== 'REDEEMED').length;
  const openReportCount = (overview?.reports || []).filter((r) => r.status !== 'RESOLVED').length;

  // === PIN 鎖定驗證門 ===
  if (!unlocked) {
    return (
      <div className="relative h-full w-full flex flex-col items-center justify-center bg-[#050912] px-5 safe-top safe-bottom">
        <div className="fixed inset-0 hud-grid-overlay pointer-events-none opacity-60" />

        <div className="relative z-10 w-full max-w-md space-y-4">
          <button
            type="button"
            onClick={() => setView('login')}
            className="inline-flex items-center gap-1.5 border border-white/15 bg-black/60 px-3 py-1.5 font-tech text-xs text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 返回艦長登入
          </button>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="clip-chamfer brushed-steel border-t-4 border-amber-400 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-tech text-[10px] tracking-[0.26em] text-amber-300 font-bold">
                  N.O.A.H. COMMAND DECK // TEACHER CONSOLE
                </div>
                <h1 className="font-display text-xl font-black text-white mt-1">
                  導師中央管理台
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  一站式管理班級單元開關、3.0 AI 關卡生成、課前錯題戰報、WhatsApp 催簽與獎品核銷。
                </p>
              </div>
              <Terminal className="w-6 h-6 text-cyan-400 shrink-0" />
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-3">
              <div className="relative border-b border-amber-400/50 bg-black/55 focus-within:border-amber-300">
                <KeyRound className="w-4 h-4 text-amber-400 absolute left-3 top-3.5" />
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="輸入導師管理密鑰（預設 NOAH2040）"
                  className="w-full bg-transparent pl-10 pr-3 py-3 font-tech text-sm tracking-widest text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-3 font-display text-xs font-black tracking-[0.2em] text-slate-950 transition disabled:opacity-50"
              >
                {authLoading ? 'VERIFYING...' : 'UNLOCK LIVE CONSOLE // 連線正式後台'}
              </button>
            </form>

            <div className="border-t border-white/10 pt-3 space-y-2">
              <button
                type="button"
                onClick={enterDemoPreview}
                className="w-full border border-cyan-400/45 bg-cyan-500/10 hover:bg-cyan-500/20 py-2.5 px-3 text-xs font-bold text-cyan-200 flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4 text-cyan-300" />
                預覽示範控制台（免連線即時試用全部 5 大功能）
              </button>
              <div className="text-[10px] font-tech text-slate-500 text-center">
                密鑰可於 User_DB Script Properties 的 TEACHER_ADMIN_PIN 隨時更改
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: ConsoleTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'classes', label: '班別派發', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'factory', label: 'AI 生成遷移', icon: <Wand2 className="w-3.5 h-3.5" /> },
    { id: 'reports', label: '課前戰報', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    {
      id: 'inbox',
      label: '核銷與回報',
      icon: <Gift className="w-3.5 h-3.5" />,
      badge: pendingVoucherCount + openReportCount,
    },
    { id: 'rewards', label: '加幣與密令', icon: <Ticket className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="relative h-full w-full flex flex-col bg-[#060b14] text-slate-100 overflow-hidden">
      <div className="fixed inset-0 hud-grid-overlay pointer-events-none opacity-45" />

      {/* 頂部中央指揮列 */}
      <header className="relative z-20 border-b border-white/10 bg-[#08101d]/95 backdrop-blur-md px-4 pt-3 pb-2.5 safe-top">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setUnlocked(false);
                setView('login');
              }}
              className="border border-white/15 bg-black/50 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-white"
              title="登出管理台"
            >
              <Lock className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm sm:text-base font-black text-white truncate">
                  N.O.A.H. 導師中央管理台
                </span>
                <span
                  className={`px-1.5 py-0.5 font-tech text-[9px] font-black tracking-wider ${
                    isDemo
                      ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-300'
                      : 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                  }`}
                >
                  {isDemo ? 'DEMO PREVIEW' : 'LIVE SYNC'}
                </span>
              </div>
              <div className="font-tech text-[10px] text-slate-400">
                DATE {overview?.todayStr} · WEEK {overview?.weekKey} · {overview?.students.length || 0} STUDENTS
              </div>
            </div>
          </div>

          {!isDemo && (
            <button
              type="button"
              disabled={refreshing}
              onClick={() => loadLiveOverview(adminPin)}
              className="inline-flex items-center gap-1.5 border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-tech text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              刷新數據
            </button>
          )}
        </div>

        {/* 5 分頁戰術導覽 */}
        <nav className="max-w-5xl mx-auto mt-3 grid grid-cols-5 gap-1.5">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative py-2 px-1.5 border-b-2 flex flex-col sm:flex-row items-center justify-center gap-1 text-[10px] sm:text-xs font-bold transition ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-black/35 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
                {t.badge ? (
                  <span className="absolute -top-1 right-1 bg-rose-500 text-white font-tech text-[9px] font-black px-1.5 rounded-full">
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </header>

      {/* 主作業內容區 */}
      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4 safe-bottom">
        <div className="max-w-5xl mx-auto space-y-4">
          {/* ================================================================
           * TAB 1: 班別單元視覺化開關 (Class_Settings)
           * ============================================================== */}
          {activeTab === 'classes' && overview && (
            <div className="space-y-4">
              <div className="brushed-steel border-l-4 border-cyan-400 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-cyan-300 font-bold">
                      STEP 01 // SELECT CLASS
                    </div>
                    <h2 className="text-sm font-black text-white">選擇班別或新增班別</h2>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      placeholder="新班別 e.g. S3A_JS"
                      className="bg-black/60 border border-white/15 px-2.5 py-1.5 text-xs font-tech text-white w-36 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddClass}
                      className="inline-flex items-center gap-1 bg-cyan-400 px-2.5 py-1.5 text-xs font-black text-slate-950"
                    >
                      <Plus className="w-3.5 h-3.5" /> 新增
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {overview.classes.map((c) => {
                    const active = selectedClass === c.className;
                    return (
                      <button
                        key={c.className}
                        type="button"
                        onClick={() => selectClassTab(c.className)}
                        className={`px-3.5 py-2 border font-tech text-xs font-bold transition ${
                          active
                            ? 'border-amber-400 bg-amber-400 text-slate-950'
                            : 'border-white/15 bg-black/50 text-slate-200 hover:border-cyan-400'
                        }`}
                      >
                        {c.className}
                        <span className={`ml-1.5 text-[10px] ${active ? 'text-slate-900' : 'text-cyan-300'}`}>
                          ({c.modules.length})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="brushed-steel border-t-2 border-amber-400/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                      STEP 02 // TOGGLE MODULES FOR {selectedClass || '—'}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      勾選即時決定該班學生進入 3.0 關卡時所見題庫（支援 3.0 新單元與舊 V_/G_/L_ 模組混用）
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {(['ALL', 'V3', 'LEGACY'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setModuleFilterKind(k)}
                        className={`px-2.5 py-1 font-tech text-[10px] font-bold border ${
                          moduleFilterKind === k
                            ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                            : 'border-white/15 text-slate-400'
                        }`}
                      >
                        {k === 'ALL' ? '全部' : k === 'V3' ? '3.0 新單元' : '舊題庫'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {filteredModules.map((mod) => {
                    const checked = editingModules.includes(mod.tag);
                    const isV3 = mod.kinds.some((k) => k.startsWith('V3_'));
                    return (
                      <button
                        key={mod.tag}
                        type="button"
                        onClick={() => toggleModuleTag(mod.tag)}
                        className={`p-3 border text-left transition flex items-start justify-between gap-2 ${
                          checked
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-white/10 bg-black/45 hover:border-white/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-tech text-xs font-bold text-white truncate">{mod.tag}</div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {mod.kinds.map((k) => (
                              <span
                                key={k}
                                className={`px-1.5 py-0.5 font-tech text-[9px] font-bold ${
                                  k.startsWith('V3_')
                                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/35'
                                    : 'bg-slate-800 text-slate-300 border border-slate-600'
                                }`}
                              >
                                {k.replace('V3_', '3.0 ').replace('LEGACY_', 'OLD ')}
                              </span>
                            ))}
                            <span className="font-tech text-[9px] text-slate-400 self-center">
                              {mod.totalRows} 筆
                            </span>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 shrink-0 border flex items-center justify-center ${
                            checked
                              ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                              : isV3
                              ? 'border-cyan-400/50'
                              : 'border-slate-600'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
                  <div className="text-xs text-slate-400">
                    已選 <span className="font-tech font-bold text-emerald-300">{editingModules.length}</span> 個單元
                  </div>
                  <button
                    type="button"
                    disabled={savingClass || !selectedClass}
                    onClick={handleSaveClassModules}
                    className="clip-chamfer-sm bg-emerald-400 hover:bg-emerald-300 px-6 py-2.5 font-display text-xs font-black tracking-[0.16em] text-slate-950 disabled:opacity-40"
                  >
                    {savingClass ? 'SAVING...' : `儲存並派發至 ${selectedClass}`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
           * TAB 2: 3.0 AI 關卡生成艙 + 舊文法一鍵遷移器
           * ============================================================== */}
          {activeTab === 'factory' && overview && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 brushed-steel border-t-4 border-cyan-400 p-4 space-y-3.5">
                <div>
                  <div className="font-tech text-[10px] tracking-[0.22em] text-cyan-300 font-bold">
                    AI FACTORY 3.0 // PDF MULTIMODAL TO CONTENT_DB
                  </div>
                  <h2 className="text-base font-black text-white">上傳教材 PDF／圖片，AI 自動抽取內容生成 3.0 關卡</h2>
                </div>

                {/* PDF / 教材相片拖放上傳艙 */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    handleMaterialFilePick(e.dataTransfer.files?.[0] || null);
                  }}
                  className={`border-2 border-dashed p-3.5 transition ${
                    isDragOver
                      ? 'border-amber-400 bg-amber-400/15'
                      : uploadedFile
                      ? 'border-emerald-400/70 bg-emerald-500/10'
                      : 'border-cyan-400/40 bg-black/45 hover:border-cyan-400'
                  }`}
                >
                  {!uploadedFile ? (
                    <label className="flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-cyan-400/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                          <FileUp className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-black text-white">
                            點擊選擇或直接拖放堂上教材 PDF / 工作紙截圖
                          </div>
                          <div className="font-tech text-[10px] text-slate-400 mt-0.5">
                            支援 .PDF / .PNG / .JPG / .TXT（上限 12 MB・由 Gemini 原生讀取生字表與文法頁）
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 border border-cyan-400 bg-cyan-400/15 px-3 py-1.5 font-tech text-[11px] font-black text-cyan-200">
                        選擇檔案
                      </span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,.txt,text/plain"
                        className="hidden"
                        onChange={(e) => {
                          handleMaterialFilePick(e.target.files?.[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{uploadedFile.name}</div>
                            <div className="font-tech text-[10px] text-emerald-300">
                              {uploadedFile.mimeType.includes('pdf') ? 'PDF DOCUMENT' : 'IMAGE WORKSHEET'} ·{' '}
                              {uploadedFile.sizeKb} KB
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={extractingFile}
                            onClick={handleExtractMaterial}
                            className="inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-300 px-3 py-1.5 font-tech text-[11px] font-black text-slate-950 disabled:opacity-45"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {extractingFile ? 'AI 掃描中...' : 'AI 掃描提取大綱（自動填表）'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUploadedFile(null);
                              setExtractSummary('');
                            }}
                            className="border border-white/20 bg-black/50 p-1.5 text-slate-300 hover:text-rose-300"
                            title="移除檔案"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {extractSummary && (
                        <div className="bg-black/60 border-l-2 border-amber-400 px-3 py-2 text-xs text-amber-100">
                          {extractSummary}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-tech text-[10px] text-slate-400 mb-1">目標學段 LEVEL</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['SP', 'JS', 'HS'] as const).map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => setGenLevel(lv)}
                          className={`py-2 font-tech text-xs font-black border ${
                            genLevel === lv
                              ? 'border-amber-400 bg-amber-400 text-slate-950'
                              : 'border-white/15 bg-black/50 text-slate-300'
                          }`}
                        >
                          {lv}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-tech text-[10px] text-slate-400 mb-1">單元英文主題 THEME</label>
                    <input
                      type="text"
                      value={genTheme}
                      onChange={(e) => setGenTheme(e.target.value)}
                      placeholder="例如：Green_Energy / Campus_Mystery / AI_Ethics"
                      className="w-full bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-tech text-[10px] text-slate-400 mb-1">
                      指定核心生字（選填，留空則由教材自動提取）
                    </label>
                    <input
                      type="text"
                      value={genVocab}
                      onChange={(e) => setGenVocab(e.target.value)}
                      placeholder="evacuate, sustainable, verify, resilient"
                      className="w-full bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-tech text-[10px] text-slate-400 mb-1">
                      指定文法焦點（選填）
                    </label>
                    <input
                      type="text"
                      value={genGrammar}
                      onChange={(e) => setGenGrammar(e.target.value)}
                      placeholder="Passive Voice / Conditionals / Past Perfect"
                      className="w-full bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-tech text-[10px] text-slate-400 mb-1">
                    直接貼上今堂筆記／閱讀文章／工作紙文字（可選）
                  </label>
                  <textarea
                    rows={4}
                    value={genRawText}
                    onChange={(e) => setGenRawText(e.target.value)}
                    placeholder="將今堂教學 PDF/Word 內容直接貼落嚟，AI 會自動拆出 4 個核心生字＋文法破綻＋聆聽調酒訂單..."
                    className="w-full bg-black/55 border border-white/15 p-3 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="font-tech text-[10px] text-slate-400">勾選要生成嘅 3.0 關卡分頁：</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: '無線電求生 (生字)', checked: genRadio, set: setGenRadio },
                      { label: '閘口審查 (文法)', checked: genGate, set: setGenGate },
                      { label: '深夜調配室 (聆聽)', checked: genLounge, set: setGenLounge },
                      { label: '每週偵探懸案', checked: genCase, set: setGenCase },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => opt.set(!opt.checked)}
                        className={`px-2.5 py-2 border text-[11px] font-bold flex items-center justify-between ${
                          opt.checked
                            ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                            : 'border-white/10 bg-black/45 text-slate-400'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {opt.checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-tech text-[10px] text-slate-400">
                    生成後即時自動解鎖給以下班別（免再手動入 Class_Settings）：
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {overview.classes.map((c) => {
                      const picked = genTargetClasses.includes(c.className);
                      return (
                        <button
                          key={c.className}
                          type="button"
                          onClick={() =>
                            setGenTargetClasses((prev) =>
                              prev.includes(c.className)
                                ? prev.filter((x) => x !== c.className)
                                : [...prev, c.className]
                            )
                          }
                          className={`px-2.5 py-1 border font-tech text-[11px] font-bold ${
                            picked
                              ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200'
                              : 'border-white/15 bg-black/45 text-slate-400'
                          }`}
                        >
                          {picked ? '✓ ' : '+ '}
                          {c.className}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerateV3}
                  className="clip-chamfer-sm w-full bg-cyan-400 hover:bg-cyan-300 py-3 font-display text-xs font-black tracking-[0.2em] text-slate-950 disabled:opacity-45"
                >
                  {generating ? 'AI GENERATING 3.0 EPISODES...' : 'GENERATE & DEPLOY TO CONTENT_DB'}
                </button>
              </div>

              {/* 右側：舊題一鍵升級卡（支援 舊文法 ➔ Gate_Reports 及 舊聆聽 ➔ Lounge_Orders＋自動配音！） */}
              <div className="brushed-steel border-t-4 border-amber-400 p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                      LEGACY MIGRATOR // 舊題一鍵升級 3.0
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => setMigrateKind('grammar')}
                        className={`py-1.5 px-2 border font-tech text-[11px] font-black transition ${
                          migrateKind === 'grammar'
                            ? 'border-amber-400 bg-amber-400 text-slate-950'
                            : 'border-white/15 bg-black/50 text-slate-300 hover:border-amber-400/50'
                        }`}
                      >
                        文法 ➔ 閘口 ({pendingLegacyGrammarCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setMigrateKind('listening')}
                        className={`py-1.5 px-2 border font-tech text-[11px] font-black transition ${
                          migrateKind === 'listening'
                            ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                            : 'border-white/15 bg-black/50 text-slate-300 hover:border-cyan-400/50'
                        }`}
                      >
                        聆聽 ➔ 調配室 ({pendingLegacyListeningCount})
                      </button>
                    </div>
                  </div>

                  {migrateKind === 'grammar' ? (
                    <>
                      <div>
                        <h2 className="text-sm font-black text-white">
                          舊 Grammar_Pool ➔ 閘口捉假幹員
                        </h2>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          一鍵改寫舊文法模組為「真假幹員歸艦報告」寫入 <code className="text-amber-300">Gate_Reports</code>，原表完全保留。
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-tech text-[10px]">
                          <span className="text-slate-400">揀選舊文法模組（留空自動轉下一個）：</span>
                          <span className="text-amber-300 font-bold">
                            尚餘 {pendingLegacyGrammarCount} / {legacyGrammarModules.length}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                          {legacyGrammarModules.map((m) => {
                            const alreadyDone = m.kinds.includes('V3_GATE');
                            const selected = migrateModTag === m.tag;
                            return (
                              <button
                                key={m.tag}
                                type="button"
                                disabled={alreadyDone}
                                onClick={() => setMigrateModTag((prev) => (prev === m.tag ? '' : m.tag))}
                                className={`px-2.5 py-1.5 border font-tech text-[11px] font-bold transition ${
                                  alreadyDone
                                    ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-300/80 cursor-default'
                                    : selected
                                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                                    : 'border-white/15 bg-black/50 text-slate-200 hover:border-amber-400/60'
                                }`}
                              >
                                {alreadyDone ? '✓ ' : ''}
                                {m.tag} ({m.totalRows})
                              </button>
                            );
                          })}
                          {legacyGrammarModules.length === 0 && (
                            <div className="text-xs text-slate-500">暫未掃描到舊 Grammar_Pool 模組</div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <h2 className="text-sm font-black text-white">
                          舊 Listening_Pool ➔ 深夜調配室 (自動開分頁＋配音)
                        </h2>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          將舊聆聽單元升級成 3.0「2 位常客＋3 位 VIP Boss」訂單寫入 <code className="text-cyan-300">Lounge_Orders</code>，並同步呼叫 ElevenLabs 合成 R2 雙聲線 MP3！
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-tech text-[10px]">
                          <span className="text-slate-400">揀選舊聆聽模組（留空自動轉下一個）：</span>
                          <span className="text-cyan-300 font-bold">
                            尚餘 {pendingLegacyListeningCount} / {legacyListeningModules.length}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                          {legacyListeningModules.map((m) => {
                            const alreadyDone = m.kinds.includes('V3_LOUNGE');
                            const selected = migrateListenTag === m.tag;
                            return (
                              <button
                                key={m.tag}
                                type="button"
                                disabled={alreadyDone}
                                onClick={() => setMigrateListenTag((prev) => (prev === m.tag ? '' : m.tag))}
                                className={`px-2.5 py-1.5 border font-tech text-[11px] font-bold transition ${
                                  alreadyDone
                                    ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-300/80 cursor-default'
                                    : selected
                                    ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                                    : 'border-white/15 bg-black/50 text-slate-200 hover:border-cyan-400/60'
                                }`}
                              >
                                {alreadyDone ? '✓ ' : ''}
                                {m.tag} ({m.totalRows})
                              </button>
                            );
                          })}
                          {legacyListeningModules.length === 0 && (
                            <div className="text-xs text-slate-500">暫未掃描到舊 Listening_Pool 模組</div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-2">
                  {migrateKind === 'grammar' ? (
                    <>
                      <button
                        type="button"
                        disabled={migrating || (!migrateModTag && pendingLegacyGrammarCount === 0)}
                        onClick={handleMigrateGrammar}
                        className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-3 font-display text-xs font-black tracking-[0.14em] text-slate-950 disabled:opacity-45"
                      >
                        {migrating
                          ? 'MIGRATING...'
                          : migrateModTag
                          ? `遷移指定文法：${migrateModTag}`
                          : pendingLegacyGrammarCount > 0
                          ? `自動遷移下一個文法模組（剩 ${pendingLegacyGrammarCount} 個）`
                          : '✓ 全部舊文法模組已遷移完成'}
                      </button>

                      <button
                        type="button"
                        disabled={dedupingGate}
                        onClick={handleDedupeGateReports}
                        className="w-full border border-rose-400/40 bg-rose-500/10 hover:bg-rose-500/20 py-2 font-tech text-[11px] font-bold text-rose-200 disabled:opacity-40 transition"
                      >
                        {dedupingGate ? 'CLEANING DUPLICATES...' : '一鍵清理 Gate_Reports 重複遷移紀錄'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={migratingListen || (!migrateListenTag && pendingLegacyListeningCount === 0)}
                      onClick={handleMigrateListening}
                      className="clip-chamfer-sm w-full bg-cyan-400 hover:bg-cyan-300 py-3 font-display text-xs font-black tracking-[0.14em] text-slate-950 disabled:opacity-45"
                    >
                      {migratingListen
                        ? 'MIGRATING + SYNTHESIZING R2 MP3...'
                        : migrateListenTag
                        ? `遷移指定聆聽：${migrateListenTag}`
                        : pendingLegacyListeningCount > 0
                        ? `升級下一個舊聆聽模組（剩 ${pendingLegacyListeningCount} 個）`
                        : '✓ 全部舊聆聽模組已升級至 Lounge_Orders'}
                    </button>
                  )}
                </div>
              </div>

              {/* 🎙️ 全寬：聆聽音檔體檢（正式題庫 Content_DB ＋ 3.0 訪客試玩 Demo 30 段 R2 實查！） */}
              <div className="lg:col-span-3 brushed-steel border-t-4 border-emerald-400 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.22em] text-emerald-300 font-bold flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5" /> ELEVENLABS TURBO V4 STUDIO // 全方位題庫 ＋ 系統 56 段配音實查與一鍵補生
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => setAudioAuditMode('pool')}
                        className={`px-3 py-1.5 border font-tech text-[11px] font-black transition ${
                          audioAuditMode === 'pool'
                            ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                            : 'border-white/15 bg-black/50 text-slate-300 hover:border-emerald-400/50'
                        }`}
                      >
                        📚 全方位題庫（生字 / 無線電 / 閘口 / 調配 / 重案）
                      </button>
                      <button
                        type="button"
                        onClick={() => setAudioAuditMode('demo')}
                        className={`px-3 py-1.5 border font-tech text-[11px] font-black transition ${
                          audioAuditMode === 'demo'
                            ? 'border-amber-400 bg-amber-400 text-slate-950'
                            : 'border-white/15 bg-black/50 text-slate-300 hover:border-amber-400/50'
                        }`}
                      >
                        🎙️ 試玩 Demo ＋ 成語 ＋ Boss 挑釁（56 段 R2 檢測）
                      </button>
                    </div>
                  </div>

                {audioAuditMode === 'pool' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 border border-white/15 bg-black/45 px-2.5 py-2 font-tech text-[10px] text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeLegacyListening}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setIncludeLegacyListening(next);
                            if (audioAudit) handleAuditListeningAudio(next);
                          }}
                          className="accent-cyan-400"
                        />
                        含舊 Listening_Pool
                      </label>
                      <button
                        type="button"
                        disabled={auditingAudio}
                        onClick={() => handleAuditListeningAudio()}
                        className="inline-flex items-center gap-1.5 border border-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25 px-3.5 py-2 font-tech text-xs font-black text-emerald-200 disabled:opacity-45 transition"
                      >
                        <Search className="w-3.5 h-3.5" />
                        {auditingAudio ? '掃描中...' : '立即掃描 3.0 題庫音檔'}
                      </button>

                      {audioAudit && audioAudit.totalMissing + audioAudit.totalDriveOnly > 0 && (
                        <button
                          type="button"
                          disabled={backfillingAudio}
                          onClick={handleBackfillListeningAudio}
                          className="clip-chamfer-sm inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 px-4 py-2 font-display text-xs font-black text-slate-950 disabled:opacity-45 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {backfillingAudio
                            ? '正在串行合成上傳 R2...'
                            : `一鍵補生題庫 ElevenLabs R2（防 429・每批 4 題）`}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={auditingDemoAudio}
                        onClick={handleAuditDemoAudio}
                        className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2 font-tech text-xs font-black text-amber-200 disabled:opacity-45 transition"
                      >
                        <Search className="w-3.5 h-3.5" />
                        {auditingDemoAudio ? '實時檢查 R2 中...' : '實時檢查 56 段固定／試玩 R2 音檔'}
                      </button>

                      {demoAudioAudit && demoAudioAudit.totalMissing > 0 && (
                        <button
                          type="button"
                          disabled={generatingDemoAudio}
                          onClick={handleGenerateDemoAudio}
                          className="clip-chamfer-sm inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 px-4 py-2 font-display text-xs font-black text-slate-950 disabled:opacity-45 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {generatingDemoAudio
                            ? '正在生成 Demo 音檔上傳 R2...'
                            : `一鍵補生缺失 Demo 音檔（${demoAudioScope} · 每批 5 段）`}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {audioAuditMode === 'pool' && audioAuditError && (
                  <div className="bg-rose-950/50 border border-rose-500/60 px-3.5 py-2.5 text-xs text-rose-200 font-bold">
                    ❌ {audioAuditError}
                  </div>
                )}

                {audioAuditMode === 'demo' && demoAudioError && (
                  <div className="bg-rose-950/50 border border-rose-500/60 px-3.5 py-2.5 text-xs text-rose-200 font-bold">
                    ❌ {demoAudioError}
                  </div>
                )}

                {audioAuditMode === 'pool' ? (
                  !audioAudit ? (
                    <div className="bg-black/45 border border-white/10 px-4 py-3 text-xs text-slate-300">
                      按右上角「<strong className="text-emerald-300">立即掃描 3.0 題庫音檔</strong>」，全面掃描 <code className="text-cyan-300">Vocab_Pool</code>、<code className="text-sky-300">Radio_Ops</code>、<code className="text-purple-300">Gate_Reports</code>、<code className="text-amber-300">Lounge_Orders</code> 同 <code className="text-rose-300">Weekly_Cases</code> 所有未生成 ElevenLabs (<code className="text-emerald-300">eleven_turbo_v4</code>) 語音嘅題目與單字！
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {audioAudit.summary.map((s) => {
                          const need = s.missing + s.driveOnly;
                          const active = audioSheetFilter === s.sheetName;
                          return (
                            <button
                              key={s.sheetName}
                              type="button"
                              onClick={() => setAudioSheetFilter(active ? 'ALL' : s.sheetName)}
                              className={`p-3 border text-left transition ${
                                active
                                  ? 'border-cyan-400 bg-cyan-500/15'
                                  : need > 0
                                  ? 'border-amber-400/50 bg-amber-950/20 hover:border-amber-300'
                                  : 'border-emerald-500/40 bg-emerald-950/20'
                              }`}
                            >
                              <div className="font-tech text-[10px] text-slate-300 font-bold truncate">
                                {s.displayName}
                              </div>
                              <div className="flex items-baseline justify-between mt-1.5">
                                <span className="font-display text-lg font-black text-white">
                                  {s.r2Ok} / {s.total}
                                </span>
                                <span
                                  className={`font-tech text-[10px] font-black px-1.5 py-0.5 ${
                                    need > 0
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  }`}
                                >
                                  {need > 0 ? `缺 ${need} 筆` : '100% R2 ✓'}
                                </span>
                              </div>
                              {s.driveOnly > 0 && (
                                <div className="font-tech text-[9px] text-amber-300 mt-0.5">
                                  含 {s.driveOnly} 筆舊 Drive 連結待升級 R2
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {audioAudit.missingItems.filter((it) => audioSheetFilter === 'ALL' || it.sheetName === audioSheetFilter).length === 0 ? (
                        <div className="bg-emerald-950/25 border border-emerald-500/40 px-4 py-3 text-xs text-emerald-200 font-bold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          {audioSheetFilter === 'ALL'
                            ? '全庫所有聆聽題目均已擁有正式 ElevenLabs R2 音檔！'
                            : `${audioSheetFilter} 內所有題目均已備齊 R2 音檔！`}
                        </div>
                      ) : (
                        <div className="bg-black/55 border border-white/10 max-h-60 overflow-y-auto divide-y divide-white/10">
                          {audioAudit.missingItems
                            .filter((it) => audioSheetFilter === 'ALL' || it.sheetName === audioSheetFilter)
                            .map((it) => (
                              <div
                                key={`${it.sheetName}_${it.rowIndex}_${it.id}`}
                                className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-tech text-[10px] px-1.5 py-0.5 bg-slate-800 border border-white/15 text-cyan-300 shrink-0">
                                    {it.sheetName} #{it.rowIndex}
                                  </span>
                                  <span className="font-tech font-bold text-white shrink-0">{it.id}</span>
                                  {it.level && (
                                    <span className="font-tech text-[10px] text-amber-300 shrink-0">{it.level}</span>
                                  )}
                                  <span className="text-slate-300 truncate">{it.label || it.module}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-tech text-[9px] text-slate-400 max-w-[140px] truncate">
                                    {it.module}
                                  </span>
                                  <span
                                    className={`font-tech text-[9px] font-black px-1.5 py-0.5 border ${
                                      it.status === 'DRIVE_ONLY'
                                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                                        : 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                                    }`}
                                  >
                                    {it.status === 'DRIVE_ONLY' ? '舊 Drive 連結' : '缺 ElevenLabs 音檔'}
                                  </span>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )
                ) : !demoAudioAudit ? (
                  <div className="bg-black/45 border border-white/10 px-4 py-3 text-xs text-slate-300">
                    按右上角「<strong className="text-amber-300">實時檢查 56 段固定／試玩 R2 音檔</strong>」，系統會直接向 Cloudflare R2 實查全部 <strong>SP / JS / HS 訪客試玩（48 段）＋ 登入成語（5 段）＋ 3 隻戰區 Boss 挑釁配音（3 段）</strong>，一鍵使用 <code className="text-emerald-300">eleven_turbo_v4</code> 全部補齊！
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {demoAudioAudit.byLevel.map((lv) => {
                        const active = demoAudioScope === lv.level;
                        return (
                          <button
                            key={lv.level}
                            type="button"
                            onClick={() => setDemoAudioScope(active ? 'ALL' : lv.level)}
                            className={`p-3 border text-left transition ${
                              active
                                ? 'border-amber-400 bg-amber-500/15'
                                : lv.missing > 0
                                ? 'border-rose-400/40 bg-rose-950/15 hover:border-amber-300'
                                : 'border-emerald-500/40 bg-emerald-950/20'
                            }`}
                          >
                            <div className="font-tech text-[10px] text-slate-300 font-bold">
                              {lv.level === 'SP'
                                ? '高小 SP 試玩'
                                : lv.level === 'JS'
                                ? '初中 JS 試玩'
                                : lv.level === 'HS'
                                ? '高中 HS 試玩'
                                : '系統 SYS（成語＋Boss）'}
                            </div>
                            <div className="flex items-baseline justify-between mt-1.5">
                              <span className="font-display text-lg font-black text-white">
                                {lv.exists} / {lv.total}
                              </span>
                              <span
                                className={`font-tech text-[10px] font-black px-1.5 py-0.5 ${
                                  lv.missing > 0
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                }`}
                              >
                                {lv.missing > 0 ? `未生成 ${lv.missing} 段` : '100% R2 ✓'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="bg-black/55 border border-white/10 max-h-64 overflow-y-auto divide-y divide-white/10">
                      {demoAudioAudit.items
                        .filter((it) => demoAudioScope === 'ALL' || it.level === demoAudioScope)
                        .map((it) => (
                          <div
                            key={it.key}
                            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-tech text-[10px] px-1.5 py-0.5 bg-slate-800 border border-white/15 text-amber-300 shrink-0">
                                {it.level} · {it.category}
                              </span>
                              <span className="font-bold text-white truncate">{it.label}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-tech text-[9px] text-slate-400 hidden sm:inline">
                                {it.key.replace('Questions/Audio/', '')}
                              </span>
                              <span
                                className={`font-tech text-[9px] font-black px-1.5 py-0.5 border ${
                                  it.exists
                                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                                    : 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                                }`}
                              >
                                {it.exists ? '✅ R2 已有 (200)' : `❌ 未生成 (${it.httpCode})`}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
           * TAB 3: 每班課前戰報（錯題 Top 5）+ 情緒紅燈 + WhatsApp 一鍵催簽
           * ============================================================== */}
          {activeTab === 'reports' && overview && (
            <div className="space-y-4">
              {/* 各班課前 5 分鐘重點錯題卡 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {overview.classReports.map((rep) => (
                  <div key={rep.className} className="brushed-steel border-t-2 border-cyan-400 p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-display text-sm font-black text-white">{rep.className}</span>
                      <span className="font-tech text-[10px] text-cyan-300">
                        今日 {rep.onlineToday}/{rep.totalStudents} · 懸賞 {rep.bountyDoneCount}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-tech text-[9px] tracking-[0.2em] text-amber-300 font-bold">
                        TOP WRONG QUESTIONS (課前重點講解)
                      </div>
                      {rep.top5Wrong.length > 0 ? (
                        rep.top5Wrong.map((w, i) => (
                          <div
                            key={w.qId + i}
                            className="bg-black/50 border-l-2 border-rose-500 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-100 truncate">{w.qId}</div>
                              <div className="font-tech text-[9px] text-slate-400 uppercase">{w.missionType}</div>
                            </div>
                            <div className="text-right shrink-0 font-tech text-[10px] text-rose-300 font-bold">
                              錯 {w.wrongCount} 次 / {w.studentCount} 人
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-slate-500 py-2">暫無錯題紀錄</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* 情緒紅燈 ＋ 一鍵 WhatsApp 催簽發射台 */}
              <div className="brushed-steel border-l-4 border-amber-400 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                      DAILY ATTENDANCE &amp; MOOD MONITOR
                    </div>
                    <h2 className="text-sm font-black text-white">今日同步狀態、情緒紅燈與一鍵 WhatsApp 催簽</h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={studentClassFilter}
                      onChange={(e) => setStudentClassFilter(e.target.value)}
                      className="bg-black/65 border border-white/15 px-2.5 py-1.5 font-tech text-xs text-white"
                    >
                      <option value="ALL">全部班別</option>
                      {overview.classes.map((c) => (
                        <option key={c.className} value={c.className}>
                          {c.className}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={sendingPushBlast}
                      onClick={() => handleSendPushBlast(false)}
                      className="inline-flex items-center gap-1 border border-cyan-400 bg-cyan-400/15 hover:bg-cyan-400 hover:text-slate-950 px-3 py-1.5 font-tech text-[11px] font-black text-cyan-200 transition disabled:opacity-40"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      {sendingPushBlast ? '推送中...' : '一鍵群發鎖屏提醒'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlyOffline((v) => !v)}
                      className={`px-3 py-1.5 border font-tech text-[11px] font-bold ${
                        onlyOffline
                          ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                          : 'border-white/15 bg-black/45 text-slate-300'
                      }`}
                    >
                      {onlyOffline ? '只看今日未上線' : '顯示全部學生'}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {overview.students
                    .filter((s) => studentClassFilter === 'ALL' || s.className.toUpperCase().includes(studentClassFilter))
                    .filter((s) => !onlyOffline || !s.isOnlineToday || s.lowMoodDays >= 2)
                    .map((s) => (
                      <div
                        key={s.studentId}
                        className={`p-3 border flex flex-wrap items-center justify-between gap-2 ${
                          s.lowMoodDays >= 2
                            ? 'border-rose-500/70 bg-rose-950/25'
                            : 'border-white/10 bg-black/45'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              s.isOnlineToday ? 'bg-emerald-400' : 'bg-rose-500'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-black text-white">{s.name}</span>
                              <span className="font-tech text-[10px] text-cyan-300">{s.studentId}</span>
                              <span className="font-tech text-[10px] px-1.5 py-0.5 bg-white/10 text-slate-200">
                                {s.className}
                              </span>
                              {s.lowMoodDays >= 2 && (
                                <span className="inline-flex items-center gap-1 bg-rose-600 px-1.5 py-0.5 font-tech text-[9px] font-black text-white">
                                  <AlertTriangle className="w-3 h-3" /> 情緒紅燈 {s.lowMoodDays} 天
                                </span>
                              )}
                            </div>
                            <div className="font-tech text-[10px] text-slate-400 mt-0.5">
                              上次登入：{s.lastLoginDate || '未曾登入'} · {s.coins} CR · {s.totalExp} EXP
                            </div>
                          </div>
                        </div>

                        {s.whatsappUrl ? (
                          <a
                            href={s.whatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950 transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp 催簽
                          </a>
                        ) : (
                          <span className="font-tech text-[10px] text-slate-500">未填電話</span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
           * TAB 4: 實體獎品核銷 (Shop_Logs) + 學生回報箱 (Question_Reports)
           * ============================================================== */}
          {activeTab === 'inbox' && overview && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 實體獎品待核銷 */}
              <div className="brushed-steel border-t-4 border-amber-400 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                      SUPPLY SHOP VOUCHERS
                    </div>
                    <h2 className="text-sm font-black text-white">實體獎品核銷紀錄 ({pendingVoucherCount} 筆待派)</h2>
                  </div>
                  <Gift className="w-5 h-5 text-amber-400" />
                </div>

                <div className="space-y-2">
                  {overview.vouchers.map((v) => {
                    const done = v.status === 'REDEEMED';
                    return (
                      <div
                        key={`${v.rowIndex}-${v.code}`}
                        className={`p-3 border flex items-center justify-between gap-2 ${
                          done ? 'border-white/10 bg-black/30 opacity-60' : 'border-amber-400/45 bg-amber-400/10'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white">{v.itemName}</div>
                          <div className="font-tech text-[10px] text-slate-300 mt-0.5">
                            {v.studentName} ({v.studentId}) · 核銷碼 <span className="text-amber-300">{v.code}</span>
                          </div>
                          <div className="font-tech text-[9px] text-slate-400">{v.time} · -{v.cost} CR</div>
                        </div>

                        {done ? (
                          <span className="inline-flex items-center gap-1 font-tech text-[10px] text-emerald-400 font-bold shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 已派發
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkVoucher(v.rowIndex)}
                            className="bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950 shrink-0"
                          >
                            標記已派發
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {overview.vouchers.length === 0 && (
                    <div className="text-xs text-slate-500 py-4 text-center">暫無獎品兌換紀錄</div>
                  )}
                </div>
              </div>

              {/* 學生異常回報 & 刪除申請 */}
              <div className="brushed-steel border-t-4 border-rose-500 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-rose-300 font-bold">
                      QUESTION REPORTS &amp; REQUESTS
                    </div>
                    <h2 className="text-sm font-black text-white">題目回報與帳號申請 ({openReportCount} 筆待覆)</h2>
                  </div>
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                </div>

                <div className="space-y-2">
                  {overview.reports.map((r) => {
                    const resolved = r.status === 'RESOLVED';
                    return (
                      <div
                        key={r.rowIndex}
                        className={`p-3 border space-y-1.5 ${
                          resolved ? 'border-white/10 bg-black/30 opacity-60' : 'border-rose-500/45 bg-rose-950/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-tech text-[10px] font-black text-rose-300">
                            {r.issueType || 'ISSUE'} · {r.questionId}
                          </span>
                          {resolved ? (
                            <span className="font-tech text-[10px] text-emerald-400 font-bold">已處理</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleResolveReport(r.rowIndex)}
                              className="border border-emerald-400 bg-emerald-400/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-400 hover:text-slate-950"
                            >
                              標記已處理
                            </button>
                          )}
                        </div>
                        <div className="text-xs text-slate-100">{r.note || '（無補充留言）'}</div>
                        <div className="font-tech text-[9px] text-slate-400">
                          {r.studentName} ({r.studentId}) · {r.missionType} · {r.time}
                        </div>
                      </div>
                    );
                  })}
                  {overview.reports.length === 0 && (
                    <div className="text-xs text-slate-500 py-4 text-center">暫無異常回報</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
           * TAB 5: 學生信用點調整 + 課堂落堂空投密令 (Promo_Codes)
           * ============================================================== */}
          {activeTab === 'rewards' && overview && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* 課堂空投密令 */}
              <form
                onSubmit={handleCreatePromo}
                className="brushed-steel border-t-4 border-amber-400 p-4 space-y-3 h-fit"
              >
                <div>
                  <div className="font-tech text-[10px] tracking-[0.2em] text-amber-300 font-bold">
                    CLASSROOM AIRDROP // PROMO_CODES
                  </div>
                  <h2 className="text-sm font-black text-white mt-0.5">即場派發落堂空投密令</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    落堂前寫喺白板，學生打開補給站輸入即領信用點（7 日有效）。
                  </p>
                </div>

                <div>
                  <label className="block font-tech text-[10px] text-slate-400 mb-1">密令代碼 CODE</label>
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="例如：FRIDAY150 / S2ROCKS"
                    className="w-full bg-black/55 border border-white/15 px-3 py-2 font-tech text-xs text-white uppercase focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-tech text-[10px] text-slate-400 mb-1">獎勵信用點 CREDITS</label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    step={10}
                    value={promoCoins}
                    onChange={(e) => setPromoCoins(Number(e.target.value))}
                    className="w-full bg-black/55 border border-white/15 px-3 py-2 font-tech text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-tech text-[10px] text-slate-400 mb-1">備註 NOTE</label>
                  <input
                    type="text"
                    value={promoNote}
                    onChange={(e) => setPromoNote(e.target.value)}
                    className="w-full bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingPromo || !promoCode.trim()}
                  className="clip-chamfer-sm w-full bg-amber-400 hover:bg-amber-300 py-2.5 font-display text-xs font-black tracking-[0.18em] text-slate-950 flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" /> {creatingPromo ? 'CREATING...' : '即時發佈空投密令'}
                </button>
              </form>

              {/* 學生信用點即時加減 */}
              <div className="lg:col-span-2 brushed-steel border-t-4 border-cyan-400 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-tech text-[10px] tracking-[0.2em] text-cyan-300 font-bold">
                      STUDENT CREDITS // PLAYER_DATA
                    </div>
                    <h2 className="text-sm font-black text-white">堂上即時獎罰信用點</h2>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="搜尋姓名 / 編號 / 班別"
                      className="bg-black/60 border border-white/15 pl-8 pr-3 py-1.5 text-xs text-white w-52 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {overview.students
                    .filter((s) => {
                      const q = studentSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        s.name.toLowerCase().includes(q) ||
                        s.studentId.toLowerCase().includes(q) ||
                        s.className.toLowerCase().includes(q)
                      );
                    })
                    .map((s) => (
                      <div
                        key={s.studentId}
                        className="bg-black/45 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-white">{s.name}</span>
                            <span className="font-tech text-[10px] text-cyan-300">{s.studentId}</span>
                            <span className="font-tech text-[10px] text-slate-400">{s.className}</span>
                          </div>
                          <div className="inline-flex items-center gap-1 font-tech text-xs font-black text-amber-300 mt-0.5">
                            <Coins className="w-3.5 h-3.5" /> {s.coins} CR
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustCoins(s.studentId, 50)}
                            className="border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 font-tech text-[11px] font-black text-emerald-200 hover:bg-emerald-400 hover:text-slate-950"
                          >
                            +50 CR
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustCoins(s.studentId, 100)}
                            className="border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 font-tech text-[11px] font-black text-amber-200 hover:bg-amber-400 hover:text-slate-950"
                          >
                            +100 CR
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustCoins(s.studentId, -50)}
                            className="border border-rose-400/40 bg-rose-500/10 px-2 py-1 font-tech text-[11px] font-bold text-rose-300 hover:bg-rose-500 hover:text-white"
                          >
                            -50
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
