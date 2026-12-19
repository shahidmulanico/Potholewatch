import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, MapPin, LogOut, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-brand-purple' : 'text-brand-body hover:text-brand-purple'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-brand-border">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-brand-heading font-semibold text-lg tracking-tight shrink-0"
          onClick={() => setOpen(false)}
        >
          <span className="w-8 h-8 rounded-[10px] bg-brand-purple text-white flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </span>
          <span>PotholeWatch</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-6">
          <NavLink to="/map" className={linkClass}>
            Map
          </NavLink>
          <NavLink to="/states" className={linkClass}>
            States
          </NavLink>
          <a
            href="/#how-it-works"
            className="text-sm font-medium text-brand-body hover:text-brand-purple transition-colors"
          >
            How it works
          </a>
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          <NavLink to="/contact" className={linkClass}>
            Contact
          </NavLink>
        </div>

        {/* Desktop right actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-body hover:text-brand-purple px-3 py-2 rounded-btn border border-brand-border bg-brand-tintPurple/50"
                >
                  <ShieldCheck className="w-4 h-4 text-brand-purple" />
                  Admin
                </Link>
              )}
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-heading hover:text-brand-purple px-3 py-2 rounded-btn border border-brand-border"
              >
                <LayoutDashboard className="w-4 h-4 text-brand-purple" />
                {user?.name?.split(' ')[0] || 'Dashboard'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-status-reported px-2.5 py-2"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-brand-heading hover:text-brand-purple px-3 py-2 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center text-sm font-medium text-white bg-brand-purple hover:bg-brand-purpleDark px-4 py-2.5 rounded-btn transition-colors"
              >
                Connect your car
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="md:hidden p-2 rounded-btn text-brand-heading border border-brand-border"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile menu drawer */}
      {open && (
        <div className="md:hidden bg-white border-t border-brand-border px-4 py-4 space-y-2">
          <NavLink to="/map" className="block py-2 text-sm font-medium text-brand-body" onClick={() => setOpen(false)}>
            Map
          </NavLink>
          <NavLink to="/states" className="block py-2 text-sm font-medium text-brand-body" onClick={() => setOpen(false)}>
            States
          </NavLink>
          <a href="/#how-it-works" className="block py-2 text-sm font-medium text-brand-body" onClick={() => setOpen(false)}>
            How it works
          </a>
          <NavLink to="/about" className="block py-2 text-sm font-medium text-brand-body" onClick={() => setOpen(false)}>
            About
          </NavLink>
          <NavLink to="/contact" className="block py-2 text-sm font-medium text-brand-body" onClick={() => setOpen(false)}>
            Contact
          </NavLink>
          <div className="pt-3 border-t border-brand-border flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="text-center py-2.5 text-sm font-medium text-white bg-brand-purple rounded-btn"
                  onClick={() => setOpen(false)}
                >
                  Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="text-center py-2.5 text-sm font-medium text-brand-purple bg-brand-tintPurple rounded-btn border border-brand-border"
                    onClick={() => setOpen(false)}
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-center py-2 text-sm font-medium text-status-reported"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-center py-2.5 text-sm font-medium text-brand-heading border border-brand-border rounded-btn"
                  onClick={() => setOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="text-center py-2.5 text-sm font-medium text-white bg-brand-purple rounded-btn"
                  onClick={() => setOpen(false)}
                >
                  Connect your car
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
