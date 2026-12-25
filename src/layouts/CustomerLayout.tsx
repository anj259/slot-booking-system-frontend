import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { logoutUser } from '@/src/store/authSlice';
import { cn } from '@/src/utils/format';

export function CustomerLayout() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    setMobileMenuOpen(false);
    toast.success('Signed out successfully.');
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 pb-0.5 border-b-2',
      isActive
        ? 'text-slate-900 border-indigo-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    );

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
      isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700 hover:bg-slate-100'
    );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single wordmark */}
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          >
            SlotGrid
          </Link>

          {/* Zone 2: 4–5 clean single-line navigation links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/services" className={navLinkClass}>
              Services
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/my-bookings" className={navLinkClass}>
                  My Bookings
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  Profile
                </NavLink>
              </>
            )}
            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin/dashboard" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden md:flex items-center shrink-0">
            {isAuthenticated ? (
              <Link
                to="/services"
                className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Book a Slot
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 shadow-sm">
            <NavLink to="/" end className={mobileNavClass} onClick={() => setMobileMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/services" className={mobileNavClass} onClick={() => setMobileMenuOpen(false)}>
              Services
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/my-bookings"
                  className={mobileNavClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My Bookings
                </NavLink>
                <NavLink
                  to="/profile"
                  className={mobileNavClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Profile
                </NavLink>
                {user?.role === 'admin' && (
                  <NavLink
                    to="/admin/dashboard"
                    className={mobileNavClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Admin Dashboard
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900">
                SlotGrid
              </Link>
              <p className="mt-3 max-w-sm text-sm text-slate-500 leading-relaxed">
                Straightforward appointment booking for advisory sessions, workshops, and
                private consultations. Real-time availability with instant confirmation.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Booking</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/services" className="hover:text-slate-900 transition-colors">
                    Browse Services
                  </Link>
                </li>
                <li>
                  <Link to="/my-bookings" className="hover:text-slate-900 transition-colors">
                    My Bookings
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="hover:text-slate-900 transition-colors">
                    Account Profile
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Studio</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>Mon – Fri, 9:00 AM – 7:00 PM</li>
                <li>hello@slotgrid.io</li>
                <li>San Francisco, CA</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} SlotGrid. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <Link to="/services" className="hover:text-slate-800 transition-colors">
                Terms
              </Link>
              <Link to="/services" className="hover:text-slate-800 transition-colors">
                Privacy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
