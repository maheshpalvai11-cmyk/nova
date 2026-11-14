import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell, BookOpen, Bot, ChevronDown, Compass, GraduationCap, LayoutDashboard,
  Library, LogOut, Menu, MessageSquare, Settings2, Sparkles, Trophy, Users, X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const mainLinks = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/roadmaps', label: 'Technical Roadmaps', icon: Compass },
  { to: '/learn', label: 'Daily Practice', icon: BookOpen },
  { to: '/quizzes', label: 'Diagnostic Quizzes', icon: Trophy },
];

const communityLinks = [
  { to: '/assistant', label: 'NOVA Socratic AI', icon: Bot },
  { to: '/skillx', label: 'SkillX Community', icon: Users },
  { to: '/progress', label: 'Mastery Metrics', icon: Sparkles },
];

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
          to="/notifications"
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
          <span>Notifications</span>
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <Settings2 size={18} strokeWidth={1.8} aria-hidden="true" />
          <span>Settings & Focus</span>
        </NavLink>

        <div className="sidebar-help">
          <div className="help-spark">
            <MessageSquare size={15} aria-hidden="true" />
          </div>
          <strong className="block font-bold text-ink">Deliberate Study</strong>
          <p>Compound small daily milestones into verified domain mastery.</p>
        </div>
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

          <div className="topbar-actions">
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

            <button
              className="icon-button mobile-close"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
