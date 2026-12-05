import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Globe, Upload, Save, Database, Gauge, RefreshCw, Send, CreditCard, DollarSign, Image, FileText, Mail, PlayCircle, Bell, Landmark, Copy, Check, ExternalLink, Smartphone, MessageCircle, Radio, Tv, Key, Lock, ShieldCheck, Plus, Pencil, Trash2, Paperclip, Crown, Film } from 'lucide-react';

export default function SettingsTab({
  settings,
  setSettings,
  handleSaveSettings,
  isSavingSettings = false,
  settingsSubTab,
  setSettingsSubTab: _setSettingsSubTab,
  uploadingField,
  handleFileUpload,
  navigate: _navigate
}) {
  const [purgingCache, setPurgingCache] = useState(false);
  const [pushTitle, setPushTitle] = useState('');
  const [pushMessage, setPushMessage] = useState('');
  const [pushUrl, setPushUrl] = useState('');
  const [pushImage, setPushImage] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [copiedCallback, setCopiedCallback] = useState('');
  const [isTestEmailOpen, setIsTestEmailOpen] = useState(false);
  const [testEmailRecipient, setTestEmailRecipient] = useState('');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [sendingPush, setSendingPush] = useState(false);

  const handleOpenTestEmailModal = () => {
    setTestEmailRecipient(settings?.smtpFromEmail || '');
    setIsTestEmailOpen(true);
  };

  const handleSendTestEmail = async (e) => {
    e?.preventDefault();
    if (!testEmailRecipient || !testEmailRecipient.trim()) {
      return toast.error('Please enter a recipient email address.');
    }
    setIsSendingTestEmail(true);
    try {
      const res = await api.sendTestEmail({
        toEmail: testEmailRecipient.trim(),
        customSettings: {
          emailDriver: settings.emailDriver,
          smtpHost: settings.smtpHost,
          smtpPort: settings.smtpPort,
          smtpUser: settings.smtpUser,
          smtpPass: settings.smtpPass,
          smtpFromName: settings.smtpFromName,
          smtpFromEmail: settings.smtpFromEmail,
          siteName: settings.siteName,
        }
      });
      if (res?.success) {
        toast.success(res.message || `Test email dispatched to ${testEmailRecipient}!`);
        setIsTestEmailOpen(false);
      } else {
        toast.error(res?.message || 'Failed to dispatch test email.');
      }
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to dispatch test email.');
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  // Media Search for Push
  const [mediaSearchQuery, setMediaSearchQuery] = useState('');
  const [mediaSearchResults, setMediaSearchResults] = useState([]);
  const [isSearchingMedia, setIsSearchingMedia] = useState(false);
  const [showMediaDropdown, setShowMediaDropdown] = useState(false);

  // Debounced search logic for Push Notifications
  React.useEffect(() => {
    const delay = setTimeout(async () => {
      if (!mediaSearchQuery.trim()) {
        setMediaSearchResults([]);
        return;
      }
      setIsSearchingMedia(true);
      try {
        const [movies, series] = await Promise.all([
          api.getMovies(`search=${encodeURIComponent(mediaSearchQuery)}&limit=5`),
          api.getSeries(`search=${encodeURIComponent(mediaSearchQuery)}&limit=5`),
        ]);
        const results = [
          ...(movies?.data || []).map(m => ({ ...m, mediaType: 'movie' })),
          ...(series?.data || []).map(s => ({ ...s, mediaType: 'series' })),
        ];
        setMediaSearchResults(results.slice(0, 8));
      } catch (e) {
        console.error(e);
      } finally {
        setIsSearchingMedia(false);
      }
    }, 400);
    return () => clearTimeout(delay);
  }, [mediaSearchQuery]);

  const handleSelectPushMedia = (media) => {
    setPushTitle(media.title || media.name || '');
    setPushMessage(`Stream ${media.title || media.name || ''} now on ${settings.siteName || 'Dramora'}!`);
    
    // Construct Action URL
    let url = '';
    if (media.mediaType === 'movie') url = `/movie/${media.slug || media._id}`;
    if (media.mediaType === 'series') url = `/series/${media.slug || media._id}`;
    if (settings.siteUrl) {
      setPushUrl(`${settings.siteUrl.replace(/\/$/, '')}${url}`);
    } else {
      setPushUrl(url);
    }
    
    // Set Banner Image (prefer backdrop for big banner, then poster, then logo)
    let img = media.backdropUrl || media.posterUrl || media.logoUrl || media.backdropPath || media.posterPath || media.logo || '';
    if (img && !img.startsWith('http://') && !img.startsWith('https://')) {
      if (img.startsWith('/') && settings.siteUrl) {
        img = `${settings.siteUrl.replace(/\/$/, '')}${img}`;
      }
    }
    setPushImage(img);
    
    setShowMediaDropdown(false);
    setMediaSearchQuery('');
  };

  const copyCallbackUrl = (url, name) => {
    navigator.clipboard.writeText(url);
    setCopiedCallback(name);
    toast.success(`Copied ${name} Callback URL!`);
    setTimeout(() => setCopiedCallback(''), 2500);
  };

  const copyWebhookUrl = (url, name) => {
    navigator.clipboard.writeText(url);
    setCopiedKey(name);
    toast.success(`Copied ${name} Webhook URL!`);
    setTimeout(() => setCopiedKey(''), 2500);
  };

  // Custom Manual / Offline Payment Methods State
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [editingManualMethod, setEditingManualMethod] = useState(null);
  const [manualForm, setManualForm] = useState({
    id: '',
    name: '',
    logoUrl: '',
    instructions: '',
    requirementType: 'both',
    isActive: true,
  });
  const [uploadingManualLogo, setUploadingManualLogo] = useState(false);

  const handleOpenAddManualMethod = () => {
    setEditingManualMethod(null);
    setManualForm({
      id: `manual_${Date.now().toString(36)}`,
      name: '',
      logoUrl: '',
      instructions: '',
      requirementType: 'both',
      isActive: true,
    });
    setIsManualModalOpen(true);
  };

  const handleOpenEditManualMethod = (m) => {
    setEditingManualMethod(m);
    setManualForm({ ...m });
    setIsManualModalOpen(true);
  };

  const handleSaveManualMethod = (e) => {
    e.preventDefault();
    if (!manualForm.name.trim()) {
      toast.error('Method name is required');
      return;
    }

    const currentMethods = settings.manualPaymentMethods || [];
    let updatedMethods = [];
    if (editingManualMethod) {
      updatedMethods = currentMethods.map((m) => (m.id === editingManualMethod.id ? { ...manualForm } : m));
      toast.success(`Updated ${manualForm.name}`);
    } else {
      updatedMethods = [...currentMethods, { ...manualForm }];
      toast.success(`Added ${manualForm.name}`);
    }

    setSettings({ ...settings, manualPaymentMethods: updatedMethods });
    setIsManualModalOpen(false);
  };

  const handleDeleteManualMethod = (id) => {
    if (!window.confirm('Are you sure you want to delete this manual payment method?')) return;
    const currentMethods = settings.manualPaymentMethods || [];
    const updatedMethods = currentMethods.filter((m) => m.id !== id);
    setSettings({ ...settings, manualPaymentMethods: updatedMethods });
    toast.success('Payment method removed');
  };

  const handleToggleManualMethod = (id) => {
    const currentMethods = settings.manualPaymentMethods || [];
    const updatedMethods = currentMethods.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
    setSettings({ ...settings, manualPaymentMethods: updatedMethods });
  };

  const handlePaymentLogoUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.uploadFile(fd);
      setSettings((prev) => ({ ...prev, [fieldName]: res.url }));
      toast.success('Payment logo uploaded successfully!');
    } catch (err) {
      toast.error('Logo upload failed: ' + err.message);
    }
  };

  const handleSendPush = async (e) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushMessage.trim()) {
      toast.error('Please enter notification title and message');
      return;
    }
    setSendingPush(true);
    try {
      const res = await api.sendBroadcastPush({
        title: pushTitle.trim(),
        message: pushMessage.trim(),
        url: pushUrl.trim(),
        imageUrl: pushImage.trim(),
      });
      if (res.success) {
        toast.success(res.message || 'Push notification sent to all devices!');
        setPushTitle('');
        setPushMessage('');
        setPushUrl('');
        setPushImage('');
      } else {
        toast.error(res.message || 'Failed to dispatch push notification.');
      }
    } catch (err) {
      toast.error(err.message || 'Error sending push notification.');
    } finally {
      setSendingPush(false);
    }
  };

  return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2 border-b border-cine-border pb-3">
              {[
                { id: 'general', label: 'General & Branding', icon: Globe },
                { id: 'optimization', label: 'Speed & Optimization', icon: Gauge },
                { id: 'seo', label: 'SEO & Metadata', icon: FileText },
                { id: 'smtp', label: 'Email & SMTP', icon: Mail },
                { id: 'payments', label: 'Payment Gateways', icon: CreditCard },
                { id: 'push', label: 'Push Notifications', icon: Bell },
                { id: 'auth', label: 'Auth & Social Logins', icon: Key },
                { id: 'ads', label: 'Monetization & Ads', icon: DollarSign },
                { id: 'player', label: 'Player & Security', icon: PlayCircle },
              ].map((tabItem) => {
                const Icon = tabItem.icon;
                const isSelected = settingsSubTab === tabItem.id;
                return (
                  <Link
                    key={tabItem.id}
                    to={`/admin/settings/${tabItem.id}`}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cine-red text-white shadow-md glow-sapphire'
                        : 'bg-white/5 text-cine-muted hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tabItem.label}</span>
                  </Link>
                );
              })}
            </div>

            <form onSubmit={handleSaveSettings} className="bg-cine-surface border border-cine-border rounded-3xl p-6 md:p-8 shadow-2xl max-w-4xl space-y-6 text-xs font-semibold">
              {/* 1. GENERAL & BRANDING */}
              {settingsSubTab === 'general' && (
                <div className="space-y-5">
                  <div className="border-b border-cine-border pb-3">
                    <h2 className="text-base font-bold text-white uppercase">General & Brand Configuration</h2>
                    <p className="text-cine-muted text-xs">Set website name, currency, contact email, and upload platform logos.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 mb-1">Platform Brand Name</label>
                      <input
                        type="text"
                        value={settings.siteName}
                        onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Site Public URL</label>
                      <input
                        type="url"
                        value={settings.siteUrl}
                        onChange={(e) => setSettings({ ...settings, siteUrl: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Brand Tagline / Description</label>
                    <textarea
                      rows={2}
                      value={settings.siteDescription}
                      onChange={(e) => setSettings({ ...settings, siteDescription: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                    />
                  </div>

                  {/* Logo Upload */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                      <label className="block text-slate-300 font-bold">Platform Logo</label>
                      <div className="flex items-center gap-4">
                        {settings.logoUrl ? (
                          <img src={settings.logoUrl} alt="Logo" className="w-16 h-16 object-contain bg-black/50 p-2 rounded-xl border border-white/10" />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center text-cine-muted">
                            <Image className="w-6 h-6" />
                          </div>
                        )}
                        <div className="flex-1">
                          <label className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer w-fit transition-all shadow">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingField === 'logoUrl' ? 'Uploading...' : 'Upload to /uploads'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, 'logoUrl', setSettings)}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Or enter logo URL"
                            value={settings.logoUrl}
                            onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                            className="mt-2 w-full bg-white/5 border border-cine-border rounded-lg p-1.5 text-xs text-white outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Favicon Upload */}
                    <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                      <label className="block text-slate-300 font-bold">Platform Favicon</label>
                      <div className="flex items-center gap-4">
                        {settings.faviconUrl ? (
                          <img src={settings.faviconUrl} alt="Favicon" className="w-12 h-12 object-contain bg-black/50 p-2 rounded-xl border border-white/10" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-cine-muted">
                            <Image className="w-5 h-5" />
                          </div>
                        )}
                        <div className="flex-1">
                          <label className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer w-fit transition-all border border-white/20">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingField === 'faviconUrl' ? 'Uploading...' : 'Upload Favicon'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, 'faviconUrl', setSettings)}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Or enter favicon URL"
                            value={settings.faviconUrl}
                            onChange={(e) => setSettings({ ...settings, faviconUrl: e.target.value })}
                            className="mt-2 w-full bg-white/5 border border-cine-border rounded-lg p-1.5 text-xs text-white outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Currency & Footer */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className="block text-slate-300 mb-1">Currency Code</label>
                      <input
                        type="text"
                        value={settings.currency}
                        onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Currency Symbol</label>
                      <input
                        type="text"
                        value={settings.currencySymbol}
                        onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Contact Email</label>
                      <input
                        type="email"
                        value={settings.contactEmail}
                        onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Footer Copyright Text</label>
                    <input
                      type="text"
                      value={settings.footerCopyright}
                      onChange={(e) => setSettings({ ...settings, footerCopyright: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                    />
                  </div>

                  {/* Movie & TV Series URL Slug Structure Setting */}
                  <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-2">
                    <label className="block text-slate-200 font-bold text-xs flex items-center gap-2">
                      <Globe className="w-4 h-4 text-cine-red" />
                      <span>Movie & TV Series URL Link Structure (Link Slug)</span>
                    </label>
                    <p className="text-cine-muted text-xs">
                      Choose how movie and series links are generated on the frontend (e.g. SEO-friendly title slugs or database ID numbers).
                    </p>
                    <select
                      value={settings.urlSlugMode || 'slug'}
                      onChange={(e) => setSettings({ ...settings, urlSlugMode: e.target.value })}
                      className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                    >
                      <option value="slug" className="bg-cine-card text-white">
                        Title Slug (SEO Friendly) — e.g. /movie/inception or /series/reacher [Recommended for Google Ranking]
                      </option>
                      <option value="id" className="bg-cine-card text-white">
                        Database ID Number — e.g. /movie/6aa06f134a31ebc194da6d57 or /series/6aa1c54a...
                      </option>
                    </select>
                  </div>

                  {/* Platform Feature Module: Short Dramas Toggle */}
                  <div className="bg-white/5 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                          settings.isShortDramasEnabled !== false ? 'bg-cyan-500/20 text-cyan-500' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Short Dramas Module</h3>
                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                              settings.isShortDramasEnabled !== false
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            }`}>
                              {settings.isShortDramasEnabled !== false ? 'Active (Enabled)' : 'Disabled (Hidden)'}
                            </span>
                          </div>
                          <p className="text-[11px] text-cine-muted mt-0.5">
                            Enable or disable the Short Dramas module across Website and Flutter Mobile apps. If disabled, all Short Dramas navigation links and shelves disappear.
                          </p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                        <input
                          type="checkbox"
                          checked={settings.isShortDramasEnabled !== false}
                          onChange={(e) => setSettings({ ...settings, isShortDramasEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-cine-dark border border-cine-border rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cine-red"></div>
                      </label>
                    </div>

                    <div className="bg-black/30 border border-white/5 rounded-xl p-3 text-[11px] flex items-center justify-between text-zinc-400">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${settings.isShortDramasEnabled !== false ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                        <span>
                          {settings.isShortDramasEnabled !== false
                            ? 'Short Dramas module is fully visible to visitors and Flutter apps.'
                            : 'Short Dramas module is completely hidden on Desktop, Mobile Web, and Flutter apps.'}
                        </span>
                      </div>
                      <Link
                        to="/admin/shortdramas"
                        className="text-cine-red hover:underline font-bold flex items-center gap-1 shrink-0 ml-2"
                      >
                        <span>Manage Shorts</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>

                  {/* Daily Ads Limit For Shorts */}
                  <div className="bg-white/5 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors bg-sky-500/20 text-sky-400">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Short Dramas Ads Reward Limit</h3>
                        <p className="text-[11px] text-cine-muted mt-0.5">
                          Maximum number of times a user can watch an ad per day to unlock premium episodes.
                        </p>
                      </div>
                    </div>
                    
                    <div>
                      <input
                        type="number"
                        min="0"
                        value={settings.maxShortAdsPerDay ?? 5}
                        onChange={(e) => setSettings({ ...settings, maxShortAdsPerDay: Number(e.target.value) })}
                        className="w-full bg-black/40 border border-cine-border rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-cine-red"
                      />
                    </div>
                  </div>

                  {/* Platform Feature Module: VIP Header Crown Badge Toggle */}
                  <div className="bg-white/5 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                          settings.isVipHeaderBadgeEnabled !== false ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          <Crown className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">VIP Plans Header Badge & Crown</h3>
                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                              settings.isVipHeaderBadgeEnabled !== false
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30'
                            }`}>
                              {settings.isVipHeaderBadgeEnabled !== false ? 'Visible (Shown)' : 'Hidden'}
                            </span>
                          </div>
                          <p className="text-[11px] text-cine-muted mt-0.5">
                            Show or hide the "VIP Plans" Crown button in the Website desktop navigation bar, mobile drawer, and Flutter app home header.
                          </p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                        <input
                          type="checkbox"
                          checked={settings.isVipHeaderBadgeEnabled !== false}
                          onChange={(e) => setSettings({ ...settings, isVipHeaderBadgeEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-cine-dark border border-cine-border rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                      </label>
                    </div>

                    <div className="bg-black/30 border border-white/5 rounded-xl p-3 text-[11px] flex items-center justify-between text-zinc-400">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${settings.isVipHeaderBadgeEnabled !== false ? 'bg-amber-400 animate-pulse' : 'bg-zinc-500'}`} />
                        <span>
                          {settings.isVipHeaderBadgeEnabled !== false
                            ? 'VIP Crown button is prominently featured in header bars on Website and Flutter apps.'
                            : 'VIP Crown button is hidden from top header navigation (accessible only through profile or direct links).'}
                        </span>
                      </div>
                      <Link
                        to="/admin/plans"
                        className="text-amber-400 hover:underline font-bold flex items-center gap-1 shrink-0 ml-2"
                      >
                        <span>Manage VIP Plans</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>

                  {/* Live Support & WhatsApp Widget Settings */}
                  <div className="bg-white/5 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                          <MessageCircle className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Live WhatsApp & Telegram Support Widget</h3>
                          <p className="text-[11px] text-cine-muted">Display a floating WhatsApp chat bubble for Moroccan / Global users to ask questions and order VIP passes.</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!settings.isWhatsappSupportEnabled}
                          onChange={(e) => setSettings({ ...settings, isWhatsappSupportEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-cine-dark border border-cine-border rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    {settings.isWhatsappSupportEnabled && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-cine-border/50 animate-fade-in">
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs">WhatsApp Number (with country code) *</label>
                          <input
                            type="text"
                            value={settings.whatsappSupportNumber || ''}
                            onChange={(e) => setSettings({ ...settings, whatsappSupportNumber: e.target.value })}
                            placeholder="e.g. +212 600 000 000 or 212612345678"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs">Telegram Support Username (Optional)</label>
                          <input
                            type="text"
                            value={settings.telegramSupportUsername || ''}
                            onChange={(e) => setSettings({ ...settings, telegramSupportUsername: e.target.value })}
                            placeholder="e.g. @DramoraSupport"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-slate-300 mb-1 text-xs">Pre-filled Chat Message</label>
                          <input
                            type="text"
                            value={settings.whatsappSupportMessage || ''}
                            onChange={(e) => setSettings({ ...settings, whatsappSupportMessage: e.target.value })}
                            placeholder="e.g. Hello Dramora Support, I need assistance with VIP subscription."
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SITE SPEED & PERFORMANCE OPTIMIZATION */}
              {settingsSubTab === 'optimization' && (
                <div className="space-y-6">
                  <div className="border-b border-cine-border pb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white uppercase flex items-center gap-2">
                        <Gauge className="w-4 h-4 text-amber-400" /> High-Speed Site Performance & Optimization
                      </h2>
                      <p className="text-cine-muted text-xs">Full control over server-side Gzip compression, browser static caching, modern WebP image conversion, and in-memory query cache.</p>
                    </div>
                    <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full font-bold">
                      Turbo Mode Active
                    </span>
                  </div>

                  {/* Cache Purge Action Card */}
                  <div className="p-5 bg-gradient-to-r from-amber-500/10 to-red-500/10 border border-amber-500/30 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-amber-400" /> In-Memory API Cache Purge
                      </h3>
                      <p className="text-cine-muted text-xs mt-1">
                        Instantly flush cached API responses across all movies, series, short dramas, and settings.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={purgingCache}
                      onClick={async () => {
                        setPurgingCache(true);
                        try {
                          const res = await api.purgeCache();
                          toast.success(res.message || 'API cache cleared successfully!');
                        } catch (err) {
                          toast.error('Failed to purge cache: ' + err.message);
                        } finally {
                          setPurgingCache(false);
                        }
                      }}
                      className="bg-amber-500 hover:bg-amber-400 text-black font-black text-xs px-5 py-2.5 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${purgingCache ? 'animate-spin' : ''}`} />
                      {purgingCache ? 'Purging...' : 'Purge All Cache'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Gzip HTTP Compression */}
                    <div className="p-4 bg-white/5 border border-cine-border rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">Gzip & Brotli HTTP Compression</span>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-mono">Active (60-80% smaller)</span>
                      </div>
                      <p className="text-cine-muted text-[11px]">
                        Compresses JSON API responses, HTML, and assets before transmission to save user bandwidth.
                      </p>
                      <label className="flex items-center gap-2 text-slate-300 text-xs cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={settings.enableGzip ?? true}
                          onChange={(e) => setSettings({ ...settings, enableGzip: e.target.checked })}
                          className="accent-cine-red w-4 h-4 rounded"
                        />
                        <span>Enable HTTP Compression</span>
                      </label>
                    </div>

                    {/* Auto WebP Image Conversion */}
                    <div className="p-4 bg-white/5 border border-cine-border rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">Auto WebP Image Conversion (Sharp)</span>
                        <span className="text-[10px] text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded font-mono">WebP 85% Quality</span>
                      </div>
                      <p className="text-cine-muted text-[11px]">
                        Automatically transforms uploaded and imported JPG/PNG images into modern lightweight WebP format.
                      </p>
                      <label className="flex items-center gap-2 text-slate-300 text-xs cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={settings.enableWebpConvert ?? true}
                          onChange={(e) => setSettings({ ...settings, enableWebpConvert: e.target.checked })}
                          className="accent-cine-red w-4 h-4 rounded"
                        />
                        <span>Enable Automatic WebP Conversion</span>
                      </label>
                    </div>

                    {/* In-Memory Query Caching */}
                    <div className="p-4 bg-white/5 border border-cine-border rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">In-Memory RAM Query Cache</span>
                        <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded font-mono">&lt;1ms Responses</span>
                      </div>
                      <p className="text-cine-muted text-[11px]">
                        Serves popular catalog endpoints directly from RAM, skipping database round-trips for repeat visitors.
                      </p>
                      <label className="flex items-center gap-2 text-slate-300 text-xs cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={settings.enableApiQueryCache ?? true}
                          onChange={(e) => setSettings({ ...settings, enableApiQueryCache: e.target.checked })}
                          className="accent-cine-red w-4 h-4 rounded"
                        />
                        <span>Enable RAM Query Cache</span>
                      </label>
                    </div>

                    {/* Static Asset Cache Duration */}
                    <div className="p-4 bg-white/5 border border-cine-border rounded-2xl space-y-2">
                      <label className="block text-slate-300 font-bold text-xs">Browser Static Cache Duration</label>
                      <select
                        value={settings.staticCacheDays || 30}
                        onChange={(e) => setSettings({ ...settings, staticCacheDays: Number(e.target.value) })}
                        className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                      >
                        <option value={7} className="bg-cine-card text-white">7 Days (Good for frequent updates)</option>
                        <option value={30} className="bg-cine-card text-white">30 Days (Recommended for production)</option>
                        <option value={365} className="bg-cine-card text-white">1 Year (Maximum speed with versioned assets)</option>
                      </select>
                      <span className="text-[10px] text-cine-muted block">Sets Cache-Control max-age header for /uploads and /assets.</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. SEO & METADATA */}
              {settingsSubTab === 'seo' && (
                <div className="space-y-5">
                  <div className="border-b border-cine-border pb-3">
                    <h2 className="text-base font-bold text-white uppercase">Search Engine Optimization (SEO)</h2>
                    <p className="text-cine-muted text-xs">Configure meta title, descriptions, open-graph share previews, and Google Analytics.</p>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Global Meta Title (Browser & Google Search)</label>
                    <input
                      type="text"
                      value={settings.metaTitle}
                      onChange={(e) => setSettings({ ...settings, metaTitle: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Meta Description</label>
                    <textarea
                      rows={3}
                      value={settings.metaDescription}
                      onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Meta Keywords (Comma separated)</label>
                    <input
                      type="text"
                      value={settings.metaKeywords}
                      onChange={(e) => setSettings({ ...settings, metaKeywords: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Google Analytics Measurement ID</label>
                    <input
                      type="text"
                      placeholder="e.g. G-XXXXXXX"
                      value={settings.googleAnalyticsId}
                      onChange={(e) => setSettings({ ...settings, googleAnalyticsId: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white font-mono outline-none focus:border-cine-red"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-300">Custom robots.txt Content</label>
                      <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="text-xs text-cine-red hover:underline flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> View robots.txt
                      </a>
                    </div>
                    <p className="text-[11px] text-cine-muted mb-2">Leave empty to use the default automatically generated robots.txt file.</p>
                    <textarea
                      rows={4}
                      placeholder="User-agent: *&#10;Allow: /"
                      value={settings.robotsTxtContent || ''}
                      onChange={(e) => setSettings({ ...settings, robotsTxtContent: e.target.value })}
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                    />
                  </div>

                  <div className="bg-white/5 border border-cine-border p-4 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white">Dynamic XML Sitemap</h3>
                        <p className="text-xs text-cine-muted mt-1">Dramora automatically generates and updates your sitemap for Google Search Console.</p>
                      </div>
                      <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2">
                        <ExternalLink className="w-4 h-4" /> Open Sitemap
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. EMAIL & SMTP */}
              {settingsSubTab === 'smtp' && (
                <div className="space-y-6">
                  <div className="border-b border-cine-border pb-3 flex justify-between items-center">
                    <div>
                      <h2 className="text-base font-bold text-white uppercase flex items-center gap-2">
                        <Mail className="w-4 h-4 text-blue-400" />
                        Email Dispatcher Configuration
                      </h2>
                      <p className="text-cine-muted text-xs">
                        Required for user password reset emails, VIP subscription receipts, and system alerts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenTestEmailModal}
                      className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer border border-white/10 hover:border-white/20"
                    >
                      <Send className="w-3.5 h-3.5 text-blue-400" /> Send Test Email
                    </button>
                  </div>

                  {/* Mail Driver Selection */}
                  <div className="bg-black/30 border border-cine-border rounded-2xl p-4 space-y-3">
                    <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider">
                      Mail Delivery Driver / Method
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setSettings({ ...settings, emailDriver: 'smtp' })}
                        className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left ${
                          (settings.emailDriver || 'smtp') === 'smtp'
                            ? 'bg-cine-red/10 border-cine-red text-white shadow-lg shadow-cine-red/10'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-xs ${
                            (settings.emailDriver || 'smtp') === 'smtp'
                              ? 'bg-cine-red text-white'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          SMTP
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">SMTP Server</p>
                          <p className="text-[11px] text-cine-muted">Mailgun, Gmail, SendGrid, Amazon SES, or custom SMTP.</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSettings({ ...settings, emailDriver: 'sendmail' })}
                        className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left ${
                          settings.emailDriver === 'sendmail'
                            ? 'bg-cine-red/10 border-cine-red text-white shadow-lg shadow-cine-red/10'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-xs ${
                            settings.emailDriver === 'sendmail'
                              ? 'bg-cine-red text-white'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          MAIL
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">Sendmail (System / PHP Mail)</p>
                          <p className="text-[11px] text-cine-muted">Direct server mail without external SMTP credentials.</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* If Sendmail is selected: Show only Sender "From" Name & Email */}
                  {settings.emailDriver === 'sendmail' ? (
                    <div className="space-y-4 animate-in fade-in duration-200">
                      <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-blue-400 flex-shrink-0" />
                        <span>
                          <strong>Sendmail Driver Active:</strong> Emails will be dispatched using the server's local sendmail binary. Only the sender name and sender email are required.
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">Sender "From" Name *</label>
                          <input
                            type="text"
                            value={settings.smtpFromName}
                            onChange={(e) => setSettings({ ...settings, smtpFromName: e.target.value })}
                            placeholder="e.g. Dramora VIP Streaming"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">Sender "From" Email *</label>
                          <input
                            type="email"
                            value={settings.smtpFromEmail}
                            onChange={(e) => setSettings({ ...settings, smtpFromEmail: e.target.value })}
                            placeholder="e.g. no-reply@dramora.stream"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 animate-in fade-in duration-200">
                      {/* SMTP Configuration */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">SMTP Host *</label>
                          <input
                            type="text"
                            value={settings.smtpHost}
                            onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
                            placeholder="e.g. smtp.mailgun.org or smtp.gmail.com"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white font-mono outline-none focus:border-cine-red"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">SMTP Port *</label>
                          <input
                            type="number"
                            value={settings.smtpPort}
                            onChange={(e) => setSettings({ ...settings, smtpPort: Number(e.target.value) })}
                            placeholder="587 or 465"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white font-mono outline-none focus:border-cine-red"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">SMTP Username</label>
                          <input
                            type="text"
                            value={settings.smtpUser}
                            onChange={(e) => setSettings({ ...settings, smtpUser: e.target.value })}
                            placeholder="user@domain.com"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">SMTP Password</label>
                          <input
                            type="password"
                            value={settings.smtpPass}
                            onChange={(e) => setSettings({ ...settings, smtpPass: e.target.value })}
                            placeholder="••••••••"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">Sender "From" Name *</label>
                          <input
                            type="text"
                            value={settings.smtpFromName}
                            onChange={(e) => setSettings({ ...settings, smtpFromName: e.target.value })}
                            placeholder="e.g. Dramora VIP Streaming"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 mb-1 text-xs font-bold">Sender "From" Email *</label>
                          <input
                            type="email"
                            value={settings.smtpFromEmail}
                            onChange={(e) => setSettings({ ...settings, smtpFromEmail: e.target.value })}
                            placeholder="e.g. no-reply@dramora.stream"
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Test Email Dispatcher Modal */}
                  {isTestEmailOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                      <div className="bg-cine-card border border-cine-border rounded-3xl p-6 max-w-md w-full shadow-2xl relative overflow-hidden">
                        <div className="flex items-center justify-between pb-4 border-b border-cine-border/50">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                              <Mail className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-white">Send Test Email</h3>
                              <p className="text-[11px] text-cine-muted">Verify your SMTP / Sendmail dispatcher</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsTestEmailOpen(false)}
                            className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                          >
                            ✕
                          </button>
                        </div>

                        <form onSubmit={handleSendTestEmail} className="mt-5 space-y-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1.5">
                              Recipient Email Address *
                            </label>
                            <input
                              type="email"
                              required
                              value={testEmailRecipient}
                              onChange={(e) => setTestEmailRecipient(e.target.value)}
                              placeholder="e.g. your-email@gmail.com"
                              className="w-full bg-black/40 border border-cine-border focus:border-blue-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none transition-colors font-mono"
                            />
                            <p className="text-[11px] text-cine-muted mt-1.5 flex items-center gap-1">
                              <span>💡</span> Defaulted to Sender "From" Email. You can enter any email to test reception.
                            </p>
                          </div>

                          <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-[11px] space-y-1 text-slate-300">
                            <div className="flex justify-between">
                              <span className="text-cine-muted">Delivery Driver:</span>
                              <span className="font-semibold text-white uppercase">{settings?.emailDriver || 'SMTP'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-cine-muted">Sender From:</span>
                              <span className="font-mono text-zinc-300 truncate max-w-[200px]">{settings?.smtpFromEmail || 'Not set'}</span>
                            </div>
                          </div>

                          <div className="flex gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => setIsTestEmailOpen(false)}
                              className="flex-1 bg-white/10 hover:bg-white/20 text-white text-xs font-bold py-3 rounded-xl transition-all"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={isSendingTestEmail}
                              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              {isSendingTestEmail ? (
                                <>
                                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  Sending...
                                </>
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" /> Send Test
                                </>
                              )}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 4. PAYMENT GATEWAYS & SUBSCRIPTIONS */}
              {settingsSubTab === 'payments' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="border-b border-cine-border pb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-black text-white uppercase flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-indigo-400" /> Payment Gateways & Callback Webhooks
                      </h2>
                      <p className="text-cine-muted text-xs">
                        Configure online gateways, copy webhook callbacks, upload custom logos, and manage in-app mobile payments.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 bg-white/5 border border-cine-border px-4 py-2 rounded-2xl">
                      <input
                        type="checkbox"
                        id="testModeToggle"
                        checked={settings.isPaymentTestMode}
                        onChange={(e) => setSettings({ ...settings, isPaymentTestMode: e.target.checked })}
                        className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                      />
                      <label htmlFor="testModeToggle" className="text-xs font-bold text-white cursor-pointer select-none">
                        Sandbox / Simulation Mode
                      </label>
                    </div>
                  </div>

                  {/* 8 Online & Mobile Gateway Cards Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    
                    {/* 1. Stripe */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.stripeLogoUrl ? (
                              <img src={settings.stripeLogoUrl} alt="Stripe" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-indigo-400 font-black text-sm tracking-tighter">stripe</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">Stripe Checkout</h3>
                              <span className="bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                Global Cards
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">Visa, Mastercard, Amex, SEPA</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.isStripeEnabled !== false}
                            onChange={(e) => setSettings({ ...settings, isStripeEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                        </label>
                      </div>

                      {/* Webhook Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Webhook Callback URL</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/stripe`, 'Stripe')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'Stripe' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'Stripe' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/stripe`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-indigo-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'stripeLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Stripe Publishable Key</label>
                          <input
                            type="text"
                            placeholder="pk_test_..."
                            value={settings.stripePublicKey || ''}
                            onChange={(e) => setSettings({ ...settings, stripePublicKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Stripe Secret Key</label>
                          <input
                            type="password"
                            placeholder="sk_test_..."
                            value={settings.stripeSecretKey || ''}
                            onChange={(e) => setSettings({ ...settings, stripeSecretKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Stripe Webhook Signing Secret</label>
                          <input
                            type="password"
                            placeholder="whsec_..."
                            value={settings.stripeWebhookSecret || ''}
                            onChange={(e) => setSettings({ ...settings, stripeWebhookSecret: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. PayPal */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.paypalLogoUrl ? (
                              <img src={settings.paypalLogoUrl} alt="PayPal" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-blue-400 font-black text-sm tracking-tighter">PayPal</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">PayPal Express</h3>
                              <span className="bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                Global Wallet
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">One-Click Checkout & Subscriptions</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isPaypalEnabled}
                            onChange={(e) => setSettings({ ...settings, isPaypalEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      {/* Webhook Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Webhook Callback URL</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/paypal`, 'PayPal')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'PayPal' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'PayPal' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/paypal`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-blue-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'paypalLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <label className="block text-slate-300 text-[11px] font-bold mb-1">PayPal Client ID</label>
                            <input
                              type="text"
                              placeholder="Client ID from PayPal Developer Portal"
                              value={settings.paypalClientId || ''}
                              onChange={(e) => setSettings({ ...settings, paypalClientId: e.target.value })}
                              className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 text-[11px] font-bold mb-1">Environment</label>
                            <select
                              value={settings.paypalMode || 'sandbox'}
                              onChange={(e) => setSettings({ ...settings, paypalMode: e.target.value })}
                              className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-blue-500"
                            >
                              <option value="sandbox">Sandbox</option>
                              <option value="live">Live (Prod)</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">PayPal Secret Key</label>
                          <input
                            type="password"
                            placeholder="PayPal Secret Key"
                            value={settings.paypalSecretKey || ''}
                            onChange={(e) => setSettings({ ...settings, paypalSecretKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. Razorpay */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-blue-600/10 border border-blue-600/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.razorpayLogoUrl ? (
                              <img src={settings.razorpayLogoUrl} alt="Razorpay" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-sky-400 font-black text-xs">Razorpay</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">Razorpay</h3>
                              <span className="bg-sky-500/20 text-sky-400 border border-sky-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                India & APAC
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">UPI, Cards, NetBanking, Wallets</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isRazorpayEnabled}
                            onChange={(e) => setSettings({ ...settings, isRazorpayEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-600"></div>
                        </label>
                      </div>

                      {/* Webhook Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Webhook Callback URL</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/razorpay`, 'Razorpay')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'Razorpay' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'Razorpay' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/razorpay`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-sky-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'razorpayLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Razorpay Key ID</label>
                          <input
                            type="text"
                            placeholder="rzp_test_..."
                            value={settings.razorpayKeyId || ''}
                            onChange={(e) => setSettings({ ...settings, razorpayKeyId: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-sky-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Razorpay Key Secret</label>
                          <input
                            type="password"
                            placeholder="Razorpay Secret"
                            value={settings.razorpayKeySecret || ''}
                            onChange={(e) => setSettings({ ...settings, razorpayKeySecret: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-sky-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 4. Cashfree */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.cashfreeLogoUrl ? (
                              <img src={settings.cashfreeLogoUrl} alt="Cashfree" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-sky-400 font-black text-xs">Cashfree</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">Cashfree Payments</h3>
                              <span className="bg-sky-500/20 text-sky-400 border border-sky-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                Seamless Flow
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">UPI, Cards, PayLater, Auto-Debit</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isCashfreeEnabled}
                            onChange={(e) => setSettings({ ...settings, isCashfreeEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-500"></div>
                        </label>
                      </div>

                      {/* Webhook Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Webhook Callback URL</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/cashfree`, 'Cashfree')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'Cashfree' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'Cashfree' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/cashfree`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-sky-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'cashfreeLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <label className="block text-slate-300 text-[11px] font-bold mb-1">Cashfree App ID</label>
                            <input
                              type="text"
                              placeholder="App ID"
                              value={settings.cashfreeAppId || ''}
                              onChange={(e) => setSettings({ ...settings, cashfreeAppId: e.target.value })}
                              className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-sky-500"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 text-[11px] font-bold mb-1">Mode</label>
                            <select
                              value={settings.cashfreeMode || 'sandbox'}
                              onChange={(e) => setSettings({ ...settings, cashfreeMode: e.target.value })}
                              className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-sky-500"
                            >
                              <option value="sandbox">Sandbox</option>
                              <option value="production">Production</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Cashfree Secret Key</label>
                          <input
                            type="password"
                            placeholder="Cashfree Secret Key"
                            value={settings.cashfreeSecretKey || ''}
                            onChange={(e) => setSettings({ ...settings, cashfreeSecretKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-sky-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 5. PayU */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.payuLogoUrl ? (
                              <img src={settings.payuLogoUrl} alt="PayU" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-emerald-400 font-black text-sm">PayU</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">PayU Gateway</h3>
                              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                High Conversion
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">Instant Checkout & Direct Debits</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isPayuEnabled}
                            onChange={(e) => setSettings({ ...settings, isPayuEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>

                      {/* Webhook Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Callback Response URL</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/payu`, 'PayU')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'PayU' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'PayU' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/payu`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-emerald-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'payuLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">PayU Merchant Key</label>
                          <input
                            type="text"
                            placeholder="Merchant Key"
                            value={settings.payuMerchantKey || ''}
                            onChange={(e) => setSettings({ ...settings, payuMerchantKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">PayU Merchant Salt</label>
                          <input
                            type="password"
                            placeholder="Merchant Salt"
                            value={settings.payuMerchantSalt || ''}
                            onChange={(e) => setSettings({ ...settings, payuMerchantSalt: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 6. Flutterwave */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.flutterwaveLogoUrl ? (
                              <img src={settings.flutterwaveLogoUrl} alt="Flutterwave" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-orange-400 font-black text-xs">Flutterwave</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">Flutterwave</h3>
                              <span className="bg-orange-500/20 text-orange-400 border border-orange-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                Africa & Beyond
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">M-Pesa, Mobile Money, Cards</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isFlutterwaveEnabled}
                            onChange={(e) => setSettings({ ...settings, isFlutterwaveEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600"></div>
                        </label>
                      </div>

                      {/* Webhook Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">Webhook Callback URL</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/flutterwave`, 'Flutterwave')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'Flutterwave' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'Flutterwave' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/flutterwave`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-orange-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'flutterwaveLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Public Key</label>
                          <input
                            type="text"
                            placeholder="FLWPUBK_TEST-..."
                            value={settings.flutterwavePublicKey || ''}
                            onChange={(e) => setSettings({ ...settings, flutterwavePublicKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-orange-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Secret Key</label>
                          <input
                            type="password"
                            placeholder="FLWSECK_TEST-..."
                            value={settings.flutterwaveSecretKey || ''}
                            onChange={(e) => setSettings({ ...settings, flutterwaveSecretKey: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-orange-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 7. Google Pay (In-App) - Android Only */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center p-1 overflow-hidden">
                            {settings.googlePayLogoUrl ? (
                              <img src={settings.googlePayLogoUrl} alt="Google Pay" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-emerald-400 font-black text-xs flex items-center gap-0.5">
                                <Smartphone className="w-3.5 h-3.5" /> GPay
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">Google Pay (In-App)</h3>
                              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                Android Only 📱
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">Native 1-Tap payment on Android devices</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isGooglePayEnabled}
                            onChange={(e) => setSettings({ ...settings, isGooglePayEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>

                      {/* Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Mobile In-App Callback Endpoint</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/googlepay`, 'Google Pay')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'Google Pay' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'Google Pay' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/googlepay`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-emerald-400" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'googlePayLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Google Pay Merchant ID</label>
                          <input
                            type="text"
                            placeholder="BCR2DN6TZ..."
                            value={settings.googlePayMerchantId || ''}
                            onChange={(e) => setSettings({ ...settings, googlePayMerchantId: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-slate-300 text-[11px] font-bold mb-1">Merchant Business Name</label>
                            <input
                              type="text"
                              placeholder="Dramora Stream"
                              value={settings.googlePayMerchantName || 'Dramora Stream'}
                              onChange={(e) => setSettings({ ...settings, googlePayMerchantName: e.target.value })}
                              className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-emerald-500"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 text-[11px] font-bold mb-1">Environment</label>
                            <select
                              value={settings.googlePayEnvironment || 'TEST'}
                              onChange={(e) => setSettings({ ...settings, googlePayEnvironment: e.target.value })}
                              className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-emerald-500"
                            >
                              <option value="TEST">TEST (Sandbox)</option>
                              <option value="PRODUCTION">PRODUCTION</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 8. Apple Pay (In-App) - iOS Only */}
                    <div className="bg-cine-surface border border-cine-border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center p-1 overflow-hidden">
                            {settings.applePayLogoUrl ? (
                              <img src={settings.applePayLogoUrl} alt="Apple Pay" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-white font-black text-xs flex items-center gap-0.5">
                                🍏 Pay
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-white">Apple Pay (In-App)</h3>
                              <span className="bg-white/20 text-white border border-white/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                                iOS Only 🍏
                              </span>
                            </div>
                            <span className="text-[10px] text-cine-muted">Face ID / Touch ID payments on iOS</span>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!settings.isApplePayEnabled}
                            onChange={(e) => setSettings({ ...settings, isApplePayEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-white/40"></div>
                        </label>
                      </div>

                      {/* Callback Link */}
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Apple Pay Callback Endpoint</span>
                          <button
                            type="button"
                            onClick={() => copyWebhookUrl(`${settings.siteUrl || window.location.origin}/api/v1/webhooks/applepay`, 'Apple Pay')}
                            className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-lg transition-colors"
                          >
                            {copiedKey === 'Apple Pay' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === 'Apple Pay' ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-slate-300 truncate">
                          {`${settings.siteUrl || window.location.origin}/api/v1/webhooks/applepay`}
                        </p>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-cine-muted text-[11px]">Gateway Logo:</span>
                        <label className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                          <Upload className="w-3 h-3 text-white" /> Upload Custom Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePaymentLogoUpload(e, 'applePayLogoUrl')}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Credentials */}
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Apple Merchant Identifier</label>
                          <input
                            type="text"
                            placeholder="merchant.com.dramora.app"
                            value={settings.applePayMerchantId || ''}
                            onChange={(e) => setSettings({ ...settings, applePayMerchantId: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 text-[11px] font-bold mb-1">Verified Merchant Domain</label>
                          <input
                            type="text"
                            placeholder="dramora.stream"
                            value={settings.applePayMerchantDomain || ''}
                            onChange={(e) => setSettings({ ...settings, applePayMerchantDomain: e.target.value })}
                            className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-white"
                          />
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* 9. Dynamic Manual & Offline Payments Manager */}
                  <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 space-y-5 shadow-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-cine-border">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center p-1">
                          <Landmark className="w-5 h-5 text-amber-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-white">Manual & Offline Payment Methods</h3>
                            <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded">
                              Dynamic & Customizable
                            </span>
                          </div>
                          <span className="text-[10px] text-cine-muted">
                            Add customized bank accounts (CIH, Barid Bank, Attijariwafa, Cash Plus, Crypto USDT, etc.) with custom instructions and proof requirements.
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleOpenAddManualMethod}
                          className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs px-3.5 py-1.5 rounded-xl shadow transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Payment Method
                        </button>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.isOfflinePaymentEnabled !== false}
                            onChange={(e) => setSettings({ ...settings, isOfflinePaymentEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                        </label>
                      </div>
                    </div>

                    {/* Methods Grid */}
                    {(!settings.manualPaymentMethods || settings.manualPaymentMethods.length === 0) ? (
                      <div className="border border-dashed border-cine-border/80 rounded-2xl p-6 text-center space-y-2">
                        <p className="text-xs text-cine-muted">No custom manual payment methods configured yet.</p>
                        <button
                          type="button"
                          onClick={handleOpenAddManualMethod}
                          className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add First Payment Method (e.g. CIH Bank, Barid Bank)
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {settings.manualPaymentMethods.map((m) => (
                          <div
                            key={m.id}
                            className={`p-4 rounded-2xl border transition-all ${
                              m.isActive
                                ? 'bg-black/40 border-cine-border hover:border-amber-400/40'
                                : 'bg-black/20 border-white/5 opacity-60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                {m.logoUrl ? (
                                  <img src={m.logoUrl} alt={m.name} className="w-9 h-9 rounded-xl object-contain bg-white/5 p-1 border border-white/10" />
                                ) : (
                                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                                    <Landmark className="w-4 h-4 text-amber-400" />
                                  </div>
                                )}
                                <div>
                                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                                    {m.name}
                                    {!m.isActive && <span className="text-[9px] text-red-400 font-normal">(Disabled)</span>}
                                  </h4>
                                  <span className="text-[10px] text-cine-muted block">
                                    Required: {m.requirementType === 'both' ? 'Receipt File & Ref Note' : m.requirementType === 'screenshot' ? 'Receipt File (Image/PDF)' : 'Text Reference Only'}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleManualMethod(m.id)}
                                  className={`px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer ${
                                    m.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-slate-400'
                                  }`}
                                  title="Toggle Active"
                                >
                                  {m.isActive ? 'Enabled' : 'Disabled'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditManualMethod(m)}
                                  className="p-1.5 text-blue-400 hover:text-white rounded-lg hover:bg-blue-500/20 transition-colors cursor-pointer"
                                  title="Edit"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteManualMethod(m.id)}
                                  className="p-1.5 text-red-400 hover:text-white rounded-lg hover:bg-red-500/20 transition-colors cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <div className="mt-2.5 pt-2.5 border-t border-white/5">
                              <pre className="text-[10px] text-amber-300 font-mono whitespace-pre-wrap line-clamp-3 bg-black/30 p-2 rounded-lg">
                                {m.instructions || 'No instructions provided.'}
                              </pre>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* PUSH NOTIFICATIONS */}
              {settingsSubTab === 'push' && (
                <div className="space-y-6">
                  <div className="border-b border-cine-border pb-3">
                    <h2 className="text-base font-bold text-white uppercase flex items-center gap-2">
                      <Bell className="w-5 h-5 text-cine-red" />
                      OneSignal Push Notifications Configuration
                    </h2>
                    <p className="text-cine-muted text-xs">
                      Send instant push notifications to mobile and web viewers when new releases drop.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 mb-1">OneSignal App ID</label>
                      <input
                        type="text"
                        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                        value={settings.oneSignalAppId || ''}
                        onChange={(e) => setSettings({ ...settings, oneSignalAppId: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">OneSignal REST API Key</label>
                      <input
                        type="password"
                        placeholder="os_v2_app_xxxxxxxx..."
                        value={settings.oneSignalRestApiKey || ''}
                        onChange={(e) => setSettings({ ...settings, oneSignalRestApiKey: e.target.value })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                      />
                    </div>
                  </div>

                  {/* Broadcast Push Sender */}
                  <div className="bg-black/40 border border-cine-border rounded-2xl p-5 space-y-4">
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                        <Send className="w-4 h-4 text-cine-red" />
                        Send Broadcast Push Notification Now
                      </h3>
                      <p className="text-xs text-cine-muted mt-0.5">
                        Broadcasts an immediate alert to all registered Android, iOS, and Web subscribers.
                      </p>
                    </div>

                    {/* Auto-fill Search */}
                    <div className="relative">
                      <label className="block text-slate-300 mb-1 text-xs font-bold">Auto-Fill from Database (Movies, Series, TV)</label>
                      <input
                        type="text"
                        value={mediaSearchQuery}
                        onChange={(e) => {
                          setMediaSearchQuery(e.target.value);
                          setShowMediaDropdown(true);
                        }}
                        onFocus={() => setShowMediaDropdown(true)}
                        placeholder="Search your database to auto-fill..."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                      />
                      {showMediaDropdown && (mediaSearchQuery.trim().length > 0) && (
                        <div className="absolute z-10 w-full mt-1 bg-cine-dark border border-cine-border rounded-xl shadow-2xl max-h-64 overflow-y-auto">
                          {isSearchingMedia ? (
                            <div className="p-3 text-xs text-slate-400 text-center flex items-center justify-center gap-2">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Searching...
                            </div>
                          ) : mediaSearchResults.length > 0 ? (
                            <ul className="py-1">
                              {mediaSearchResults.map((item, idx) => {
                                const rawImg = item.posterUrl || item.backdropUrl || item.logoUrl || item.poster || item.logo || item.posterPath || item.backdropPath || '';
                                const displayImg = rawImg;

                                return (
                                  <li
                                    key={idx}
                                    onClick={() => handleSelectPushMedia(item)}
                                    className="px-3 py-2 hover:bg-white/5 cursor-pointer flex items-center gap-3 transition-colors"
                                  >
                                    <div className="w-8 h-10 rounded bg-black/50 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                      {displayImg ? (
                                        <img 
                                          src={displayImg} 
                                          alt={item.title || item.name || 'Media'} 
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                          }}
                                        />
                                      ) : (
                                        <Film className="w-4 h-4 text-slate-500" />
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-bold text-white truncate">{item.title || item.name}</p>
                                      <p className="text-[10px] text-cine-muted capitalize">{item.mediaType}</p>
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <div className="p-3 text-xs text-slate-400 text-center">
                              No results found.
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-slate-300 mb-1">Notification Title *</label>
                        <input
                          type="text"
                          value={pushTitle}
                          onChange={(e) => setPushTitle(e.target.value)}
                          placeholder="e.g. 🎬 New Blockbuster Movie Out Now!"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 mb-1">Notification Message *</label>
                        <textarea
                          rows={2}
                          value={pushMessage}
                          onChange={(e) => setPushMessage(e.target.value)}
                          placeholder="Stream Reacher Season 2 in 4K UHD now on Dramora..."
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-300 mb-1">Action URL (Optional)</label>
                          <input
                            type="text"
                            value={pushUrl}
                            onChange={(e) => setPushUrl(e.target.value)}
                            placeholder="https://dramora.stream/movie/..."
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 mb-1">Big Banner Image URL (Optional)</label>
                          <input
                            type="text"
                            value={pushImage}
                            onChange={(e) => setPushImage(e.target.value)}
                            placeholder="https://... or /uploads/..."
                            className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                          />
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleSendPush}
                          disabled={sendingPush || !pushTitle.trim() || !pushMessage.trim()}
                          className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer disabled:opacity-50"
                        >
                          {sendingPush ? (
                            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          Send Push Notification to All Users
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* AUTH & SOCIAL LOGINS */}
              {settingsSubTab === 'auth' && (
                <div className="space-y-6">
                  <div className="border-b border-cine-border pb-3">
                    <h2 className="text-base font-bold text-white uppercase">Authentication, Access Control & Social Logins</h2>
                    <p className="text-cine-muted text-xs">Configure force login rules for Web & Flutter, and manage OAuth keys for Google, Facebook, Twitter, and Phone OTP.</p>
                  </div>

                  {/* 1. Access Control & Force Login */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                      <Lock className="w-4 h-4 text-cine-red" />
                      <h3 className="text-sm font-bold text-white">Platform Access Control & Force Login</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between bg-white/5 border border-cine-border p-4 rounded-xl">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-white block">Force Login on Website</span>
                          <p className="text-[11px] text-cine-muted">Require visitors to sign in to access website & streaming</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.isForceLoginWeb === true}
                          onChange={(e) => setSettings({ ...settings, isForceLoginWeb: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between bg-white/5 border border-cine-border p-4 rounded-xl">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-white block">Force Login on Flutter App</span>
                          <p className="text-[11px] text-cine-muted">Require users to sign in upon opening the mobile application</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.isForceLoginMobile === true}
                          onChange={(e) => setSettings({ ...settings, isForceLoginMobile: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between bg-black/40 border border-cine-border p-3 rounded-xl">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-white block">Show VIP Upgrade Banner & Badge on App Home</span>
                          <p className="text-[11px] text-cine-muted">Display VIP promo card and top golden VIP badge on Flutter mobile home screen</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.isVipUpgradeBannerEnabled !== false}
                          onChange={(e) => setSettings({ ...settings, isVipUpgradeBannerEnabled: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Custom Force Login Alert Message</label>
                      <input
                        type="text"
                        value={settings.forceLoginMessage || ''}
                        onChange={(e) => setSettings({ ...settings, forceLoginMessage: e.target.value })}
                        placeholder="Please log in to your account to stream unlimited movies & TV shows."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                      />
                    </div>
                  </div>

                  {/* 2. Google OAuth */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold text-white text-xs">
                          G
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">Google OAuth Sign-In</h3>
                          <p className="text-[11px] text-cine-muted">Allow users to log in with 1-click using their Google account</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="googleAuthToggle"
                          checked={settings.isGoogleLoginEnabled}
                          onChange={(e) => setSettings({ ...settings, isGoogleLoginEnabled: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                        <label htmlFor="googleAuthToggle" className="text-xs font-bold text-white cursor-pointer">
                          Enable Google
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">Google Client ID</label>
                        <input
                          type="text"
                          value={settings.googleClientId || ''}
                          onChange={(e) => setSettings({ ...settings, googleClientId: e.target.value })}
                          placeholder="e.g. 123456789-xyz.apps.googleusercontent.com"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Google Client Secret</label>
                        <input
                          type="password"
                          value={settings.googleClientSecret || ''}
                          onChange={(e) => setSettings({ ...settings, googleClientSecret: e.target.value })}
                          placeholder="GOCSPX-••••••••••••"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    {/* Callback URL Box */}
                    <div className="bg-black/50 border border-white/5 rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">
                          Authorized Redirect / Callback URI
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCallbackUrl(`${settings.siteUrl || window.location.origin}/api/v1/auth/google/callback`, 'Google')}
                          className="flex items-center gap-1 text-[11px] text-cine-red hover:underline font-bold cursor-pointer"
                        >
                          {copiedCallback === 'Google' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCallback === 'Google' ? 'Copied!' : 'Copy Callback URL'}</span>
                        </button>
                      </div>
                      <code className="text-xs text-cyan-300 font-mono block select-all">
                        {`${settings.siteUrl || window.location.origin}/api/v1/auth/google/callback`}
                      </code>
                      <p className="text-[10px] text-slate-400">
                        Paste into Google Cloud Console → APIs & Services → Credentials → Authorized redirect URIs.
                      </p>
                    </div>
                  </div>

                  {/* 3. Facebook Login */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-xs">
                          f
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">Facebook (Meta) Login</h3>
                          <p className="text-[11px] text-cine-muted">Allow users to log in with their Facebook account</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="facebookAuthToggle"
                          checked={settings.isFacebookLoginEnabled}
                          onChange={(e) => setSettings({ ...settings, isFacebookLoginEnabled: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                        <label htmlFor="facebookAuthToggle" className="text-xs font-bold text-white cursor-pointer">
                          Enable Facebook
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">Facebook App ID</label>
                        <input
                          type="text"
                          value={settings.facebookAppId || ''}
                          onChange={(e) => setSettings({ ...settings, facebookAppId: e.target.value })}
                          placeholder="e.g. 123456789012345"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Facebook App Secret</label>
                        <input
                          type="password"
                          value={settings.facebookAppSecret || ''}
                          onChange={(e) => setSettings({ ...settings, facebookAppSecret: e.target.value })}
                          placeholder="••••••••••••••••"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    {/* Callback URL Box */}
                    <div className="bg-black/50 border border-white/5 rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">
                          Valid OAuth Redirect URI
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCallbackUrl(`${settings.siteUrl || window.location.origin}/api/v1/auth/facebook/callback`, 'Facebook')}
                          className="flex items-center gap-1 text-[11px] text-cine-red hover:underline font-bold cursor-pointer"
                        >
                          {copiedCallback === 'Facebook' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCallback === 'Facebook' ? 'Copied!' : 'Copy Callback URL'}</span>
                        </button>
                      </div>
                      <code className="text-xs text-cyan-300 font-mono block select-all">
                        {`${settings.siteUrl || window.location.origin}/api/v1/auth/facebook/callback`}
                      </code>
                      <p className="text-[10px] text-slate-400">
                        Paste into Meta for Developers → Facebook Login → Settings → Valid OAuth Redirect URIs.
                      </p>
                    </div>
                  </div>

                  {/* 4. X (Twitter) OAuth 2.0 */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-black border border-white/20 flex items-center justify-center font-bold text-white text-xs">
                          𝕏
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">X (Twitter) OAuth 2.0</h3>
                          <p className="text-[11px] text-cine-muted">Allow users to log in with their X / Twitter profile</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="twitterAuthToggle"
                          checked={settings.isTwitterLoginEnabled}
                          onChange={(e) => setSettings({ ...settings, isTwitterLoginEnabled: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                        <label htmlFor="twitterAuthToggle" className="text-xs font-bold text-white cursor-pointer">
                          Enable X (Twitter)
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">X Client ID / API Key</label>
                        <input
                          type="text"
                          value={settings.twitterClientId || ''}
                          onChange={(e) => setSettings({ ...settings, twitterClientId: e.target.value })}
                          placeholder="e.g. VzlRNVFr..."
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">X Client Secret</label>
                        <input
                          type="password"
                          value={settings.twitterClientSecret || ''}
                          onChange={(e) => setSettings({ ...settings, twitterClientSecret: e.target.value })}
                          placeholder="••••••••••••••••"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    {/* Callback URL Box */}
                    <div className="bg-black/50 border border-white/5 rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">
                          Callback URI / Redirect URL
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCallbackUrl(`${settings.siteUrl || window.location.origin}/api/v1/auth/twitter/callback`, 'X (Twitter)')}
                          className="flex items-center gap-1 text-[11px] text-cine-red hover:underline font-bold cursor-pointer"
                        >
                          {copiedCallback === 'X (Twitter)' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCallback === 'X (Twitter)' ? 'Copied!' : 'Copy Callback URL'}</span>
                        </button>
                      </div>
                      <code className="text-xs text-cyan-300 font-mono block select-all">
                        {`${settings.siteUrl || window.location.origin}/api/v1/auth/twitter/callback`}
                      </code>
                      <p className="text-[10px] text-slate-400">
                        Paste into Twitter Developer Portal → User authentication settings → Callback URI / Redirect URL.
                      </p>
                    </div>
                  </div>

                  {/* 5. Phone / SMS (OTP) Authentication */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-5 h-5 text-emerald-400" />
                        <div>
                          <h3 className="text-sm font-bold text-white">Phone / SMS OTP Authentication</h3>
                          <p className="text-[11px] text-cine-muted">Allow passwordless login via mobile phone number with SMS code</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="phoneAuthToggle"
                          checked={settings.isPhoneLoginEnabled}
                          onChange={(e) => setSettings({ ...settings, isPhoneLoginEnabled: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                        <label htmlFor="phoneAuthToggle" className="text-xs font-bold text-white cursor-pointer">
                          Enable Phone Login
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">Phone Auth Provider</label>
                        <select
                          value={settings.phoneAuthProvider || 'firebase'}
                          onChange={(e) => setSettings({ ...settings, phoneAuthProvider: e.target.value })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        >
                          <option value="firebase" className="bg-cine-surface">Firebase Phone Authentication</option>
                          <option value="twilio" className="bg-cine-surface">Twilio Verify / SMS API</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Twilio Account SID / Firebase Project</label>
                        <input
                          type="text"
                          value={settings.twilioAccountSid || ''}
                          onChange={(e) => setSettings({ ...settings, twilioAccountSid: e.target.value })}
                          placeholder="e.g. ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">Twilio Auth Token</label>
                        <input
                          type="password"
                          value={settings.twilioAuthToken || ''}
                          onChange={(e) => setSettings({ ...settings, twilioAuthToken: e.target.value })}
                          placeholder="••••••••••••••••"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Twilio Service SID / Phone Number</label>
                        <input
                          type="text"
                          value={settings.twilioServiceSid || ''}
                          onChange={(e) => setSettings({ ...settings, twilioServiceSid: e.target.value })}
                          placeholder="e.g. VAxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    {/* Callback URL Box */}
                    <div className="bg-black/50 border border-white/5 rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">
                          SMS Webhook / Status Callback URL
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCallbackUrl(`${settings.siteUrl || window.location.origin}/api/v1/auth/phone/callback`, 'Phone')}
                          className="flex items-center gap-1 text-[11px] text-cine-red hover:underline font-bold cursor-pointer"
                        >
                          {copiedCallback === 'Phone' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCallback === 'Phone' ? 'Copied!' : 'Copy Webhook URL'}</span>
                        </button>
                      </div>
                      <code className="text-xs text-cyan-300 font-mono block select-all">
                        {`${settings.siteUrl || window.location.origin}/api/v1/auth/phone/callback`}
                      </code>
                    </div>
                  </div>
                  {/* 6. Brute Force & Rate Limit Protection */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Brute Force & Rate Limit Protection</h3>
                        <p className="text-[11px] text-cine-muted">
                          Configure maximum failed login attempts before locking user accounts and limit password reset requests.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Max Failed Password Attempts *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={settings.maxFailedLoginAttempts ?? 5}
                          onChange={(e) => setSettings({ ...settings, maxFailedLoginAttempts: Number(e.target.value) })}
                          placeholder="5"
                          className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-cyan-500"
                        />
                        <span className="text-[10px] text-cine-muted">Lock account after this number of incorrect passwords</span>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Lockout Duration (Minutes) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={1440}
                          value={settings.lockoutDurationMinutes ?? 15}
                          onChange={(e) => setSettings({ ...settings, lockoutDurationMinutes: Number(e.target.value) })}
                          placeholder="15"
                          className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-cyan-500"
                        />
                        <span className="text-[10px] text-cine-muted">Duration a locked account must wait</span>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Max Password Reset Requests Per Hour *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={settings.maxPasswordResetsPerHour ?? 3}
                          onChange={(e) => setSettings({ ...settings, maxPasswordResetsPerHour: Number(e.target.value) })}
                          placeholder="3"
                          className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-cyan-500"
                        />
                        <span className="text-[10px] text-cine-muted">Maximum password reset emails allowed per user per hour</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. MONETIZATION & ADS */}
              {settingsSubTab === 'ads' && (
                <div className="space-y-5">
                  <div className="border-b border-cine-border pb-3">
                    <h2 className="text-base font-bold text-white uppercase">Monetization & Advertisements</h2>
                    <p className="text-cine-muted text-xs">Inject Google AdSense banners, custom advertiser banners, interstitial popunders, and video preroll ads.</p>
                  </div>

                  <div className="flex items-center gap-3 bg-white/5 border border-cine-border p-4 rounded-2xl">
                    <input
                      type="checkbox"
                      id="adsToggleMain"
                      checked={settings.isAdsEnabled}
                      onChange={(e) => setSettings({ ...settings, isAdsEnabled: e.target.checked })}
                      className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                    />
                    <label htmlFor="adsToggleMain" className="text-sm font-bold text-white cursor-pointer">
                      Enable Platform Advertisements Globally
                    </label>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Header Ad Banner (HTML / Image Link)</label>
                    <textarea
                      rows={3}
                      value={settings.adBannerHeader}
                      onChange={(e) => setSettings({ ...settings, adBannerHeader: e.target.value })}
                      placeholder="e.g. <a href='https://...'><img src='https://...' /></a>"
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Footer Ad Banner (HTML)</label>
                    <textarea
                      rows={3}
                      value={settings.adBannerFooter}
                      onChange={(e) => setSettings({ ...settings, adBannerFooter: e.target.value })}
                      placeholder="e.g. AdSense script"
                      className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                    />
                  </div>

                  {/* Website Interstitial / Popup Ad */}
                  <div className="bg-black/30 border border-cine-border p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Website Interstitial / Popunder Ad</h3>
                        <p className="text-[11px] text-cine-muted">Display a high-converting full interstitial or banner overlay to visitors when streaming.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="interstitialToggle"
                          checked={settings.isInterstitialEnabled}
                          onChange={(e) => setSettings({ ...settings, isInterstitialEnabled: e.target.checked })}
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                        <label htmlFor="interstitialToggle" className="text-xs font-bold text-white cursor-pointer">
                          Enable Interstitial
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Interstitial HTML / Popunder Script</label>
                      <textarea
                        rows={4}
                        value={settings.adInterstitialCode || ''}
                        onChange={(e) => setSettings({ ...settings, adInterstitialCode: e.target.value })}
                        placeholder="<div class='...'>Custom Ad or Script</div>"
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 mb-1">Display Frequency (Every N Media Clicks)</label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={settings.adInterstitialFrequency || 3}
                          onChange={(e) => setSettings({ ...settings, adInterstitialFrequency: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 mb-1">Preroll Video Ad URL (.mp4 / VAST)</label>
                      <input
                        type="url"
                        value={settings.adPrerollVideo}
                        onChange={(e) => setSettings({ ...settings, adPrerollVideo: e.target.value })}
                        placeholder="https://..."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Skip Ad Countdown (Seconds)</label>
                      <input
                        type="number"
                        value={settings.adPrerollSkipSeconds}
                        onChange={(e) => setSettings({ ...settings, adPrerollSkipSeconds: Number(e.target.value) })}
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 6. PLAYER & SECURITY */}
              {settingsSubTab === 'player' && (
                <div className="space-y-5">
                  <div className="border-b border-cine-border pb-3">
                    <h2 className="text-base font-bold text-white uppercase">Player Customization & Anti-Leech Protection</h2>
                    <p className="text-cine-muted text-xs">Configure default streaming quality, watermarks, and browser protection.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 mb-1">Player Watermark Logo (URL or Upload)</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={settings.playerWatermarkUrl}
                          onChange={(e) => setSettings({ ...settings, playerWatermarkUrl: e.target.value })}
                          placeholder="/uploads/watermark.png"
                          className="flex-1 bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                        />
                        <label className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer transition-all border border-white/20">
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, 'playerWatermarkUrl', setSettings)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Default Streaming Quality</label>
                      <select
                        value={settings.playerDefaultQuality}
                        onChange={(e) => setSettings({ ...settings, playerDefaultQuality: e.target.value })}
                        className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
                      >
                        <option value="4K UHD">4K Ultra HD (Default)</option>
                        <option value="1080p FHD">1080p Full HD</option>
                        <option value="720p HD">720p HD</option>
                        <option value="Auto">Auto (HLS Adaptive Bitrate)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="autoplayToggle"
                        checked={settings.playerAutoPlay}
                        onChange={(e) => setSettings({ ...settings, playerAutoPlay: e.target.checked })}
                        className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                      />
                      <label htmlFor="autoplayToggle" className="text-sm font-bold text-white cursor-pointer">
                        Autoplay Video Immediately on Page Open
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="devToolsToggle"
                        checked={settings.disableDevTools}
                        onChange={(e) => setSettings({ ...settings, disableDevTools: e.target.checked })}
                        className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                      />
                      <label htmlFor="devToolsToggle" className="text-sm font-bold text-white cursor-pointer">
                        Anti-Inspect & DRM Right-Click Protection
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-6 border-t border-cine-border flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="flex items-center gap-2 bg-cine-red hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black px-8 py-3 rounded-xl glow-sapphire text-sm transition-all shadow-xl cursor-pointer"
                >
                  {isSavingSettings ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Saving Settings...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Save System Settings
                    </>
                  )}
                </button>
              </div>
            </form>

          {/* Modal: Add / Edit Manual Payment Method */}
          {isManualModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-lg p-6 shadow-2xl overflow-y-auto max-h-[92vh]">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-cine-border">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Landmark className="w-5 h-5 text-amber-400" />
                    {editingManualMethod ? 'Edit Manual Payment Method' : 'Add Manual Payment Method'}
                  </h3>
                </div>

                <form onSubmit={handleSaveManualMethod} className="space-y-4 text-xs font-semibold">
                  <div>
                    <label className="block text-slate-300 mb-1">Method / Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={manualForm.name}
                      onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })}
                      placeholder="e.g. CIH Bank, Barid Bank, Attijariwafa, Cash Plus, USDT"
                      className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Bank / Method Logo URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={manualForm.logoUrl}
                        onChange={(e) => setManualForm({ ...manualForm, logoUrl: e.target.value })}
                        placeholder="https://... or upload image"
                        className="flex-1 bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-amber-400 font-mono"
                      />
                      <label className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingManualLogo(true);
                            try {
                              const res = await api.uploadFile(file);
                              if (res.url) {
                                setManualForm({ ...manualForm, logoUrl: res.url });
                                toast.success('Logo uploaded!');
                              }
                            } catch (err) {
                              toast.error('Upload failed: ' + err.message);
                            } finally {
                              setUploadingManualLogo(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    {uploadingManualLogo && <span className="text-[10px] text-amber-400 mt-1 block">Uploading logo...</span>}
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">Instructions & Account Details for Users *</label>
                    <textarea
                      rows={4}
                      required
                      value={manualForm.instructions}
                      onChange={(e) => setManualForm({ ...manualForm, instructions: e.target.value })}
                      placeholder={"RIB: 230 780 0000000000000000 00\nBeneficiary Name: Dramora Media\nBank: CIH Bank Morocco\n\nTransfer the exact amount and attach your receipt below for instant activation."}
                      className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-amber-300 font-mono outline-none focus:border-amber-400"
                    />
                    <span className="text-[10px] text-cine-muted mt-0.5 block">
                      This text (RIB, account number, or crypto wallet) will be shown to the user on checkout.
                    </span>
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">User Payment Proof Requirement *</label>
                    <select
                      value={manualForm.requirementType}
                      onChange={(e) => setManualForm({ ...manualForm, requirementType: e.target.value })}
                      className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-amber-400"
                    >
                      <option value="both">Both Screenshot / PDF Receipt AND Reference Text</option>
                      <option value="screenshot">Screenshot or PDF Receipt File Only</option>
                      <option value="text">Transaction Reference / Code Note Only</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="manualActiveToggle"
                      checked={manualForm.isActive}
                      onChange={(e) => setManualForm({ ...manualForm, isActive: e.target.checked })}
                      className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
                    />
                    <label htmlFor="manualActiveToggle" className="text-white text-xs cursor-pointer">
                      Enable this payment method immediately for users
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-cine-border">
                    <button
                      type="button"
                      onClick={() => setIsManualModalOpen(false)}
                      className="px-4 py-2 text-cine-muted hover:text-white text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-400 text-black font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-lg cursor-pointer"
                    >
                      {editingManualMethod ? 'Save Changes' : 'Add Payment Method'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
  );
}
