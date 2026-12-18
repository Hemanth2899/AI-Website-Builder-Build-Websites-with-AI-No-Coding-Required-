import { Link } from 'react-router-dom';

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#05070e] py-12 px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <Link to="/" className="font-display text-base font-bold text-white">
            AuraForge
          </Link>
          <p className="text-xs text-slate-500 mt-1.5">
            AI website architecture, visual studio editing, and isolated publishing.
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
          <Link to="/features" className="hover:text-white transition-colors">
            Features
          </Link>
          <Link to="/templates" className="hover:text-white transition-colors">
            Templates
          </Link>
          <Link to="/pricing" className="hover:text-white transition-colors">
            Pricing
          </Link>
          <Link to="/roadmap" className="hover:text-white transition-colors">
            Roadmap
          </Link>
          <Link to="/login" className="hover:text-white transition-colors">
            Sign In
          </Link>
        </nav>
        <p className="text-xs text-slate-500">© 2026 AuraForge Studio. All rights reserved.</p>
      </div>
    </footer>
  );
}
