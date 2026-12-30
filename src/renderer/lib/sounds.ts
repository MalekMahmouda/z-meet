let context: AudioContext | null = null;

/** Short, quiet tones for join and leave. No audio files, no external assets. */
export function playJoinSound(): void {
  void tone([523.25, 659.25], 0.09, 0.05);
}

export function playLeaveSound(): void {
  void tone([440, 329.63], 0.11, 0.045);
}

async function tone(frequencies: number[], duration: number, gain: number): Promise<void> {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') await context.resume();
    let start = context.currentTime;
    for (const frequency of frequencies) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(gain, start + 0.01);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
      start += duration;
    }
  } catch (error) {
    console.error('[sounds] playback failed:', error);
  }
}
