/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { DribblingLab, PendingScriptRequest } from './components/DribblingLab';
import { LegendsArchive } from './components/LegendsArchive';
import { AiAssistantSection, AssistantMode } from './components/AiAssistantSection';

const LANG_STORAGE_KEY = 'pitch-and-archive-language';

export default function App() {
  const [languageCode, setLanguageCode] = useState<string>(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || 'en';
    } catch {
      return 'en';
    }
  });
  const [pendingPrompt, setPendingPrompt] = useState<{
    text: string;
    mode: AssistantMode;
    nonce: number;
  } | null>(null);
  const [pendingScript, setPendingScript] = useState<PendingScriptRequest | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, languageCode);
    } catch {
      // Ignore storage quota errors
    }
  }, [languageCode]);

  const jumpToAssistant = (text: string, mode: AssistantMode) => {
    setPendingPrompt({ text, mode, nonce: Date.now() });
    const el = document.getElementById('ai-coach');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToScript = (legendName: string, signatureSkill: string) => {
    setPendingScript({
      legendName,
      prompt: `Recreate ${legendName}'s signature move (${signatureSkill}) in 4 crisp beats with camera cuts and audio cues.`,
      nonce: Date.now(),
    });
    const el = document.getElementById('dribbling-lab');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#1C1A17] flex flex-col">
      {/* Top Bar Contract: strictly 3 zones, single line */}
      <header className="sticky top-0 z-40 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#DED8CC]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="font-display text-xl font-semibold tracking-tight text-[#1C1A17] whitespace-nowrap shrink-0"
          >
            Pitch &amp; Archive
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A453E]"
            aria-label="Primary navigation"
          >
            <a
              href="#overview"
              className="hover:text-[#14532D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#dribbling-lab"
              className="hover:text-[#14532D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Action Scripts
            </a>
            <a
              href="#legends"
              className="hover:text-[#14532D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Legends
            </a>
            <a
              href="#memorials"
              className="hover:text-[#14532D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Memorials
            </a>
            <a
              href="#ai-coach"
              className="hover:text-[#14532D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              AI Coach
            </a>
          </nav>

          <a
            href="#ai-coach"
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] transition-colors whitespace-nowrap shrink-0"
          >
            Ask AI Coach
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="overview" className="pt-14 pb-16 lg:pt-20 lg:pb-20">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-[#655F56] tracking-wide mb-4">
                  Playable Football Action Scripts &amp; Historical Monograph
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-[#1C1A17] [text-wrap:balance]">
                  Script the game in motion. Honor the legends who wrote it.
                </h1>
                <p className="mt-5 text-[16px] text-[#4A453E] leading-relaxed max-w-[54ch]">
                  Write, edit, and run live football action scripts on an interactive 3D pitch—complete with timed beats, camera cuts, sound cues, and screenplay narration—alongside dossiers on football’s immortals.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#dribbling-lab"
                    className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] transition-colors whitespace-nowrap"
                  >
                    Open Action Script Lab
                  </a>
                  <a
                    href="#legends"
                    className="px-5 py-2.5 text-sm font-medium rounded-lg border border-[#DED8CC] bg-white text-[#1C1A17] hover:border-[#14532D]/60 transition-colors whitespace-nowrap"
                  >
                    Browse Legends Archive
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <figure className="h-full flex flex-col">
                  <div className="flex-1 overflow-hidden rounded-xl border border-[#DED8CC] bg-[#EFECE4] min-h-[280px]">
                    <img
                      src="/src/assets/images/hero_football_heritage_1798697566754.jpg"
                      alt="Classic stitched leather football and vintage cleats resting on dew-covered stadium grass at golden hour"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="mt-2.5 text-xs text-[#655F56] italic">
                    Fig. 01 — Classic stitched match ball and leather boots on morning turf.
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Full-Width Archive Metrics Strip below Hero */}
            <div className="mt-14 pt-8 border-t border-[#DED8CC] grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <p className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">6</p>
                <p className="text-xs text-[#655F56] mt-1">Playable action scripts</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">12</p>
                <p className="text-xs text-[#655F56] mt-1">Documented legends &amp; memorials</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">
                  1926–2024
                </p>
                <p className="text-xs text-[#655F56] mt-1">Historical lifespan span covered</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium text-[#14532D] tabular-nums">AI</p>
                <p className="text-xs text-[#655F56] mt-1">Custom drills &amp; web-grounded history</p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Action Script Lab */}
        <DribblingLab
          onAskCoach={(prompt) => jumpToAssistant(prompt, 'coach')}
          languageCode={languageCode}
          onLanguageChange={setLanguageCode}
          pendingScriptRequest={pendingScript}
          onPendingScriptConsumed={() => setPendingScript(null)}
        />

        {/* Football Legends & Memorials Archive */}
        <LegendsArchive
          onAskHistorian={(prompt) => jumpToAssistant(prompt, 'historian')}
          onScriptLegend={jumpToScript}
          languageCode={languageCode}
        />

        {/* Live AI Football Coach & Historian */}
        <AiAssistantSection
          pendingPrompt={pendingPrompt}
          onPendingConsumed={() => setPendingPrompt(null)}
          languageCode={languageCode}
        />
      </main>

      <footer className="border-t border-[#DED8CC] bg-[#F2EFE8]">
        <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#655F56]">
          <div>
            <span className="font-display text-base font-semibold text-[#1C1A17]">
              Pitch &amp; Archive
            </span>
            <p className="mt-1">
              Football dribbling instruction and historical remembrance curated with factual respect.
            </p>
          </div>
          <div className="flex items-center gap-6">
            <a href="#dribbling-lab" className="hover:text-[#1C1A17] transition-colors">
              Action Scripts
            </a>
            <a href="#legends" className="hover:text-[#1C1A17] transition-colors">
              Legends
            </a>
            <a href="#memorials" className="hover:text-[#1C1A17] transition-colors">
              Memorials
            </a>
            <a href="#ai-coach" className="hover:text-[#1C1A17] transition-colors">
              AI Coach
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
