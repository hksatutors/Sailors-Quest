/**
 * 🔊 N.O.A.H. 2.0 零 CORS 語音與音效引擎
 * - 嚴格不設 crossOrigin、不使用 createMediaElementSource，確保 Cloudflare R2 MP3 100% 順播
 * - 聆聽題優先直連 M 欄 audioUrl (R2 MP3)，無音檔時優雅退回 GAS ElevenLabs Base64 或 Web Speech API
 */

import { API_URL, MEDIA_ASSETS, NAVIGATORS, normalizeR2Url } from '../config/assets';
import type { DialogueLine } from '../types/game';

class AudioEngine {
  private bgmEl: HTMLAudioElement | null = null;
  private voiceEl: HTMLAudioElement | null = null;
  private isBgmEnabled = false;
  private currentBgmIndex = 0;
  private isSilentMode = false;
  private voiceSessionId = 0;
  private pendingVoiceCancel: (() => void) | null = null;

  private ensureElements() {
    if (typeof window === 'undefined') return;
    if (!this.bgmEl) {
      this.bgmEl = new Audio();
      this.bgmEl.loop = true;
      this.bgmEl.volume = 0.22;
      this.bgmEl.removeAttribute('crossorigin');
    }
    if (!this.voiceEl) {
      this.voiceEl = new Audio();
      this.voiceEl.volume = 1.0;
      this.voiceEl.removeAttribute('crossorigin');
    }
  }

  public setSilentCommuteMode(silent: boolean) {
    this.isSilentMode = silent;
    if (silent) {
      this.stopVoice();
      if (this.bgmEl) this.bgmEl.pause();
    } else if (this.isBgmEnabled && this.bgmEl) {
      this.bgmEl.play().catch(() => {});
    }
  }

  public getSilentMode() {
    return this.isSilentMode;
  }

  public toggleBgm(): boolean {
    this.ensureElements();
    if (!this.bgmEl) return false;
    this.isBgmEnabled = !this.isBgmEnabled;
    if (this.isBgmEnabled && !this.isSilentMode) {
      if (!this.bgmEl.src) {
        this.currentBgmIndex = Math.floor(Math.random() * MEDIA_ASSETS.bgmList.length);
        this.bgmEl.src = MEDIA_ASSETS.bgmList[this.currentBgmIndex].url;
      }
      this.bgmEl.volume = 0.22;
      this.bgmEl.play().catch(() => {});
    } else {
      this.bgmEl.pause();
    }
    return this.isBgmEnabled;
  }

  public nextBgm(): string {
    this.ensureElements();
    this.currentBgmIndex = (this.currentBgmIndex + 1) % MEDIA_ASSETS.bgmList.length;
    const track = MEDIA_ASSETS.bgmList[this.currentBgmIndex];
    if (this.bgmEl) {
      this.bgmEl.src = track.url;
      if (this.isBgmEnabled && !this.isSilentMode) {
        this.bgmEl.play().catch(() => {});
      }
    }
    return track.name;
  }

  public duckBgm() {
    if (this.bgmEl && this.isBgmEnabled) {
      this.bgmEl.pause();
    }
  }

  public unduckBgm() {
    if (this.bgmEl && this.isBgmEnabled && !this.isSilentMode) {
      this.bgmEl.volume = 0.2;
      this.bgmEl.play().catch(() => {});
    }
  }

  public playSfx(key: keyof typeof MEDIA_ASSETS.sfx) {
    if (this.isSilentMode || typeof window === 'undefined') return;
    const urls = MEDIA_ASSETS.sfx[key];
    if (!urls || urls.length === 0) return;
    // 對於單一主音效＋後備音效配對，優先播第 1 條（確保後補專屬音效永遠優先觸發）；多條隨機變體則隨機抽播
    const isVariantPool = key === 'hit_normal' || key === 'hit_critical' || key === 'skill_cast';
    const primary = isVariantPool ? urls[Math.floor(Math.random() * urls.length)] : urls[0];
    const fallback = urls.length > 1 ? urls[urls.length - 1] : null;
    const node = new Audio();
    node.removeAttribute('crossorigin');
    node.volume = 0.78;
    node.src = primary;
    node.onerror = () => {
      if (fallback && fallback !== primary) {
        const fb = new Audio(fallback);
        fb.removeAttribute('crossorigin');
        fb.volume = 0.78;
        fb.play().catch(() => {});
      }
    };
    node.play().catch(() => {});
  }

