import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { INDIA_STATES_META, slugifyState } from '../lib/constants';
import Spinner from '../components/Spinner';

export default function StatesPage() {
  const [states, setStates] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getStates()
      .then((data) => {
        const metaMap = new Map(INDIA_STATES_META.map((m) => [m.name, m.type]));
        const enriched = (data.states || []).map((s) => ({
          ...s,
          type: metaMap.get(s.name) || 'Region',
        }));
        setStates(enriched);
      })
      .catch((err) => setError(err.message || 'Failed to load states.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return states
      .filter((s) => (typeFilter === 'All' ? true : s.type === typeFilter))
      .filter((s) => (q ? s.name.toLowerCase().includes(q) : true))
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  }, [states, search, typeFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
            Directory
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
            States &amp; Union Territories
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Select any of India’s 28 states or 8 union territories to inspect local potholes and
            authority repair status.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a state or UT..."
            className="w-full pl-10 pr-4 py-2.5 rounded-btn border border-brand-border bg-white text-sm focus:outline-none focus:border-brand-purple"
          />
        </div>
        <div className="flex gap-2">
          {['All', 'State', 'Union Territory'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-4 py-2.5 rounded-btn text-sm font-medium border transition-colors ${
                typeFilter === t
                  ? 'bg-brand-purple text-white border-brand-purple'
                  : 'bg-white text-brand-body border-brand-border hover:border-brand-purple'
              }`}
            >
              {t === 'All' ? 'All (36)' : `${t}s`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading Indian states and counts..." />
      ) : error ? (
        <div className="pw-card p-6 bg-red-50/70 border-red-200 text-sm text-status-reported">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="pw-card p-10 text-center text-sm text-brand-muted">
          No states matched “{search}”.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const hasData = s.total > 0;
            return (
              <Link
                key={s.name}
                to={`/states/${slugifyState(s.name)}`}
                className={`${
                  hasData ? 'pw-card-purple hover:border-brand-purple' : 'pw-card hover:border-brand-purple/60'
                } p-5 flex flex-col justify-between transition-colors group`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-brand-muted">{s.type}</div>
                    <h2 className="mt-0.5 text-lg font-medium text-brand-heading group-hover:text-brand-purple transition-colors">
                      {s.name}
                    </h2>
                  </div>
                  <div className="text-2xl font-semibold text-brand-purple">{s.total}</div>
                </div>

                <div className="mt-4">
                  <div className="h-1.5 w-full rounded-full bg-white border border-brand-border/60 overflow-hidden">
                    <div
                      className="h-full bg-status-fixed transition-all"
                      style={{ width: `${s.percentFixed || 0}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-brand-muted">
                    <span>
                      {hasData
                        ? `${s.reported} reported · ${s.inProgress} in progress · ${s.fixed} fixed`
                        : 'No potholes reported yet'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-purple shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
