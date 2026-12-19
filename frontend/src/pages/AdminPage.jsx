import { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  PlusCircle,
  Trash2,
  ExternalLink,
  Mail,
  Users,
  MapPin,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { STATUS_OPTIONS, formatDateTime } from '../lib/constants';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';

export default function AdminPage() {
  const [tab, setTab] = useState('potholes');
  const [potholes, setPotholes] = useState([]);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [addingTest, setAddingTest] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [phData, uData, mData] = await Promise.all([
        api.getPotholes({ limit: 500 }),
        api.getAdminUsers(),
        api.getContactMessages(),
      ]);
      setPotholes(phData.potholes || []);
      setUsers(uData.users || []);
      setMessages(mData.messages || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleStatusChange = async (id, status) => {
    setBusyId(id);
    try {
      const res = await api.updatePotholeStatus(id, status);
      setPotholes((prev) => prev.map((p) => (p.id === id ? res.pothole : p)));
      showToast(`Pothole #${id} marked as "${status}".`);
    } catch (err) {
      setError(err.message || 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePothole = async (id) => {
    if (!window.confirm(`Delete pothole #${id}?`)) return;
    setBusyId(id);
    try {
      await api.deletePothole(id);
      setPotholes((prev) => prev.filter((p) => p.id !== id));
      showToast(`Deleted pothole #${id}.`);
    } catch (err) {
      setError(err.message || 'Could not delete pothole.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleToggle = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      const res = await api.updateUserRole(u.id, nextRole);
      setUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, role: res.user.role } : item)));
      showToast(`${u.name} is now "${nextRole}".`);
    } catch (err) {
      setError(err.message || 'Could not update user role.');
    }
  };

  const handleAddTestPothole = async () => {
    setAddingTest(true);
    setError('');
    try {
      const res = await api.addTestPothole();
      setPotholes((prev) => [res.pothole, ...prev]);
      showToast(res.message);
    } catch (err) {
      setError(err.message || 'Failed to add test pothole.');
    } finally {
      setAddingTest(false);
    }
  };

  const tabs = [
    { id: 'potholes', label: `Potholes (${potholes.length})`, icon: MapPin },
    { id: 'users', label: `Users (${users.length})`, icon: Users },
    { id: 'messages', label: `Contact messages (${messages.length})`, icon: Mail },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-purple">
            <ShieldCheck className="w-4 h-4" />
            Admin Panel
          </div>
          <h1 className="mt-1 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
            Manage PotholeWatch India
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Update repair statuses, manage users, review contact inquiries, and run live tests.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddTestPothole}
          disabled={addingTest}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-brand-purple hover:bg-brand-purpleDark disabled:opacity-60 text-white text-sm font-medium transition-colors self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          {addingTest ? 'Adding...' : 'Add test pothole'}
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 p-3.5 rounded-btn bg-green-50 border border-green-200 text-sm text-green-800">
          <CheckCircle2 className="w-4 h-4 text-status-fixed shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-btn bg-red-50 border border-red-200 text-sm text-status-reported">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-brand-border flex items-center gap-6 overflow-x-auto no-scrollbar">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative pb-3 inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-colors ${
                active ? 'text-brand-purple' : 'text-brand-muted hover:text-brand-heading'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-brand-purple rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Spinner label="Loading admin panel..." />
      ) : tab === 'potholes' ? (
        <div className="pw-card overflow-hidden">
          {potholes.length === 0 ? (
            <div className="p-10 text-center text-sm text-brand-muted">
              No potholes recorded yet. Click <strong>Add test pothole</strong> to insert one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-brand-tintPurple/40 text-xs uppercase text-brand-muted border-b border-brand-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">ID</th>
                    <th className="py-3 px-4 font-medium">State</th>
                    <th className="py-3 px-4 font-medium">Coordinates</th>
                    <th className="py-3 px-4 font-medium">Current</th>
                    <th className="py-3 px-4 font-medium">Update status</th>
                    <th className="py-3 px-4 font-medium">Recorded</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/70">
                  {potholes.map((p) => (
                    <tr key={p.id} className="hover:bg-brand-tintBlue/30">
                      <td className="py-3 px-4 font-medium text-brand-heading">#{p.id}</td>
                      <td className="py-3 px-4 font-medium text-brand-heading">{p.state}</td>
                      <td className="py-3 px-4 font-mono text-xs text-brand-muted">
                        {Number(p.latitude).toFixed(5)}, {Number(p.longitude).toFixed(5)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={p.status}
                          disabled={busyId === p.id}
                          onChange={(e) => handleStatusChange(p.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-medium text-brand-heading focus:outline-none focus:border-brand-purple"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs text-brand-muted whitespace-nowrap">
                        {formatDateTime(p.recorded_at)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <a
                          href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center p-1.5 rounded-lg text-brand-blue hover:bg-brand-tintBlue"
                          title="Open in Google Maps"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeletePothole(p.id)}
                          disabled={busyId === p.id}
                          className="inline-flex items-center p-1.5 rounded-lg text-status-reported hover:bg-red-50"
                          title="Delete pothole"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === 'users' ? (
        <div className="pw-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-brand-tintPurple/40 text-xs uppercase text-brand-muted border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Cars</th>
                  <th className="py-3 px-4 font-medium">Potholes</th>
                  <th className="py-3 px-4 font-medium">Joined</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border/70">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-brand-tintBlue/30">
                    <td className="py-3 px-4 font-medium text-brand-heading">{u.name}</td>
                    <td className="py-3 px-4 text-brand-muted">{u.email}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          u.role === 'admin'
                            ? 'bg-brand-tintPurple text-brand-purple border-brand-border'
                            : 'bg-brand-tintBlue text-brand-blue border-brand-border'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">{u.car_count}</td>
                    <td className="py-3 px-4">{u.pothole_count}</td>
                    <td className="py-3 px-4 text-xs text-brand-muted whitespace-nowrap">
                      {formatDateTime(u.created_at)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRoleToggle(u)}
                        className="text-xs font-medium text-brand-purple hover:underline"
                      >
                        Make {u.role === 'admin' ? 'user' : 'admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="pw-card p-10 text-center text-sm text-brand-muted">
              No contact messages received yet.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="pw-card-purple p-5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-medium text-brand-heading">{m.subject}</h3>
                    <div className="text-xs text-brand-muted">
                      From <strong className="text-brand-body">{m.name}</strong> ({m.email})
                    </div>
                  </div>
                  <span className="text-xs text-brand-muted whitespace-nowrap">
                    {formatDateTime(m.created_at)}
                  </span>
                </div>
                <p className="text-sm text-brand-body leading-relaxed bg-white border border-brand-border rounded-btn p-3.5">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
