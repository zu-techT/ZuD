import React, { useState } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Video,
  Key,
  Clock,
  Globe,
  Lock,
  EyeOff,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ExternalLink,
  Sliders,
  X,
  Save,
  Check,
  HelpCircle,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function PluginsTab({
  settings = {},
  setSettings = () => {},
  onSaveSettings = () => {},
  isSaving = false,
}) {
  const [activeModal, setActiveModal] = useState(null); // 'video' | 'recaptcha' | null

  const videoProtection = settings.videoProtection || {
    enabled: true,
    tokenExpiryHours: 24,
    blockDirectAccess: true,
    restrictIp: false,
    antiDevTools: true,
    showWatermark: true,
    secretKey: 'dramora_secure_stream_salt_2026',
  };

  const recaptcha = settings.recaptcha || {
    enabled: false,
    version: 'v2',
    siteKey: '',
    secretKey: '',
    showOnLogin: true,
    showOnRegister: true,
    showOnContact: true,
  };

  const handleUpdateVideoProtection = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      videoProtection: {
        ...(prev.videoProtection || videoProtection),
        [key]: value,
      },
    }));
  };

  const handleUpdateRecaptcha = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      recaptcha: {
        ...(prev.recaptcha || recaptcha),
        [key]: value,
      },
    }));
  };

  const generateNewSecretKey = () => {
    const chars = 'abcdef0123456789';
    let newKey = '';
    for (let i = 0; i < 64; i++) {
      newKey += chars[Math.floor(Math.random() * chars.length)];
    }
    handleUpdateVideoProtection('secretKey', newKey);
    toast.success('Generated new high-entropy secret key!');
  };

  const activePluginsCount = (videoProtection.enabled ? 1 : 0) + (recaptcha.enabled ? 1 : 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-cine-surface via-black/80 to-cine-surface border border-cine-border p-6 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-cine-red/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cine-red/15 border border-cine-red/30 text-cine-red text-xs font-bold uppercase tracking-wider mb-2">
              <Shield className="w-3.5 h-3.5" /> Security & Expansion Suite
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Plugins & Security Engine
            </h1>
            <p className="text-xs text-cine-muted mt-1 max-w-2xl">
              Equip your streaming platform with industry-grade security shields, anti-theft video link signing, Google reCAPTCHA, and automated threat prevention.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white/5 border border-cine-border px-4 py-2 rounded-2xl text-right">
              <span className="text-[10px] text-cine-muted uppercase font-bold tracking-wider block">
                Active Plugins
              </span>
              <span className="text-lg font-black text-emerald-400">
                {activePluginsCount} / 2 Enabled
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Plugins Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PLUGIN 1: Video Anti-Theft & Link Protection */}
        <div className="bg-cine-surface border border-cine-border hover:border-cine-red/50 rounded-3xl p-6 shadow-xl transition-all relative flex flex-col justify-between group">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center shadow-lg shadow-red-600/20 text-white shrink-0">
                <Video className="w-7 h-7" />
              </div>

              {/* Status Toggle */}
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                  videoProtection.enabled
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-white/5 text-cine-muted border-white/10'
                }`}>
                  {videoProtection.enabled ? 'Protected' : 'Disabled'}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    handleUpdateVideoProtection('enabled', !videoProtection.enabled);
                    setTimeout(() => onSaveSettings(), 50);
                  }}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative ${
                    videoProtection.enabled ? 'bg-emerald-500' : 'bg-white/20'
                  }`}
                  title="Toggle Video Protection"
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      videoProtection.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Video Anti-Theft & Link Signing
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </h2>
              <p className="text-xs text-cine-muted mt-1 leading-relaxed">
                Prevents video theft and hotlinking. Masks raw server URLs (<code className="text-zinc-400 text-[10px] bg-black/40 px-1 py-0.5 rounded">/uploads/videos/...</code>) with expiring HMAC-SHA256 tokens, blocks direct downloads, and supports both MP4 & HLS m3u8.
              </p>
            </div>

            {/* Feature Pills */}
            <div className="flex flex-wrap gap-2 mt-4 text-[11px]">
              <span className="bg-white/5 border border-white/10 text-white/80 px-2.5 py-1 rounded-xl flex items-center gap-1.5 font-medium">
                <Clock className="w-3 h-3 text-amber-400" />
                {videoProtection.tokenExpiryHours || 24}h Link Expiry
              </span>
              <span className="bg-white/5 border border-white/10 text-white/80 px-2.5 py-1 rounded-xl flex items-center gap-1.5 font-medium">
                <Lock className="w-3 h-3 text-cine-red" />
                Direct Access Blocked
              </span>
              <span className="bg-white/5 border border-white/10 text-white/80 px-2.5 py-1 rounded-xl flex items-center gap-1.5 font-medium">
                <EyeOff className="w-3 h-3 text-cyan-400" />
                F12 & Hotlink Proof
              </span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-cine-border/50 flex items-center justify-between">
            <span className="text-[11px] text-cine-muted">
              Engine: <strong className="text-white">CineShield v2.4</strong>
            </span>

            <button
              type="button"
              onClick={() => setActiveModal('video')}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" /> Configure Shield
            </button>
          </div>
        </div>

        {/* PLUGIN 2: Google reCAPTCHA Protection */}
        <div className="bg-cine-surface border border-cine-border hover:border-cyan-500/50 rounded-3xl p-6 shadow-xl transition-all relative flex flex-col justify-between group">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 via-cyan-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-600/20 text-white shrink-0">
                <ShieldAlert className="w-7 h-7" />
              </div>

              {/* Status Toggle */}
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                  recaptcha.enabled
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-white/5 text-cine-muted border-white/10'
                }`}>
                  {recaptcha.enabled ? (recaptcha.version === 'v3' ? 'reCAPTCHA v3' : 'reCAPTCHA v2') : 'Disabled'}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    handleUpdateRecaptcha('enabled', !recaptcha.enabled);
                    setTimeout(() => onSaveSettings(), 50);
                  }}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative ${
                    recaptcha.enabled ? 'bg-emerald-500' : 'bg-white/20'
                  }`}
                  title="Toggle reCAPTCHA"
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      recaptcha.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Google reCAPTCHA Protection
                <Globe className="w-4 h-4 text-cyan-400" />
              </h2>
              <p className="text-xs text-cine-muted mt-1 leading-relaxed">
                Protects user authentication, sign-ups, and contact forms from automated bots, credential stuffing, and brute-force attacks using Google reCAPTCHA v2 or v3.
              </p>
            </div>

            {/* Feature Pills */}
            <div className="flex flex-wrap gap-2 mt-4 text-[11px]">
              <span className="bg-white/5 border border-white/10 text-white/80 px-2.5 py-1 rounded-xl flex items-center gap-1.5 font-medium">
                {recaptcha.version === 'v3' ? 'Invisible v3 (Score)' : 'Checkbox v2 (I am not a robot)'}
              </span>
              {recaptcha.showOnLogin && (
                <span className="bg-white/5 border border-white/10 text-white/80 px-2 py-0.5 rounded-lg text-[10px]">
                  ✓ Login
                </span>
              )}
              {recaptcha.showOnRegister && (
                <span className="bg-white/5 border border-white/10 text-white/80 px-2 py-0.5 rounded-lg text-[10px]">
                  ✓ Sign Up
                </span>
              )}
              {recaptcha.showOnContact && (
                <span className="bg-white/5 border border-white/10 text-white/80 px-2 py-0.5 rounded-lg text-[10px]">
                  ✓ Support
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-cine-border/50 flex items-center justify-between">
            <span className="text-[11px] text-cine-muted">
              Provider: <strong className="text-white">Google reCAPTCHA</strong>
            </span>

            <button
              type="button"
              onClick={() => setActiveModal('recaptcha')}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" /> Configure Keys
            </button>
          </div>
        </div>
      </div>

      {/* MODAL 1: Video Protection Configuration */}
      {activeModal === 'video' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-cine-border/60 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/20 text-cine-red flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Video Anti-Theft & Streaming Security</h3>
                  <p className="text-xs text-cine-muted">Configure signed hash tokens, link expiration, and hotlink protection.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-cine-muted hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Enable Switch */}
              <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-2xl">
                <div>
                  <h4 className="font-bold text-white text-sm">Enable Video Anti-Theft Protection</h4>
                  <p className="text-cine-muted text-xs mt-0.5">
                    Hides raw URLs from DevTools and delivers all media through signed, expiring tokens.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateVideoProtection('enabled', !videoProtection.enabled)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative shrink-0 ${
                    videoProtection.enabled ? 'bg-cine-red' : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      videoProtection.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Expiry Hours Selection */}
              <div className="bg-black/40 border border-cine-border p-4 rounded-2xl space-y-2">
                <label className="font-bold text-white text-xs block">
                  Link Expiration Duration
                </label>
                <p className="text-cine-muted text-[11px]">
                  How long signed streaming links remain playable before expiring.
                </p>
                <select
                  value={videoProtection.tokenExpiryHours || 24}
                  onChange={(e) => handleUpdateVideoProtection('tokenExpiryHours', Number(e.target.value))}
                  className="w-full bg-black/60 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red cursor-pointer"
                >
                  <option value={1}>1 Hour (Maximum Security - Best for premium content)</option>
                  <option value={6}>6 Hours (Recommended for single-session watching)</option>
                  <option value={12}>12 Hours (Half-day session)</option>
                  <option value={24}>24 Hours / 1 Day (Standard & Balanced)</option>
                  <option value={168}>7 Days / 1 Week (Extended buffer)</option>
                  <option value={720}>30 Days / 1 Month (Maximum convenience)</option>
                </select>
              </div>

              {/* Block Direct Access Switch */}
              <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-2xl">
                <div>
                  <h4 className="font-bold text-white">Block Direct Access to /uploads/videos/</h4>
                  <p className="text-cine-muted text-[11px] mt-0.5">
                    Returns HTTP 403 Forbidden if someone tries to navigate directly to the raw video file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateVideoProtection('blockDirectAccess', !videoProtection.blockDirectAccess)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative shrink-0 ${
                    videoProtection.blockDirectAccess ? 'bg-cine-red' : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      videoProtection.blockDirectAccess ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Restrict by IP Switch */}
              <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-2xl">
                <div>
                  <h4 className="font-bold text-white">Bind Token to Viewer IP Address</h4>
                  <p className="text-cine-muted text-[11px] mt-0.5">
                    Strict mode: only the exact IP that requested the movie can play it. Prevents link sharing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateVideoProtection('restrictIp', !videoProtection.restrictIp)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative shrink-0 ${
                    videoProtection.restrictIp ? 'bg-cine-red' : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      videoProtection.restrictIp ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Anti-DevTools in Player */}
              <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-2xl">
                <div>
                  <h4 className="font-bold text-white">Anti-DevTools & Right-Click Lock in Player</h4>
                  <p className="text-cine-muted text-[11px] mt-0.5">
                    Disables right-click context menu and video element inspect on the web player.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateVideoProtection('antiDevTools', !videoProtection.antiDevTools)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative shrink-0 ${
                    videoProtection.antiDevTools ? 'bg-cine-red' : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      videoProtection.antiDevTools ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Dynamic Watermark in Player */}
              <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-2xl">
                <div>
                  <h4 className="font-bold text-white">Dynamic Floating Watermark in Player</h4>
                  <p className="text-cine-muted text-[11px] mt-0.5">
                    Displays subtle viewer email or IP floating over video to discourage illegal screen recording.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateVideoProtection('showWatermark', !videoProtection.showWatermark)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative shrink-0 ${
                    videoProtection.showWatermark ? 'bg-cine-red' : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      videoProtection.showWatermark ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Secret Signing Key */}
              <div className="bg-black/40 border border-cine-border p-4 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-white text-xs block">
                    HMAC-SHA256 Token Encryption Secret
                  </label>
                  <button
                    type="button"
                    onClick={generateNewSecretKey}
                    className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Generate New Salt
                  </button>
                </div>
                <input
                  type="text"
                  value={videoProtection.secretKey || ''}
                  onChange={(e) => handleUpdateVideoProtection('secretKey', e.target.value)}
                  className="w-full bg-black/60 border border-cine-border rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-cine-red"
                  placeholder="Secret encryption salt string..."
                />
                <p className="text-[10px] text-cine-muted">
                  Used by the backend to mathematically sign each video stream URL. Changing this key invalidates all previously generated links.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-cine-border/60">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={async (e) => {
                  await onSaveSettings(e);
                  setActiveModal(null);
                }}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-cine-red hover:bg-red-700 text-white text-xs font-bold glow-sapphire cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save Video Protection Settings'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Google reCAPTCHA Configuration */}
      {activeModal === 'recaptcha' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-cine-border/60 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-cyan-400 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Google reCAPTCHA Protection Setup</h3>
                  <p className="text-xs text-cine-muted">Choose version v2/v3, configure API keys, and toggle target pages.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-cine-muted hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Enable Switch */}
              <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-2xl">
                <div>
                  <h4 className="font-bold text-white text-sm">Enable Google reCAPTCHA Security</h4>
                  <p className="text-cine-muted text-xs mt-0.5">
                    Validates user submissions to prevent bots and automated brute force attacks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateRecaptcha('enabled', !recaptcha.enabled)}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer p-0.5 relative shrink-0 ${
                    recaptcha.enabled ? 'bg-cyan-600' : 'bg-white/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      recaptcha.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Version Selector Tabs */}
              <div className="bg-black/40 border border-cine-border p-4 rounded-2xl space-y-3">
                <label className="font-bold text-white text-xs block">
                  Select reCAPTCHA Technology Version
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleUpdateRecaptcha('version', 'v2')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      recaptcha.version === 'v2'
                        ? 'bg-cyan-600/20 border-cyan-500 text-white'
                        : 'bg-white/5 border-cine-border text-cine-muted hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">reCAPTCHA v2</span>
                      {recaptcha.version === 'v2' && <Check className="w-4 h-4 text-cyan-400" />}
                    </div>
                    <p className="text-[11px] mt-1 opacity-80">
                      Displays the classic "I'm not a robot" checkbox challenge. Highest verification accuracy.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUpdateRecaptcha('version', 'v3')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      recaptcha.version === 'v3'
                        ? 'bg-cyan-600/20 border-cyan-500 text-white'
                        : 'bg-white/5 border-cine-border text-cine-muted hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">reCAPTCHA v3</span>
                      {recaptcha.version === 'v3' && <Check className="w-4 h-4 text-cyan-400" />}
                    </div>
                    <p className="text-[11px] mt-1 opacity-80">
                      Invisible background score without user friction. Blocks bots silently.
                    </p>
                  </button>
                </div>
              </div>

              {/* Keys Input */}
              <div className="bg-black/40 border border-cine-border p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-white text-xs block">
                    Google reCAPTCHA API Credentials
                  </label>
                  <a
                    href="https://www.google.com/recaptcha/admin"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline"
                  >
                    Get Keys from Google Console <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="space-y-2">
                  <div>
                    <span className="text-cine-muted text-[11px] block mb-1">Site Key (Public):</span>
                    <input
                      type="text"
                      value={recaptcha.siteKey || ''}
                      onChange={(e) => handleUpdateRecaptcha('siteKey', e.target.value)}
                      placeholder="e.g. 6Ld...AAAAAGu..."
                      className="w-full bg-black/60 border border-cine-border rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <span className="text-cine-muted text-[11px] block mb-1">Secret Key (Server-Only):</span>
                    <input
                      type="password"
                      value={recaptcha.secretKey || ''}
                      onChange={(e) => handleUpdateRecaptcha('secretKey', e.target.value)}
                      placeholder="e.g. 6Ld...AAAAAPo..."
                      className="w-full bg-black/60 border border-cine-border rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>

              {/* Target Pages Checkboxes */}
              <div className="bg-black/40 border border-cine-border p-4 rounded-2xl space-y-3">
                <label className="font-bold text-white text-xs block">
                  Enforce Verification on Target Pages
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={recaptcha.showOnLogin !== false}
                      onChange={(e) => handleUpdateRecaptcha('showOnLogin', e.target.checked)}
                      className="rounded bg-black/60 border-cine-border text-cyan-500 focus:ring-0"
                    />
                    <span>Sign In / Login Page</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={recaptcha.showOnRegister !== false}
                      onChange={(e) => handleUpdateRecaptcha('showOnRegister', e.target.checked)}
                      className="rounded bg-black/60 border-cine-border text-cyan-500 focus:ring-0"
                    />
                    <span>Create Account / Registration Page</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={recaptcha.showOnContact !== false}
                      onChange={(e) => handleUpdateRecaptcha('showOnContact', e.target.checked)}
                      className="rounded bg-black/60 border-cine-border text-cyan-500 focus:ring-0"
                    />
                    <span>Customer Support & Contact Form</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={recaptcha.showOnForgotPassword !== false}
                      onChange={(e) => handleUpdateRecaptcha('showOnForgotPassword', e.target.checked)}
                      className="rounded bg-black/60 border-cine-border text-cyan-500 focus:ring-0"
                    />
                    <span>Forgot / Reset Password Page</span>
                  </label>
                </div>
              </div>


            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-cine-border/60">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={async (e) => {
                  await onSaveSettings(e);
                  setActiveModal(null);
                }}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save reCAPTCHA Settings'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
