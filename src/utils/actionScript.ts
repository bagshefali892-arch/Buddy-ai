import {
  DribbleMove,
  DribblePhase,
  PitchPoint,
  ScriptAudioCue,
  ScriptCameraAngle,
} from '../data/dribblingMoves';

export const PITCH_WIDTH = 560;
export const PITCH_HEIGHT = 340;
export const SAVED_SCRIPTS_STORAGE_KEY = 'pitch-and-archive-saved-scripts-v1';

export interface ScriptParseDiagnostic {
  line: number;
  message: string;
}

export interface ScriptParseResult {
  move: DribbleMove | null;
  errors: ScriptParseDiagnostic[];
}

function clampCoord(val: number, max: number): number {
  if (!Number.isFinite(val)) return Math.round(max / 2);
  return Math.max(16, Math.min(max - 16, Math.round(val)));
}

function escapeQuoted(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/"/g, "'").trim();
}

function unquote(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function defaultDurationForPhase(phase: DribblePhase): number {
  if (typeof phase.durationSec === 'number' && Number.isFinite(phase.durationSec)) {
    return Math.max(0.5, Math.min(6.0, Number(phase.durationSec.toFixed(2))));
  }
  return 1.75;
}

function defaultCameraForPhase(phase: DribblePhase, idx: number): ScriptCameraAngle {
  if (phase.camera === 'broadcast' || phase.camera === 'overhead' || phase.camera === 'ground') {
    return phase.camera;
  }
  if (idx === 1) return 'ground';
  if (idx === 2) return 'overhead';
  return 'broadcast';
}

function defaultAudioForPhase(phase: DribblePhase, idx: number): ScriptAudioCue {
  if (phase.audioCue) return phase.audioCue;
  if (idx === 0) return 'strike-soft';
  if (idx === 3) return 'strike-firm';
  return 'strike-snap';
}

function formatAudioToken(cue: ScriptAudioCue): string {
  switch (cue) {
    case 'whistle-start':
      return 'whistle-start';
    case 'whistle-end':
      return 'whistle-end';
    case 'whistle-pip':
      return 'whistle-pip';
    case 'strike-soft':
      return 'strike-soft';
    case 'strike-snap':
      return 'strike-snap';
    case 'strike-firm':
      return 'strike-firm';
    default:
      return 'none';
  }
}

export function audioLabel(cue: ScriptAudioCue): string {
  switch (cue) {
    case 'whistle-start':
      return 'Whistle (Start)';
    case 'whistle-end':
      return 'Whistle (Full Time)';
    case 'whistle-pip':
      return 'Whistle (Short Pip)';
    case 'strike-soft':
      return 'Boot Touch (Soft)';
    case 'strike-snap':
      return 'Boot Snap (Quick)';
    case 'strike-firm':
      return 'Boot Drive (Firm)';
    default:
      return 'Silent';
  }
}

export function computeTimings(phases: DribblePhase[]): DribblePhase[] {
  let cursor = 0;
  return phases.map((phase, idx) => {
    const dur = defaultDurationForPhase(phase);
    const start = cursor;
    const end = cursor + dur;
    cursor = end;
    return {
      ...phase,
      index: idx + 1,
      durationSec: dur,
      timing: `${start.toFixed(2)} – ${end.toFixed(2)}s`,
    };
  });
}

export function serializeMoveToScript(move: DribbleMove): string {
  const lines: string[] = [];
  lines.push(`MOVE "${escapeQuoted(move.name)}"`);
  lines.push(`SIGNATURE "${escapeQuoted(move.signatureOf)}"`);
  lines.push(`LEVEL ${move.difficulty}`);
  lines.push(`SCENE "${escapeQuoted(move.primarySpace)}"`);
  lines.push(`SPEED ${(move.defaultSpeed ?? 1.0).toFixed(2)}`);
  lines.push(`MISTAKE "${escapeQuoted(move.commonMistake)}"`);
  lines.push(`DRILL "${escapeQuoted(move.drillRecommendation)}"`);
  lines.push('');

  move.phases.forEach((phase, idx) => {
    const dur = defaultDurationForPhase(phase);
    const cam = defaultCameraForPhase(phase, idx);
    const audio = defaultAudioForPhase(phase, idx);
    const pEnd = phase.playerPath[1] ?? phase.player;
    const bEnd = phase.ballPath[1] ?? phase.ball;
    const dEnd = phase.defenderPath[1] ?? phase.defender;

    lines.push(
      `BEAT "${escapeQuoted(phase.title)}" DURATION ${dur.toFixed(2)}s FOOT ${phase.footLabel} CAMERA ${cam}`,
    );
    lines.push(
      `  PLAYER (${Math.round(phase.player.x)}, ${Math.round(phase.player.y)}) -> (${Math.round(pEnd.x)}, ${Math.round(pEnd.y)})`,
    );
    lines.push(
      `  BALL   (${Math.round(phase.ball.x)}, ${Math.round(phase.ball.y)}) -> (${Math.round(bEnd.x)}, ${Math.round(bEnd.y)})`,
    );
    lines.push(
      `  DEF    (${Math.round(phase.defender.x)}, ${Math.round(phase.defender.y)}) -> (${Math.round(dEnd.x)}, ${Math.round(dEnd.y)})`,
    );
    lines.push(`  SURFACE "${escapeQuoted(phase.footSurface)}"`);
    lines.push(`  LEAN "${escapeQuoted(phase.bodyLean)}"`);
    lines.push(`  TRIGGER "${escapeQuoted(phase.defenderTrigger)}"`);
    lines.push(`  AUDIO ${formatAudioToken(audio)}`);
    lines.push(`  CUE "${escapeQuoted(phase.cue)}"`);
    lines.push('');
  });

  return lines.join('\n').trimEnd();
}

const VALID_CAMERAS = new Set<ScriptCameraAngle>(['broadcast', 'overhead', 'ground']);
const VALID_AUDIOS = new Set<ScriptAudioCue>([
  'whistle-start',
  'whistle-end',
  'whistle-pip',
  'strike-soft',
  'strike-snap',
  'strike-firm',
  'none',
]);
const VALID_LEVELS = new Set<DribbleMove['difficulty']>([
  'Foundational',
  'Intermediate',
  'Advanced',
]);

function parsePair(raw: string): { from: PitchPoint; to: PitchPoint } | null {
  const match = raw.match(
    /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)\s*(?:->|→)\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/,
  );
  if (!match) return null;
  return {
    from: { x: clampCoord(Number(match[1]), PITCH_WIDTH), y: clampCoord(Number(match[2]), PITCH_HEIGHT) },
    to: { x: clampCoord(Number(match[3]), PITCH_WIDTH), y: clampCoord(Number(match[4]), PITCH_HEIGHT) },
  };
}

