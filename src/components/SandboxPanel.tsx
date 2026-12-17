// src/components/SandboxPanel.tsx
import { useState } from 'react';
import { Box, Loader2, AlertTriangle } from 'lucide-react';
import { API } from '../context/AuthContext';

interface SandboxReport {
  available:         boolean;
  url:               string;
  final_url?:        string;
  page_title?:       string;
  redirects:         { status: number; from: string; to: string }[];
  external_domains:  string[];
  external_scripts:  string[];
  forms:             { action: string; method: string; input_count: number; has_password: boolean }[];
  load_time_ms?:     number | null;
  error?:            string | null;
  risk_score:        number;
  indicators:        string[];
  screenshot_url?:   string | null;
}

function formatMs(ms?: number | null): string {
  if (!ms || ms <= 0) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function SandboxPanel({ url }: { url: string }) {
  const [loading,  setLoading]  = useState(false);
  const [report,   setReport]   = useState<SandboxReport | null>(null);
  const [error,    setError]    = useState('');
  const [expanded, setExpanded] = useState(false);

  const runSandbox = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/explain/sandbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Sandbox failed');
      }
      setReport(await res.json());
      setExpanded(true);
    } catch (err: any) {
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-blue-950/60 rounded-xl p-5 border border-purple-800/40">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h4 className="font-semibold flex items-center gap-2 text-white">
          <Box className="w-5 h-5 text-purple-400" />
          Sandbox Analysis
          <span className="text-xs text-purple-400 font-normal ml-1">(urlscan.io)</span>
        </h4>
        {!report && (
          <button
            onClick={runSandbox}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 hover:text-white transition-all disabled:opacity-50"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Scanning... (~45s)</>
            ) : (
              <><Box className="w-4 h-4" />Run sandbox analysis</>
            )}
          </button>
        )}
        {report && (
          <button
            onClick={() => setExpanded(v => !v)}
            className="text-xs text-purple-400 hover:text-white transition-colors"
          >
            {expanded ? 'Hide' : 'Show'} details
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {report && expanded && (
        <div className="space-y-4 mt-4">
          {!report.available && (
            <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/25 text-yellow-300 text-sm">
              ⚠ Sandbox unavailable: {report.error || 'API error'}
            </div>
          )}

          {report.available && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <StatBox label="Final URL"         value={report.final_url || '—'} mono />
                <StatBox label="Load Time"         value={formatMs(report.load_time_ms)} />
                <StatBox label="Redirects"         value={String(report.redirects.length)} />
                <StatBox label="External Domains"  value={String(report.external_domains.length)} />
                <StatBox label="External Scripts"  value={String(report.external_scripts.length)} />
                <StatBox label="Forms"             value={String(report.forms.length)} />
              </div>

              {report.page_title && (
                <div className="p-3 rounded-lg bg-blue-900/40 border border-blue-800/40">
                  <p className="text-xs text-blue-500 mb-1">Page title</p>
                  <p className="text-sm text-white">{report.page_title}</p>
                </div>
              )}

              {report.indicators.length > 0 && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25">
                  <p className="text-xs font-semibold text-red-400 mb-2">⚠ Sandbox Risk Indicators</p>
                  <ul className="space-y-1">
                    {report.indicators.map((ind, i) => (
                      <li key={i} className="text-xs text-red-300">• {ind}</li>
                    ))}
                  </ul>
                </div>
              )}

              {report.external_domains.length > 0 && (
                <div>
                  <p className="text-xs text-blue-400 mb-2 font-semibold">External domains contacted</p>
                  <div className="flex flex-wrap gap-1">
                    {report.external_domains.slice(0, 12).map(d => (
                      <span key={d} className="px-2 py-0.5 bg-blue-800/40 rounded text-xs text-blue-300 font-mono">{d}</span>
                    ))}
                  </div>
                </div>
              )}

              {report.screenshot_url && (
                <div>
                  <p className="text-xs text-blue-400 mb-2 font-semibold">Sandbox Screenshot</p>
                  <img
                    src={report.screenshot_url}
                    alt="Sandbox scan screenshot"
                    className="w-full rounded-lg border border-blue-800/50 bg-white"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              )}
            </>
          )}

          <p className="text-xs text-blue-500 italic">
            Sandbox analysis uses urlscan.io to load the URL in an isolated environment
            and capture observable behavior (redirects, external domains, page structure).
            Works for any verdict — use it to verify the model's decision.
          </p>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="p-2 rounded-lg bg-blue-900/40 border border-blue-800/40">
      <p className="text-xs text-blue-500 mb-0.5">{label}</p>
      <p className={`text-sm text-white ${mono ? 'font-mono' : ''} truncate`} title={value}>{value}</p>
    </div>
  );
}