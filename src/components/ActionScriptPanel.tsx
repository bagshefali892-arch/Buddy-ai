import React, { useMemo, useRef, useState } from 'react';
import {
  Play,
  Copy,
  Check,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Headphones,
  Square,
  Loader2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import {
  DribbleMove,
  DribblePhase,
  ScriptAudioCue,
  ScriptCameraAngle,
} from '../data/dribblingMoves';
import {
  ScriptParseDiagnostic,
  audioLabel,
  computeTimings,
  formatActionScreenplay,
  parseActionScript,
  triggerTextDownload,
} from '../utils/actionScript';

export type StudioTab = 'script' | 'screenplay' | 'beats';

interface ActionScriptPanelProps {
  move: DribbleMove;
  activePhaseIdx: number;
  scriptText: string;
  onScriptTextChange: (text: string) => void;
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  onApplyMove: (nextMove: DribbleMove, options?: { autoPlay?: boolean; save?: boolean }) => void;
  onSelectBeat: (idx: number) => void;
  onResetToOriginal: () => void;
  onSaveScript: (move: DribbleMove) => void;
  onSpeakText: (text: string, key: string) => void;
  voiceLoading: boolean;
  voiceSpeakingKey: string | null;
  voiceError: string;
  isSavedCustom: boolean;
  onDeleteSavedScript?: () => void;
}

const AUDIO_OPTIONS: ScriptAudioCue[] = [
  'whistle-start',
  'strike-soft',
  'strike-snap',
  'strike-firm',
  'whistle-pip',
  'whistle-end',
  'none',
];

const CAMERA_OPTIONS: ScriptCameraAngle[] = ['broadcast', 'overhead', 'ground'];

export function ActionScriptPanel({
  move,
  activePhaseIdx,
  scriptText,
  onScriptTextChange,
  activeTab,
  onTabChange,
  onApplyMove,
  onSelectBeat,
  onResetToOriginal,
  onSaveScript,
  onSpeakText,
  voiceLoading,
  voiceSpeakingKey,
  voiceError,
  isSavedCustom,
  onDeleteSavedScript,
}: ActionScriptPanelProps) {
  const [parseErrors, setParseErrors] = useState<ScriptParseDiagnostic[]>([]);
  const [statusNote, setStatusNote] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [showSyntaxHelp, setShowSyntaxHelp] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lineCount = useMemo(() => Math.max(12, scriptText.split('\n').length), [scriptText]);
  const screenplayText = useMemo(() => formatActionScreenplay(move), [move]);

  const flashNote = (msg: string) => {
    setStatusNote(msg);
    window.setTimeout(() => {
      setStatusNote((prev) => (prev === msg ? '' : prev));
    }, 2800);
  };

  const handleCompileAndRun = (autoPlay: boolean) => {
    const result = parseActionScript(scriptText, move.isCustom ? move.id : undefined);
    if (!result.move || result.errors.length > 0) {
      setParseErrors(result.errors);
      setStatusNote('');
      return;
    }
    setParseErrors([]);
    onApplyMove(result.move, { autoPlay });
    flashNote(autoPlay ? 'Compiled & running on pitch.' : 'Script applied to pitch.');
  };

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      flashNote('Copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      flashNote('Could not access clipboard.');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      onScriptTextChange(text);
      const parsed = parseActionScript(text);
      if (parsed.move) {
        setParseErrors([]);
        onApplyMove(parsed.move, { autoPlay: false, save: true });
        flashNote(`Loaded "${parsed.move.name}".`);
      } else {
        setParseErrors(parsed.errors);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveCurrent = () => {
    if (activeTab === 'script') {
      const parsed = parseActionScript(scriptText, move.isCustom ? move.id : undefined);
      if (!parsed.move || parsed.errors.length > 0) {
        setParseErrors(parsed.errors);
        return;
      }
      setParseErrors([]);
      onSaveScript(parsed.move);
      flashNote(`Saved "${parsed.move.name}" to your library.`);
      return;
    }
    onSaveScript({ ...move, isCustom: true });
    flashNote(`Saved "${move.name}" to your library.`);
  };

  const updatePhase = (idx: number, patch: Partial<DribblePhase>) => {
    const updated = move.phases.map((p, i) => {
      if (i !== idx) return p;
      const next: DribblePhase = { ...p, ...patch };
      if (patch.ball || patch.ballPath) {
        const b0 = next.ball;
        const b1 = next.ballPath[1] ?? b0;
        next.contactMarker = {
          x: Math.round((b0.x + b1.x) / 2),
          y: Math.round((b0.y + b1.y) / 2),
        };
      }
      return next;
    });
    onApplyMove({
      ...move,
      isCustom: true,
      phases: computeTimings(updated),
    });
  };

  const addBeat = () => {
    const prev = move.phases[move.phases.length - 1];
    const pStart = prev?.playerPath[1] ?? { x: 160, y: 170 };
    const bStart = prev?.ballPath[1] ?? { x: 192, y: 170 };
    const dStart = prev?.defenderPath[1] ?? { x: 320, y: 170 };
    const clamp = (v: number, max: number) => Math.max(24, Math.min(max - 24, Math.round(v)));

    const newBeat: DribblePhase = {
      index: move.phases.length + 1,
      title: `Action Beat ${move.phases.length + 1}`,
      timing: '',
      durationSec: 1.5,
      footLabel: prev?.footLabel === 'L' ? 'R' : 'L',
      camera: 'broadcast',
      audioCue: 'strike-snap',
      footSurface: prev?.footLabel === 'L' ? 'Inside Right Foot' : 'Inside Left Foot',
      bodyLean: 'Low driving stride',
      defenderTrigger: 'Defender turns hips',
      cue: 'Accelerate cleanly through the lane and keep your head up for the final ball.',
      player: pStart,
      ball: bStart,
      defender: dStart,
      playerPath: [pStart, { x: clamp(pStart.x + 65, 560), y: clamp(pStart.y - 10, 340) }],
      ballPath: [bStart, { x: clamp(bStart.x + 70, 560), y: clamp(bStart.y - 10, 340) }],
      defenderPath: [dStart, { x: clamp(dStart.x + 15, 560), y: clamp(dStart.y + 12, 340) }],
      contactMarker: {
        x: clamp(bStart.x + 35, 560),
        y: clamp(bStart.y - 5, 340),
      },
    };

    const nextPhases = computeTimings([...move.phases, newBeat]);
    onApplyMove({ ...move, isCustom: true, phases: nextPhases });
    onSelectBeat(nextPhases.length - 1);
    flashNote('Added new beat.');
  };

  const duplicateBeat = (idx: number) => {
    const src = move.phases[idx];
    if (!src) return;
    const clone: DribblePhase = {
      ...src,
      title: `${src.title} (Copy)`,
      player: { ...src.player },
      ball: { ...src.ball },
      defender: { ...src.defender },
      playerPath: src.playerPath.map((pt) => ({ ...pt })),
      ballPath: src.ballPath.map((pt) => ({ ...pt })),
      defenderPath: src.defenderPath.map((pt) => ({ ...pt })),
      contactMarker: { ...src.contactMarker },
    };
    const arr = [...move.phases];
    arr.splice(idx + 1, 0, clone);
    onApplyMove({ ...move, isCustom: true, phases: computeTimings(arr) });
    onSelectBeat(idx + 1);
  };

  const moveBeat = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= move.phases.length) return;
    const arr = [...move.phases];
    const [item] = arr.splice(idx, 1);
    arr.splice(target, 0, item);
    onApplyMove({ ...move, isCustom: true, phases: computeTimings(arr) });
    onSelectBeat(target);
  };

  const deleteBeat = (idx: number) => {
    if (move.phases.length <= 1) return;
    const arr = move.phases.filter((_, i) => i !== idx);
    onApplyMove({ ...move, isCustom: true, phases: computeTimings(arr) });
    onSelectBeat(Math.max(0, Math.min(idx, arr.length - 1)));
  };

  const screenplayVoiceKey = `screenplay-${move.id}`;
  const isSpeakingScreenplay = voiceSpeakingKey === screenplayVoiceKey;

  return (
    <div className="bg-white border border-[#DED8CC] rounded-xl overflow-hidden">
      {/* Studio Tab Header */}
      <div className="px-4 py-3 border-b border-[#DED8CC] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-0.5 p-0.5 bg-[#EFECE4] rounded-md"
          role="tablist"
          aria-label="Action script view"
        >
          {(
            [
              { id: 'script', label: 'Action Script' },
              { id: 'screenplay', label: 'Screenplay' },
              { id: 'beats', label: 'Beat Builder' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#1C1A17] shadow-xs'
                  : 'text-[#655F56] hover:text-[#1C1A17]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={handleSaveCurrent}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#DED8CC] bg-white text-[#1C1A17] hover:bg-[#EFECE4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#14532D]" />
            Save
          </button>
          {isSavedCustom && onDeleteSavedScript && (
            <button
              type="button"
              onClick={onDeleteSavedScript}
              title="Remove from saved library"
              aria-label="Delete saved script"
              className="p-1.5 rounded-md border border-[#DED8CC] text-[#655F56] hover:text-[#991B1B] hover:border-[#FCA5A5] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-4 space-y-3">
        {activeTab === 'script' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCompileAndRun(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#14532D] text-white hover:bg-[#0F3F22] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  Run script
                </button>
                <button
                  type="button"
                  onClick={() => handleCompileAndRun(false)}
                  className="px-2.5 py-1.5 rounded-md border border-[#DED8CC] text-[#1C1A17] hover:bg-[#EFECE4] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => setShowSyntaxHelp((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-[#655F56] hover:text-[#1C1A17] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Syntax
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy(scriptText)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#DED8CC] text-[#4A453E] hover:bg-[#EFECE4] cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#14532D]" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerTextDownload(
                      `${move.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.fscript`,
                      scriptText,
                    )
                  }
                  title="Download .fscript"
                  aria-label="Download action script file"
                  className="p-1.5 rounded border border-[#DED8CC] text-[#4A453E] hover:bg-[#EFECE4] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Import .fscript"
                  aria-label="Import action script file"
                  className="p-1.5 rounded border border-[#DED8CC] text-[#4A453E] hover:bg-[#EFECE4] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onResetToOriginal}
                  title="Reset script"
                  aria-label="Reset script to preset"
                  className="p-1.5 rounded border border-[#DED8CC] text-[#4A453E] hover:bg-[#EFECE4] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".fscript,.txt"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>

            {showSyntaxHelp && (
              <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#DED8CC] text-[11px] font-mono text-[#4A453E] space-y-1 leading-relaxed">
                <p>
                  <span className="text-[#14532D] font-semibold">BEAT</span> "Title" DURATION 1.5s
                  FOOT R CAMERA broadcast|overhead|ground
                </p>
                <p>
                  <span className="text-[#14532D] font-semibold">PLAYER / BALL / DEF</span> (x1, y1)
                  -&gt; (x2, y2) &nbsp;[grid 560×340, attack left→right]
                </p>
                <p>
                  <span className="text-[#14532D] font-semibold">AUDIO</span> whistle-start |
                  strike-soft | strike-snap | strike-firm | whistle-end | none
                </p>
                <p>
                  <span className="text-[#14532D] font-semibold">SURFACE / LEAN / TRIGGER / CUE</span>{' '}
                  "Coaching text"
                </p>
              </div>
            )}

            {/* Code Editor with line gutter */}
            <div className="rounded-lg border border-[#1E4B31] bg-[#14201A] overflow-hidden flex font-mono text-[12px] leading-[1.6]">
              <div
                aria-hidden="true"
                className="select-none py-3 px-2.5 text-right text-[#6C8879] bg-[#101914] border-r border-[#1F3328] tabular-nums shrink-0"
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <label htmlFor="action-script-editor" className="sr-only">
                Football action script editor
              </label>
              <textarea
                id="action-script-editor"
                value={scriptText}
                onChange={(e) => {
                  onScriptTextChange(e.target.value);
                  if (parseErrors.length > 0) setParseErrors([]);
                }}
                spellCheck={false}
                rows={Math.min(22, Math.max(12, lineCount))}
                className="flex-1 w-full bg-transparent text-[#EEF4EE] p-3 focus:outline-none resize-y whitespace-pre overflow-x-auto"
              />
            </div>

            {parseErrors.length > 0 && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-xs text-[#991B1B] space-y-1"
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Fix {parseErrors.length} script {parseErrors.length === 1 ? 'issue' : 'issues'} to run:
                </div>
                {parseErrors.slice(0, 4).map((err, i) => (
                  <p key={i} className="font-mono">
                    Line {err.line}: {err.message}
                  </p>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'screenplay' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  onSpeakText(
                    `${move.name}. ${move.phases.map((p, i) => `Beat ${i + 1}, ${p.title}. ${p.cue}`).join(' ')}`.slice(
                      0,
                      1500,
                    ),
                    screenplayVoiceKey,
                  )
                }
                disabled={voiceLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#14532D] text-white hover:bg-[#0F3F22] disabled:opacity-50 font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                {voiceLoading && voiceSpeakingKey === null ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : isSpeakingScreenplay ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Headphones className="w-3.5 h-3.5" />
                )}
                {isSpeakingScreenplay ? 'Stop voiceover' : 'Read screenplay'}
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy(screenplayText)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DED8CC] text-[#4A453E] hover:bg-[#EFECE4] cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#14532D]" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerTextDownload(
                      `${move.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-screenplay.txt`,
                      screenplayText,
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DED8CC] text-[#4A453E] hover:bg-[#EFECE4] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .txt
                </button>
              </div>
            </div>

            {voiceError && (
              <p className="text-xs text-[#991B1B]" role="alert">
                {voiceError}
              </p>
            )}

            <div className="rounded-lg border border-[#DED8CC] bg-[#FAF8F2] p-4 max-h-[380px] overflow-y-auto font-mono text-[12px] leading-relaxed text-[#1C1A17] space-y-4">
              <div className="border-b border-[#DED8CC] pb-3">
                <p className="font-semibold tracking-wide">{move.name.toUpperCase()}</p>
                <p className="text-[#655F56] text-[11px] mt-0.5">
                  EXT. TRAINING PITCH — {move.primarySpace.toUpperCase()} — DAY
                </p>
              </div>

              {move.phases.map((p, idx) => {
                const isActive = idx === activePhaseIdx;
                return (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => onSelectBeat(idx)}
                    className={`w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer space-y-1.5 ${
                      isActive
                        ? 'border-[#14532D] bg-[#14532D]/[0.06]'
                        : 'border-transparent hover:bg-[#EFECE4]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#655F56]">
                      <span className="font-semibold text-[#14532D]">
                        BEAT 0{idx + 1} — {p.title.toUpperCase()}
                      </span>
                      <span className="tabular-nums shrink-0">{p.timing}</span>
                    </div>
                    <p className="text-[11px] text-[#655F56]">
                      CAMERA: {(p.camera ?? 'broadcast').toUpperCase()} · AUDIO:{' '}
                      {audioLabel(p.audioCue ?? (idx === 0 ? 'strike-soft' : 'strike-snap')).toUpperCase()}
                    </p>
                    <p className="text-[#292524]">
                      Foot ({p.footLabel}): {p.footSurface}. {p.bodyLean}. {p.defenderTrigger}.
                    </p>
                    <p className="pl-4 text-[#1C1A17]">
                      <span className="text-[#655F56] block text-[11px]">COACH (V.O.)</span>
                      {p.cue}
                    </p>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'beats' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#655F56]">
                {move.phases.length} beats · Edit timing, camera cut, foot, and sound live.
              </p>
              <button
                type="button"
                onClick={addBeat}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#14532D] text-white hover:bg-[#0F3F22] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add beat
              </button>
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {move.phases.map((p, idx) => {
                const isActive = idx === activePhaseIdx;
                return (
                  <div
                    key={`${p.index}-${idx}`}
                    className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                      isActive
                        ? 'border-[#14532D] bg-[#14532D]/[0.03]'
                        : 'border-[#DED8CC] bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectBeat(idx)}
                        className="font-mono text-[11px] font-semibold text-[#14532D] tabular-nums hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Beat 0{idx + 1} · {p.timing}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveBeat(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move beat up"
                          className="p-1 rounded hover:bg-[#EFECE4] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBeat(idx, 1)}
                          disabled={idx === move.phases.length - 1}
                          aria-label="Move beat down"
                          className="p-1 rounded hover:bg-[#EFECE4] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateBeat(idx)}
                          aria-label="Duplicate beat"
                          title="Duplicate beat"
                          className="p-1 rounded hover:bg-[#EFECE4] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBeat(idx)}
                          disabled={move.phases.length <= 1}
                          aria-label="Delete beat"
                          title="Delete beat"
                          className="p-1 rounded hover:bg-[#FEF2F2] text-[#655F56] hover:text-[#991B1B] disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={p.title}
                      onChange={(e) => updatePhase(idx, { title: e.target.value })}
                      aria-label={`Beat ${idx + 1} title`}
                      className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-[#DED8CC] rounded-md text-[#1C1A17] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                    />

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <label className="space-y-1">
                        <span className="text-[#655F56] block">Sec</span>
                        <input
                          type="number"
                          min={0.5}
                          max={6}
                          step={0.25}
                          value={p.durationSec ?? 1.75}
                          onChange={(e) =>
                            updatePhase(idx, {
                              durationSec: Math.max(0.5, Math.min(6, Number(e.target.value) || 1.5)),
                            })
                          }
                          className="w-full px-2 py-1 bg-white border border-[#DED8CC] rounded font-mono tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#655F56] block">Foot</span>
                        <select
                          value={p.footLabel}
                          onChange={(e) =>
                            updatePhase(idx, { footLabel: e.target.value === 'L' ? 'L' : 'R' })
                          }
                          className="w-full px-1.5 py-1 bg-white border border-[#DED8CC] rounded"
                        >
                          <option value="R">Right (R)</option>
                          <option value="L">Left (L)</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#655F56] block">Camera</span>
                        <select
                          value={p.camera ?? 'broadcast'}
                          onChange={(e) =>
                            updatePhase(idx, { camera: e.target.value as ScriptCameraAngle })
                          }
                          className="w-full px-1.5 py-1 bg-white border border-[#DED8CC] rounded"
                        >
                          {CAMERA_OPTIONS.map((cam) => (
                            <option key={cam} value={cam}>
                              {cam.charAt(0).toUpperCase() + cam.slice(1)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#655F56] block">Audio</span>
                        <select
                          value={p.audioCue ?? (idx === 0 ? 'strike-soft' : 'strike-snap')}
                          onChange={(e) =>
                            updatePhase(idx, { audioCue: e.target.value as ScriptAudioCue })
                          }
                          className="w-full px-1.5 py-1 bg-white border border-[#DED8CC] rounded"
                        >
                          {AUDIO_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {audioLabel(opt)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <textarea
                      rows={2}
                      value={p.cue}
                      onChange={(e) => updatePhase(idx, { cue: e.target.value })}
                      aria-label={`Beat ${idx + 1} coaching cue`}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DED8CC] rounded-md text-[#1C1A17] focus-visible:outline-2 focus-visible:outline-[#14532D] resize-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {statusNote && (
          <p className="text-xs font-medium text-[#14532D]" role="status">
            {statusNote}
          </p>
        )}
      </div>
    </div>
  );
}