  public stopVoice() {
    this.voiceSessionId += 1;
    if (this.pendingVoiceCancel) {
      const cancel = this.pendingVoiceCancel;
      this.pendingVoiceCancel = null;
      cancel();
    }
    if (this.voiceEl) {
      this.voiceEl.onended = null;
      this.voiceEl.onerror = null;
      this.voiceEl.pause();
      try {
        this.voiceEl.currentTime = 0;
      } catch {
        // Ignore if media not loaded yet
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.unduckBgm();
  }

  public playWebSpeech(text: string, rate = 0.96, gender: 'Male' | 'Female' = 'Female', onEnded?: () => void) {
    if (this.isSilentMode || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnded?.();
      return;
    }
    this.stopVoice();
    const mySession = this.voiceSessionId;
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume();
    this.duckBgm();
    const utter = new SpeechSynthesisUtterance(text.replace(/[\[\]]/g, ''));
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.pitch = gender === 'Male' ? 0.86 : 1.08;
    utter.onend = () => {
      if (mySession !== this.voiceSessionId) return;
      this.unduckBgm();
      onEnded?.();
    };
    utter.onerror = () => {
      if (mySession !== this.voiceSessionId) return;
      this.unduckBgm();
      onEnded?.();
    };
    // Chrome/Windows 已知特性：cancel() 後同幀立即 speak() 有機會被吞音，延遲 35ms 最穩陣！
    setTimeout(() => {
      if (mySession !== this.voiceSessionId) return;
      try {
        synth.speak(utter);
      } catch {
        this.unduckBgm();
        onEnded?.();
      }
    }, 35);
  }

  /**
   * 播放直連 R2 MP3（區分正常播畢 / 被中途切斷 / 瀏覽器自動播放攔截 / 檔案真 404 失敗）
   * - AbortError 或已有新語音覆蓋：回傳 'aborted'，絕對不誤觸 Web Speech！
   * - NotAllowedError（手機/瀏覽器未經點擊自動播放攔截）：回傳 'autoplay_blocked'，絕不偷偷改播機械音，待玩家按播音掣即順播真 MP3！
   * - 僅當真正載入失敗 / 404 / 解碼錯誤時才回傳 'failed' 並觸發後備語音。
   */
  public async playDirectUrlDetailed(
    url: string,
    rate = 1.0,
    onEnded?: () => void,
    isRetry = false
  ): Promise<'played' | 'aborted' | 'autoplay_blocked' | 'failed'> {
    if (this.isSilentMode) {
      onEnded?.();
      return 'played';
    }
    this.ensureElements();
    const safeUrl = normalizeR2Url(url);
    if (!this.voiceEl || !safeUrl) {
      return 'failed';
    }
    this.stopVoice();
    const mySession = this.voiceSessionId;
    this.duckBgm();

    const tryPlay = (targetUrl: string): Promise<'played' | 'aborted' | 'autoplay_blocked' | 'failed'> =>
      new Promise((resolve) => {
        const player = this.voiceEl!;
        let settled = false;

        const finish = (
          status: 'played' | 'aborted' | 'autoplay_blocked' | 'failed',
          notifyEnd: boolean
        ) => {
          if (settled) return;
          settled = true;
          if (this.pendingVoiceCancel === cancelSelf) {
            this.pendingVoiceCancel = null;
          }
          player.onerror = null;
          player.onended = null;
          if (mySession === this.voiceSessionId) {
            this.unduckBgm();
          }
          if (notifyEnd) onEnded?.();
          resolve(status);
        };

        const cancelSelf = () => finish('aborted', false);
        this.pendingVoiceCancel = cancelSelf;

        player.removeAttribute('crossorigin');
        player.preload = 'auto';
        player.src = targetUrl;
        player.load();
        player.playbackRate = rate;

        player.onended = () => {
          if (mySession !== this.voiceSessionId) {
            finish('aborted', false);
            return;
          }
          finish('played', true);
        };

        player.onerror = () => {
          if (mySession !== this.voiceSessionId) {
            finish('aborted', false);
            return;
          }
          console.warn('[N.O.A.H. Audio] Direct URL error:', targetUrl, player.error?.code, player.error?.message);
          finish('failed', false);
        };

        const playPromise = player.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (mySession !== this.voiceSessionId) return;
              // Safari/iOS 切換 src 後會重設 playbackRate，播起後再寫入一次確保 0.82x 生效
              player.playbackRate = rate;
            })
            .catch((err: unknown) => {
              if (mySession !== this.voiceSessionId) {
                finish('aborted', false);
                return;
              }
              const errName =
                err && typeof err === 'object' && 'name' in err
                  ? String((err as { name?: string }).name || '')
                  : '';
              if (errName === 'AbortError') {
                finish('aborted', false);
              } else if (errName === 'NotAllowedError') {
                // 瀏覽器封鎖未點擊自動播音：先關閉 PLAYING 閃燈，等玩家點「聽點單」即播 ElevenLabs 真音檔，絕不誤退 Web Speech！
                finish('autoplay_blocked', true);
              } else {
                console.warn('[N.O.A.H. Audio] play() rejected:', targetUrl, errName);
                finish('failed', false);
              }
            });
        }
      });

