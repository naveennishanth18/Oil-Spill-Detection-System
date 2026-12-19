import React, { useMemo, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { BOM_PRICE_META, BomItem, INITIAL_BOM_ITEMS } from '../data/aquashieldData';

type CategoryFilter = 'All' | BomItem['category'];

export const BomTab: React.FC = () => {
  const [items, setItems] = useState<BomItem[]>(INITIAL_BOM_ITEMS);
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

  const categories: CategoryFilter[] = ['All', 'Compute', 'Sensors', 'Actuators', 'Power & Mechanical'];

  const visibleItems = useMemo(
    () => (filter === 'All' ? items : items.filter((item) => item.category === filter)),
    [filter, items]
  );

  const totalCost = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + item.qty * (currency === 'INR' ? item.unitCostInr : item.unitCostUsd),
        0
      ),
    [currency, items]
  );

  const totalUnits = useMemo(() => items.reduce((sum, item) => sum + item.qty, 0), [items]);

  const updateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
    );
  };

  const updateUnitPrice = (id: string, raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? currency === 'INR'
            ? { ...item, unitCostInr: parsed }
            : { ...item, unitCostUsd: parsed }
          : item
      )
    );
  };

  const formatMoney = (val: number) =>
    currency === 'INR' ? `₹${val.toFixed(0)}` : `$${val.toFixed(2)}`;

  const fxEquivalent =
    currency === 'INR'
      ? `≈ $${(totalCost / BOM_PRICE_META.usdToInr).toFixed(2)} USD at ₹${BOM_PRICE_META.usdToInr}/$`
      : `≈ ₹${(totalCost * BOM_PRICE_META.usdToInr).toFixed(0)} INR at ₹${BOM_PRICE_META.usdToInr}/$`;

  return (
    <div className="space-y-5">
      {/* Market Benchmark Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-800 bg-[#0B121F] rounded-lg px-4 py-2.5 text-xs text-slate-400">
        <div>
          <span className="text-slate-200 font-medium">Market Benchmark: {BOM_PRICE_META.asOf}</span>
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          <span>{currency === 'INR' ? BOM_PRICE_META.inrSource : BOM_PRICE_META.usdSource}</span>
        </div>
        <div className="font-mono text-cyan-300 tabular-nums">
          FX Spot: 1 USD = ₹{BOM_PRICE_META.usdToInr}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-800 bg-[#0E1624] rounded-lg px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'bg-[#0B121F] text-slate-300 border border-slate-800 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-0.5 bg-[#0B121F] border border-slate-800 rounded-md">
            {(['INR', 'USD'] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => setCurrency(curr)}
                className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                  currency === curr ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {curr === 'INR' ? 'INR (India)' : 'USD (US)'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setItems(INITIAL_BOM_ITEMS)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset BOM</span>
          </button>
        </div>
      </div>

      {/* BOM Table */}
      <div className="border border-slate-800 bg-[#0E1624] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B121F] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Component</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Pinout Ref</th>
                <th className="py-3 px-4 text-right">Unit Cost ({currency})</th>
                <th className="py-3 px-4 text-center">Qty</th>
                <th className="py-3 px-4 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {visibleItems.map((item) => {
                const unitPrice = currency === 'INR' ? item.unitCostInr : item.unitCostUsd;
                const subtotal = unitPrice * item.qty;
                return (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-100">{item.part}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{item.notes}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">{item.category}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-cyan-300 whitespace-nowrap">
                      {item.gpioRef}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <span className="text-slate-500">{currency === 'INR' ? '₹' : '$'}</span>
                        <input
                          type="number"
                          min={0}
                          step={currency === 'INR' ? 1 : 0.01}
                          value={unitPrice}
                          onChange={(e) => updateUnitPrice(item.id, e.target.value)}
                          aria-label={`Unit cost for ${item.part} in ${currency}`}
                          className="w-20 text-right bg-[#0B121F] border border-slate-700 rounded px-2 py-1 text-xs font-mono text-slate-100 tabular-nums focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center justify-center gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          aria-label={`Decrease quantity for ${item.part}`}
                          className="h-7 w-7 inline-flex items-center justify-center rounded border border-slate-700 bg-[#0B121F] text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs tabular-nums text-slate-100">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          aria-label={`Increase quantity for ${item.part}`}
                          className="h-7 w-7 inline-flex items-center justify-center rounded border border-slate-700 bg-[#0B121F] text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold text-slate-100 tabular-nums whitespace-nowrap">
                      {formatMoney(subtotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-t border-slate-800 bg-[#0B121F]">
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Total Parts: <span className="text-slate-200 font-semibold">{totalUnits}</span> units across{' '}
            {items.length} line items
          </div>
          <div className="text-right">
            <div className="text-sm font-mono tabular-nums">
              <span className="text-slate-400 mr-2">Estimated Prototype Total:</span>
              <span className="text-xl font-bold text-emerald-400">{formatMoney(totalCost)}</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">{fxEquivalent}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
