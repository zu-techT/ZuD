import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Tv, Crown, Shield, Mail, Lock, Monitor, Activity } from 'lucide-react';
import { getInitialSettings } from '../services/api';
import BrandText from './common/BrandText';

export default function Footer({ settings, onOpenPlans }) {
  const effectiveSettings = settings || getInitialSettings();
  const siteName = effectiveSettings?.siteName || 'Dramora';
  const logoUrl = effectiveSettings?.logoUrl || '';
  const rawCopyright = effectiveSettings?.footerCopyright || `© 2026 ${siteName} Stream. All rights reserved.`;
  const copyright = rawCopyright.replace(/Dramora/g, siteName);
  const androidLink = effectiveSettings?.androidRateUsLink || effectiveSettings?.androidUpdateLink || 'https://play.google.com';
  const iosLink = effectiveSettings?.iosRateUsLink || effectiveSettings?.iosUpdateLink || 'https://apps.apple.com';

  return (
    <footer className="bg-cine-surface/90 border-t border-cine-border text-white text-xs pt-12 pb-24 md:pb-12 px-4 sm:px-8 md:px-14 mt-auto relative z-10">
      <div className="max-w-7xl mx-auto">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10 pb-10 border-b border-cine-border/60">
          
          {/* Column 1: Brand & Bio (2 cols wide on LG) */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-2xl font-black text-white group">
              {logoUrl ? (
                <img src={logoUrl} alt={siteName} style={{ maxHeight: '36px', maxWidth: '180px', objectFit: 'contain' }} className="h-9 max-w-[180px] object-contain" />
              ) : (
                <>
                  <img src="/logo-icon.svg" alt="Logo" style={{ height: '32px', width: '32px', objectFit: 'contain' }} className="w-8 h-8 rounded-xl glow-sapphire group-hover:scale-105 transition-transform" />
                  <BrandText name={siteName} />
                </>
              )}
            </Link>
            
            <p className="text-cine-muted text-xs leading-relaxed max-w-sm">
              {settings?.siteDescription || `Stream thousands of blockbuster movies, full TV series seasons, and vertical short dramas on ${siteName} in 4K Ultra HD.`}
            </p>

            
          </div>

          {/* Column 2: Streaming Entertainment */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white border-l-2 border-cine-red pl-2.5">
              Entertainment
            </h4>
            <ul className="space-y-2 text-cine-muted font-medium">
              <li>
                <Link to="/browse" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-cine-red" /> Browse Catalog
                </Link>
              </li>
              <li>
                <Link to="/movies" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-cine-red" /> Blockbuster Movies
                </Link>
              </li>
              <li>
                <Link to="/series" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5 text-cine-red" /> TV Shows & Series
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPlans}
                  className="hover:text-amber-400 transition-colors flex items-center gap-1.5 text-amber-400/90 font-bold cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-400 fill-current" /> VIP Pass Plans
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Legal & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white border-l-2 border-cine-red pl-2.5">
              Legal & Support
            </h4>
            <ul className="space-y-2 text-cine-muted font-medium">
              <li>
                <Link to="/terms" className="hover:text-white transition-colors block">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors block">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/dmca" className="hover:text-white transition-colors block">
                  DMCA Copyright
                </Link>
              </li>
              {settings?.customPages?.filter((p) => p.status === 'published' && !['terms', 'privacy', 'dmca'].includes(p.slug)).map((p) => (
                <li key={p.slug}>
                  <Link to={`/page/${p.slug}`} className="hover:text-white transition-colors block">
                    {p.title}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${settings?.contactEmail || 'support@dramora.stream'}`} className="hover:text-white transition-colors flex items-center gap-1.5 truncate max-w-[170px]">
                  <Mail className="w-3.5 h-3.5 text-cine-muted shrink-0" /> <span className="truncate">{settings?.contactEmail || 'Contact Support'}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: GET THE APP (Official App Store & Google Play badges) */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white border-l-2 border-cine-red pl-2.5">
              Get The App
            </h4>
            <p className="text-cine-muted text-xs leading-relaxed">
              Watch on your smartphone, tablet, and smart TV with our native Flutter mobile app.
            </p>
            
            <div className="flex flex-col gap-2.5 pt-1">
              {/* Google Play Store Badge */}
              <a
                href={androidLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-cine-red/20 rounded-xl overflow-hidden w-fit"
                title="Get Dramora on Google Play"
              >
                <img
                  src="/google-play-badge.png"
                  alt="Get it on Google Play"
                  className="h-10 sm:h-11 w-auto object-contain rounded-lg border border-white/10"
                />
              </a>

              {/* Apple App Store Badge */}
              <a
                href={iosLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-cine-red/20 rounded-xl overflow-hidden w-fit"
                title="Download Dramora on the App Store"
              >
                <img
                  src="/app-store-badge.png"
                  alt="Download on the App Store"
                  className="h-10 sm:h-11 w-auto object-contain rounded-lg border border-white/10"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Platform Info */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cine-muted">
          <p className="font-semibold text-center sm:text-left">
            {copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
