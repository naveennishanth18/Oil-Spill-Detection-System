import { useCallback, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { headings, TabId } from './data/aquashieldData';
import { SimulationTab } from './components/SimulationTab';
import { HardwareTab } from './components/HardwareTab';
import { FirmwareTab } from './components/FirmwareTab';
import { BomTab } from './components/BomTab';
import { AuditTab } from './components/AuditTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const TAB_ORDER: TabId[] = ['simulation', 'hardware', 'firmware', 'bom', 'audit'];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('simulation');
  const [muted, setMuted] = useState(false);
  const [alertActive, setAlertActive] = useState(false);

  const handleAlertStateChange = useCallback((isAlert: boolean) => {
    setAlertActive(isAlert);
  }, []);

  const currentHeading = headings[activeTab];

  return (
    <div className="min-h-screen bg-[#080D16] text-slate-100 flex flex-col">
      {/* Persistent Top Bar (Always Visible on Desktop & Mobile — Fixes Mobile Mute Visibility Bug) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#080D16]/95 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('simulation')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer hover:text-cyan-300 transition-colors"
          >
            AquaShield
          </button>

          {/* Zone 2: 5 Single-line Tab Navigation Links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {TAB_ORDER.map((tabId) => {
              const isActive = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-cyan-400 text-slate-100'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {headings[tabId].navLabel}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Persistent Audio Mute + In-App PWA Install Prompt */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute alarm audio' : 'Mute alarm audio'}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                alertActive && !muted
                  ? 'bg-red-500/15 border-red-500/60 text-red-300 hover:bg-red-500/25'
                  : muted
                  ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                  : 'bg-[#0E1624] border-slate-700 text-slate-200 hover:border-cyan-500/60'
              }`}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{muted ? 'Audio Muted' : alertActive ? 'Silence Alarm' : 'Audio On'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip (Compact single-row horizontal scroll under header on < md screens) */}
        <nav
          aria-label="Mobile sections"
          className="md:hidden flex items-center gap-4 px-4 py-2 border-t border-slate-800/80 overflow-x-auto text-xs font-medium"
        >
          {TAB_ORDER.map((tabId) => {
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-cyan-400 text-slate-100'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {headings[tabId].navLabel}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Dynamic Section Heading from headings[id] */}
        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-100 text-balance">
            {currentHeading.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-3xl">{currentHeading.subtitle}</p>
        </div>

        {/* Keep SimulationTab mounted so active spill state & timers persist across tab inspection */}
        <div className={activeTab === 'simulation' ? 'block' : 'hidden'}>
          <SimulationTab muted={muted} onAlertStateChange={handleAlertStateChange} />
        </div>
        {activeTab === 'hardware' && <HardwareTab />}
        {activeTab === 'firmware' && <FirmwareTab />}
        {activeTab === 'bom' && <BomTab />}
        {activeTab === 'audit' && <AuditTab />}
      </main>

      <OfflineIndicator />
    </div>
  );
}
