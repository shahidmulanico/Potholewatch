import { useEffect, useState, useCallback } from 'react';
import { Copy, Check, Plus, Car, ExternalLink, AlertCircle, Terminal } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/constants';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';

export default function DashboardPage() {
  const { user, setCars: setAuthCars } = useAuth();
  const [cars, setCars] = useState([]);
  const [potholes, setPotholes] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newCarName, setNewCarName] = useState('');
  const [newDeviceId, setNewDeviceId] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [carsData, phData] = await Promise.all([api.getCars(), api.getMyPotholes()]);
      setCars(carsData.cars || []);
      setAuthCars(carsData.cars || []);
      setPotholes(phData.potholes || []);
      setHistory(phData.history || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [setAuthCars]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const copyKey = async (id, key) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback
      const el = document.createElement('textarea');
      el.value = key;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleAddCar = async (e) => {
    e.preventDefault();
    setAddError('');
    if (!newCarName.trim() || !newDeviceId.trim()) {
      setAddError('Please enter both car name and device ID.');
      return;
    }
    setAdding(true);
    try {
      await api.addCar({ name: newCarName.trim(), deviceId: newDeviceId.trim() });
      setNewCarName('');
      setNewDeviceId('');
      setShowAddForm(false);
      await loadDashboard();
    } catch (err) {
      setAddError(err.message || 'Could not add car.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <Spinner label="Loading your cars and upload history..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
            User dashboard
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-brand-muted">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-brand-purple hover:bg-brand-purpleDark text-white text-sm font-medium transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add another car
        </button>
      </div>

      {error && (
        <div className="pw-card p-4 bg-red-50 border-red-200 text-sm text-status-reported flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add car form */}
      {showAddForm && (
        <form onSubmit={handleAddCar} className="pw-card-purple p-6 space-y-4">
          <h2 className="text-lg font-medium text-brand-heading">Register a new robot car</h2>
          {addError && (
            <div className="text-xs text-status-reported bg-red-50 border border-red-200 rounded-btn p-3">
              {addError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-heading mb-1">
                Car name / model
              </label>
              <input
                type="text"
                required
                value={newCarName}
                onChange={(e) => setNewCarName(e.target.value)}
                placeholder="Campus Bot Mk-II"
                className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border bg-white text-sm focus:outline-none focus:border-brand-purple"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-heading mb-1">
                Device ID
              </label>
              <input
                type="text"
                required
                value={newDeviceId}
                onChange={(e) => setNewDeviceId(e.target.value)}
                placeholder="ESP32-CAM-05"
                className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border bg-white text-sm focus:outline-none focus:border-brand-purple"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={adding}
              className="px-5 py-2.5 rounded-btn bg-brand-purple hover:bg-brand-purpleDark text-white text-sm font-medium"
            >
              {adding ? 'Generating API key...' : 'Save & generate API key'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2.5 rounded-btn bg-white border border-brand-border text-sm text-brand-body"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Connected cars & API keys */}
      <section className="space-y-4">
        <h2 className="text-xl font-medium text-brand-heading">Your connected cars &amp; API keys</h2>
        {cars.length === 0 ? (
          <div className="pw-card p-10 text-center text-sm text-brand-muted">
            No robot cars registered yet. Click <strong>Add another car</strong> to generate your first API key.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {cars.map((car) => (
              <div key={car.id} className="pw-card-purple p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-[10px] bg-white border border-brand-border flex items-center justify-center text-brand-purple">
                      <Car className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-medium text-brand-heading">{car.name}</h3>
                      <p className="text-xs text-brand-muted font-mono">{car.device_id}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-purple">
                    {car.pothole_count ?? 0} potholes
                  </span>
                </div>

                <div>
                  <div className="text-xs font-medium text-brand-muted mb-1.5">
                    API Key (send as <span className="font-mono">x-api-key</span> header)
                  </div>
                  <div className="flex items-center gap-2 bg-white border border-brand-border rounded-btn px-3 py-2">
                    <code className="flex-1 text-xs font-mono text-brand-heading truncate">
                      {car.api_key}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyKey(car.id, car.api_key)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-tintPurple text-brand-purple hover:bg-brand-purple hover:text-white text-xs font-medium transition-colors shrink-0"
                    >
                      {copiedId === car.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-xs text-brand-muted flex items-center justify-between">
                  <span>Registered {formatDateTime(car.created_at)}</span>
                  <span>
                    Last upload: {car.last_upload_at ? formatDateTime(car.last_upload_at) : 'Never'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick test curl snippet */}
      {cars[0] && (
        <section className="pw-card-blue p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-brand-heading">
            <Terminal className="w-4 h-4 text-brand-blue" />
            Quick API test from your ESP32 or terminal
          </div>
          <pre className="bg-white border border-brand-border rounded-btn p-3.5 text-xs font-mono text-brand-heading overflow-x-auto">
{`curl -X POST ${window.location.origin}/api/potholes \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${cars[0].api_key}" \\
  -d '{"potholes":[{"latitude":19.0330,"longitude":73.0297}]}'`}
          </pre>
        </section>
      )}

      {/* Upload history */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="pw-card overflow-hidden lg:col-span-1">
          <div className="px-5 py-4 border-b border-brand-border">
            <h2 className="text-base font-medium text-brand-heading">Upload history</h2>
          </div>
          {history.length === 0 ? (
            <div className="p-8 text-center text-sm text-brand-muted">
              No uploads received yet.
            </div>
          ) : (
            <ul className="divide-y divide-brand-border/70">
              {history.map((h) => (
                <li key={`${h.date}-${h.car_id}`} className="px-5 py-3.5 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="font-medium text-brand-heading">{h.date}</div>
                    <div className="text-xs text-brand-muted">{h.car_name} &bull; {h.latest_state}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-brand-tintBlue text-brand-blue text-xs font-semibold">
                    {h.count} sent
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Potholes sent by user */}
        <div className="pw-card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between">
            <h2 className="text-base font-medium text-brand-heading">Potholes sent by your cars</h2>
            <span className="text-xs text-brand-muted">{potholes.length} records</span>
          </div>
          {potholes.length === 0 ? (
            <div className="p-10 text-center text-sm text-brand-muted">
              Once your ESP32 posts coordinates using your API key, they will appear here and on the public map.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-brand-tintPurple/40 text-xs uppercase text-brand-muted border-b border-brand-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">State</th>
                    <th className="py-3 px-4 font-medium">Coordinates</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Car</th>
                    <th className="py-3 px-4 font-medium text-right">Maps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/70">
                  {potholes.slice(0, 30).map((p) => (
                    <tr key={p.id} className="hover:bg-brand-tintBlue/30">
                      <td className="py-3 px-4 font-medium text-brand-heading">{p.state}</td>
                      <td className="py-3 px-4 font-mono text-xs text-brand-muted">
                        {Number(p.latitude).toFixed(5)}, {Number(p.longitude).toFixed(5)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-brand-body">{p.car_name}</td>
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
      </section>
    </div>
  );
}
