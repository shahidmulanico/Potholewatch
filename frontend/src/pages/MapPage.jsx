import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { RefreshCw, ExternalLink, Filter } from 'lucide-react';
import { api } from '../lib/api';
import { INDIA_STATES_META, STATUS_OPTIONS, formatDate, slugifyState } from '../lib/constants';
import PotholeMap from '../components/PotholeMap';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';

export default function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [stateFilter, setStateFilter] = useState(searchParams.get('state') || 'All');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'All');
  const [searchFilter, setSearchFilter] = useState(searchParams.get('search') || '');
  const [potholes, setPotholes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getPotholes({
        state: stateFilter,
        status: statusFilter,
        search: searchFilter.trim() || undefined,
      });
      setPotholes(data.potholes || []);
    } catch (err) {
      setError(err.message || 'Failed to load pothole map data.');
    } finally {
      setLoading(false);
    }
  }, [stateFilter, statusFilter, searchFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (stateFilter !== 'All') next.set('state', stateFilter);
    if (statusFilter !== 'All') next.set('status', statusFilter);
    if (searchFilter.trim()) next.set('search', searchFilter.trim());
    setSearchParams(next, { replace: true });
  }, [stateFilter, statusFilter, searchFilter, setSearchParams]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
            Live India Map
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
            National pothole tracker
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Clustered OpenStreetMap view of all GPS-tagged potholes reported by connected robot cars.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-btn border border-brand-border bg-white hover:bg-brand-tintPurple/40 text-sm font-medium text-brand-heading self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 text-brand-purple ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="pw-card-purple p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-heading uppercase tracking-wide md:pr-2">
          <Filter className="w-4 h-4 text-brand-purple" />
          Filters
        </div>

        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3.5 py-2 rounded-btn border border-brand-border bg-white text-sm text-brand-heading focus:outline-none focus:border-brand-purple"
          aria-label="Filter by state"
        >
          <option value="All">All states &amp; UTs</option>
          {INDIA_STATES_META.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-btn border border-brand-border bg-white text-sm text-brand-heading focus:outline-none focus:border-brand-purple"
          aria-label="Filter by status"
        >
          <option value="All">All statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Search state, car or device ID..."
          className="flex-1 px-3.5 py-2 rounded-btn border border-brand-border bg-white text-sm text-brand-heading focus:outline-none focus:border-brand-purple"
        />

        {(stateFilter !== 'All' || statusFilter !== 'All' || searchFilter) && (
          <button
            type="button"
            onClick={() => {
              setStateFilter('All');
              setStatusFilter('All');
              setSearchFilter('');
            }}
            className="text-xs font-medium text-brand-purple hover:underline px-2"
          >
            Clear
          </button>
        )}

        <div className="text-xs font-medium text-brand-muted md:ml-auto whitespace-nowrap">
          {potholes.length} pothole{potholes.length === 1 ? '' : 's'} shown
        </div>
      </div>

      {/* Map */}
      {error && (
        <div className="pw-card p-5 bg-red-50/70 border-red-200 text-sm text-status-reported">
          {error}
        </div>
      )}

      {loading && potholes.length === 0 ? (
        <div className="pw-card h-[540px] flex items-center justify-center">
          <Spinner label="Loading pothole locations..." />
        </div>
      ) : (
        <PotholeMap
          potholes={potholes}
          height="540px"
          fitToPotholes={stateFilter !== 'All' || Boolean(searchFilter.trim())}
        />
      )}

      {/* Compact table below map */}
      <div className="pw-card overflow-hidden">
        <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between">
          <h2 className="text-base font-medium text-brand-heading">Matching reports</h2>
          <span className="text-xs text-brand-muted">Latest first</span>
        </div>

        {potholes.length === 0 && !loading ? (
          <div className="p-10 text-center text-sm text-brand-muted">
            No potholes match your current filters. Try switching to All states or All statuses.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-brand-tintPurple/40 text-xs uppercase text-brand-muted border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">State</th>
                  <th className="py-3 px-4 font-medium">Coordinates</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Car</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Maps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border/70">
                {potholes.slice(0, 50).map((p) => (
                  <tr key={p.id} className="hover:bg-brand-tintBlue/30 transition-colors">
                    <td className="py-3 px-4 font-medium text-brand-heading">#{p.id}</td>
                    <td className="py-3 px-4">
                      {p.state && p.state !== 'Unknown' ? (
                        <Link
                          to={`/states/${slugifyState(p.state)}`}
                          className="text-brand-purple hover:underline font-medium"
                        >
                          {p.state}
                        </Link>
                      ) : (
                        <span className="text-brand-muted">Unknown</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-brand-muted">
                      {Number(p.latitude).toFixed(5)}, {Number(p.longitude).toFixed(5)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3 px-4 text-brand-body">
                      {p.car_name || 'Unknown'}
                    </td>
                    <td className="py-3 px-4 text-brand-muted whitespace-nowrap">
                      {formatDate(p.recorded_at)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <a
                        href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
