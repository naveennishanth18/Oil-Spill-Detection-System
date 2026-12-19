import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Waves,
} from 'lucide-react';
import { playAlarmBeep, playCleanChime } from '../utils/audio';

export interface SimState {
  leaking: boolean;
  boom: boolean;
  alert: boolean;
  alertBy: string | null;
  oilX: number;
  oilY: number;
  oilRadius: number;
  boomX: number;
  boomY: number;
  adcVal: number;
  ultraDistCm: number;
  servoAngle: number;
  phaseLabel: string;
}

interface TelemetrySample {
  t: number;
  adc: number;
  ultraCm: number;
}

interface LogEntry {
  id: number;
  time: string;
  level: 'nominal' | 'warn' | 'alert' | 'clean';
  message: string;
}

interface SimulationTabProps {
  muted: boolean;
  onAlertStateChange: (alertActive: boolean, label: string) => void;
}

const INITIAL_SIM: SimState = {
  leaking: false,
  boom: false,
  alert: false,
  alertBy: null,
  oilX: 430,
  oilY: 235,
  oilRadius: 0,
  boomX: 430,
  boomY: 235,
  adcVal: 320,
  ultraDistCm: 28.4,
  servoAngle: 0,
  phaseLabel: 'Nominal Surveillance',
};

const ADC_TRIGGER = 1800;
const ADC_CLEAN = 900;
const ULTRA_ANOMALY_CM = 15.0;

