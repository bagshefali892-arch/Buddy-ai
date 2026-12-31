import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Loader2,
  ArrowUpRight,
  Volume2,
  VolumeX,
  Subtitles,
  Square,
  Globe,
  Headphones,
} from 'lucide-react';
import { DRIBBLING_MOVES, DribbleMove, PitchPoint } from '../data/dribblingMoves';
import { SUPPORTED_LANGUAGES, getLanguage } from '../data/languages';
import { pitchAudio } from '../utils/pitchAudio';
import { voicePlayer } from '../utils/voicePlayer';
import { CameraPreset, DribblingPitch3D } from './DribblingPitch3D';

const SOUND_STORAGE_KEY = 'pitch-and-archive-sound-enabled';

function strikeIntensityForPhase(idx: number): 'soft' | 'snap' | 'firm' {
  if (idx === 0) return 'soft';
  if (idx === 3) return 'firm';
  return 'snap';
}

interface GeneratedDrillPlan {
  title: string;
  focusSummary: string;
  blocks: Array<{
    name: string;
    minutes: number;
    setup: string;
    reps: string;
    cue: string;
  }>;
  commonTrap: string;
}

interface TranslatedPhaseText {
  phaseTitle: string;
  cue: string;
  footSurface: string;
  bodyLean: string;
  defenderTrigger: string;
  commonMistake: string;
}

interface DribblingLabProps {
  onAskCoach: (prompt: string) => void;
  languageCode: string;
  onLanguageChange: (code: string) => void;
}

function toPathD(points: PitchPoint[]): string {
  if (points.length === 0) return '';
  return points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
}

