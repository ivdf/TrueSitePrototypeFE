// src/components/ShapPanel.tsx
import { useState } from 'react';
import { Brain, Loader2, AlertTriangle, BarChart3 } from 'lucide-react';
import { API } from '../context/AuthContext';

interface FeatureSHAP {
  feature: string;
  shap:    number;
}

interface ExplainResult {
  domain:   string;
  p_cert:   number;
  p_host:   number;
  fused:    number;
  cert_top: FeatureSHAP[];
  host_top: FeatureSHAP[];
}

function ShapBar({ value, maxAbs }: { value: number; maxAbs: number }) {
  const normalized = maxAbs > 0 ? value / maxAbs : 0;
  const pct = Math.min(100, Math.abs(normalized) * 100);
  const isPhish = value > 0;

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-blue-900/60 rounded-full overflow-hidden relative">
        <div
          className={`h-full ${isPhish ? 'bg-red-500' : 'bg-green-500'} transition-all duration-300`}
          style={{
            width: `${pct}%`,
            marginLeft: isPhish ? '50%' : `${50 - pct}%`,
          }}
        />
      </div>
      <span className={`text-xs font-mono w-16 text-right ${isPhish ? 'text-red-400' : 'text-green-400'}`}>
        {isPhish ? '+' : ''}{normalized.toFixed(2)}
      </span>
    </div>
  );
}

/**
 * Prefer non-TLD features in the display. One-hot TLD columns are technically
 * correct in SHAP, but visually misleading — they show as "not present" with
 * negative contributions, which confuses users about which TLDs actually matter.
 * Show hostname-structural features first, then fall back to TLD if needed.
 */
function filterTopFeatures(features: FeatureSHAP[], max = 5): FeatureSHAP[] {
  const nonTld = features.filter(f => !f.feature.startsWith('tld_'));
  const tlds   = features.filter(f => f.feature.startsWith('tld_'));
  return [...nonTld, ...tlds].slice(0, max);
}

export function ShapPanel({ url }: { url: string }) {
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState<ExplainResult | null>(null);
  const [error,    setError]    = useState('');
  const [expanded, setExpanded] = useState(false);

  const runExplain = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/explain/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Explanation failed');
      }
      setResult(await res.json());
      setExpanded(true);
    } catch (err: any) {
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-blue-950/60 rounded-xl p-5 border border-blue-800/50">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h4 className="font-semibold flex items-center gap-2 text-white">
          <Brain className="w-5 h-5 text-purple-400" />
          SHAP Explanation
          <span className="text-xs text-purple-400 font-normal ml-1">(interpretability)</span>
        </h4>
        {!result && (
          <button
            onClick={runExplain}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 hover:text-white transition-all disabled:opacity-50"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Computing (~5s)...</>
            ) : (
              <><BarChart3 className="w-4 h-4" />Explain this prediction</>
            )}
          </button>
        )}
        {result && (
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

      {result && expanded && (
        <div className="space-y-5 mt-4">
          {/* Score summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-center">
              <p className="text-xs text-cyan-400 mb-1">Certificate Model</p>
              <p className="text-xl font-bold text-white">{Math.round(result.p_cert * 100)}%</p>
            </div>
            <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/25 text-center">
              <p className="text-xs text-sky-400 mb-1">Hostname Model</p>
              <p className="text-xl font-bold text-white">{Math.round(result.p_host * 100)}%</p>
            </div>
            <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/25 text-center">
              <p className="text-xs text-purple-400 mb-1">Fused</p>
              <p className="text-xl font-bold text-white">{Math.round(result.fused * 100)}%</p>
            </div>
          </div>

          {/* Top features */}
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-cyan-400 mb-3 font-semibold">Top certificate features</p>
              <div className="space-y-3">
                {(() => {
                  const features = result.cert_top.slice(0, 5);
                  const maxAbs = Math.max(...features.map(f => Math.abs(f.shap)));
                  return features.map((f, i) => (
                    <div key={i}>
                      <p className="text-blue-300 mb-1 font-mono text-xs truncate">{f.feature}</p>
                      <ShapBar value={f.shap} maxAbs={maxAbs} />
                    </div>
                  ));
                })()}
              </div>
            </div>
            <div>
              <p className="text-xs text-sky-400 mb-3 font-semibold">Top hostname features</p>
              <div className="space-y-3">
                {(() => {
                  const features = filterTopFeatures(result.host_top, 5);
                  const maxAbs = Math.max(...features.map(f => Math.abs(f.shap)));
                  return features.map((f, i) => (
                    <div key={i}>
                      <p className="text-blue-300 mb-1 font-mono text-xs truncate">{f.feature}</p>
                      <ShapBar value={f.shap} maxAbs={maxAbs} />
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>

          <p className="text-xs text-blue-500 italic mt-2">
            SHAP values show how much each feature pushed the prediction toward phishing (red, +)
            or legitimate (green, −). Bars are normalized to the largest contributor in each group.
            Note: fused score is the raw 0.7/0.3 weighted average — the verdict may escalate to
            Suspicious when the two models strongly disagree.
          </p>
        </div>
      )}
    </div>
  );
}