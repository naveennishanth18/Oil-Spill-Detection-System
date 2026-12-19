import React, { useState } from 'react';
import { AlertOctagon, Cpu, Info, Radio, ShieldCheck, Volume2, Waves } from 'lucide-react';
import { PINOUT_SPECS, PinDomId } from '../data/aquashieldData';

export const HardwareTab: React.FC = () => {
  const [selectedPinId, setSelectedPinId] = useState<PinDomId>('pin-alarm');
  const activeSpec = PINOUT_SPECS[selectedPinId];

  const pinCards: { id: PinDomId; shortGpio: string; icon: React.ReactNode }[] = [
    { id: 'pin-oil', shortGpio: 'GPIO 34', icon: <Waves className="h-4 w-4 text-amber-400" /> },
    { id: 'pin-ultra', shortGpio: 'GPIO 5 · 18', icon: <Radio className="h-4 w-4 text-cyan-400" /> },
    { id: 'pin-servo', shortGpio: 'GPIO 13', icon: <Cpu className="h-4 w-4 text-emerald-400" /> },
    { id: 'pin-alarm', shortGpio: 'GPIO 26 / 27', icon: <Volume2 className="h-4 w-4 text-red-400" /> },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Interactive Pin Selector & ESP32 Board Schematic */}
      <div className="lg:col-span-7 space-y-4">
        {/* Selectable Module Cards with required DOM IDs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pinCards.map((card) => {
            const spec = PINOUT_SPECS[card.id];
            const isSelected = selectedPinId === card.id;
            return (
              <button
                key={card.id}
                id={card.id}
                type="button"
                onClick={() => setSelectedPinId(card.id)}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800/80 border-cyan-500/70'
                    : 'bg-[#0E1624] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100">
                    {card.icon}
                    <span>{spec.name}</span>
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs font-mono text-slate-400">
                  <span className="text-slate-200">{card.shortGpio}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{spec.component}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* ESP32 DevKit V1 Interactive Schematic SVG */}
        <div className="border border-slate-800 bg-[#0B121F] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-200">ESP32 DevKit V1 (38-Pin) Active Pin Map</h3>
            <span className="text-xs font-mono text-red-400">GPIO 12 (MTDI) Locked Out — Boot Safe</span>
          </div>

          <svg viewBox="0 0 640 340" className="w-full h-auto block" role="img" aria-label="ESP32 DevKit V1 Pinout Diagram">
            {/* PCB Board */}
            <rect x="200" y="20" width="240" height="300" rx="10" fill="#131c2e" stroke="#334155" strokeWidth="2" />
            {/* RF Shield */}
            <rect x="245" y="38" width="150" height="92" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <text x="320" y="88" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="JetBrains Mono, monospace">
              ESP-WROOM-32
            </text>
            {/* USB Connector */}
            <rect x="290" y="294" width="60" height="28" rx="3" fill="#475569" />
            <text x="320" y="312" textAnchor="middle" fill="#0f172a" fontSize="10" fontFamily="JetBrains Mono, monospace">
              USB
            </text>

            {/* Left Header Pins */}
            {[
              { y: 65, label: '3V3', note: 'Sensor VCC', active: false, color: '#64748b', target: null },
              { y: 100, label: 'GPIO 34', note: 'Oil ADC1_CH6', active: selectedPinId === 'pin-oil', color: '#f59e0b', target: 'pin-oil' as PinDomId },
              { y: 135, label: 'GPIO 26', note: 'Buzzer tone()', active: selectedPinId === 'pin-alarm', color: '#ef4444', target: 'pin-alarm' as PinDomId },
              { y: 170, label: 'GPIO 27', note: 'Buzzer Alt', active: selectedPinId === 'pin-alarm', color: '#ef4444', target: 'pin-alarm' as PinDomId },
              { y: 205, label: 'GPIO 13', note: 'Servo 50Hz PWM', active: selectedPinId === 'pin-servo', color: '#10b981', target: 'pin-servo' as PinDomId },
              { y: 240, label: 'GPIO 12', note: 'UNSAFE MTDI', active: false, color: '#475569', target: null, hazard: true },
              { y: 275, label: 'VIN 5V', note: 'HC-SR04 + Servo', active: false, color: '#64748b', target: null },
            ].map((pin) => (
              <g
                key={pin.label}
                onClick={() => pin.target && setSelectedPinId(pin.target)}
                className={pin.target ? 'cursor-pointer' : ''}
              >
                <line
                  x1="120"
                  y1={pin.y}
                  x2="205"
                  y2={pin.y}
                  stroke={pin.active ? pin.color : pin.hazard ? '#7f1d1d' : '#334155'}
                  strokeWidth={pin.active ? 3 : 1.5}
                  strokeDasharray={pin.hazard ? '3 3' : undefined}
                />
                <circle
                  cx="214"
                  cy={pin.y}
                  r="5.5"
                  fill={pin.active ? pin.color : pin.hazard ? '#450a0a' : '#1e293b'}
                  stroke={pin.hazard ? '#ef4444' : pin.color}
                  strokeWidth="1.5"
                />
                <text x="226" y={pin.y + 4} fill="#cbd5e1" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  {pin.label}
                </text>
                <text
                  x="112"
                  y={pin.y + 4}
                  textAnchor="end"
                  fill={pin.active ? pin.color : pin.hazard ? '#f87171' : '#94a3b8'}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pin.note}
                </text>
              </g>
            ))}

            {/* Right Header Pins */}
            {[
              { y: 100, label: 'GPIO 18', note: 'HC-SR04 ECHO (3.3V)', active: selectedPinId === 'pin-ultra', color: '#06b6d4', target: 'pin-ultra' as PinDomId },
              { y: 135, label: 'GPIO 5', note: 'HC-SR04 TRIG', active: selectedPinId === 'pin-ultra', color: '#06b6d4', target: 'pin-ultra' as PinDomId },
              { y: 205, label: 'GND', note: 'Common Ground', active: false, color: '#64748b', target: null },
            ].map((pin) => (
              <g
                key={pin.label}
                onClick={() => pin.target && setSelectedPinId(pin.target)}
                className={pin.target ? 'cursor-pointer' : ''}
              >
                <line
                  x1="435"
                  y1={pin.y}
                  x2="515"
                  y2={pin.y}
                  stroke={pin.active ? pin.color : '#334155'}
                  strokeWidth={pin.active ? 3 : 1.5}
                />
                <circle
                  cx="426"
                  cy={pin.y}
                  r="5.5"
                  fill={pin.active ? pin.color : '#1e293b'}
                  stroke={pin.color}
                  strokeWidth="1.5"
                />
                <text x="412" y={pin.y + 4} textAnchor="end" fill="#cbd5e1" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  {pin.label}
                </text>
                <text
                  x="524"
                  y={pin.y + 4}
                  fill={pin.active ? pin.color : '#94a3b8'}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pin.note}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Right: #pin-info Inspector Panel */}
      <div id="pin-info" className="lg:col-span-5 border border-slate-800 bg-[#0E1624] rounded-lg p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="text-xs font-mono text-cyan-400">{activeSpec.gpio}</div>
            <h3 className="mt-1 text-lg font-semibold text-slate-100">{activeSpec.name}</h3>
            <p className="mt-0.5 text-xs text-slate-400">{activeSpec.component}</p>
          </div>
          <Info className="h-5 w-5 text-slate-500 shrink-0" />
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs">
          <div className="bg-[#0B121F] border border-slate-800/80 rounded-md p-3">
            <div className="text-slate-400">Signal Profile</div>
            <div className="mt-1 font-mono text-slate-100">{activeSpec.signalType}</div>
          </div>
          <div className="bg-[#0B121F] border border-slate-800/80 rounded-md p-3">
            <div className="text-slate-400">Power &amp; Logic Levels</div>
            <div className="mt-1 font-mono text-slate-100">{activeSpec.voltage}</div>
          </div>
        </div>

        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <p>{activeSpec.summary}</p>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-100">Wiring Guide: </span>
              {activeSpec.wiringNote}
            </div>
          </div>
          <div className="flex items-start gap-2.5 text-xs text-amber-200/90 leading-relaxed bg-amber-500/10 border border-amber-500/30 rounded-md p-3">
            <AlertOctagon className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-300">Hardware Safety: </span>
              {activeSpec.safetyNote}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
