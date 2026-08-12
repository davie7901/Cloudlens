import { useCallback, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { parseBillingCsv } from './lib/parse';
import { analyze } from './lib/analyze';
import { generateSampleCsv } from './lib/sample';
import type { AnalysisResult, Recommendation } from './lib/types';
import './App.css';

const fmt = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

const PIE_COLORS = ['#4f7cff', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#14b8a6', '#64748b'];

function RiskBadge({ level, label }: { level: string; label: string }) {
  return <span className={`badge badge-${level}`}>{label}</span>;
}

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rec-card">
      <button className="rec-header" onClick={() => setOpen(!open)}>
        <div className="rec-title-row">
          <span className="rec-title">{rec.title}</span>
          <span className="rec-savings">~{fmt(rec.estimatedMonthlySavings)}/mo</span>
        </div>
        <div className="rec-badges">
          <span className="badge badge-cat">{rec.category}</span>
          <RiskBadge level={rec.risk} label={`${rec.risk} risk`} />
          <RiskBadge level={rec.effort} label={`${rec.effort} effort`} />
          <span className="rec-chevron">{open ? '▾' : '▸'}</span>
        </div>
      </button>
      {open && (
        <div className="rec-body">
          <p>{rec.description}</p>
          <ol>
            {rec.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const runAnalysis = useCallback((text: string, name: string) => {
    const { rows, errors } = parseBillingCsv(text);
    if (errors.length > 0) {
      setError(errors.join(' '));
      setResult(null);
      return;
    }
    setError(null);
    setFileName(name);
    setResult(analyze(rows));
  }, []);

  const onFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => runAnalysis(String(reader.result), file.name);
      reader.readAsText(file);
    },
    [runAnalysis]
  );

  const totalSavings = useMemo(
    () =>
      result?.recommendations.reduce((s, r) => s + r.estimatedMonthlySavings, 0) ?? 0,
    [result]
  );

  const delta = result ? result.currentTotal - result.previousTotal : 0;

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">
          <span className="logo-mark">◐</span> CloudLens
        </div>
        <span className="tagline">Know why your cloud bill went up — and how to lower it</span>
      </header>

      {!result && (
        <main className="landing">
          <h1>Upload your cloud billing report.<br />Get answers in seconds.</h1>
          <p className="sub">
            Drop an AWS Cost &amp; Usage Report or billing CSV. CloudLens finds what drove
            your bill up and gives you a prioritized savings plan — no account access needed.
          </p>
          <label
            className="dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) onFile(f);
            }}
          >
            <input
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
              }}
            />
            <span className="drop-icon">⇪</span>
            <span>Drag &amp; drop a billing CSV, or click to browse</span>
            <span className="drop-hint">
              Columns needed: Date, Service, Cost (Usage Type / Region / Resource ID optional)
            </span>
          </label>
          <button
            className="btn-secondary"
            onClick={() => runAnalysis(generateSampleCsv(), 'sample-billing.csv')}
          >
            Try with sample data
          </button>
          {error && <div className="error">{error}</div>}
        </main>
      )}

      {result && (
        <main className="dashboard">
          <div className="dash-header">
            <div>
              <h2>Cost analysis — {result.currentPeriod}</h2>
              <span className="file-chip">{fileName}</span>
            </div>
            <button className="btn-secondary" onClick={() => { setResult(null); setFileName(null); }}>
              Analyze another file
            </button>
          </div>

          <section className="kpis">
            <div className="kpi">
              <span className="kpi-label">This month</span>
              <span className="kpi-value">{fmt(result.currentTotal)}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">Last month</span>
              <span className="kpi-value">
                {result.previousPeriod ? fmt(result.previousTotal) : '—'}
              </span>
            </div>
            <div className="kpi">
              <span className="kpi-label">Change</span>
              <span className={`kpi-value ${delta > 0 ? 'up' : 'down'}`}>
                {result.previousPeriod
                  ? `${delta >= 0 ? '+' : ''}${fmt(delta)}`
                  : '—'}
              </span>
            </div>
            <div className="kpi kpi-savings">
              <span className="kpi-label">Identified savings</span>
              <span className="kpi-value">~{fmt(totalSavings)}/mo</span>
            </div>
          </section>

          <section className="card narrative">
            <h3>What happened</h3>
            {result.narrative.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </section>

          <section className="charts">
            <div className="card">
              <h3>Daily spend</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={result.dailyTotals}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3350" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8b94b0' }} minTickGap={30} />
                  <YAxis tick={{ fontSize: 10, fill: '#8b94b0' }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                  <Line type="monotone" dataKey="cost" stroke="#4f7cff" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3>Spend by service ({result.currentPeriod})</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={result.serviceTotals.slice(0, 7)}
                    dataKey="cost"
                    nameKey="service"
                    innerRadius={50}
                    outerRadius={85}
                  >
                    {result.serviceTotals.slice(0, 7).map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>

          {result.previousPeriod && result.drivers.length > 0 && (
            <section className="card">
              <h3>Top drivers of change vs {result.previousPeriod}</h3>
              <ResponsiveContainer width="100%" height={Math.max(180, Math.min(8, result.drivers.length) * 44)}>
                <BarChart
                  data={result.drivers.slice(0, 8).map((d) => ({
                    name: d.usageType ? `${d.service} · ${d.usageType}` : d.service,
                    delta: Number(d.delta.toFixed(2)),
                  }))}
                  layout="vertical"
                  margin={{ left: 8, right: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3350" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#8b94b0' }} tickFormatter={(v) => `$${v}`} />
                  <YAxis type="category" dataKey="name" width={240} tick={{ fontSize: 11, fill: '#c7cde0' }} />
                  <Tooltip formatter={(v) => fmt(Number(v))} />
                  <Bar dataKey="delta">
                    {result.drivers.slice(0, 8).map((d, i) => (
                      <Cell key={i} fill={d.delta > 0 ? '#ef4444' : '#22c55e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </section>
          )}

          <section className="card">
            <h3>Savings action plan</h3>
            {result.recommendations.length === 0 ? (
              <p>No obvious savings opportunities detected from this billing data.</p>
            ) : (
              result.recommendations.map((rec) => <RecommendationCard key={rec.id} rec={rec} />)
            )}
          </section>
        </main>
      )}

      <footer className="footer">
        CloudLens prototype — analysis runs entirely in your browser; billing data never leaves your machine.
      </footer>
    </div>
  );
}
