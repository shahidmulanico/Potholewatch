import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { findStateBySlug, formatDateTime, INDIA_CENTER } from '../lib/constants';
import PotholeMap from '../components/PotholeMap';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';

export default function StateDetailPage() {
  const { slug } = useParams();
  const stateMeta = findStateBySlug(slug);
  const stateName = stateMeta?.name || decodeURIComponent(slug || '');

  const [potholes, setPotholes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getPotholes({ state: stateName })
      .then((data) => {
        if (active) setPotholes(data.potholes || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load state potholes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stateName]);

  const reported = potholes.filter((p) => p.status === 'Reported').length;
  const inProgress = potholes.filter((p) => p.status === 'In progress').length;
  const fixed = potholes.filter((p) => p.status === 'Fixed').length;
  const percentFixed = potholes.length ? Math.round((fixed / potholes.length) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <Link
          to="/states"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-purple hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> All states &amp; UTs
        </Link>
        <h1 className="mt-3 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
          {stateName}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          {stateMeta?.type || 'Region'} &bull; Live pothole records and authority action status
        </p>
      </div>

      {/* State stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="pw-card-purple p-5">
          <div className="text-3xl font-semibold text-brand-purple">{potholes.length}</div>
          <div className="mt-1 text-xs text-brand-body">Total recorded</div>
        </div>
        <div className="pw-card-blue p-5">
          <div className="text-3xl font-semibold text-status-reported">{reported}</div>
          <div className="mt-1 text-xs text-brand-body">Reported</div>
        </div>
        <div className="pw-card-purple p-5">
          <div className="text-3xl font-semibold text-status-progress">{inProgress}</div>
          <div className="mt-1 text-xs text-brand-body">In progress</div>
        </div>
        <div className="pw-card-blue p-5">
          <div className="text-3xl font-semibold text-status-fixed">
            {fixed} <span className="text-base font-medium text-brand-muted">({percentFixed}%)</span>
          </div>
          <div className="mt-1 text-xs text-brand-body">Fixed by authorities</div>
        </div>
      </div>

      {error && (
        <div className="pw-card p-5 bg-red-50/70 border-red-200 text-sm text-status-reported">
          {error}
        </div>
      )}

      {loading ? (
        <Spinner label={`Loading pothole map for ${stateName}...`} />
      ) : (
        <>
          <PotholeMap
            potholes={potholes}
            center={stateMeta?.center || INDIA_CENTER}
            zoom={stateMeta?.zoom || 6}
            height="460px"
            fitToPotholes={potholes.length > 0}
          />

          {/* Authority action progress bar */}
          <div className="pw-card p-5">
            <div className="flex items-center justify-between text-sm mb-2.5">
              <span className="font-medium text-brand-heading">Authority action status</span>
              <span className="text-brand-purple font-semibold">{percentFixed}% resolved</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-brand-tintPurple overflow-hidden flex">
              {potholes.length > 0 && (
                <>
                  <div
                    className="bg-status-fixed h-full"
                    style={{ width: `${(fixed / potholes.length) * 100}%` }}
                  />
                  <div
                    className="bg-status-progress h-full"
                    style={{ width: `${(inProgress / potholes.length) * 100}%` }}
                  />
                  <div
                    className="bg-status-reported h-full"
                    style={{ width: `${(reported / potholes.length) * 100}%` }}
                  />
                </>
              )}
            </div>
          </div>

          {/* Pothole list */}
          <div className="pw-card overflow-hidden">
            <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between">
              <h2 className="text-base font-medium text-brand-heading">
                Potholes in {stateName}
              </h2>
              <span className="text-xs text-brand-muted">{potholes.length} records</span>
            </div>

            {potholes.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-brand-muted">
                  No potholes have been uploaded from {stateName} yet.
                </p>
                <Link
                  to="/register"
                  className="inline-block mt-4 px-5 py-2.5 rounded-btn bg-brand-purple text-white text-sm font-medium hover:bg-brand-purpleDark"
                >
                  Be the first to connect a car in {stateName}
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-brand-tintPurple/40 text-xs uppercase text-brand-muted border-b border-brand-border">
                    <tr>
                      <th className="py-3 px-4 font-medium">ID</th>
                      <th className="py-3 px-4 font-medium">Coordinates</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium">Robot car</th>
                      <th className="py-3 px-4 font-medium">Recorded</th>
                      <th className="py-3 px-4 font-medium text-right">Map link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/70">
                    {potholes.map((p) => (
                      <tr key={p.id} className="hover:bg-brand-tintBlue/30 transition-colors">
                        <td className="py-3 px-4 font-medium text-brand-heading">#{p.id}</td>
                        <td className="py-3 px-4 font-mono text-xs text-brand-muted">
                          {Number(p.latitude).toFixed(6)}, {Number(p.longitude).toFixed(6)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="py-3 px-4 text-brand-body">
                          {p.car_name || 'Unknown'}
                          {p.device_id && (
                            <span className="ml-1.5 text-xs text-brand-muted">({p.device_id})</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-brand-muted whitespace-nowrap">
                          {formatDateTime(p.recorded_at)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <a
                            href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                          >
                            Google Maps <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
