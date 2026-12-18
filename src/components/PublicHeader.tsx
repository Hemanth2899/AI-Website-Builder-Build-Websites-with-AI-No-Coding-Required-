import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';

export function PublicHeader() {
  const { user } = useAuth();
  const location = useLocation();

  const links = [
    { label: 'Features', to: '/features' },
    { label: 'Templates', to: '/templates' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'Roadmap', to: '/roadmap' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070912]/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          AuraForge
        </Link>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
          {links.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                  active ? 'text-white underline underline-offset-8 decoration-indigo-500' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-4 shrink-0">
          <Link
            to={user ? '/dashboard' : '/login'}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open Studio' : 'Sign In'}
          </Link>
        </div>
      </div>
    </header>
  );
}
