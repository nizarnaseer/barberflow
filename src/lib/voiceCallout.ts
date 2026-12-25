export const TV_VOICE_STORAGE_KEY = "barbers_tv_voice_uri";

const ROBOTIC_VOICE_PATTERNS =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|espeak|eloquence|reed|sandy|shelley|eddy|flo|grandma|grandpa|rocko/i;

export function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  const isEn = lang.startsWith("en");
  const isMs = lang.startsWith("ms");

  if ((!isEn && !isMs) || ROBOTIC_VOICE_PATTERNS.test(name)) {
    return -1000;
  }

  let score = isEn ? 20 : 10;

  if (isEn && (name.includes("online (natural)") || name.includes("neural"))) {
    score += 120;
    if (/aria|jenny|sonia|libby|ava|andrew|brian|emma/.test(name)) {
      score += 10;
    }
  } else if (name.includes("google uk english female")) {
    score += 110;
  } else if (name.includes("google us english")) {
    score += 105;
  } else if (name.includes("google uk english male")) {
    score += 100;
  } else if (
    isEn &&
    (name.includes("premium") ||
      name.includes("enhanced") ||
      name.includes("siri"))
  ) {
    score += 95;
  } else if (
    /samantha|serena|daniel|karen|moira|tessa|allison|alex|victoria|martha|arthur/.test(
      name
    )
  ) {
    score += 80;
  }

  if (isEn && !v.localService) {
    score += 45;
  }

  if (name.includes("compact")) {
    score -= 30;
  }

  return score;
}

export function getCuratedVoices(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice[] {
  const seen = new Set<string>();
  return voices
    .filter((v) => {
      if (scoreVoice(v) < 0 || seen.has(v.voiceURI)) return false;
      seen.add(v.voiceURI);
      return true;
    })
    .sort((a, b) => scoreVoice(b) - scoreVoice(a))
    .slice(0, 12);
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  preferred: string
): SpeechSynthesisVoice | null {
  const trimmed = preferred.trim();
  if (trimmed) {
    const exactUri = voices.find((v) => v.voiceURI === trimmed);
    if (exactUri) return exactUri;
    const lower = trimmed.toLowerCase();
    const byName = voices.find((v) => v.name.toLowerCase() === lower);
    if (byName) return byName;
  }
  const curated = getCuratedVoices(voices);
  const englishFirst = curated.find((v) =>
    v.lang.toLowerCase().startsWith("en")
  );
  return englishFirst ?? curated[0] ?? null;
}

export function formatVoiceLabel(v: SpeechSynthesisVoice): string {
  return v.name
    .replace(/Microsoft |Google |Online \(Natural\) - /g, "")
    .trim();
}

const DIGIT_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
];

export function formatSpokenTicket(ticketCode: string): string {
  const trimmed = ticketCode.trim().toUpperCase();
  const match = trimmed.match(/^([A-Z]+)(\d+)$/);
  if (!match) {
    return trimmed
      .split("")
      .map((ch) => (/\d/.test(ch) ? DIGIT_WORDS[Number(ch)] : ch))
      .join(" ");
  }
  const [, letters, digits] = match;
  const spokenLetters = letters.split("").join(" ");
  const spokenDigits = digits
    .split("")
    .map((d) => DIGIT_WORDS[Number(d)] ?? d)
    .join(" ");
  return `${spokenLetters}, ${spokenDigits}`;
}

export function buildCalloutPhrase(
  ticketCode: string,
  customerName: string,
  barberName?: string
): string {
  const spokenTicket = formatSpokenTicket(ticketCode);
  const hasBarber =
    barberName &&
    barberName !== "Any Barber" &&
    barberName !== "Unassigned";
  return hasBarber
    ? `${spokenTicket}, ${customerName}. Please proceed to ${barberName}'s chair.`
    : `${spokenTicket}, ${customerName}. Please proceed to the barber chair.`;
}

export function playDingDongBell(ctx: AudioContext): number {
  const now = ctx.currentTime;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-16, now);
  compressor.knee.setValueAtTime(12, now);
  compressor.ratio.setValueAtTime(4, now);
  compressor.attack.setValueAtTime(0.005, now);
  compressor.release.setValueAtTime(0.18, now);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.9, now);
  compressor.connect(master);
  master.connect(ctx.destination);

  const strikeBell = (
    baseFreq: number,
    startOffset: number,
    decaySec: number
  ) => {
    const partials: { ratio: number; gain: number }[] = [
      { ratio: 1, gain: 0.3 },
      { ratio: 2, gain: 0.1 },
      { ratio: 3, gain: 0.035 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(p.gain, now + startOffset + 0.008);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + startOffset + decaySec
      );
      osc.connect(gain);
      gain.connect(compressor);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + decaySec + 0.05);
    }
  };

  // Warm concierge / airport two-tone "Ding-Dong" (E5 -> C5)
  strikeBell(659.25, 0.01, 0.95);
  strikeBell(523.25, 0.38, 1.25);

  return 1000;
}
