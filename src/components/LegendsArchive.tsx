import { useMemo, useState } from 'react';
import { Search, X, ArrowUpRight, Headphones, Square, Loader2 } from 'lucide-react';
import { FOOTBALL_LEGENDS, FootballLegend } from '../data/legends';
import { getLanguage } from '../data/languages';
import { voicePlayer } from '../utils/voicePlayer';

interface LegendsArchiveProps {
  onAskHistorian: (prompt: string) => void;
  onScriptLegend?: (legendName: string, signatureSkill: string) => void;
  languageCode: string;
}

const ERAS = ['All Eras', 'Early & Golden Age', '1970s–1990s'] as const;

function ArchivalPlate({ legend, compact = false }: { legend: FootballLegend; compact?: boolean }) {
  if (legend.image) {
    return (
      <div
        className={`relative overflow-hidden bg-[#1F1C18] ${
          compact ? 'aspect-[4/3]' : 'aspect-[3/4]'
        }`}
      >
        <img
          src={legend.image}
          alt={`Archival editorial plate commemorating ${legend.name} (${legend.lifespan})`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-baseline justify-between text-[#F8F6F1]/90 font-mono text-[11px] tabular-nums">
          <span>{legend.accessionNo}</span>
          <span>{legend.lifespan}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#F2EFE8] via-[#E9E4D8] to-[#DFD8C8] flex flex-col justify-between p-5 border-b border-[#DED8CC] ${
        compact ? 'aspect-[4/3]' : 'aspect-[3/4]'
      }`}
    >
      {/* Subtle geometric pitch motif */}
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className="absolute -right-8 -bottom-8 w-44 h-44 text-[#14532D]/[0.07]"
      >
        <circle cx="100" cy="100" r="76" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <line x1="24" y1="100" x2="176" y2="100" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="24" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </svg>

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#655F56] tabular-nums">
        <span>{legend.accessionNo}</span>
        <span>{legend.nationality}</span>
      </div>

      <div className="relative z-10 my-auto">
        <div className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#14532D]/85 select-none">
          {legend.monogram}
        </div>
        <div className="mt-2 font-mono text-xs text-[#655F56] tabular-nums">{legend.lifespan}</div>
      </div>

      <div className="relative z-10 text-xs text-[#4A453E] truncate">{legend.position}</div>
    </div>
  );
}

export function LegendsArchive({
  onAskHistorian,
  onScriptLegend,
  languageCode,
}: LegendsArchiveProps) {
  const [selectedEra, setSelectedEra] = useState<(typeof ERAS)[number]>('All Eras');
  const [query, setQuery] = useState<string>('');
  const [activeLegend, setActiveLegend] = useState<FootballLegend | null>(null);
  const [audioLoading, setAudioLoading] = useState<boolean>(false);
  const [audioSpeaking, setAudioSpeaking] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string>('');
  const activeLang = getLanguage(languageCode);

  const closeDossier = () => {
    voicePlayer.stop();
    setAudioSpeaking(false);
    setAudioError('');
    setActiveLegend(null);
  };

  const handleReadLegendAloud = async (legend: FootballLegend) => {
    if (audioSpeaking) {
      voicePlayer.stop();
      setAudioSpeaking(false);
      return;
    }
    setAudioLoading(true);
    setAudioError('');
    try {
      let narration = `${legend.name}, ${legend.lifespan}. ${legend.biography} ${legend.passingDetails}`;
      if (languageCode !== 'en') {
        const trRes = await fetch('/api/football/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            languageCode,
            cacheKey: `legend-${legend.id}`,
            items: { narration },
          }),
        });
        const trData = await trRes.json();
        if (!trRes.ok) {
          throw new Error(trData.error || 'Could not translate biography.');
        }
        narration = trData.translated?.narration || narration;
      }
      await voicePlayer.speak(narration, languageCode, `legend-${legend.id}`, () =>
        setAudioSpeaking(false),
      );
      setAudioSpeaking(true);
    } catch (err) {
      setAudioSpeaking(false);
      setAudioError(err instanceof Error ? err.message : 'Voice playback unavailable.');
    } finally {
      setAudioLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOOTBALL_LEGENDS.filter((l) => {
      const matchesEra = selectedEra === 'All Eras' || l.era === selectedEra;
      if (!matchesEra) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.nationality.toLowerCase().includes(q) ||
        l.causeOfPassing.toLowerCase().includes(q) ||
        l.clubs.toLowerCase().includes(q) ||
        l.signatureSkill.toLowerCase().includes(q)
      );
    });
  }, [selectedEra, query]);

  const leadLegend = FOOTBALL_LEGENDS[0];
  const gridLegends = filtered;

  return (
    <section id="legends" className="py-20 border-t border-[#DED8CC]">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-[#655F56] tracking-wide mb-2">
            Historical Monograph · 1926–2024
          </p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#1C1A17] [text-wrap:balance]">
            Legends &amp; Memorial Archive
          </h2>
          <p className="mt-3 text-[15px] text-[#4A453E] leading-relaxed">
            A factual, dignified tribute to twelve immortals of the game—their artistry on the ball, the clubs they defined, and the documented circumstances of their passing.
          </p>
        </div>

        {/* Tier 1: Lead Exhibition Feature (Pelé) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#DED8CC] rounded-xl overflow-hidden mb-14">
          <div className="lg:col-span-5">
            <img
              src={leadLegend.image}
              alt="Monochrome archival photograph evoking 1960s Brazilian football legend Pelé"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover min-h-[300px] max-h-[460px]"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <p className="font-mono text-xs text-[#655F56] tabular-nums">
              Featured Dossier · {leadLegend.accessionNo} · {leadLegend.lifespan}
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1A17] mt-2">
              {leadLegend.name}
            </h3>
            <p className="text-sm text-[#655F56] mt-1">
              {leadLegend.nationality} <span aria-hidden="true">·</span> {leadLegend.position}{' '}
              <span aria-hidden="true">·</span> {leadLegend.honors}
            </p>
            <p className="mt-5 text-[15px] text-[#292524] leading-relaxed drop-cap max-w-[62ch]">
              {leadLegend.biography}
            </p>
            <div className="mt-5 pt-4 border-t border-[#EFECE4] text-sm text-[#4A453E] leading-relaxed">
              <span className="font-semibold text-[#1C1A17]">How he passed away: </span>
              {leadLegend.passingSummary}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setActiveLegend(leadLegend)}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] transition-colors cursor-pointer whitespace-nowrap"
              >
                Read full dossier
              </button>
              {onScriptLegend && (
                <button
                  type="button"
                  onClick={() => onScriptLegend(leadLegend.name, leadLegend.signatureSkill)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-[#14532D] text-[#14532D] bg-white hover:bg-[#14532D]/[0.06] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Script signature move
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onAskHistorian(
                    'Tell me about Pelé’s final years, his battle with colon cancer, and how Brazil honored him after his passing in December 2022.',
                  )
                }
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline cursor-pointer whitespace-nowrap"
              >
                Ask AI Historian
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg self-start">
            {ERAS.map((era) => {
              const active = era === selectedEra;
              return (
                <button
                  key={era}
                  type="button"
                  onClick={() => setSelectedEra(era)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1A17] shadow-xs'
                      : 'text-[#655F56] hover:text-[#1C1A17]'
                  }`}
                >
                  {era}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[#655F56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search legend, country, or cause…"
              aria-label="Search football legends archive"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DED8CC] rounded-lg text-[#1C1A17] placeholder:text-[#8E877D] focus-visible:outline-2 focus-visible:outline-[#14532D]"
            />
          </div>
        </div>

        {/* Catalog Grid */}
        {gridLegends.length === 0 ? (
          <div className="py-12 text-center border border-[#DED8CC] rounded-xl bg-white">
            <p className="text-sm text-[#4A453E]">
              No archived legends match “{query}”.
            </p>
            <button
              type="button"
              onClick={() =>
                onAskHistorian(
                  `Tell me the football history, signature style, and how ${query} passed away.`,
                )
              }
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
            >
              Ask AI Historian about “{query}”
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {gridLegends.map((legend) => (
              <article
                key={legend.id}
                onClick={() => setActiveLegend(legend)}
                className="group bg-white border border-[#DED8CC] rounded-xl overflow-hidden flex flex-col cursor-pointer transition-colors hover:border-[#14532D]/50"
              >
                <ArchivalPlate legend={legend} compact />
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-xs text-[#655F56] font-mono tabular-nums">
                    {legend.lifespan} · Age {legend.ageAtPassing}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#1C1A17] mt-1 group-hover:text-[#14532D] transition-colors">
                    {legend.name}
                  </h3>
                  <p className="text-xs text-[#655F56] mt-0.5">
                    {legend.nationality} <span aria-hidden="true">·</span> {legend.position}
                  </p>
                  <p className="text-xs text-[#4A453E] leading-relaxed mt-3 pt-3 border-t border-[#EFECE4] mt-auto">
                    <span className="font-medium text-[#1C1A17]">Cause of passing: </span>
                    {legend.causeOfPassing}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Tier 3: Memorial Ledger Table */}
        <div id="memorials" className="mt-16 pt-12 border-t border-[#DED8CC]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#1C1A17]">
                Memorial Index
              </h3>
              <p className="text-sm text-[#655F56] mt-1">
                Chronological summary of passing dates and documented causes. Looking for someone else? Ask the AI Historian below.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskHistorian(
                  'Share respectful historical accounts of how Sócrates, Matthias Sindelar, Duncan Edwards, and Andrés Escobar passed away.',
                )
              }
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Ask about other legends
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto bg-white border border-[#DED8CC] rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DED8CC] bg-[#F4F1EA] text-xs font-medium text-[#655F56]">
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4 whitespace-nowrap">Nationality</th>
                  <th className="py-3 px-4 whitespace-nowrap">Lifespan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Age</th>
                  <th className="py-3 px-4">Documented cause of passing</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {FOOTBALL_LEGENDS.map((legend) => (
                  <tr
                    key={legend.id}
                    className="hover:bg-[#F8F6F1] transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[#1C1A17] whitespace-nowrap">
                      {legend.name}
                    </td>
                    <td className="py-3 px-4 text-[#4A453E] whitespace-nowrap">
                      {legend.nationality}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#655F56] tabular-nums whitespace-nowrap">
                      {legend.lifespan}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#4A453E] tabular-nums whitespace-nowrap">
                      {legend.ageAtPassing}
                    </td>
                    <td className="py-3 px-4 text-[#4A453E]">{legend.causeOfPassing}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveLegend(legend)}
                        className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                      >
                        Open dossier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Monograph Dossier Modal */}
      {activeLegend && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legend-modal-title"
          onClick={closeDossier}
        >
          <div
            className="bg-[#F8F6F1] border border-[#DED8CC] rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#DED8CC]">
              <span className="font-mono text-xs text-[#655F56] tabular-nums">
                {activeLegend.accessionNo} · {activeLegend.era} · {activeLegend.lifespan}
              </span>
              <button
                type="button"
                onClick={closeDossier}
                aria-label="Close dossier"
                className="p-1.5 rounded-lg text-[#4A453E] hover:bg-[#EFECE4] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                <div className="sm:col-span-4 rounded-lg overflow-hidden border border-[#DED8CC]">
                  <ArchivalPlate legend={activeLegend} />
                </div>
                <div className="sm:col-span-8">
                  <h3
                    id="legend-modal-title"
                    className="font-display text-3xl font-semibold text-[#1C1A17]"
                  >
                    {activeLegend.name}
                  </h3>
                  <p className="text-sm text-[#655F56] mt-1">
                    {activeLegend.nationality} <span aria-hidden="true">·</span>{' '}
                    {activeLegend.position}
                  </p>

                  <dl className="mt-5 divide-y divide-[#DED8CC] border-y border-[#DED8CC] text-sm">
                    <div className="py-2 flex justify-between gap-4">
                      <dt className="text-[#655F56] shrink-0">Born</dt>
                      <dd className="text-[#1C1A17] text-right">{activeLegend.born}</dd>
                    </div>
                    <div className="py-2 flex justify-between gap-4">
                      <dt className="text-[#655F56] shrink-0">Died</dt>
                      <dd className="text-[#1C1A17] text-right">{activeLegend.died}</dd>
                    </div>
                    <div className="py-2 flex justify-between gap-4">
                      <dt className="text-[#655F56] shrink-0">Age</dt>
                      <dd className="text-[#1C1A17] font-mono tabular-nums text-right">
                        {activeLegend.ageAtPassing}
                      </dd>
                    </div>
                    <div className="py-2 flex justify-between gap-4">
                      <dt className="text-[#655F56] shrink-0">Cause</dt>
                      <dd className="text-[#1C1A17] font-medium text-right">
                        {activeLegend.causeOfPassing}
                      </dd>
                    </div>
                    <div className="py-2 flex justify-between gap-4">
                      <dt className="text-[#655F56] shrink-0">Clubs</dt>
                      <dd className="text-[#1C1A17] text-right">{activeLegend.clubs}</dd>
                    </div>
                    <div className="py-2 flex justify-between gap-4">
                      <dt className="text-[#655F56] shrink-0">Honors</dt>
                      <dd className="text-[#1C1A17] text-right">{activeLegend.honors}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="space-y-4 max-w-[65ch]">
                <div>
                  <h4 className="font-display text-lg font-semibold text-[#1C1A17] mb-1.5">
                    Career &amp; Legacy
                  </h4>
                  <p className="text-[15px] text-[#292524] leading-relaxed drop-cap">
                    {activeLegend.biography}
                  </p>
                </div>

                <div>
                  <h4 className="font-display text-lg font-semibold text-[#1C1A17] mb-1.5">
                    Signature Dribbling &amp; Style
                  </h4>
                  <p className="text-[15px] text-[#292524] leading-relaxed">
                    {activeLegend.styleNote}
                  </p>
                </div>

                <div>
                  <h4 className="font-display text-lg font-semibold text-[#1C1A17] mb-1.5">
                    Circumstances of Passing
                  </h4>
                  <p className="text-[15px] text-[#292524] leading-relaxed">
                    {activeLegend.passingDetails}
                  </p>
                </div>
              </div>

              <blockquote className="py-5 border-y border-[#DED8CC] font-display italic text-xl text-[#1C1A17] leading-snug">
                “{activeLegend.quote}”
              </blockquote>

              {audioError && (
                <p className="text-xs text-[#991B1B]" role="alert">
                  {audioError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleReadLegendAloud(activeLegend)}
                    disabled={audioLoading}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#14532D] text-[#14532D] bg-white hover:bg-[#14532D]/[0.06] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {audioLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : audioSpeaking ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Headphones className="w-4 h-4" />
                    )}
                    {audioLoading
                      ? 'Preparing audio…'
                      : audioSpeaking
                        ? 'Stop audio'
                        : `Listen (${activeLang.nativeName})`}
                  </button>
                  {onScriptLegend && (
                    <button
                      type="button"
                      onClick={() => {
                        const name = activeLegend.name;
                        const skill = activeLegend.signatureSkill;
                        closeDossier();
                        onScriptLegend(name, skill);
                      }}
                      className="px-4 py-2 text-sm font-medium rounded-lg border border-[#14532D] text-[#14532D] bg-white hover:bg-[#14532D]/[0.06] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Script move
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const name = activeLegend.name;
                      closeDossier();
                      onAskHistorian(
                        `Share deeper historical detail on ${name}: his greatest match, his playing and dribbling craft, and the exact circumstances of his passing.`,
                      );
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] transition-colors cursor-pointer"
                  >
                    Ask AI Historian
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={closeDossier}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-[#DED8CC] text-[#1C1A17] hover:bg-[#EFECE4] transition-colors cursor-pointer"
                >
                  Close dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