export function parseActionScript(source: string, baseId?: string): ScriptParseResult {
  const errors: ScriptParseDiagnostic[] = [];
  const rawLines = source.split(/\r?\n/);

  let name = 'Custom Action Script';
  let signatureOf = 'Custom Choreography';
  let difficulty: DribbleMove['difficulty'] = 'Intermediate';
  let primarySpace = 'Open 1v1 training zone';
  let summary = '';
  let commonMistake = 'Rushing the touch before reading the defender’s hip commit.';
  let drillRecommendation = 'Run at 60% tempo for 5 clean reps, then accelerate to match speed.';
  let defaultSpeed = 1.0;

  interface DraftBeat {
    title: string;
    durationSec: number;
    footLabel: 'L' | 'R';
    camera: ScriptCameraAngle;
    audioCue: ScriptAudioCue;
    player?: { from: PitchPoint; to: PitchPoint };
    ball?: { from: PitchPoint; to: PitchPoint };
    defender?: { from: PitchPoint; to: PitchPoint };
    footSurface: string;
    bodyLean: string;
    defenderTrigger: string;
    cue: string;
  }

  const beats: DraftBeat[] = [];
  let current: DraftBeat | null = null;

  rawLines.forEach((origLine, idx) => {
    const lineNum = idx + 1;
    const trimmed = origLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) return;

    const beatMatch = trimmed.match(/^BEAT\s+("[^"]*"|'[^']*'|\S+)(.*)$/i);
    if (beatMatch) {
      const title = unquote(beatMatch[1]) || `Beat ${beats.length + 1}`;
      const rest = beatMatch[2] ?? '';

      const durMatch = rest.match(/DURATION\s+(\d+(?:\.\d+)?)s?/i);
      const footMatch = rest.match(/FOOT\s+([LR])/i);
      const camMatch = rest.match(/CAMERA\s+(broadcast|overhead|ground)/i);

      const durationSec = durMatch
        ? Math.max(0.5, Math.min(6.0, Number(durMatch[1])))
        : 1.75;
      const footLabel: 'L' | 'R' = footMatch && footMatch[1].toUpperCase() === 'L' ? 'L' : 'R';
      const camRaw = camMatch ? (camMatch[1].toLowerCase() as ScriptCameraAngle) : 'broadcast';
      const camera = VALID_CAMERAS.has(camRaw) ? camRaw : 'broadcast';

      current = {
        title,
        durationSec,
        footLabel,
        camera,
        audioCue: beats.length === 0 ? 'strike-soft' : 'strike-snap',
        footSurface: footLabel === 'L' ? 'Inside Left Foot' : 'Inside Right Foot',
        bodyLean: 'Balanced athletic stance',
        defenderTrigger: 'Defender squares hips',
        cue: 'Keep close control and accelerate out of the beat.',
      };
      beats.push(current);
      return;
    }

    const headerMatch = trimmed.match(/^([A-Z]+)\s+(.+)$/i);
    if (!headerMatch) {
      errors.push({ line: lineNum, message: `Unrecognized instruction: "${trimmed}"` });
      return;
    }

    const keyword = headerMatch[1].toUpperCase();
    const value = headerMatch[2].trim();

    if (!current) {
      switch (keyword) {
        case 'MOVE':
          name = unquote(value) || name;
          return;
        case 'SIGNATURE':
          signatureOf = unquote(value) || signatureOf;
          return;
        case 'LEVEL': {
          const cap = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
          if (VALID_LEVELS.has(cap as DribbleMove['difficulty'])) {
            difficulty = cap as DribbleMove['difficulty'];
          } else {
            errors.push({
              line: lineNum,
              message: `LEVEL must be Foundational, Intermediate, or Advanced.`,
            });
          }
          return;
        }
        case 'SCENE':
          primarySpace = unquote(value) || primarySpace;
          return;
        case 'SUMMARY':
          summary = unquote(value);
          return;
        case 'SPEED': {
          const num = Number(value);
          if (Number.isFinite(num)) {
            defaultSpeed = Math.max(0.5, Math.min(2.0, num));
          } else {
            errors.push({ line: lineNum, message: `SPEED must be a number between 0.5 and 2.0.` });
          }
          return;
        }
        case 'MISTAKE':
          commonMistake = unquote(value) || commonMistake;
          return;
        case 'DRILL':
          drillRecommendation = unquote(value) || drillRecommendation;
          return;
        default:
          errors.push({
            line: lineNum,
            message: `Start a BEAT block before using "${keyword}".`,
          });
          return;
      }
    }

    switch (keyword) {
      case 'PLAYER': {
        const pair = parsePair(value);
        if (!pair) {
          errors.push({
            line: lineNum,
            message: `Expected coordinates like PLAYER (130, 175) -> (215, 175).`,
          });
          return;
        }
        current.player = pair;
        return;
      }
      case 'BALL': {
        const pair = parsePair(value);
        if (!pair) {
          errors.push({
            line: lineNum,
            message: `Expected coordinates like BALL (158, 186) -> (242, 186).`,
          });
          return;
        }
        current.ball = pair;
        return;
      }
      case 'DEF':
      case 'DEFENDER': {
        const pair = parsePair(value);
        if (!pair) {
          errors.push({
            line: lineNum,
            message: `Expected coordinates like DEF (325, 170) -> (300, 172).`,
          });
          return;
        }
        current.defender = pair;
        return;
      }
      case 'SURFACE':
        current.footSurface = unquote(value) || current.footSurface;
        return;
      case 'LEAN':
        current.bodyLean = unquote(value) || current.bodyLean;
        return;
      case 'TRIGGER':
        current.defenderTrigger = unquote(value) || current.defenderTrigger;
        return;
      case 'CUE':
        current.cue = unquote(value) || current.cue;
        return;
      case 'AUDIO': {
        const token = value.toLowerCase().replace(/\s+/g, '-') as ScriptAudioCue;
        if (VALID_AUDIOS.has(token)) {
          current.audioCue = token;
        } else {
          errors.push({
            line: lineNum,
            message: `AUDIO must be whistle-start, whistle-end, whistle-pip, strike-soft, strike-snap, strike-firm, or none.`,
          });
        }
        return;
      }
      case 'DURATION': {
        const m = value.match(/^(\d+(?:\.\d+)?)s?$/i);
        if (m) {
          current.durationSec = Math.max(0.5, Math.min(6.0, Number(m[1])));
        } else {
          errors.push({ line: lineNum, message: `DURATION must look like 1.5s.` });
        }
        return;
      }
      case 'CAMERA': {
        const cam = value.toLowerCase() as ScriptCameraAngle;
        if (VALID_CAMERAS.has(cam)) {
          current.camera = cam;
        } else {
          errors.push({ line: lineNum, message: `CAMERA must be broadcast, overhead, or ground.` });
        }
        return;
      }
      case 'FOOT': {
        const f = value.toUpperCase();
        if (f === 'L' || f === 'R') {
          current.footLabel = f;
        } else {
          errors.push({ line: lineNum, message: `FOOT must be L or R.` });
        }
        return;
      }
      default:
        errors.push({ line: lineNum, message: `Unknown beat instruction "${keyword}".` });
    }
  });

  if (beats.length === 0) {
    errors.push({
      line: 1,
      message: 'Add at least one BEAT block (e.g., BEAT "Approach" DURATION 1.5s FOOT R).',
    });
    return { move: null, errors };
  }

  if (errors.length > 0) {
    return { move: null, errors };
  }

  const rawPhases: DribblePhase[] = beats.map((b, idx) => {
    const prevPlayer = idx > 0 ? beats[idx - 1].player?.to : undefined;
    const prevBall = idx > 0 ? beats[idx - 1].ball?.to : undefined;
    const prevDef = idx > 0 ? beats[idx - 1].defender?.to : undefined;

    const pFrom = b.player?.from ?? prevPlayer ?? { x: 140 + idx * 70, y: 170 };
    const pTo = b.player?.to ?? { x: clampCoord(pFrom.x + 70, PITCH_WIDTH), y: pFrom.y };
    const bFrom = b.ball?.from ?? prevBall ?? { x: clampCoord(pFrom.x + 28, PITCH_WIDTH), y: pFrom.y };
    const bTo = b.ball?.to ?? { x: clampCoord(pTo.x + 28, PITCH_WIDTH), y: pTo.y };
    const dFrom = b.defender?.from ?? prevDef ?? { x: 330, y: 170 };
    const dTo = b.defender?.to ?? dFrom;

    return {
      index: idx + 1,
      title: b.title,
      timing: '',
      footSurface: b.footSurface,
      bodyLean: b.bodyLean,
      defenderTrigger: b.defenderTrigger,
      cue: b.cue,
      player: pFrom,
      ball: bFrom,
      defender: dFrom,
      playerPath: [pFrom, pTo],
      ballPath: [bFrom, bTo],
      defenderPath: [dFrom, dTo],
      contactMarker: {
        x: Math.round((bFrom.x + bTo.x) / 2),
        y: Math.round((bFrom.y + bTo.y) / 2),
      },
      footLabel: b.footLabel,
      durationSec: b.durationSec,
      camera: b.camera,
      audioCue: b.audioCue,
    };
  });

  const timedPhases = computeTimings(rawPhases);
  const slug =
    baseId ||
    `custom-${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;

  return {
    move: {
      id: slug,
      name,
      signatureOf,
      difficulty,
      primarySpace,
      summary:
        summary ||
        `Executable ${timedPhases.length}-beat football action script inspired by ${signatureOf}.`,
      commonMistake,
      drillRecommendation,
      defaultSpeed,
      isCustom: true,
      phases: timedPhases,
    },
    errors: [],
  };
}

export function formatActionScreenplay(move: DribbleMove): string {
  const out: string[] = [];
  out.push(`TITLE: ${move.name.toUpperCase()}`);
  out.push(`CREDIT: Signature of ${move.signatureOf}`);
  out.push(`LEVEL: ${move.difficulty}`);
  out.push('');
  out.push(`EXT. TRAINING PITCH — ${move.primarySpace.toUpperCase()} — DAY`);
  out.push('');
  out.push(move.summary);
  out.push('');

  move.phases.forEach((p, idx) => {
    const cam = defaultCameraForPhase(p, idx).toUpperCase();
    const audio = defaultAudioForPhase(p, idx);
    const pEnd = p.playerPath[1] ?? p.player;
    const bEnd = p.ballPath[1] ?? p.ball;

    out.push(`BEAT 0${idx + 1} — ${p.title.toUpperCase()} [${p.timing}]`);
    out.push(`CAMERA: ${cam} ANGLE`);
    out.push(
      `ACTION: Attacker (${p.footLabel} foot, ${p.footSurface}) moves from (${Math.round(p.player.x)}, ${Math.round(p.player.y)}) to (${Math.round(pEnd.x)}, ${Math.round(pEnd.y)}) as the ball travels to (${Math.round(bEnd.x)}, ${Math.round(bEnd.y)}). Posture: ${p.bodyLean}.`,
    );
    out.push(`DEFENDER: ${p.defenderTrigger}.`);
    if (audio !== 'none') {
      out.push(`SFX: ${audioLabel(audio).toUpperCase()}.`);
    }
    out.push('');
    out.push(`    COACH (V.O.)`);
    out.push(`    ${p.cue}`);
    out.push('');
  });

  out.push(`COACHING NOTE: Avoid — ${move.commonMistake}`);
  out.push(`TRAINING DRILL: ${move.drillRecommendation}`);
  out.push('');
  out.push('CUT TO BLACK.');
  return out.join('\n');
}

export function loadSavedScripts(): DribbleMove[] {
  try {
    const raw = localStorage.getItem(SAVED_SCRIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is DribbleMove =>
        Boolean(m) &&
        typeof m.id === 'string' &&
        typeof m.name === 'string' &&
        Array.isArray(m.phases) &&
        m.phases.length > 0,
    );
  } catch {
    return [];
  }
}

export function saveScriptsToStorage(scripts: DribbleMove[]): void {
  try {
    localStorage.setItem(SAVED_SCRIPTS_STORAGE_KEY, JSON.stringify(scripts.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function triggerTextDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