function formatClock(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export const SimulationTab: React.FC<SimulationTabProps> = ({ muted, onAlertStateChange }) => {
  const [sim, setSim] = useState<SimState>(INITIAL_SIM);
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoStep, setDemoStep] = useState<string | null>(null);
  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);
  const [history, setHistory] = useState<TelemetrySample[]>(() =>
    Array.from({ length: 24 }, (_, idx) => ({
      t: idx,
      adc: 310 + Math.round(Math.sin(idx * 0.4) * 18),
      ultraCm: Number((28.4 + Math.cos(idx * 0.3) * 0.3).toFixed(1)),
    }))
  );
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 1,
      time: formatClock(),
      level: 'nominal',
      message: 'System booted · ADC1 GPIO 34 & HC-SR04 (GPIO 5/18) polling at 4 Hz.',
    },
  ]);

  const simRef = useRef<SimState>(sim);
  simRef.current = sim;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const demoTimersRef = useRef<number[]>([]);
  const logIdRef = useRef(2);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const appendLog = useCallback((level: LogEntry['level'], message: string) => {
    const id = logIdRef.current++;
    setLogs((prev) => [{ id, time: formatClock(), level, message }, ...prev].slice(0, 18));
  }, []);

  useEffect(() => {
    onAlertStateChange(sim.alert, sim.phaseLabel);
  }, [sim.alert, sim.phaseLabel, onAlertStateChange]);

  const triggerAlert = useCallback(
    (by: string) => {
      playAlarmBeep(mutedRef.current);
      setSim((prev) => {
        if (prev.alert && prev.alertBy === by) return prev;
        return {
          ...prev,
          alert: true,
          alertBy: by,
          boom: true,
          servoAngle: 90,
          boomX: prev.oilX,
          boomY: prev.oilY,
          phaseLabel: `Oil Spill Alert (${by})`,
        };
      });
      appendLog('alert', `triggerAlert("${by}") · 2250 Hz alarm active · Boom deployed to 90°.`);
    },
    [appendLog]
  );

  // Handles click-to-inject or programmatic spill injection, including repositioning active booms
  const injectOil = useCallback(
    (cx: number, cy: number) => {
      const clampedX = Math.max(260, Math.min(795, Math.round(cx)));
      const clampedY = Math.max(82, Math.min(358, Math.round(cy)));
      const prev = simRef.current;
      const wasBoomDeployed = prev.boom;
      const wasLeaking = prev.leaking;

      const nextAdc = Math.max(prev.adcVal, 2380);
      const nextUltra = 11.8;

      setSim((curr) => ({
        ...curr,
        leaking: true,
        oilX: clampedX,
        oilY: clampedY,
        oilRadius: Math.max(curr.oilRadius, 46),
        // Critical fix: if boom was already deployed, reposition boom center to follow new spill
        boomX: curr.boom ? clampedX : curr.boomX,
        boomY: curr.boom ? clampedY : curr.boomY,
        adcVal: nextAdc,
        ultraDistCm: nextUltra,
        phaseLabel: curr.boom ? 'Boom Repositioned · Spill Contained' : 'Hydrocarbon Plume Detected',
      }));

      if (wasBoomDeployed) {
        appendLog(
          'warn',
          `injectOil(${clampedX}, ${clampedY}) while boom active · Repositioned containment perimeter.`
        );
      } else if (wasLeaking) {
        appendLog(
          'warn',
          `injectOil(${clampedX}, ${clampedY}) while leaking · Spill plume relocated & intensified.`
        );
      } else {
        appendLog(
          'warn',
          `injectOil(${clampedX}, ${clampedY}) · #pipe-flow active · ADC=${nextAdc}, Ultra=${nextUltra} cm.`
        );
      }

      if (!prev.alert) {
        triggerAlert('ADC + HC-SR04');
      } else {
        playAlarmBeep(mutedRef.current);
      }
    },
    [appendLog, triggerAlert]
  );

  const togglePipelineLeak = useCallback(() => {
    const prev = simRef.current;
    const nextLeaking = !prev.leaking;
    if (nextLeaking) {
      setSim((curr) => ({
        ...curr,
        leaking: true,
        oilX: 255,
        oilY: 235,
        oilRadius: Math.max(curr.oilRadius, 34),
        adcVal: Math.max(curr.adcVal, 1940),
        ultraDistCm: 13.6,
        phaseLabel: 'Active Pipeline Leak',
      }));
      appendLog('warn', 'Subsea flange leak opened · #pipe-flow dash-offset stream active.');
    } else {
      setSim((curr) => ({
        ...curr,
        leaking: false,
        phaseLabel: curr.boom ? 'Containment Holding · Valve Closed' : 'Nominal Surveillance',
      }));
      appendLog('nominal', 'Pipeline isolation valve closed · #pipe-flow stream halted.');
    }
  }, [appendLog]);

  const runSkimmerCleanup = useCallback(() => {
    setSim((prev) => ({
      ...prev,
      leaking: false,
      oilRadius: 0,
      adcVal: 640, // Drops cleanly below ADC_CLEAN (< 900) hysteresis threshold
      ultraDistCm: 28.2,
      boom: false,
      alert: false,
      alertBy: null,
      servoAngle: 0,
      phaseLabel: 'CLEAN — Boom Retracted',
    }));
    playCleanChime(mutedRef.current);
    appendLog('clean', 'Skimmer remediation complete · ADC=640 (< 900) · CLEAN — Boom retracted to 0°.');
  }, [appendLog]);

  const clearDemoTimers = useCallback(() => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
  }, []);

  const resetSimulation = useCallback(() => {
    clearDemoTimers();
    setDemoRunning(false);
    setDemoStep(null);
    setSim(INITIAL_SIM);
    appendLog('nominal', 'Simulation reset to nominal baseline.');
  }, [appendLog, clearDemoTimers]);

  const runExpoDemo = useCallback(() => {
    clearDemoTimers();
    setDemoRunning(true);
    setSim(INITIAL_SIM);
    setDemoStep('1/5 · Nominal harbor baseline');
    appendLog('nominal', 'Expo Demo started · Stage 1: Nominal baseline.');

    const t1 = window.setTimeout(() => {
      setDemoStep('2/5 · Pipeline valve rupture (#pipe-flow active)');
      setSim((prev) => ({
        ...prev,
        leaking: true,
        oilX: 275,
        oilY: 235,
        oilRadius: 32,
        adcVal: 1450,
        ultraDistCm: 17.5,
        phaseLabel: 'Pipeline Leak Initiated',
      }));
      appendLog('warn', 'Expo Demo Stage 2 · #pipe-flow hydrocarbon stream active.');
    }, 1100);

    const t2 = window.setTimeout(() => {
      setDemoStep('3/5 · Threshold breach (ADC >= 1800, Ultra <= 15 cm)');
      injectOil(380, 230);
    }, 2600);

    const t3 = window.setTimeout(() => {
      setDemoStep('4/5 · Secondary drift relocation (boom tracks new center)');
      injectOil(520, 210);
    }, 4500);

    const t4 = window.setTimeout(() => {
      setDemoStep('5/5 · Skimmer cleanup & hysteresis retract (ADC < 900)');
      runSkimmerCleanup();
    }, 6700);

    const t5 = window.setTimeout(() => {
      setDemoRunning(false);
      setDemoStep(null);
    }, 8400);

    demoTimersRef.current = [t1, t2, t3, t4, t5];
  }, [appendLog, clearDemoTimers, injectOil, runSkimmerCleanup]);

  useEffect(() => {
    return () => clearDemoTimers();
  }, [clearDemoTimers]);

  // Continuous physics & telemetry sampling loop (pure state computation outside React updaters)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const prev = simRef.current;
      let nextRadius = prev.oilRadius;
      let nextAdc = prev.adcVal;
      let nextUltra = prev.ultraDistCm;
      let nextAlert = prev.alert;
      let nextBoom = prev.boom;
      let nextAngle = prev.servoAngle;
      let nextLabel = prev.phaseLabel;
      let nextBoomX = prev.boomX;
      let nextBoomY = prev.boomY;
      let triggeredNow = false;
      let retractedNow = false;

      if (prev.leaking) {
        const maxR = prev.boom ? 64 : 112;
        nextRadius = Math.min(maxR, prev.oilRadius + 1.4);
        nextAdc = Math.min(3890, prev.adcVal + 38 + Math.round((Math.random() - 0.3) * 20));
        nextUltra = Math.max(8.2, Number((prev.ultraDistCm - 0.15).toFixed(1)));
      } else if (prev.oilRadius > 0) {
        // Slight natural dispersion when valve closed
        nextAdc = Math.max(960, prev.adcVal - 6 + Math.round((Math.random() - 0.5) * 14));
      } else {
        nextAdc = Math.max(260, Math.min(420, prev.adcVal + Math.round((Math.random() - 0.5) * 16)));
        nextUltra = Number((28.4 + (Math.random() - 0.5) * 0.4).toFixed(1));
      }

      // Auto-trigger check matching ESP32 loop() logic
      if ((nextAdc >= ADC_TRIGGER || nextUltra <= ULTRA_ANOMALY_CM) && !prev.boom) {
        nextBoom = true;
        nextAlert = true;
        nextAngle = 90;
        nextBoomX = prev.oilX;
        nextBoomY = prev.oilY;
        nextLabel = 'Oil Spill Alert';
        triggeredNow = true;
      }

      // Hysteresis cleanup check matching adcVal < 900 in .ino
      if (prev.boom && nextAdc < ADC_CLEAN && nextUltra > ULTRA_ANOMALY_CM) {
        nextBoom = false;
        nextAlert = false;
        nextAngle = 0;
        nextLabel = 'CLEAN — Boom Retracted';
        retractedNow = true;
      }

      setSim({
        ...prev,
        oilRadius: nextRadius,
        adcVal: nextAdc,
        ultraDistCm: nextUltra,
        alert: nextAlert,
        boom: nextBoom,
        servoAngle: nextAngle,
        boomX: nextBoomX,
        boomY: nextBoomY,
        phaseLabel: nextLabel,
      });

      setHistory((h) => [
        ...h.slice(-23),
        {
          t: (h[h.length - 1]?.t ?? 0) + 1,
          adc: nextAdc,
          ultraCm: nextUltra,
        },
      ]);

      if (triggeredNow) {
        playAlarmBeep(mutedRef.current);
        appendLog('alert', `Auto-trigger (ADC=${nextAdc}, Ultra=${nextUltra.toFixed(1)} cm) · Boom deployed to 90°.`);
      }
      if (retractedNow) {
        playCleanChime(mutedRef.current);
        appendLog('clean', `Hysteresis clean (ADC=${nextAdc} < ${ADC_CLEAN}) · CLEAN — Boom retracted to 0°.`);
      }
    }, 650);

    return () => window.clearInterval(interval);
  }, [appendLog]);

  // Periodic alarm pulse while sim.alert is true (unless muted)
  useEffect(() => {
    if (!sim.alert) return;
    const beepTimer = window.setInterval(() => {
      playAlarmBeep(mutedRef.current);
    }, 1800);
    return () => window.clearInterval(beepTimer);
  }, [sim.alert]);

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 880;
    const y = ((e.clientY - rect.top) / rect.height) * 440;
    if (x >= 185) {
      injectOil(x, y);
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 880);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 440);
    setCursorCoord({ x, y });
  };

  // Telemetry chart polyline points
  const chartPaths = useMemo(() => {
    const w = 420;
    const h = 110;
    const adcPts = history
      .map((pt, i) => {
        const px = (i / Math.max(1, history.length - 1)) * w;
        const py = h - Math.min(1, pt.adc / 4095) * (h - 14) - 6;
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(' ');
    const ultraPts = history
      .map((pt, i) => {
        const px = (i / Math.max(1, history.length - 1)) * w;
        const py = h - Math.min(1, pt.ultraCm / 35) * (h - 14) - 6;
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(' ');
    const trigY = h - (ADC_TRIGGER / 4095) * (h - 14) - 6;
    const cleanY = h - (ADC_CLEAN / 4095) * (h - 14) - 6;
    return { adcPts, ultraPts, trigY, cleanY, w, h };
  }, [history]);

  const boomDisplayRadius = Math.max(72, sim.oilRadius + 24);

  return (
    <div className="space-y-6">
      {/* Top Action & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-800 bg-[#0E1624] px-4 py-3 rounded-lg">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span
            id="hdr-led"
            className={`inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wide ${
              sim.alert ? 'text-red-400' : sim.leaking ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {sim.alert ? (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>ALERT ACTIVE · {sim.phaseLabel}</span>
              </>
            ) : sim.leaking ? (
              <>
                <Activity className="h-4 w-4 shrink-0" />
                <span>FLOW ACTIVE · {sim.phaseLabel}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>NOMINAL · {sim.phaseLabel}</span>
              </>
            )}
          </span>
          {demoStep && (
            <span className="text-xs font-mono text-cyan-300 border-l border-slate-700 pl-4">
              Expo Demo: {demoStep}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePipelineLeak}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              sim.leaking
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 hover:bg-amber-500/25'
                : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>{sim.leaking ? 'Close Pipeline Valve' : 'Open Pipeline Leak'}</span>
          </button>

          <button
            type="button"
            onClick={runSkimmerCleanup}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
          >
            <Waves className="h-3.5 w-3.5" />
            <span>Skim & Clean Oil</span>
          </button>

          <button
            type="button"
            onClick={runExpoDemo}
            disabled={demoRunning}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{demoRunning ? 'Demo Running…' : 'Run Expo Demo'}</span>
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage: Interactive Marine Basin + Side Telemetry Column */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left/Center Canvas Stage */}
        <div className="xl:col-span-8 flex flex-col border border-slate-800 bg-[#0B121F] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80 bg-[#0E1624] text-xs text-slate-400">
            <span>Harbor Containment Basin · Click anywhere in open water to call injectOil(cx, cy)</span>
            <span className="font-mono tabular-nums text-slate-300">
              {cursorCoord ? `X:${cursorCoord.x} · Y:${cursorCoord.y}` : 'X:— · Y:—'}
            </span>
          </div>

          <div className="relative flex-1 min-h-[340px]">
            <svg
              ref={svgRef}
              viewBox="0 0 880 440"
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMove}
              onMouseLeave={() => setCursorCoord(null)}
              className="w-full h-full block cursor-crosshair select-none"
              role="img"
              aria-label="Interactive marine oil spill simulation basin"
            >
              <defs>
                <pattern id="bathymetric-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#162235" strokeWidth="1" />
                </pattern>
                <radialGradient id="oil-slick-grad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#1e1b18" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="#78350f" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.28" />
                </radialGradient>
              </defs>

              {/* Basin Water Backdrop */}
              <rect x="0" y="0" width="880" height="440" fill="#091322" />
              <rect x="0" y="0" width="880" height="440" fill="url(#bathymetric-grid)" />

              {/* Left Industrial Pier / Pipeline Manifold */}
              <rect x="0" y="0" width="180" height="440" fill="#111A2B" />
              <line x1="180" y1="0" x2="180" y2="440" stroke="#334155" strokeWidth="2" />
              <text x="20" y="34" fill="#94a3b8" fontSize="11" fontFamily="JetBrains Mono, monospace">
                SHORE MANIFOLD
              </text>

              {/* Subsea Transfer Pipe */}
              <path
                d="M 24 235 L 180 235 L 250 235"
                fill="none"
                stroke="#334155"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 24 235 L 180 235 L 250 235"
                fill="none"
                stroke="#1e293b"
                strokeWidth="10"
                strokeLinecap="round"
              />

              {/* #pipe-flow Orange Dashed Flow Line with active @keyframes stroke-dashoffset */}
              <path
                id="pipe-flow"
                d="M 28 235 L 246 235"
                fill="none"
                stroke={sim.leaking ? '#f59e0b' : '#475569'}
                strokeWidth="4"
                strokeDasharray="10 6"
                strokeLinecap="round"
                className={sim.leaking ? 'pipe-flow-active' : ''}
              />

              {/* Valve Housing */}
              <rect x="135" y="213" width="32" height="44" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <circle cx="151" cy="235" r="8" fill={sim.leaking ? '#f59e0b' : '#10b981'} />
              <text x="24" y="272" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                #pipe-flow · {sim.leaking ? 'ACTIVE LEAK' : 'ISOLATED'}
              </text>

              {/* Floating Sensor Buoy (ADC + HC-SR04) */}
              <g transform="translate(215, 75)">
                <rect x="-14" y="-14" width="28" height="28" rx="4" fill="#0f172a" stroke="#06b6d4" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="5" fill={sim.alert ? '#ef4444' : '#06b6d4'} />
                <text x="22" y="-2" fill="#cbd5e1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  BUOY · GPIO 34 + HC-SR04
                </text>
                <text x="22" y="12" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  ADC {sim.adcVal} · {sim.ultraDistCm.toFixed(1)} cm
                </text>
              </g>

              {/* Ultrasonic Scan Cone toward spill */}
              {sim.oilRadius > 0 && (
                <line
                  x1="215"
                  y1="89"
                  x2={sim.oilX}
                  y2={sim.oilY}
                  stroke="#06b6d4"
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              )}

              {/* Oil Slick Plume */}
              {sim.oilRadius > 0 && (
                <g>
                  <ellipse
                    cx={sim.oilX}
                    cy={sim.oilY}
                    rx={sim.oilRadius * 1.15}
                    ry={sim.oilRadius * 0.88}
                    fill="url(#oil-slick-grad)"
                  />
                  <circle cx={sim.oilX} cy={sim.oilY} r="4" fill="#f59e0b" />
                  <text
                    x={sim.oilX}
                    y={sim.oilY + sim.oilRadius * 0.88 + 16}
                    textAnchor="middle"
                    fill="#fbbf24"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    SPILL ({sim.oilX}, {sim.oilY})
                  </text>
                </g>
              )}

              {/* Automated Containment Boom (Repositions dynamically to boomX, boomY!) */}
              {sim.boom ? (
                <g>
                  {/* Tether arm from shore winch to dynamic boom center */}
                  <line
                    x1="180"
                    y1="140"
                    x2={Math.max(184, sim.boomX - boomDisplayRadius)}
                    y2={sim.boomY}
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                  {/* Containment Perimeter Ring */}
                  <circle
                    cx={sim.boomX}
                    cy={sim.boomY}
                    r={boomDisplayRadius}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="6"
                    strokeDasharray="14 6"
                  />
                  <circle
                    cx={sim.boomX}
                    cy={sim.boomY}
                    r={boomDisplayRadius + 6}
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                  />
                  <text
                    x={sim.boomX}
                    y={sim.boomY - boomDisplayRadius - 10}
                    textAnchor="middle"
                    fill="#34d399"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    BOOM LOCKED (90°) · ({sim.boomX}, {sim.boomY})
                  </text>
                </g>
              ) : (
                <g transform="translate(180, 140)">
                  <line x1="0" y1="0" x2="26" y2="-45" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
                  <text x="34" y="-38" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
                    BOOM RETRACTED (0°)
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* Right Telemetry & Chart Deck */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* 4 Live Sensor Readouts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-slate-800 bg-[#0E1624] rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Oil Sensor (GPIO 34)</div>
              <div
                className={`mt-1 text-2xl font-mono font-bold tabular-nums ${
                  sim.adcVal >= ADC_TRIGGER
                    ? 'text-red-400'
                    : sim.adcVal >= ADC_CLEAN
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {sim.adcVal} <span className="text-xs font-normal text-slate-500">ADC</span>
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
                Trig &ge; {ADC_TRIGGER} · Clean &lt; {ADC_CLEAN}
              </div>
            </div>

            <div className="border border-slate-800 bg-[#0E1624] rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-400">HC-SR04 (GPIO 5/18)</div>
              <div
                className={`mt-1 text-2xl font-mono font-bold tabular-nums ${
                  sim.ultraDistCm <= ULTRA_ANOMALY_CM ? 'text-amber-300' : 'text-cyan-300'
                }`}
              >
                {sim.ultraDistCm.toFixed(1)} <span className="text-xs font-normal text-slate-500">cm</span>
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
                Anomaly &le; {ULTRA_ANOMALY_CM.toFixed(1)} cm
              </div>
            </div>

            <div className="border border-slate-800 bg-[#0E1624] rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Boom Servo (GPIO 13)</div>
              <div className="mt-1 text-2xl font-mono font-bold tabular-nums text-slate-100">
                {sim.servoAngle}°
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500">
                {sim.boom ? 'Deployed Perimeter' : 'Harbor Retracted'}
              </div>
            </div>

            <div className="border border-slate-800 bg-[#0E1624] rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Buzzer (GPIO 26)</div>
              <div
                className={`mt-1 text-2xl font-mono font-bold tabular-nums ${
                  sim.alert ? (muted ? 'text-amber-300' : 'text-red-400') : 'text-slate-300'
                }`}
              >
                {sim.alert ? (muted ? 'MUTED' : '2250 Hz') : 'IDLE'}
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500">
                {sim.alert ? 'tone() Active' : 'noTone() Safe'}
              </div>
            </div>
          </div>

          {/* Dual-Sensor Live Trend Chart */}
          <div className="border border-slate-800 bg-[#0E1624] rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">ADC &amp; Ultrasonic Telemetry</span>
              <span className="text-[11px] font-mono text-slate-500">
                <span className="text-amber-400">ADC</span> · <span className="text-cyan-400">Dist</span>
              </span>
            </div>
            <svg viewBox={`0 0 ${chartPaths.w} ${chartPaths.h}`} className="w-full h-28 block">
              <line
                x1="0"
                y1={chartPaths.trigY}
                x2={chartPaths.w}
                y2={chartPaths.trigY}
                stroke="#ef4444"
                strokeOpacity="0.45"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1={chartPaths.cleanY}
                x2={chartPaths.w}
                y2={chartPaths.cleanY}
                stroke="#10b981"
                strokeOpacity="0.45"
                strokeDasharray="4 4"
              />
              <polyline fill="none" stroke="#f59e0b" strokeWidth="2" points={chartPaths.adcPts} />
              <polyline fill="none" stroke="#06b6d4" strokeWidth="1.75" points={chartPaths.ultraPts} />
            </svg>
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
              <span>Red dashed: Trigger 1800</span>
              <span>Green dashed: Clean &lt; 900</span>
            </div>
          </div>

          {/* Event Transition Log */}
          <div className="flex-1 border border-slate-800 bg-[#0E1624] rounded-lg p-3.5 flex flex-col min-h-[160px]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">Controller Event Log</span>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">{logs.length} events</span>
            </div>
            <div className="space-y-1.5 overflow-y-auto max-h-44 pr-1">
              {logs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2 text-xs leading-relaxed">
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">{entry.time}</span>
                  <span
                    className={
                      entry.level === 'alert'
                        ? 'text-red-300'
                        : entry.level === 'warn'
                        ? 'text-amber-300'
                        : entry.level === 'clean'
                        ? 'text-emerald-300'
                        : 'text-slate-300'
                    }
                  >
                    {entry.message}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Verification Note */}
      <div className="border border-slate-800/90 bg-[#0E1624] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>
            Try clicking two different locations in the basin sequentially while the boom is deployed to verify dynamic{' '}
            <code className="text-cyan-300">injectOil(cx, cy)</code> boom repositioning.
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-500 font-mono">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span>Hysteresis retract triggers at ADC &lt; 900</span>
        </div>
      </div>
    </div>
  );
};
