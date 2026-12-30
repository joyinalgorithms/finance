import React, { useState } from 'react';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';
import { BudgetAllocation, IncomePlan, Expense, FundSource, ExpenseCategory } from '../../types/finance';
import { CreditCard, Banknote, TrendingDown, ArrowUpRight, PieChart, Sparkles } from 'lucide-react';
import { addMoney, roundMoney } from '../../utils/financeMath';

// Light color palette (Soft, modern, luminous tones)
export const LIGHT_PALETTE = [
  '#38BDF8', // Soft Sky Blue
  '#4ADE80', // Mint Sage
  '#FB923C', // Soft Coral Peach
  '#A78BFA', // Lavender
  '#FACC15', // Soft Buttercup
  '#FB7185', // Soft Rose
  '#2DD4BF', // Turquoise Mint
  '#818CF8', // Periwinkle
  '#F472B6', // Light Blossom
  '#94A3B8', // Slate Mist
];

interface BalanceDataPoint {
  date: string;
  dayLabel: string;
  balance: number;
  expenses: number;
}

interface BalanceTrendChartProps {
  data: BalanceDataPoint[];
  currentBalance: number;
}

export const BalanceTrendChart: React.FC<BalanceTrendChartProps> = ({ data, currentBalance }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-zinc-400 text-sm">
        No balance history available yet.
      </div>
    );
  }

  const width = 800;
  const height = 240;
  const padding = { top: 20, right: 30, bottom: 35, left: 60 };

  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const minVal = Math.min(...data.map(d => d.balance)) * 0.95;
  const maxVal = Math.max(...data.map(d => d.balance)) * 1.05;
  const valRange = maxVal - minVal || 1;

  const points = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * chartW;
    const y = padding.top + chartH - ((d.balance - minVal) / valRange) * chartH;
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[i - 1];
    const cx1 = prev.x + (pt.x - prev.x) / 2;
    const cy1 = prev.y;
    const cx2 = prev.x + (pt.x - prev.x) / 2;
    const cy2 = pt.y;
    return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`;

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  return (
    <div className="relative w-full">
      {/* Legend & Hover Header */}
      <div className="flex items-center justify-between mb-3 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
            <span className="text-zinc-600 dark:text-zinc-400">Net Liquid Worth</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80]" />
            <span className="text-zinc-600 dark:text-zinc-400">Daily Cash Outflows</span>
          </div>
        </div>

        {activePoint && (
          <div className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100 font-medium">
            {activePoint.data.dayLabel}:{' '}
            <span className="font-bold text-[#0284C7] dark:text-[#38BDF8]">
              {formatCurrency(activePoint.data.balance)}
            </span>
            {activePoint.data.expenses > 0 && (
              <span className="ml-2 text-rose-500 font-semibold">
                (-{formatCurrency(activePoint.data.expenses)})
              </span>
            )}
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-56 select-none overflow-visible"
        >
          <defs>
            <linearGradient id="lightPaletteGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#86EFAC" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#86EFAC" stopOpacity="0.0" />
            </linearGradient>

            <linearGradient id="lightStrokeGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="60%" stopColor="#2DD4BF" />
              <stop offset="100%" stopColor="#4ADE80" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
            const y = padding.top + chartH * pct;
            const val = maxVal - pct * valRange;
            return (
              <g key={idx}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="currentColor"
                  className="text-zinc-200 dark:text-zinc-800"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="text-[10px] fill-zinc-400 font-mono tabular-nums"
                >
                  ₱{Math.round(val / 1000)}k
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <path d={areaD} fill="url(#lightPaletteGradient)" />

          {/* Smooth Line */}
          <path
            d={pathD}
            fill="none"
            stroke="url(#lightStrokeGradient)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* X Axis Labels */}
          {points.map((pt, i) => {
            if (i % Math.ceil(points.length / 7) === 0 || i === points.length - 1) {
              return (
                <text
                  key={i}
                  x={pt.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="text-[10px] fill-zinc-500 font-mono"
                >
                  {pt.data.dayLabel}
                </text>
              );
            }
            return null;
          })}

          {/* Daily Expense bars */}
          {points.map((pt, i) => {
            if (pt.data.expenses <= 0) return null;
            const barH = Math.min(32, (pt.data.expenses / 9000) * 32);
            return (
              <rect
                key={`bar-${i}`}
                x={pt.x - 2.5}
                y={padding.top + chartH - barH}
                width={5}
                height={barH}
                fill="#FB7185"
                opacity={0.85}
                rx={1.5}
              />
            );
          })}

          {/* Interactive Scrub Dots */}
          {points.map((pt, i) => (
            <g key={i}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIndex === i ? 5.5 : 3}
                fill={hoveredIndex === i ? '#38BDF8' : '#4ADE80'}
                stroke="#ffffff"
                strokeWidth={hoveredIndex === i ? 2 : 1}
                className="transition-all duration-150"
              />
              <rect
                x={pt.x - chartW / (data.length * 2)}
                y={padding.top}
                width={chartW / data.length}
                height={chartH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

interface CategorySpendingDonutProps {
  expenses: Expense[];
}

export const CategorySpendingDonut: React.FC<CategorySpendingDonutProps> = ({ expenses }) => {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  // Group expenses by category
  const categoryTotals = expenses
    .filter(expense => expense.category !== 'Savings & Investments')
    .reduce((acc, curr) => {
    acc[curr.category] = addMoney(acc[curr.category] || 0, curr.amount);
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(categoryTotals)
    .map(([cat, amt]) => ({ category: cat, amount: amt }))
    .sort((a, b) => b.amount - a.amount);

  const totalSpent = sortedCategories.reduce((sum, c) => addMoney(sum, c.amount), 0);

  if (totalSpent === 0) {
    return (
      <div className="py-8 text-center text-xs text-zinc-400">
        No expenses recorded yet for category analysis.
      </div>
    );
  }

  // Calculate SVG Pie/Donut Slices
  let cumulativeAngle = 0;
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const slices = sortedCategories.map((item, idx) => {
    const percentage = item.amount / totalSpent;
    const strokeDasharray = `${percentage * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativeAngle * circumference;
    cumulativeAngle += percentage;
    const color = LIGHT_PALETTE[idx % LIGHT_PALETTE.length];

    return {
      ...item,
      percentage: Math.round(percentage * 100),
      strokeDasharray,
      strokeDashoffset,
      color,
    };
  });

  const activeItem = slices.find(s => s.category === hoveredCategory) || slices[0];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
      {/* SVG Donut Visual */}
      <div className="sm:col-span-5 flex flex-col items-center justify-center relative">
        <svg viewBox="0 0 160 160" className="w-40 h-40 -rotate-90 select-none">
          {slices.map((slice) => (
            <circle
              key={slice.category}
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke={slice.color}
              strokeWidth={hoveredCategory === slice.category ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={slice.strokeDasharray}
              strokeDashoffset={slice.strokeDashoffset}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredCategory(slice.category)}
              onMouseLeave={() => setHoveredCategory(null)}
            />
          ))}
        </svg>

        {/* Center Donut Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <span className="text-[10px] text-zinc-400 uppercase font-mono">
            {activeItem.category.split(' ')[0]}
          </span>
          <span className="text-base font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {activeItem.percentage}%
          </span>
          <span className="text-[10px] text-zinc-500 font-mono">
            {formatCurrency(activeItem.amount)}
          </span>
        </div>
      </div>

      {/* Ranked Category List */}
      <div className="sm:col-span-7 space-y-2">
        {slices.slice(0, 5).map((slice) => (
          <div
            key={slice.category}
            onMouseEnter={() => setHoveredCategory(slice.category)}
            onMouseLeave={() => setHoveredCategory(null)}
            className={`p-2 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
              hoveredCategory === slice.category
                ? 'bg-zinc-100 dark:bg-zinc-800'
                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                {slice.category}
              </span>
            </div>
            <div className="font-mono tabular-nums text-right shrink-0">
              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                {formatCurrency(slice.amount)}
              </span>
              <span className="text-zinc-400 text-[11px] ml-1.5">
                ({slice.percentage}%)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface CashVsCreditProps {
  expenses: Expense[];
}

export const CashVsCreditBarometer: React.FC<CashVsCreditProps> = ({ expenses }) => {
  const cashAmount = expenses
    .filter(e => e.paymentMethod === 'cash' && e.category !== 'Savings & Investments')
    .reduce((sum, e) => addMoney(sum, e.amount), 0);

  const creditAmount = expenses
    .filter(e => e.paymentMethod !== 'cash' && e.category !== 'Savings & Investments')
    .reduce((sum, e) => addMoney(sum, e.amount), 0);

  const total = addMoney(cashAmount, creditAmount);
  const cashPct = total > 0 ? Math.round((cashAmount / total) * 100) : 0;
  const creditPct = total > 0 ? 100 - cashPct : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Banknote className="w-4 h-4 text-emerald-500" />
          <span className="font-medium text-zinc-800 dark:text-zinc-200">Cash / Debit:</span>
          <span className="font-mono tabular-nums font-bold text-zinc-900 dark:text-zinc-100">
            {formatCurrency(cashAmount)} ({cashPct}%)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-amber-500" />
          <span className="font-medium text-zinc-800 dark:text-zinc-200">Credit / BNPL:</span>
          <span className="font-mono tabular-nums font-bold text-zinc-900 dark:text-zinc-100">
            {formatCurrency(creditAmount)} ({creditPct}%)
          </span>
        </div>
      </div>

      {/* Split Barometer */}
      <div className="h-3 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
        <div
          style={{ width: `${cashPct}%` }}
          className="h-full bg-[#4ADE80] transition-all duration-300"
          title={`Cash Outflow: ${cashPct}%`}
        />
        <div
          style={{ width: `${creditPct}%` }}
          className="h-full bg-[#FB923C] transition-all duration-300"
          title={`Credit Outflow: ${creditPct}%`}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-zinc-500">
        <span>Settled directly from bank balance</span>
        <span>Charged to credit limit</span>
      </div>
    </div>
  );
};

interface DailyVelocityProps {
  expenses: Expense[];
  currentPeriodKey: string;
}

export const DailySpendingVelocity: React.FC<DailyVelocityProps> = ({
  expenses,
  currentPeriodKey,
}) => {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const [year, month] = currentPeriodKey.split('-').map(Number);
  const daysInPeriod = new Date(year, month, 0).getDate();
  const dailySpends = Array.from({ length: daysInPeriod }, (_, i) => {
    const day = i + 1;
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const dateKey = `${currentPeriodKey}-${dayStr}`;
    const amount = expenses
      .filter(e => e.date === dateKey && e.category !== 'Savings & Investments')
      .reduce((sum, e) => addMoney(sum, e.amount), 0);

    return { day, dateKey, amount };
  });

  const maxDaily = Math.max(...dailySpends.map(d => d.amount), 1);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>Daily Spend Velocity & Outflow Spikes</span>
        <span className="font-mono text-[11px]">Max Spike: {formatCurrency(maxDaily)}</span>
      </div>

      <div
        className="h-28 grid gap-1 items-end pt-4 pb-1 border-b border-zinc-200 dark:border-zinc-800"
        style={{ gridTemplateColumns: `repeat(${daysInPeriod}, minmax(0, 1fr))` }}
      >
        {dailySpends.map((d) => {
          const heightPct = Math.min(100, Math.max(4, (d.amount / maxDaily) * 100));
          const isSpike = d.amount > 3500;
          const isHovered = hoveredDay === d.day;

          return (
            <div
              key={d.day}
              className="flex flex-col items-center justify-end h-full relative group cursor-pointer"
              onMouseEnter={() => setHoveredDay(d.day)}
              onMouseLeave={() => setHoveredDay(null)}
            >
              {isHovered && d.amount > 0 && (
                <div className="absolute -top-10 z-20 px-2 py-1 bg-zinc-900 text-white text-[10px] font-mono rounded shadow-lg whitespace-nowrap pointer-events-none">
                  {formatDate(d.dateKey)}: {formatCurrency(d.amount)}
                </div>
              )}

              <div
                style={{ height: `${heightPct}%` }}
                className={`w-full rounded-t-xs transition-all ${
                  isSpike
                    ? 'bg-[#FB7185] hover:bg-[#F43F5E]'
                    : d.amount > 0
                    ? 'bg-[#38BDF8] hover:bg-[#0284C7]'
                    : 'bg-zinc-200 dark:bg-zinc-800'
                }`}
              />

              <span className="text-[9px] font-mono text-zinc-400 mt-1">
                {d.day % 4 === 0 ? d.day : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AllocationBreakdownChartProps {
  allocations: BudgetAllocation[];
  totalIncome: number;
}

export const AllocationBreakdownChart: React.FC<AllocationBreakdownChartProps> = ({
  allocations,
  totalIncome,
}) => {
  const [activeAllocId, setActiveAllocId] = useState<string | null>(null);

  if (!allocations || allocations.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-zinc-400 text-sm">
        No budget allocations planned.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Visual Stacked Bar representing 100% */}
      <div>
        <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
          <span>Allocation Proportion (% of Total Salary)</span>
          <span className="font-mono tabular-nums">
            {allocations.reduce((sum, a) => sum + a.percentage, 0)}% Planned
          </span>
        </div>
        <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-zinc-100 dark:bg-zinc-800">
          {allocations.map((alloc, idx) => {
            const color = LIGHT_PALETTE[idx % LIGHT_PALETTE.length];
            return (
              <div
                key={alloc.id}
                style={{ width: `${alloc.percentage}%`, backgroundColor: color }}
                className="h-full transition-all duration-300 cursor-pointer"
                onMouseEnter={() => setActiveAllocId(alloc.id)}
                onMouseLeave={() => setActiveAllocId(null)}
                title={`${alloc.name}: ${alloc.percentage}%`}
              />
            );
          })}
        </div>
      </div>

      {/* Progress Cards per Allocation Envelope */}
      <div className="space-y-3 pt-1">
        {allocations.map((alloc, idx) => {
          const color = LIGHT_PALETTE[idx % LIGHT_PALETTE.length];
          const spentPct = alloc.targetAmount > 0 
            ? Math.min(100, Math.round((alloc.spentAmount / alloc.targetAmount) * 100))
            : 0;
          const isOver = alloc.spentAmount > alloc.targetAmount;
          const remaining = roundMoney(alloc.targetAmount - alloc.spentAmount);

          return (
            <div
              key={alloc.id}
              className={`p-3 rounded-xl border transition-all ${
                activeAllocId === alloc.id
                  ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800/40'
                  : 'border-zinc-200 dark:border-zinc-800/80'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {alloc.name}
                  </span>
                  <span className="text-zinc-400">({alloc.percentage}%)</span>
                </div>
                <div className="font-mono tabular-nums text-right">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(alloc.spentAmount)}
                  </span>
                  <span className="text-zinc-400"> / {formatCurrency(alloc.targetAmount)}</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${spentPct}%`,
                    backgroundColor: isOver ? '#EF4444' : color,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1 font-mono tabular-nums">
                <span>{spentPct}% utilized</span>
                <span className={isOver ? 'text-red-500 font-medium' : 'text-zinc-500'}>
                  {isOver
                    ? `Over by ${formatCurrency(Math.abs(remaining))}`
                    : `${formatCurrency(remaining)} remaining`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AnnualHistoricalChartProps {
  incomePlans: IncomePlan[];
}

export const AnnualHistoricalChart: React.FC<AnnualHistoricalChartProps> = ({ incomePlans }) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const sortedPlans = [...incomePlans]
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
    .slice(-12);
  if (sortedPlans.length === 0) return null;

  const maxIncome = Math.max(
    ...sortedPlans.map(plan => addMoney(plan.salary, plan.additionalIncome)),
    1,
  ) * 1.15;
  const legendAllocations = sortedPlans[sortedPlans.length - 1].allocations || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {legendAllocations.map((allocation, index) => (
            <div key={allocation.id} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: allocation.color || LIGHT_PALETTE[index % LIGHT_PALETTE.length] }}
              />
              <span className="text-zinc-600 dark:text-zinc-400">{allocation.name}</span>
            </div>
          ))}
        </div>
        <div className="text-zinc-500 text-[11px]">
          Annual Overview
        </div>
      </div>

      {/* Bar Chart Container */}
      <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-48 pt-6 pb-2 border-b border-zinc-200 dark:border-zinc-800">
        {sortedPlans.map(plan => {
          const planIncome = addMoney(plan.salary, plan.additionalIncome);
          const heightPct = Math.min(100, (planIncome / maxIncome) * 100);
          const monthShort = plan.periodLabel.split(' ')[0].substring(0, 3);
          const isHovered = hoveredMonth === plan.periodKey;

          return (
            <div
              key={plan.periodKey}
              className="flex flex-col items-center h-full justify-end group relative cursor-pointer"
              onMouseEnter={() => setHoveredMonth(plan.periodKey)}
              onMouseLeave={() => setHoveredMonth(null)}
            >
              {isHovered && (
                <div className="absolute -top-16 z-20 px-2.5 py-1.5 bg-zinc-900 text-white text-[11px] rounded-lg shadow-xl whitespace-nowrap pointer-events-none">
                  <div className="font-semibold">{plan.periodLabel}</div>
                  <div className="font-mono tabular-nums text-zinc-300">Income: {formatCurrency(planIncome)}</div>
                  {(plan.allocations || []).map((allocation, index) => (
                    <div key={allocation.id} className="font-mono tabular-nums text-zinc-300">
                      {allocation.name}: {formatCurrency(allocation.targetAmount)}
                      <span className="text-zinc-400"> ({allocation.percentage}%)</span>
                    </div>
                  ))}
                </div>
              )}

              <div
                style={{ height: `${heightPct}%` }}
                className={`w-full max-w-[28px] rounded-t-md overflow-hidden flex flex-col justify-end transition-all ${
                  isHovered ? 'scale-105 opacity-100 ring-2 ring-zinc-400' : 'opacity-90'
                }`}
              >
                {(plan.allocations || []).map((allocation, index) => (
                  <div
                    key={allocation.id}
                    style={{
                      height: `${Math.max(0, allocation.percentage)}%`,
                      backgroundColor: allocation.color || LIGHT_PALETTE[index % LIGHT_PALETTE.length],
                    }}
                    className="w-full"
                    title={`${allocation.name}: ${allocation.percentage}%`}
                  />
                ))}
              </div>

              <span className={`text-[10px] mt-2 font-mono transition-colors ${
                isHovered ? 'text-zinc-950 dark:text-white font-bold' : 'text-zinc-500'
              }`}>
                {monthShort}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface MonthlyOverviewGroupedChartProps {
  incomePlans: IncomePlan[];
  expenses: Expense[];
}

export const MonthlyOverviewGroupedChart: React.FC<MonthlyOverviewGroupedChartProps> = ({
  incomePlans,
  expenses,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const displayPlans = [...incomePlans]
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
    .slice(-3);

  const maxVal = 12000;

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#38BDF8]" />
            <span className="text-zinc-600 dark:text-zinc-400">Income</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FB923C]" />
            <span className="text-zinc-600 dark:text-zinc-400">Expenses</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#4ADE80]" />
            <span className="text-zinc-600 dark:text-zinc-400">Saved</span>
          </div>
        </div>
      </div>

      {displayPlans.length === 0 ? (
        <p className="py-12 text-center text-xs text-zinc-500">Create an income plan to see your monthly overview.</p>
      ) : (
      <>
      {/* Grouped Bars Container */}
      <div className="h-44 pt-6 pb-2 border-b border-zinc-200 dark:border-zinc-800 flex items-end justify-around">
        {displayPlans.map((plan, idx) => {
          const periodExpenses = expenses.filter(e => e.date.startsWith(plan.periodKey));
          const monthExpenses = periodExpenses
            .filter(expense => expense.category !== 'Savings & Investments')
            .reduce((sum, expense) => addMoney(sum, expense.amount), 0);
          const monthSaved = periodExpenses
            .filter(expense => expense.category === 'Savings & Investments')
            .reduce((sum, expense) => addMoney(sum, expense.amount), 0);
          const monthIncome = addMoney(plan.salary, plan.additionalIncome);

          const incomeH = Math.min(100, (monthIncome / maxVal) * 100);
          const expH = Math.min(100, (monthExpenses / maxVal) * 100);
          const savedH = Math.min(100, (monthSaved / maxVal) * 100);

          const monthShort = plan.periodLabel.split(' ')[0].substring(0, 3);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={plan.periodKey}
              className="flex flex-col items-center h-full justify-end group relative cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {isHovered && (
                <div className="absolute -top-16 z-20 px-3 py-1.5 bg-zinc-900 text-white text-[11px] rounded-lg shadow-xl whitespace-nowrap pointer-events-none space-y-0.5">
                  <div className="font-semibold">{plan.periodLabel}</div>
                  <div className="font-mono text-sky-400">Income: {formatCurrency(monthIncome)}</div>
                  <div className="font-mono text-amber-400">Expenses: {formatCurrency(monthExpenses)}</div>
                  <div className="font-mono text-emerald-400">Saved: {formatCurrency(monthSaved)}</div>
                </div>
              )}

              {/* 3 Grouped Bars: Income, Expenses, Saved */}
              <div className="flex items-end gap-1.5 h-full">
                {/* Income Bar (Sky Blue) */}
                <div
                  style={{ height: `${incomeH}%` }}
                  className="w-5 sm:w-7 rounded-t bg-[#38BDF8] transition-all duration-500 hover:brightness-110"
                />
                {/* Expenses Bar (Soft Coral) */}
                <div
                  style={{ height: `${expH}%` }}
                  className="w-5 sm:w-7 rounded-t bg-[#FB923C] transition-all duration-500 hover:brightness-110"
                />
                {/* Saved Bar (Mint Sage) */}
                <div
                  style={{ height: `${Math.max(savedH > 0 ? 3 : 0, savedH)}%` }}
                  className="w-5 sm:w-7 rounded-t bg-[#4ADE80] transition-all duration-500 hover:brightness-110"
                />
              </div>

              <span className="text-[11px] mt-2 font-mono font-medium text-zinc-900 dark:text-zinc-100">
                {monthShort}
              </span>
            </div>
          );
        })}
      </div>

      {/* Y-Axis Reference Scale: ₱0, ₱3k, ₱6k, ₱9k, ₱12k */}
      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
        <span>₱0</span>
        <span>₱3k</span>
        <span>₱6k</span>
        <span>₱9k</span>
        <span>₱12k</span>
      </div>
      </>
      )}
    </div>
  );
};

interface SavingsGrowthChartProps {
  incomePlans: IncomePlan[];
  expenses: Expense[];
}

export const SavingsGrowthChart: React.FC<SavingsGrowthChartProps> = ({ incomePlans, expenses }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  let runningSavings = 0;
  const dataPoints = [...incomePlans]
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
    .map(plan => {
      const monthSaved = expenses
        .filter(expense => expense.date.startsWith(plan.periodKey) && expense.category === 'Savings & Investments')
        .reduce((sum, expense) => addMoney(sum, expense.amount), 0);
      runningSavings = addMoney(runningSavings, monthSaved);
      return {
        periodKey: plan.periodKey,
        label: plan.periodLabel.split(' ')[0].substring(0, 3),
        periodLabel: plan.periodLabel,
        savings: runningSavings,
      };
    })
    .slice(-6);
  const totalSavings = dataPoints[dataPoints.length - 1]?.savings || 0;
  const maxSavings = Math.max(1, ...dataPoints.map(point => point.savings));

  if (dataPoints.length === 0) {
    return <p className="py-12 text-center text-xs text-zinc-500">Create an income plan to view savings growth.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-500">Cumulative Savings Growth</span>
        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
          {formatCurrency(totalSavings)}
        </span>
      </div>

      {/* Mini Progression Curve */}
      <div className="h-32 pt-4 pb-2 border-b border-zinc-200 dark:border-zinc-800 flex items-end justify-around">
        {dataPoints.map((pt, idx) => (
          <div
            key={pt.periodKey}
            className="flex flex-col items-center justify-end h-full group cursor-pointer"
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {hoveredIdx === idx && (
              <div className="mb-1 text-[10px] font-mono text-zinc-700 dark:text-zinc-300">
                {pt.periodLabel}: {formatCurrency(pt.savings)}
              </div>
            )}
            <div
              style={{ height: `${(pt.savings / maxSavings) * 100}%` }}
              className="w-10 sm:w-16 rounded-t bg-emerald-400/60 group-hover:bg-emerald-400 transition-colors"
            />
            <span className="text-[10px] mt-2 font-mono text-zinc-500">
              {pt.label}
            </span>
          </div>
        ))}
      </div>

      {/* Scale: ₱0, ₱1, ₱2, ₱3, ₱4 */}
      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
        <span>₱0</span>
        <span>{formatCurrency(maxSavings)}</span>
      </div>
    </div>
  );
};

