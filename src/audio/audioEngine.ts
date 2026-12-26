/**
 * 🔊 N.O.A.H. 2.0 零 CORS 語音與音效引擎
 * - 嚴格不設 crossOrigin、不使用 createMediaElementSource，確保 Cloudflare R2 MP3 100% 順播
 * - 聆聽題優先直連 M 欄 audioUrl (R2 MP3)，無音檔時優雅退回 GAS ElevenLabs Base64 或 Web Speech API
 */

import { API_URL, MEDIA_ASSETS, NAVIGATORS } from '../config/assets';
import type { DialogueLine } from '../types/game';

class AudioEngine {
  private bgmEl: HTMLAudioElement | null = null;
  private voiceEl: HTMLAudioElement | null = null;
  private isBgmEnabled = false;
  private currentBgmIndex = 0;
  private isSilentMode = false;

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
    if (this.voiceEl) {
      this.voiceEl.onended = null;
      this.voiceEl.onerror = null;
      this.voiceEl.pause();
      this.voiceEl.currentTime = 0;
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
    const synth = window.speechSynthesis;
    synth.cancel();
    if (synth.paused) synth.resume();
    this.duckBgm();
    const utter = new SpeechSynthesisUtterance(text.replace(/[\[\]]/g, ''));
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.pitch = gender === 'Male' ? 0.86 : 1.08;
    utter.onend = () => {
      this.unduckBgm();
      onEnded?.();
    };
    utter.onerror = () => {
      this.unduckBgm();
      onEnded?.();
    };
    // Chrome/Windows 已知特性：cancel() 後同幀立即 speak() 有機會被吞音，延遲 35ms 最穩陣！
    setTimeout(() => {
      try {
        synth.speak(utter);
      } catch {
        this.unduckBgm();
        onEnded?.();
      }
    }, 35);
  }

  public async playDirectUrl(
    url: string,
    rate = 1.0,
    onEnded?: () => void,
    onFallback?: () => void
  ): Promise<boolean> {
    if (this.isSilentMode) {
      onEnded?.();
      return false;
    }
    this.ensureElements();
    if (!this.voiceEl || !url) {
      onFallback?.();
      return false;
    }
    this.stopVoice();
    this.duckBgm();
    return new Promise((resolve) => {
      const player = this.voiceEl!;
      let settled = false;
      const failOnce = () => {
        if (settled) return;
        settled = true;
        player.onerror = null;
        player.onended = null;
        this.unduckBgm();
        onFallback?.();
        resolve(false);
      };
      player.removeAttribute('crossorigin');
      player.src = url;
      player.playbackRate = rate;
      player.onended = () => {
        if (settled) return;
        settled = true;
        this.unduckBgm();
        onEnded?.();
        resolve(true);
      };
      player.onerror = failOnce;
      player.play().catch(failOnce);
    });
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

  // 💾 Listening 專用：優先播 M 欄 R2 MP3 ➔ 失敗才退回逐句 TTS / Web Speech
  public async playListeningTrack(
    audioUrl: string | undefined,
    dialogue: DialogueLine[],
    rate = 1.0,
    isGuest = false,
    onEnded?: () => void
  ) {
    if (this.isSilentMode) {
      onEnded?.();
      return;
    }
    const cleanUrl = String(audioUrl || '').trim();
    if (cleanUrl && cleanUrl.startsWith('http') && !cleanUrl.includes('drive.google.com')) {
      const ok = await this.playDirectUrl(cleanUrl, rate, onEnded);
      if (ok) return;
    }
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
