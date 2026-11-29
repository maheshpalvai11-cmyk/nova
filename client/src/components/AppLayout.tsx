import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell, BookOpen, ChevronDown, Compass, GraduationCap, LayoutDashboard,
  Library, LogOut, Menu, Mic, Settings2, Sparkles, Trophy, Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { FloatingAIContainer } from './FloatingAIContainer';

const mainLinks = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/roadmaps', label: 'Technical Roadmaps', icon: Compass },
  { to: '/learn', label: 'Daily Practice', icon: BookOpen },
  { to: '/quizzes', label: 'Diagnostic Quizzes', icon: Trophy },
];

const communityLinks = [
  { to: '/assistant', label: 'NOVA Voice Tutor', icon: Mic },
  { to: '/skillx', label: 'SkillX Community', icon: Users },
  { to: '/progress', label: 'Mastery Metrics', icon: Sparkles },
];

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [floatingOpen, setFloatingOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  const sidebar = (
    <aside className="sidebar flex flex-col justify-between" aria-label="Main Navigation">
      <div>
        <NavLink
          className="brand-lockup group"
          to="/dashboard"
          onClick={() => setMobileOpen(false)}
          aria-label="NOVA Workspace"
        >
          <span className="brand-mark transition-transform group-hover:scale-105">
            <GraduationCap size={19} />
          </span>
          <span className="font-display font-bold">
            NOVA<span className="brand-period">.</span>
          </span>
        </NavLink>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-section" aria-label="Workspace links">
          {mainLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="workspace-label section-gap">EXPLORE & CONNECT</div>
        <nav className="nav-section" aria-label="Explore links">
          {communityLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          <NavLink
            to="/resources"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <Library size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>Saved Library</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <Settings2 size={18} strokeWidth={1.8} aria-hidden="true" />
          <span>Settings & Profile</span>
        </NavLink>
      </div>
    </aside>
  );

  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div className={`sidebar-wrap${mobileOpen ? ' sidebar-open' : ''}`}>
        {sidebar}
      </div>

      <div className="app-main">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={20} />
          </button>

          <div className="topbar-breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>Active Learning Space</strong>
          </div>

          <div className="topbar-actions flex items-center gap-2">
            <NavLink
              to="/assistant"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#790b13] text-[#fff0dc] text-xs font-semibold hover:bg-[#8c0e17] transition-all shadow-sm"
              title="Talk with NOVA Voice Tutor"
              aria-label="Talk with NOVA Voice Tutor"
            >
              <Mic size={14} className="animate-pulse" />
              <span className="hidden sm:inline">Voice Tutor</span>
            </NavLink>

            <NavLink
              className="icon-button notification-button"
              aria-label="View notifications"
              to="/notifications"
            >
              <Bell size={18} />
            </NavLink>

            <div className="profile-menu-wrap">
              <button
                className="profile-menu"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="true"
                aria-label="User account menu"
              >
                <span className="avatar">
                  {(user?.user_metadata.full_name as string | undefined)?.slice(0, 1).toUpperCase() ??
                    user?.email?.slice(0, 1).toUpperCase() ??
                    'N'}
                </span>
                <span className="profile-menu-name">
                  {(user?.user_metadata.full_name as string | undefined) ?? 'Engineer'}
                </span>
                <ChevronDown size={14} className="text-muted" />
              </button>

              {menuOpen && (
                <div className="profile-dropdown" role="menu">
                  <NavLink
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                  >
                    <Settings2 size={15} />
                    <span>Profile settings</span>
                  </NavLink>
                  <button
                    onClick={handleSignOut}
                    role="menuitem"
                  >
                    <LogOut size={15} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>

        {/* Global Floating AI Assistant Widget */}
        <aside className="nova-floating-widget-dock" aria-label="NOVA Floating Voice & Chat Assistant">
          {floatingOpen && (
            <div className="nova-floating-window-frame">
              <FloatingAIContainer
                onClose={() => setFloatingOpen(false)}
                title="NOVA Voice Companion"
                subtitle="Live Two-Way Voice & Chat Assistant"
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => setFloatingOpen((prev) => !prev)}
            className="nova-floating-pill-button"
            aria-expanded={floatingOpen}
            aria-label={floatingOpen ? 'Close floating voice assistant' : 'Talk with NOVA Voice Assistant'}
          >
            <Mic size={16} className={floatingOpen ? '' : 'animate-pulse'} />
            <span>{floatingOpen ? 'Minimize Assistant' : 'Ask NOVA'}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
