import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cpu, AlertCircle } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    carName: '',
    deviceId: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.carName.trim().length < 2 || form.deviceId.trim().length < 2) {
      setError('Please enter both your robot car name/model and device ID.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        carName: form.carName.trim(),
        deviceId: form.deviceId.trim(),
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-card bg-brand-tintPurple border border-brand-border text-brand-purple mb-4">
            <Cpu className="w-5 h-5" />
          </span>
          <h1 className="text-3xl font-light tracking-tight text-brand-heading">
            Connect your robot car
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Create an account to register your ESP32 rover and receive an API key instantly.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="pw-card p-6 sm:p-8 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3.5 rounded-btn bg-red-50 border border-red-200 text-xs text-status-reported">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-brand-heading mb-1.5">
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                value={form.name}
                onChange={update('name')}
                placeholder="Shahid Mulani"
                className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-brand-heading mb-1.5">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={update('email')}
                placeholder="you@mgmcet.in"
                className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-brand-heading mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={update('password')}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
            />
          </div>

          <div className="pt-2 border-t border-brand-border">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-purple mb-3">
              First robot car details
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="carName" className="block text-sm font-medium text-brand-heading mb-1.5">
                  Car name / model
                </label>
                <input
                  id="carName"
                  type="text"
                  required
                  value={form.carName}
                  onChange={update('carName')}
                  placeholder="MGMCET Rover v2"
                  className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
                />
              </div>

              <div>
                <label htmlFor="deviceId" className="block text-sm font-medium text-brand-heading mb-1.5">
                  Device ID
                </label>
                <input
                  id="deviceId"
                  type="text"
                  required
                  value={form.deviceId}
                  onChange={update('deviceId')}
                  placeholder="ESP32-PANVEL-04"
                  className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-btn bg-brand-purple hover:bg-brand-purpleDark disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {submitting ? 'Creating account & API key...' : 'Create account & get API key'}
          </button>

          <p className="text-center text-sm text-brand-muted pt-1">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-brand-purple hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