function lerpPoint(a: PitchPoint, b: PitchPoint, t: number): PitchPoint {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

export function DribblingLab({
  onAskCoach,
  languageCode,
  onLanguageChange,
}: DribblingLabProps) {
  const [selectedId, setSelectedId] = useState<string>(DRIBBLING_MOVES[0].id);
  const [phaseIdx, setPhaseIdx] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [showDefender, setShowDefender] = useState<boolean>(true);
  const [showTrails, setShowTrails] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('broadcast');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SOUND_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [subtitlesOn, setSubtitlesOn] = useState<boolean>(true);
  const [autoNarrate, setAutoNarrate] = useState<boolean>(false);
  const [translationMap, setTranslationMap] = useState<Record<string, TranslatedPhaseText>>({});
  const [translating, setTranslating] = useState<boolean>(false);
  const [translateError, setTranslateError] = useState<string>('');
  const [voiceLoading, setVoiceLoading] = useState<boolean>(false);
  const [voiceSpeaking, setVoiceSpeaking] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string>('');
  const [strikePulse, setStrikePulse] = useState<number>(0);
  const phaseIdxRef = useRef<number>(phaseIdx);
  const activeLang = getLanguage(languageCode);

  useEffect(() => {
    phaseIdxRef.current = phaseIdx;
  }, [phaseIdx]);

  useEffect(() => {
    pitchAudio.setEnabled(soundEnabled);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled));
    } catch {
      // Ignore storage quota errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      voicePlayer.stop();
    };
  }, []);

  const [drillLevel, setDrillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [drillMinutes, setDrillMinutes] = useState<number>(20);
  const [drillEquipment, setDrillEquipment] = useState<string>('Ball and 4 cones');
  const [drillLoading, setDrillLoading] = useState<boolean>(false);
  const [drillError, setDrillError] = useState<string>('');
  const [drillPlan, setDrillPlan] = useState<GeneratedDrillPlan | null>(null);

  const move: DribbleMove = useMemo(
    () => DRIBBLING_MOVES.find((m) => m.id === selectedId) ?? DRIBBLING_MOVES[0],
    [selectedId],
  );

  const activePhase = move.phases[phaseIdx];
  const translationKey = `${languageCode}:${move.id}:${activePhase.index}`;
  const localized: TranslatedPhaseText =
    languageCode === 'en'
      ? {
          phaseTitle: activePhase.title,
          cue: activePhase.cue,
          footSurface: activePhase.footSurface,
          bodyLean: activePhase.bodyLean,
          defenderTrigger: activePhase.defenderTrigger,
          commonMistake: move.commonMistake,
        }
      : translationMap[translationKey] ?? {
          phaseTitle: activePhase.title,
          cue: activePhase.cue,
          footSurface: activePhase.footSurface,
          bodyLean: activePhase.bodyLean,
          defenderTrigger: activePhase.defenderTrigger,
          commonMistake: move.commonMistake,
        };

  useEffect(() => {
    if (languageCode === 'en' || translationMap[translationKey]) {
      setTranslateError('');
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);
    setTranslateError('');

    fetch('/api/football/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        languageCode,
        cacheKey: `${move.id}-p${activePhase.index}`,
        items: {
          phaseTitle: activePhase.title,
          cue: activePhase.cue,
          footSurface: activePhase.footSurface,
          bodyLean: activePhase.bodyLean,
          defenderTrigger: activePhase.defenderTrigger,
          commonMistake: move.commonMistake,
        },
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not translate phase.');
        return data.translated as TranslatedPhaseText;
      })
      .then((translated) => {
        if (!cancelled) {
          setTranslationMap((prev) => ({ ...prev, [translationKey]: translated }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setTranslateError(err instanceof Error ? err.message : 'Translation unavailable.');
        }
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    languageCode,
    translationKey,
    translationMap,
    move.id,
    move.commonMistake,
    activePhase.index,
    activePhase.title,
    activePhase.cue,
    activePhase.footSurface,
    activePhase.bodyLean,
    activePhase.defenderTrigger,
  ]);

  const speakCurrentPhase = async () => {
    if (voiceSpeaking) {
      voicePlayer.stop();
      setVoiceSpeaking(false);
      return;
    }

    setVoiceLoading(true);
    setVoiceError('');
    try {
      const narration = `${localized.phaseTitle}. ${localized.cue}`;
      await voicePlayer.speak(
        narration,
        languageCode,
        `${move.id}-p${activePhase.index}`,
        () => setVoiceSpeaking(false),
      );
      setVoiceSpeaking(true);
    } catch (err) {
      setVoiceSpeaking(false);
      setVoiceError(err instanceof Error ? err.message : 'Voice playback unavailable.');
    } finally {
      setVoiceLoading(false);
    }
  };

  useEffect(() => {
    setPhaseIdx(0);
    setProgress(0);
    setIsPlaying(false);
    setDrillPlan(null);
    setDrillError('');
    voicePlayer.stop();
    setVoiceSpeaking(false);
  }, [selectedId]);

  useEffect(() => {
    if (!autoNarrate || !isPlaying || translating) return;
    let cancelled = false;
    const narration = `${localized.phaseTitle}. ${localized.cue}`;
    setVoiceLoading(true);
    voicePlayer
      .speak(narration, languageCode, `${move.id}-p${activePhase.index}`, () => {
        if (!cancelled) setVoiceSpeaking(false);
      })
      .then(() => {
        if (!cancelled) setVoiceSpeaking(true);
      })
      .catch(() => {
        if (!cancelled) setVoiceSpeaking(false);
      })
      .finally(() => {
        if (!cancelled) setVoiceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [autoNarrate, isPlaying, phaseIdx, languageCode, move.id, translating, localized.phaseTitle, localized.cue, activePhase.index]);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();
    const phaseDurationMs = 1750 / speed;

    let progressAccum = 0;

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      progressAccum += dt / phaseDurationMs;

      if (progressAccum >= 1) {
        progressAccum = 0;
        const curr = phaseIdxRef.current;
        if (curr < move.phases.length - 1) {
          const nextIdx = curr + 1;
          phaseIdxRef.current = nextIdx;
          setPhaseIdx(nextIdx);
          setProgress(0);
          pitchAudio.playBallStrike(strikeIntensityForPhase(nextIdx));
          setStrikePulse((p) => p + 1);
        } else {
          setProgress(1);
          setIsPlaying(false);
          pitchAudio.playWhistle('end');
          return;
        }
      } else {
        setProgress(progressAccum);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, move.phases.length]);

  const animPlayer = useMemo(() => {
    const start = activePhase.player;
    const end = activePhase.playerPath[1] ?? start;
    return lerpPoint(start, end, isPlaying ? progress : progress * 0.6);
  }, [activePhase, isPlaying, progress]);

  const animBall = useMemo(() => {
    const start = activePhase.ball;
    const end = activePhase.ballPath[1] ?? start;
    return lerpPoint(start, end, isPlaying ? progress : progress * 0.6);
  }, [activePhase, isPlaying, progress]);

  const animDefender = useMemo(() => {
    const start = activePhase.defender;
    const end = activePhase.defenderPath[1] ?? start;
    return lerpPoint(start, end, isPlaying ? progress : progress * 0.6);
  }, [activePhase, isPlaying, progress]);

  const handleReset = () => {
    setIsPlaying(false);
    setPhaseIdx(0);
    setProgress(0);
    pitchAudio.playResetCue();
  };

  const handleStepBack = () => {
    setIsPlaying(false);
    setProgress(0);
    const next = Math.max(0, phaseIdx - 1);
    if (next !== phaseIdx) {
      phaseIdxRef.current = next;
      setPhaseIdx(next);
      pitchAudio.playBallStrike(strikeIntensityForPhase(next));
      setStrikePulse((p) => p + 1);
    }
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setProgress(0);
    const next = Math.min(move.phases.length - 1, phaseIdx + 1);
    if (next !== phaseIdx) {
      phaseIdxRef.current = next;
      setPhaseIdx(next);
      pitchAudio.playBallStrike(strikeIntensityForPhase(next));
      setStrikePulse((p) => p + 1);
    }
  };

  const handlePlayToggle = () => {
    if (!isPlaying) {
      if (phaseIdx === move.phases.length - 1 && progress >= 0.95) {
        setPhaseIdx(0);
        setProgress(0);
      }
      pitchAudio.playWhistle('start');
      pitchAudio.playBallStrike('soft');
      setStrikePulse((p) => p + 1);
    } else {
      pitchAudio.playWhistle('pip');
    }
    setIsPlaying((p) => !p);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    pitchAudio.setEnabled(next);
    if (next) {
      pitchAudio.playWhistle('pip');
    }
  };

  const handlePitchClick = () => {
    pitchAudio.playBallStrike(strikeIntensityForPhase(phaseIdx));
    setStrikePulse((p) => p + 1);
  };

  const handleGenerateDrill = async () => {
    setDrillLoading(true);
    setDrillError('');
    try {
      const response = await fetch('/api/football/drill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          move: move.name,
          level: drillLevel,
          durationMinutes: drillMinutes,
          equipment: drillEquipment,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not create drill session.');
      }
      setDrillPlan(data.plan);
    } catch (err) {
      setDrillError(
        err instanceof Error ? err.message : 'Unable to generate a custom drill session right now.',
      );
    } finally {
      setDrillLoading(false);
    }
  };

  return (
    <section id="dribbling-lab" className="py-20 border-t border-[#DED8CC]">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Heading */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-10">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#655F56] tracking-wide mb-2">
              Interactive Technique Study · 01–06
            </p>
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1C1A17] [text-wrap:balance]">
              Dribbling Lab
            </h2>
            <p className="mt-3 text-[15px] text-[#4A453E] leading-relaxed max-w-[64ch]">
              Step through six foundational and match-winning 1v1 techniques from a top-down tactical pitch view. Observe body lean, contact surface, and the exact moment the defender commits.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#DED8CC] bg-[#EFECE4] aspect-[16/9]">
              <img
                src="/src/assets/images/dribbling_training_pitch_1798697566575.jpg"
                alt="Close-control football dribbling drill around low cones on manicured pitch grass"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Technique Selector Tabs */}
        <div
          className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto mb-8"
          role="tablist"
          aria-label="Select dribbling move"
        >
          {DRIBBLING_MOVES.map((item) => {
            const active = item.id === move.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedId(item.id);
                  pitchAudio.playBallStrike('soft');
                }}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                  active
                    ? 'bg-white text-[#1C1A17] shadow-xs'
                    : 'text-[#655F56] hover:text-[#1C1A17]'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Two-Zone Sandbox Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Zone: Interactive Pitch Stage */}
          <div className="lg:col-span-7 bg-white border border-[#DED8CC] rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1A17]">
                  {move.name}
                </h3>
                <p className="text-xs text-[#655F56] mt-0.5">
                  {move.difficulty} <span aria-hidden="true">·</span> {move.signatureOf}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#4A453E]">
                <div
                  className="inline-flex items-center gap-0.5 p-0.5 bg-[#EFECE4] rounded-md"
                  role="group"
                  aria-label="Pitch view mode"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === '3d'
                        ? 'bg-white text-[#1C1A17] shadow-xs'
                        : 'text-[#655F56] hover:text-[#1C1A17]'
                    }`}
                  >
                    3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('2d')}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === '2d'
                        ? 'bg-white text-[#1C1A17] shadow-xs'
                        : 'text-[#655F56] hover:text-[#1C1A17]'
                    }`}
                  >
                    2D
                  </button>
                </div>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={showDefender}
                    onChange={(e) => setShowDefender(e.target.checked)}
                    className="accent-[#14532D] w-3.5 h-3.5"
                  />
                  Defender
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={showTrails}
                    onChange={(e) => setShowTrails(e.target.checked)}
                    className="accent-[#14532D] w-3.5 h-3.5"
                  />
                  Paths
                </label>
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-pressed={soundEnabled}
                  aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#DED8CC] text-[#1C1A17] hover:bg-[#EFECE4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#14532D]" />
                      <span>Sound on</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-[#655F56]" />
                      <span className="text-[#655F56]">Muted</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive 3D Stage or 2D Tactical Pitch */}
            {viewMode === '3d' ? (
              <div className="space-y-2.5">
                <DribblingPitch3D
                  move={move}
                  phase={activePhase}
                  phaseProgress={progress}
                  isPlaying={isPlaying}
                  showDefender={showDefender}
                  showTrails={showTrails}
                  strikePulse={strikePulse}
                  cameraPreset={cameraPreset}
                  onPitchStrike={handlePitchClick}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#655F56]">
                  <span>Camera angle</span>
                  <div className="inline-flex items-center gap-1 p-0.5 bg-[#EFECE4] rounded-md">
                    {(
                      [
                        { id: 'broadcast', label: 'Broadcast' },
                        { id: 'overhead', label: 'Overhead' },
                        { id: 'ground', label: 'Ground' },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCameraPreset(preset.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                          cameraPreset === preset.id
                            ? 'bg-white text-[#1C1A17] shadow-xs'
                            : 'text-[#655F56] hover:text-[#1C1A17]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
            <div className="rounded-lg overflow-hidden border border-[#1E4B31] bg-[#1E5637]">
              <svg
                viewBox="0 0 560 340"
                className="w-full h-auto block cursor-pointer"
                role="img"
                aria-label={`${move.name} tactical pitch diagram, phase ${activePhase.index}: ${activePhase.title}. Click to hear ball strike.`}
                onClick={handlePitchClick}
              >
                <defs>
                  <pattern id="mow-stripes" width="80" height="340" patternUnits="userSpaceOnUse">
                    <rect x="0" y="0" width="40" height="340" fill="#1F5B3A" />
                    <rect x="40" y="0" width="40" height="340" fill="#1C5335" />
                  </pattern>
                  <marker
                    id="arrow-ball"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M0,1 L7,4 L0,7 Z" fill="#F6E08D" />
                  </marker>
                  <marker
                    id="arrow-player"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M0,1 L7,4 L0,7 Z" fill="#FFFFFF" />
                  </marker>
                </defs>

                {/* Pitch Turf & Markings */}
                <rect x="0" y="0" width="560" height="340" fill="url(#mow-stripes)" />
                <rect
                  x="18"
                  y="18"
                  width="524"
                  height="304"
                  fill="none"
                  stroke="rgba(255,255,255,0.38)"
                  strokeWidth="1.5"
                />
                <line
                  x1="280"
                  y1="18"
                  x2="280"
                  y2="322"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.25"
                />
                <circle
                  cx="280"
                  cy="170"
                  r="48"
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.25"
                />
                <circle cx="280" cy="170" r="3" fill="rgba(255,255,255,0.45)" />
                {/* Right penalty box indicator (attacking direction) */}
                <rect
                  x="472"
                  y="86"
                  width="70"
                  height="168"
                  fill="none"
                  stroke="rgba(255,255,255,0.26)"
                  strokeWidth="1.25"
                />
                <text
                  x="528"
                  y="38"
                  textAnchor="end"
                  fill="rgba(255,255,255,0.68)"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Attack →
                </text>

                {/* Subtle directional trails */}
                {showTrails && (
                  <g>
                    <path
                      d={toPathD(activePhase.playerPath)}
                      fill="none"
                      stroke="rgba(255,255,255,0.75)"
                      strokeWidth="2"
                      strokeDasharray="5 5"
                      markerEnd="url(#arrow-player)"
                    />
                    <path
                      d={toPathD(activePhase.ballPath)}
                      fill="none"
                      stroke="#F6E08D"
                      strokeWidth="2.25"
                      markerEnd="url(#arrow-ball)"
                    />
                    {showDefender && (
                      <path
                        d={toPathD(activePhase.defenderPath)}
                        fill="none"
                        stroke="rgba(252,165,165,0.75)"
                        strokeWidth="1.75"
                        strokeDasharray="3 4"
                      />
                    )}
                  </g>
                )}

                {/* Contact Zone Ring */}
                <circle
                  cx={activePhase.contactMarker.x}
                  cy={activePhase.contactMarker.y}
                  r="14"
                  fill="rgba(246,224,141,0.16)"
                  stroke="rgba(246,224,141,0.7)"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                />

                {/* Defender Token */}
                {showDefender && (
                  <g transform={`translate(${animDefender.x}, ${animDefender.y})`}>
                    <circle r="16" fill="#7F1D1D" stroke="#FECACA" strokeWidth="2" />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      DEF
                    </text>
                  </g>
                )}

                {/* Attacking Player Token */}
                <g transform={`translate(${animPlayer.x}, ${animPlayer.y})`}>
                  <circle r="17" fill="#FFFFFF" stroke="#14532D" strokeWidth="2.5" />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#14532D"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {activePhase.footLabel}
                  </text>
                </g>

                {/* Ball Token */}
                <g transform={`translate(${animBall.x}, ${animBall.y})`}>
                  {strikePulse > 0 && (
                    <circle
                      key={strikePulse}
                      r="9"
                      fill="none"
                      stroke="#F6E08D"
                      strokeWidth="2"
                      className="opacity-0"
                    >
                      <animate
                        attributeName="r"
                        from="9"
                        to="28"
                        dur="0.45s"
                        fill="freeze"
                      />
                      <animate
                        attributeName="opacity"
                        from="0.85"
                        to="0"
                        dur="0.45s"
                        fill="freeze"
                      />
                    </circle>
                  )}
                  <circle r="8.5" fill="#F8F6F1" stroke="#1C1A17" strokeWidth="1.75" />
                  <polygon
                    points="0,-4 3.6,-1.2 2.2,3.1 -2.2,3.1 -3.6,-1.2"
                    fill="#1C1A17"
                  />
                </g>

                {/* Diagram Legend */}
                <g transform="translate(28, 304)" fontSize="10" fontFamily="DM Sans, sans-serif">
                  <circle cx="6" cy="0" r="5" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
                  <text x="16" y="3.5" fill="rgba(255,255,255,0.88)">
                    Attacker (contact foot)
                  </text>
                  <circle cx="148" cy="0" r="4.5" fill="#F6E08D" />
                  <text x="158" y="3.5" fill="rgba(255,255,255,0.88)">
                    Ball path
                  </text>
                  {showDefender && (
                    <>
                      <circle cx="222" cy="0" r="5" fill="#7F1D1D" stroke="#FECACA" strokeWidth="1.25" />
                      <text x="232" y="3.5" fill="rgba(255,255,255,0.88)">
                        Defender
                      </text>
                    </>
                  )}
                </g>
              </svg>
            </div>
            )}

            {/* Live Multilingual Subtitle & Voice Education Bar */}
            {subtitlesOn && (
              <div
                dir={activeLang.dir}
                className="mt-3 px-4 py-3 rounded-lg bg-[#14261C] text-[#F8F6F1] border border-[#1E4B31] flex items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#D5E3DA]">
                    <span>{activeLang.nativeName}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      0{activePhase.index}/04 · {localized.phaseTitle}
                    </span>
                    {translating && (
                      <span className="inline-flex items-center gap-1 text-[#F6E08D]">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Translating…
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm sm:text-[15px] leading-relaxed text-[#F8F6F1]">
                    {localized.cue}
                  </p>
                  {translateError && (
                    <p className="mt-1 text-xs text-[#FCA5A5]">{translateError}</p>
                  )}
                  {voiceError && (
                    <p className="mt-1 text-xs text-[#FCA5A5]">{voiceError}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void speakCurrentPhase()}
                  disabled={voiceLoading || translating}
                  dir="ltr"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F8F6F1] text-[#14261C] hover:bg-[#EFECE4] disabled:opacity-50 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {voiceLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : voiceSpeaking ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Headphones className="w-3.5 h-3.5" />
                  )}
                  {voiceLoading ? 'Loading' : voiceSpeaking ? 'Stop' : 'Listen'}
                </button>
              </div>
            )}

            {/* Language & Subtitle Preferences Row */}
            <div className="mt-3 pt-3 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A453E]">
              <div className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#14532D] shrink-0" aria-hidden="true" />
                <label htmlFor="lab-language-select" className="text-[#655F56] whitespace-nowrap">
                  Subtitles &amp; Voice:
                </label>
                <select
                  id="lab-language-select"
                  value={languageCode}
                  onChange={(e) => {
                    voicePlayer.stop();
                    setVoiceSpeaking(false);
                    setVoiceError('');
                    onLanguageChange(e.target.value);
                  }}
                  className="px-2.5 py-1 text-xs bg-[#F8F6F1] border border-[#DED8CC] rounded-md text-[#1C1A17] focus-visible:outline-2 focus-visible:outline-[#14532D] cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} · {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubtitlesOn((v) => !v)}
                  aria-pressed={subtitlesOn}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    subtitlesOn
                      ? 'border-[#14532D] bg-[#14532D]/[0.07] text-[#14532D] font-medium'
                      : 'border-[#DED8CC] text-[#655F56] hover:bg-[#EFECE4]'
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5" />
                  CC {subtitlesOn ? 'On' : 'Off'}
                </button>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={autoNarrate}
                    onChange={(e) => setAutoNarrate(e.target.checked)}
                    className="accent-[#14532D] w-3.5 h-3.5"
                  />
                  Auto-voice
                </label>
              </div>
            </div>

            {/* Playback & Speed Control Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayToggle}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pause' : 'Play sequence'}
                </button>
                <button
                  type="button"
                  onClick={handleStepBack}
                  disabled={phaseIdx === 0}
                  aria-label="Previous phase"
                  className="p-2 rounded-lg border border-[#DED8CC] text-[#1C1A17] hover:bg-[#EFECE4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleStepForward}
                  disabled={phaseIdx === move.phases.length - 1}
                  aria-label="Next phase"
                  className="p-2 rounded-lg border border-[#DED8CC] text-[#1C1A17] hover:bg-[#EFECE4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset sequence"
                  className="p-2 rounded-lg border border-[#DED8CC] text-[#1C1A17] hover:bg-[#EFECE4] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-[#4A453E]">
                <label htmlFor="speed-slider" className="whitespace-nowrap">
                  Speed: <span className="font-mono tabular-nums font-medium">{speed.toFixed(1)}×</span>
                </label>
                <input
                  id="speed-slider"
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.25}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-24 accent-[#14532D] cursor-pointer"
                />
              </div>
            </div>

            {/* 4-Phase Timeline Strip */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-[#EFECE4]">
              {move.phases.map((p, idx) => {
                const isActive = idx === phaseIdx;
                return (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setProgress(0);
                      setPhaseIdx(idx);
                      pitchAudio.playBallStrike(strikeIntensityForPhase(idx));
                      setStrikePulse((p) => p + 1);
                    }}
                    className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#14532D] bg-[#14532D]/[0.06] text-[#1C1A17]'
                        : 'border-transparent hover:bg-[#EFECE4]/70 text-[#655F56]'
                    }`}
                  >
                    <div className="font-mono text-[11px] tabular-nums">
                      0{p.index} · {p.timing}
                    </div>
                    <div className="text-xs font-medium mt-0.5 truncate">{p.title}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Zone: Phase Guide & AI Custom Drill Generator */}
          <div className="lg:col-span-5 space-y-6">
            <div className="pb-6 border-b border-[#DED8CC]" dir={activeLang.dir}>
              <p className="font-mono text-xs text-[#655F56] tabular-nums" dir="ltr">
                Phase 0{activePhase.index} of 04 · {activePhase.timing} · {activeLang.name}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#1C1A17] mt-1">
                {localized.phaseTitle}
              </h3>
              <p className="mt-3 text-[15px] text-[#292524] leading-relaxed">
                {localized.cue}
              </p>

              <dl className="mt-5 divide-y divide-[#DED8CC] border-y border-[#DED8CC] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#655F56] shrink-0" dir="ltr">Contact surface</dt>
                  <dd className="text-[#1C1A17] font-medium text-right">{localized.footSurface}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#655F56] shrink-0" dir="ltr">Body posture</dt>
                  <dd className="text-[#1C1A17] text-right">{localized.bodyLean}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#655F56] shrink-0" dir="ltr">Defender cue</dt>
                  <dd className="text-[#1C1A17] text-right">{localized.defenderTrigger}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#655F56] shrink-0" dir="ltr">Best zone</dt>
                  <dd className="text-[#1C1A17] text-right">{move.primarySpace}</dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2 text-sm text-[#4A453E] leading-relaxed">
                <p>
                  <span className="font-semibold text-[#1C1A17]" dir="ltr">Common mistake: </span>
                  {localized.commonMistake}
                </p>
                <p>
                  <span className="font-semibold text-[#1C1A17]" dir="ltr">Quick solo drill: </span>
                  {move.drillRecommendation}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskCoach(
                    `Coach me on perfecting the ${move.name} in match situations. How do I disguise it against an aggressive defender, and give me two weak-foot drills.`,
                  )
                }
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
              >
                Ask AI Coach about {move.name}
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            {/* AI Custom Drill Builder */}
            <div className="bg-white border border-[#DED8CC] rounded-xl p-5">
              <h4 className="font-display text-lg font-semibold text-[#1C1A17]">
                Build a custom {move.name} session
              </h4>
              <p className="text-xs text-[#655F56] mt-1">
                Powered by Gemini AI. Choose your level, time, and gear for a tailored progression plan.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="drill-level" className="block text-xs text-[#655F56] mb-1">
                    Skill level
                  </label>
                  <select
                    id="drill-level"
                    value={drillLevel}
                    onChange={(e) =>
                      setDrillLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F8F6F1] border border-[#DED8CC] rounded-lg text-[#1C1A17] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="drill-duration" className="block text-xs text-[#655F56] mb-1">
                    Duration: <span className="font-mono tabular-nums">{drillMinutes} min</span>
                  </label>
                  <input
                    id="drill-duration"
                    type="range"
                    min={10}
                    max={45}
                    step={5}
                    value={drillMinutes}
                    onChange={(e) => setDrillMinutes(Number(e.target.value))}
                    className="w-full mt-2 accent-[#14532D] cursor-pointer"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label htmlFor="drill-gear" className="block text-xs text-[#655F56] mb-1">
                  Equipment available
                </label>
                <input
                  id="drill-gear"
                  type="text"
                  value={drillEquipment}
                  onChange={(e) => setDrillEquipment(e.target.value)}
                  placeholder="e.g., Ball, 4 cones, rebound wall"
                  className="w-full px-3 py-2 text-sm bg-[#F8F6F1] border border-[#DED8CC] rounded-lg text-[#1C1A17] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateDrill}
                disabled={drillLoading}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {drillLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating training plan…
                  </>
                ) : (
                  'Generate AI training session'
                )}
              </button>

              {drillError && (
                <p className="mt-3 text-xs text-[#991B1B] leading-relaxed" role="alert">
                  {drillError}
                </p>
              )}

              {drillPlan && (
                <div className="mt-5 pt-4 border-t border-[#DED8CC] space-y-3">
                  <div>
                    <h5 className="font-display text-base font-semibold text-[#1C1A17]">
                      {drillPlan.title}
                    </h5>
                    <p className="text-xs text-[#4A453E] mt-0.5">{drillPlan.focusSummary}</p>
                  </div>
                  <div className="divide-y divide-[#EFECE4]">
                    {drillPlan.blocks.map((block, idx) => (
                      <div key={idx} className="py-2.5 text-xs leading-relaxed">
                        <div className="flex justify-between gap-2 font-medium text-[#1C1A17]">
                          <span>
                            0{idx + 1}. {block.name}
                          </span>
                          <span className="font-mono tabular-nums text-[#655F56] shrink-0">
                            {block.minutes} min
                          </span>
                        </div>
                        <p className="text-[#4A453E] mt-1">{block.setup}</p>
                        <p className="text-[#655F56] mt-0.5">
                          <span className="font-medium text-[#1C1A17]">Reps:</span> {block.reps} ·{' '}
                          <span className="font-medium text-[#1C1A17]">Cue:</span> {block.cue}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[#655F56] pt-2 border-t border-[#EFECE4]">
                    <span className="font-semibold text-[#1C1A17]">Watch out for: </span>
                    {drillPlan.commonTrap}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
