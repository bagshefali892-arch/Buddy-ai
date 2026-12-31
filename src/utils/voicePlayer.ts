// Client helper for playing and caching Gemini TTS voice narration clips.

class VoiceNarrationPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private cache = new Map<string, string>();
  private currentKey: string | null = null;

  public stop(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl = null;
    }
    this.currentKey = null;
  }

  public getCurrentKey(): string | null {
    return this.currentKey;
  }

  public async speak(
    text: string,
    languageCode: string,
    cacheKey?: string,
    onEnded?: () => void,
  ): Promise<void> {
    this.stop();

    const fullKey = cacheKey ? `${languageCode}:${cacheKey}` : `${languageCode}:${text.slice(0, 64)}`;
    let dataUrl = this.cache.get(fullKey);

    if (!dataUrl) {
      const res = await fetch('/api/football/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, languageCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate voice narration.');
      }
      if (!data.audioBase64) {
        throw new Error('No audio returned from voice service.');
      }
      const mime = data.mimeType || 'audio/wav';
      dataUrl = `data:${mime};base64,${data.audioBase64}`;
      this.cache.set(fullKey, dataUrl);
    }

    const audio = new Audio(dataUrl);
    this.audioEl = audio;
    this.currentKey = fullKey;

    audio.addEventListener('ended', () => {
      if (this.audioEl === audio) {
        this.audioEl = null;
        this.currentKey = null;
      }
      onEnded?.();
    });

    audio.addEventListener('error', () => {
      if (this.audioEl === audio) {
        this.audioEl = null;
        this.currentKey = null;
      }
      onEnded?.();
    });

    await audio.play();
  }
}

export const voicePlayer = new VoiceNarrationPlayer();
