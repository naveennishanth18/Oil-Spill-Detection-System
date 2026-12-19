import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ShieldCheck } from 'lucide-react';
import { FirmwareConfig, generateInoSketch } from '../data/aquashieldData';

const DEFAULT_CFG: FirmwareConfig = {
  buzzerPin: 26,
  adcTrigger: 1800,
  adcClean: 900,
  ultraAnomalyCm: 15.0,
  servoMinUs: 500,
  servoMaxUs: 2400,
  autoRetract: true,
};

export const FirmwareTab: React.FC = () => {
  const [cfg, setCfg] = useState<FirmwareConfig>(DEFAULT_CFG);
  const [copied, setCopied] = useState(false);
  const [downloadedAt, setDownloadedAt] = useState<string | null>(null);

  const inoSource = useMemo(() => generateInoSketch(cfg), [cfg]);
  const lines = useMemo(() => inoSource.split('\n'), [inoSource]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inoSource);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard permissions are restricted
    }
  };

  // Safe downloadIno(): defers URL.revokeObjectURL via setTimeout so browsers never abort the Blob transfer
  const downloadIno = () => {
    const blob = new Blob([inoSource], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AquaShield.ino';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
    setDownloadedAt(new Date().toLocaleTimeString([], { hour12: false }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Firmware Configurator */}
      <div className="lg:col-span-4 border border-slate-800 bg-[#0E1624] rounded-lg p-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Firmware Parameter Tuning</h3>
          <p className="mt-1 text-xs text-slate-400">
            Adjust thresholds and pin assignments; the Arduino sketch updates live below.
          </p>
        </div>

        <div className="space-y-4">
          {/* Buzzer GPIO Selection (Safe 26 or 27, never 12) */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Alarm Buzzer Pin (Strapping-Safe)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {([26, 27] as const).map((pin) => (
                <button
                  key={pin}
                  type="button"
                  onClick={() => setCfg((prev) => ({ ...prev, buzzerPin: pin }))}
                  className={`py-2 px-3 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                    cfg.buzzerPin === pin
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300'
                      : 'bg-[#0B121F] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  GPIO {pin}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              GPIO 12 (MTDI) is excluded to prevent 1.8V flash voltage boot failures.
            </p>
          </div>

          {/* ADC Trigger Threshold */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="adc-trigger" className="font-medium text-slate-300">
                Spill Trigger Threshold
              </label>
              <span className="font-mono tabular-nums text-amber-300">{cfg.adcTrigger} ADC</span>
            </div>
            <input
              id="adc-trigger"
              type="range"
              min={1200}
              max={3200}
              step={50}
              value={cfg.adcTrigger}
              onChange={(e) => setCfg((prev) => ({ ...prev, adcTrigger: Number(e.target.value) }))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* ADC Clean Hysteresis */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="adc-clean" className="font-medium text-slate-300">
                Clean Water Hysteresis (&lt;)
              </label>
              <span className="font-mono tabular-nums text-emerald-300">{cfg.adcClean} ADC</span>
            </div>
            <input
              id="adc-clean"
              type="range"
              min={400}
              max={1100}
              step={25}
              value={cfg.adcClean}
              onChange={(e) => setCfg((prev) => ({ ...prev, adcClean: Number(e.target.value) }))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          {/* HC-SR04 Ultrasonic Threshold */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ultra-cm" className="font-medium text-slate-300">
                HC-SR04 Surface Anomaly (&le;)
              </label>
              <span className="font-mono tabular-nums text-cyan-300">{cfg.ultraAnomalyCm.toFixed(1)} cm</span>
            </div>
            <input
              id="ultra-cm"
              type="range"
              min={5}
              max={25}
              step={0.5}
              value={cfg.ultraAnomalyCm}
              onChange={(e) => setCfg((prev) => ({ ...prev, ultraAnomalyCm: Number(e.target.value) }))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Auto-Retract Toggle */}
          <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800 cursor-pointer">
            <span className="text-xs text-slate-300">Auto-retract boom when ADC &lt; {cfg.adcClean}</span>
            <input
              type="checkbox"
              checked={cfg.autoRetract}
              onChange={(e) => setCfg((prev) => ({ ...prev, autoRetract: e.target.checked }))}
              className="h-4 w-4 accent-cyan-500 cursor-pointer"
            />
          </label>
        </div>

        {/* Checklist Summary */}
        <div className="border-t border-slate-800 pt-4 space-y-2 text-xs text-slate-400">
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Includes HC-SR04 GPIO 5/18 readUltrasonicCm()</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>ESP32Servo 50Hz · 500–2400 µs pulse calibration</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>tone(2250 Hz) drives active &amp; passive buzzers</span>
          </div>
        </div>
      </div>

      {/* Right: Code Viewer + Safe Download */}
      <div className="lg:col-span-8 border border-slate-800 bg-[#0B121F] rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-[#0E1624]">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
            <span>AquaShield.ino</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400 tabular-nums">{lines.length} lines</span>
            {downloadedAt && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-emerald-400">Downloaded at {downloadedAt}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Sketch'}</span>
            </button>
            <button
              type="button"
              onClick={downloadIno}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .ino</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[560px] overflow-y-auto p-4 text-xs leading-relaxed font-mono">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30">
                  <td className="select-none pr-4 text-right text-slate-600 tabular-nums w-10 align-top">
                    {idx + 1}
                  </td>
                  <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