    const firstStatus = await tryPlay(safeUrl);
    // 若瀏覽器曾快取過舊 404（例如生成音檔前曾試玩過），自動加 cache-buster 重試一次！
    if (firstStatus === 'failed' && !isRetry && mySession === this.voiceSessionId && safeUrl.indexOf('cb=') === -1) {
      const bustUrl = safeUrl + (safeUrl.indexOf('?') > -1 ? '&' : '?') + 'cb=' + Date.now();
      return this.playDirectUrlDetailed(bustUrl, rate, onEnded, true);
    }
    return firstStatus;
  }

  public async playDirectUrl(
    url: string,
    rate = 1.0,
    onEnded?: () => void,
    onFallback?: () => void
  ): Promise<boolean> {
    const status = await this.playDirectUrlDetailed(url, rate, onEnded);
    if (status === 'failed') {
      onFallback?.();
      return false;
    }
    return status === 'played';
  }

  public async playTtsOrFallback(
    text: string,
    voiceId?: string,
    rate = 0.96,
    gender: 'Male' | 'Female' = 'Female',
    isGuest = false,
    onEnded?: () => void
  ) {
    const clean = String(text || '').replace(/[\[\]]/g, '').trim();
    if (!clean || this.isSilentMode) {
      onEnded?.();
      return;
    }
    if (isGuest) {
      this.playWebSpeech(clean, rate, gender, onEnded);
      return;
    }
    this.ensureElements();
    this.duckBgm();
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'tts',
          text: clean,
          voiceId: voiceId || NAVIGATORS.lyra.voiceId,
        }),
      });
      const data = await res.json();
      if (data?.success && data.audioBase64 && this.voiceEl) {
        this.voiceEl.removeAttribute('crossorigin');
        this.voiceEl.src = data.audioBase64;
        this.voiceEl.playbackRate = rate;
        this.voiceEl.onended = () => {
          this.unduckBgm();
          onEnded?.();
        };
        await this.voiceEl.play();
        return;
      }
    } catch {
      // Fall through to native Web Speech API
    }
    this.playWebSpeech(clean, rate, gender, onEnded);
  }

  public playNavigatorClip(navId: 'lyra' | 'kael', quoteIdx?: number, isGuest = false) {
    const nav = NAVIGATORS[navId];
    const q = nav.quotes[quoteIdx !== undefined ? quoteIdx % nav.quotes.length : Math.floor(Math.random() * nav.quotes.length)];
    this.playDirectUrl(q.audioUrl, 1.0, undefined, () => {
      this.playTtsOrFallback(q.en, nav.voiceId, 0.96, nav.gender, isGuest);
    });
    return q;
  }

  // 💾 Listening 專用：優先播 M 欄 R2 MP3 ➔ 只有真正無檔/404 失敗才退回 Web Speech（絕不因自動播放攔截或切歌誤播機械音！）
  public async playListeningTrack(
    audioUrl: string | undefined,
    dialogue: DialogueLine[],
    rate = 1.0,
    _isGuest = false,
    onEnded?: () => void,
    onSourceChange?: (src: 'r2' | 'tts' | 'tap') => void
  ) {
    if (this.isSilentMode) {
      onEnded?.();
      return;
    }
    const cleanUrl = String(audioUrl || '').trim();
    if (cleanUrl && cleanUrl.startsWith('http') && !cleanUrl.includes('drive.google.com')) {
      onSourceChange?.('r2');
      const status = await this.playDirectUrlDetailed(cleanUrl, rate, onEnded);
      if (status === 'autoplay_blocked') {
        onSourceChange?.('tap');
        return;
      }
      if (status !== 'failed') return;
    }
    onSourceChange?.('tts');
    const fullScript = dialogue
      .map((l) => String(l.text_en || '').replace(/[\[\]]/g, '').trim())
      .filter(Boolean)
      .join('. ');
    if (fullScript) {
      this.playWebSpeech(fullScript, rate, 'Female', onEnded);
    } else {
      onEnded?.();
    }
  }
}

export const audioEngine = new AudioEngine();
