import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { LogIn, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await login({ email: email.trim(), password });
      if (data.user?.role === 'admin' && !location.state?.from) {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-card bg-brand-tintPurple border border-brand-border text-brand-purple mb-4">
            <LogIn className="w-5 h-5" />
          </span>
          <h1 className="text-3xl font-light tracking-tight text-brand-heading">Welcome back</h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Log in to manage your connected robot cars and view API keys.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="pw-card p-6 sm:p-8 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3.5 rounded-btn bg-red-50 border border-red-200 text-xs text-status-reported">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-brand-heading mb-1.5">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-brand-heading mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-btn bg-brand-purple hover:bg-brand-purpleDark disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>

          <p className="text-center text-sm text-brand-muted pt-1">
            New to PotholeWatch?{' '}
            <Link to="/register" className="font-medium text-brand-purple hover:underline">
              Register &amp; connect your car
            </Link>
          </p>
        </form>

        <div className="pw-card-blue p-4 text-xs text-brand-body space-y-1">
          <div className="font-semibold text-brand-heading">College demo accounts</div>
          <div>User: <span className="font-mono">demo@potholewatch.in</span> / <span className="font-mono">demo123</span></div>
          <div>Admin: <span className="font-mono">admin@potholewatch.in</span> / <span className="font-mono">admin123</span></div>
        </div>
      </div>
    </div>
  );
}
