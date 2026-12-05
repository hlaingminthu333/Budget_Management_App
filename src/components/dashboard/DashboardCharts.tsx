import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategoryBreakdownItem, TrendPoint } from '../../utils/analytics';
import type { CurrencyConfig } from '../../types/models';
import { formatMoney, parseMajorToMinor, toBurmeseNumerals } from '../../utils/money';
import { useT } from '../../i18n';

interface DashboardChartsProps {
  breakdown: CategoryBreakdownItem[];
  trend: TrendPoint[];
  baseCurrency: string;
  currencies: CurrencyConfig[];
  baseDecimals: number;
  burmeseDigits: boolean;
}

export default function DashboardCharts({
  breakdown,
  trend,
  baseCurrency,
  currencies,
  baseDecimals,
  burmeseDigits,
}: DashboardChartsProps) {
  const { t } = useT();

  const formatMajorValue = (majorVal: number) => {
    const minor = parseMajorToMinor(String(majorVal), baseDecimals);
    return formatMoney(Number.isNaN(minor) ? 0 : minor, baseCurrency, currencies, {
      burmeseNumerals: burmeseDigits,
    });
  };

  const formatCompactAxis = (majorVal: number) => {
    const minor = parseMajorToMinor(String(majorVal), baseDecimals);
    return formatMoney(Number.isNaN(minor) ? 0 : minor, baseCurrency, currencies, {
      burmeseNumerals: burmeseDigits,
      compact: true,
    });
  };

  const hasTrendActivity = trend.some((pt) => pt.income > 0 || pt.expense > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* (a) Expense by Category Donut */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.dashboard.expenseByCategory}
        </h2>

        {breakdown.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-sm text-slate-400 dark:text-slate-500">
            {t.dashboard.noExpensesInPeriod}
          </div>
        ) : (
          <div className="mt-3 grid items-center gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="amountMajor"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={78}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {breakdown.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatMajorValue(Number(value ?? 0))}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="max-h-52 space-y-2 overflow-y-auto pr-1 text-xs">
              {breakdown.map((item) => (
                <li
                  key={item.categoryId}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                      {item.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {burmeseDigits
                      ? `${toBurmeseNumerals(String(item.sharePct))}%`
                      : `${item.sharePct}%`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* (b) Income vs Expense Trend */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.dashboard.incomeVsExpenseTrend}
          </h2>
          <div className="flex items-center gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              {t.transactions.income}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              {t.transactions.expense}
            </span>
          </div>
        </div>

        {!hasTrendActivity ? (
          <div className="flex h-60 items-center justify-center text-sm text-slate-400 dark:text-slate-500">
            {t.dashboard.noTrendData}
          </div>
        ) : (
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(v) => formatCompactAxis(Number(v))}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatMajorValue(Number(value ?? 0)),
                    name === 'income' ? t.transactions.income : t.transactions.expense,
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
