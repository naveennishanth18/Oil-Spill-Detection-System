import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AUDIT_FINDINGS, AuditRecord } from '../data/aquashieldData';

type AreaFilter = 'All' | AuditRecord['area'];

export const AuditTab: React.FC = () => {
  const [area, setArea] = useState<AreaFilter>('All');
  const areas: AreaFilter[] = ['All', 'Hardware', 'Firmware', 'Simulation', 'UX & Browser'];

  const filtered = useMemo(
    () => (area === 'All' ? AUDIT_FINDINGS : AUDIT_FINDINGS.filter((item) => item.area === area)),
    [area]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-800 bg-[#0E1624] rounded-lg px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {areas.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setArea(item)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                area === item
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'bg-[#0B121F] text-slate-300 border border-slate-800 hover:text-white'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          <span className="tabular-nums">{AUDIT_FINDINGS.length} / {AUDIT_FINDINGS.length} Audit Items Resolved</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item, idx) => (
          <div
            key={item.id}
            className="border border-slate-800 bg-[#0E1624] rounded-lg p-5 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-400">
                <span>
                  {String(idx + 1).padStart(2, '0')} · {item.area}
                </span>
                <span className="text-emerald-400">Verified Fixed</span>
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-100">{item.title}</h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                <span className="font-semibold text-slate-300">Finding: </span>
                {item.issue}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 text-xs text-cyan-200/90 leading-relaxed">
              <span className="font-semibold text-cyan-300">Resolution: </span>
              {item.resolution}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
