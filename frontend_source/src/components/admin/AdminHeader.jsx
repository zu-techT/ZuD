import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, Shield } from 'lucide-react';
import BrandText from '../common/BrandText';

export default function AdminHeader({
  settings,
  user,
  isMobileSidebarOpen,
  setIsMobileSidebarOpen,
  activeTab,
  settingsSubTab
}) {
  return (
    <>
      {/* Mobile Top Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 bg-cine-surface/95 backdrop-blur-md border-b border-cine-border px-4 py-3 flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-2 rounded-xl bg-white/5 border border-cine-border text-white cursor-pointer hover:bg-white/10 transition-colors"
          >
            {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/" className="flex items-center gap-2 text-lg font-black text-white">
            <img src="/logo-icon.svg" alt="Dramora" style={{ height: '28px', width: '28px' }} className="w-7 h-7 rounded-lg glow-sapphire" />
            <BrandText name={settings?.siteName || 'Dramora'} />
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-white max-w-[90px] truncate">{user?.name}</span>
          <span className="bg-cine-red/20 text-cine-red text-[9px] font-black uppercase px-2 py-0.5 rounded border border-cine-red/30">
            Admin
          </span>
        </div>
      </div>

      {/* Mobile Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-35 md:hidden"
        />
      )}

      {/* Desktop Header */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-cine-muted uppercase tracking-wider mb-1.5">
              <Link to="/admin/overview" className="hover:text-white transition-colors">Admin</Link>
              <span>/</span>
              <span className="text-cine-red">
                {activeTab === 'overview' && 'Dashboard Overview'}
                {activeTab === 'movies' && 'Movies Catalog'}
                {activeTab === 'series' && 'TV Shows Management'}
                {activeTab === 'genres' && 'Genres & Categories'}
                {activeTab === 'plans' && 'VIP Subscriptions & Pricing'}
                {activeTab === 'users' && 'User Access & Permissions'}
                {activeTab === 'reviews' && 'Reviews & Moderation'}
                {activeTab === 'mobile' && 'Mobile App & API Settings'}
                {activeTab === 'settings' && `System Settings (${settingsSubTab.toUpperCase()})`}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              {activeTab === 'overview' && 'Platform Overview'}
              {activeTab === 'movies' && 'Movies Management'}
              {activeTab === 'series' && 'TV Shows Management'}
              {activeTab === 'genres' && 'Genres & Categories'}
              {activeTab === 'plans' && 'VIP Subscriptions & Pricing'}
              {activeTab === 'users' && 'User Access & Permissions'}
              {activeTab === 'reviews' && 'Reviews & Community Moderation'}
              {activeTab === 'mobile' && 'Flutter Mobile App & API Config'}
              {activeTab === 'settings' && 'Enterprise System Settings'}
            </h1>
            <p className="text-xs md:text-sm text-cine-muted mt-1">
              {activeTab === 'overview' && 'Real-time metrics, streaming performance, and platform status.'}
              {activeTab === 'movies' && 'Manage movies catalog, stream sources, posters, and subtitles.'}
              {activeTab === 'series' && 'Manage multi-season TV series, episodes, and stream sources.'}
              {activeTab === 'genres' && 'Categorize media by themes and genres for smooth browsing.'}
              {activeTab === 'plans' && 'Manage VIP subscription tiers, pricing intervals, and membership perks.'}
              {activeTab === 'users' && 'Control user accounts, subscription access, and administrative privileges.'}
              {activeTab === 'reviews' && 'Moderate community ratings, user comments, and viewer feedback.'}
              {activeTab === 'mobile' && 'Configure Flutter Android & iOS client parameters, API keys, store links, and AdMob ads.'}
              {activeTab === 'settings' && 'Enterprise control center for platform branding, mail, payments, and streaming security.'}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-cine-surface border border-cine-border px-4 py-2.5 rounded-2xl shadow-md">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-white">{user?.name || 'Administrator'}</span>
            <span className="bg-cine-red/20 text-cine-red text-[10px] font-black uppercase px-2 py-0.5 rounded border border-cine-red/30">
              {user?.isSuperAdmin || !user?.permissions?.length || user?.permissions?.includes('all') ? 'Super Admin' : (user?.adminTitle || 'Admin')}
            </span>
          </div>
        </header>
    </>
  );
}
