import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Smartphone,
  Save,
  Key,
  Check,
  Copy,
  RefreshCw
} from 'lucide-react';

export default function MobileAppTab({
  settings,
  setSettings,
  handleSaveSettings,
  isSavingSettings = false,
  mobilePlatformTab,
  setMobilePlatformTab,
  mobileSubTab,
  setMobileSubTab,
  handleCopyBaseUrl: propCopyBaseUrl,
  handleCopyApiKey: propCopyApiKey,
  handleGenerateApiKey: propGenerateApiKey,
  handleCopyDartCode: propCopyDartCode
}) {
  const [copiedBaseUrl, setCopiedBaseUrl] = useState(false);
  const [copiedApiKey, setCopiedApiKey] = useState(false);
  const [copiedDartCode, setCopiedDartCode] = useState(false);

  const handleCopyBaseUrl = propCopyBaseUrl || (() => {
    const siteBase = settings?.siteUrl || window.location.origin;
    const apiUrl = `${siteBase}/api/v1`;
    navigator.clipboard.writeText(apiUrl);
    setCopiedBaseUrl(true);
    setTimeout(() => setCopiedBaseUrl(false), 2000);
    toast.success('API Base URL copied to clipboard!');
  });

  const handleCopyApiKey = propCopyApiKey || (() => {
    if (!settings?.apiAccessKey) return;
    navigator.clipboard.writeText(settings.apiAccessKey);
    setCopiedApiKey(true);
    setTimeout(() => setCopiedApiKey(false), 2000);
    toast.success('API Access Key copied to clipboard!');
  });

  const handleCopyDartCode = propCopyDartCode || (() => {
    const siteBase = settings?.siteUrl || window.location.origin;
    const apiUrl = `${siteBase}/api/v1`;
    const snippet = `// flutter_app/lib/core/config/app_config.dart\nstatic const String apiBaseUrl = '${apiUrl}';\nstatic const String apiAccessKey = '${settings?.apiAccessKey || ''}';`;
    navigator.clipboard.writeText(snippet);
    setCopiedDartCode(true);
    setTimeout(() => setCopiedDartCode(false), 2000);
    toast.success('Flutter AppConfig snippet copied!');
  });

  const handleGenerateApiKey = propGenerateApiKey || (() => {
    const randomKey = `dramora_${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;
    setSettings((prev) => ({ ...prev, apiAccessKey: randomKey }));
    toast.success('New API Key generated! Click Save to apply.');
  });

  return (
          <div className="space-y-6 max-w-5xl">
            {/* Top Action Header */}
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4 shadow-xl">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Smartphone className="w-5 h-5 text-cine-red" />
                  <h2 className="text-lg font-black text-white">Flutter Mobile Client & REST API</h2>
                  <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Active & Protected
                  </span>
                </div>
                <p className="text-xs text-cine-muted">
                  Connect and configure Flutter Android & iOS mobile applications, API keys, store links, and AdMob ads.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="flex items-center gap-2 bg-cine-red hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black px-6 py-2.5 rounded-xl text-xs transition-all shadow-lg glow-sapphire cursor-pointer"
              >
                {isSavingSettings ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Save Mobile Settings
                  </>
                )}
              </button>
            </div>

            {/* CARD 1: REST API & Mobile Authentication */}
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-cine-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cine-red/10 border border-cine-red/20 text-cine-red flex items-center justify-center">
                    <Key className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">REST API Authentication</h3>
                    <p className="text-xs text-cine-muted">
                      Your Flutter mobile app communicates with these secured endpoints using <code className="text-cine-red bg-white/5 px-1.5 py-0.5 rounded">x-api-key</code>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* API BASE URL */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-extrabold uppercase text-cine-muted tracking-wider">
                    API Base URL (Site Endpoint)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${settings.siteUrl || window.location.origin}/api/v1`}
                      className="flex-1 bg-black/40 border border-cine-border rounded-xl px-4 py-3 text-xs text-slate-200 font-mono outline-none select-all"
                    />
                    <button
                      type="button"
                      onClick={handleCopyBaseUrl}
                      className={`flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        copiedBaseUrl
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-white/5 hover:bg-white/10 text-white border-cine-border'
                      }`}
                    >
                      {copiedBaseUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedBaseUrl ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* API ACCESS KEY */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-extrabold uppercase text-cine-muted tracking-wider">
                    API Access Key (<span className="text-cine-red">x-api-key</span>)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={settings.apiAccessKey || ''}
                      onChange={(e) => setSettings({ ...settings, apiAccessKey: e.target.value })}
                      placeholder="e.g. dramora_u9mx9d9h3mt5wyvw6"
                      className="flex-1 bg-black/40 border border-cine-border rounded-xl px-4 py-3 text-xs text-slate-200 font-mono outline-none focus:border-cine-red"
                    />
                    <button
                      type="button"
                      onClick={handleCopyApiKey}
                      className={`flex items-center gap-1.5 px-3.5 py-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        copiedApiKey
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-white/5 hover:bg-white/10 text-white border-cine-border'
                      }`}
                      title="Copy Key"
                    >
                      {copiedApiKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateApiKey}
                      className="flex items-center gap-1.5 bg-cine-red/10 hover:bg-cine-red/20 text-cine-red border border-cine-red/30 px-3.5 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      title="Generate New Key"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>New</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Flutter App Integration Helper Box */}
              <div className="bg-black/30 border border-white/5 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    <span className="text-xs font-bold text-white">Flutter Mobile Code Integration</span>
                  </div>
                  <p className="text-[11px] text-cine-muted">
                    Paste into <code className="text-slate-300 font-mono">flutter_app/lib/core/config/app_config.dart</code>:
                  </p>
                  <code className="text-[11px] text-cyan-300 font-mono block bg-black/50 p-2 rounded-lg border border-white/5">
                    apiBaseUrl = '{settings.siteUrl || window.location.origin}/api/v1' &bull; apiAccessKey = '{settings.apiAccessKey || 'dramora_...'}'
                  </code>
                </div>

                <button
                  type="button"
                  onClick={handleCopyDartCode}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer self-start md:self-auto shrink-0 ${
                    copiedDartCode
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-white/5 hover:bg-white/10 text-white border-cine-border'
                  }`}
                >
                  {copiedDartCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDartCode ? 'Dart Snippet Copied!' : 'Copy Dart Config'}</span>
                </button>
              </div>
            </div>

            {/* CARD 2: App Platforms Settings (Android & iOS) */}
            <div className="bg-cine-surface border border-cine-border rounded-2xl overflow-hidden shadow-xl">
              {/* Platform Selector Tabs */}
              <div className="flex border-b border-cine-border bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setMobilePlatformTab('android')}
                  className={`flex-1 py-4 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    mobilePlatformTab === 'android'
                      ? 'text-white border-b-2 border-cine-red bg-cine-red/5 font-black'
                      : 'text-cine-muted hover:text-white'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-cine-red" />
                  <span>Android App Configuration</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePlatformTab('ios')}
                  className={`flex-1 py-4 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    mobilePlatformTab === 'ios'
                      ? 'text-white border-b-2 border-cine-red bg-cine-red/5 font-black'
                      : 'text-cine-muted hover:text-white'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-blue-400" />
                  <span>iOS App Configuration</span>
                </button>
              </div>

              {/* Sub-Tabs: General / Ads */}
              <div className="flex border-b border-cine-border/50 bg-black/20 text-xs font-semibold px-6 pt-2">
                <button
                  type="button"
                  onClick={() => setMobileSubTab('general')}
                  className={`px-5 py-2.5 rounded-t-xl transition-all cursor-pointer ${
                    mobileSubTab === 'general'
                      ? 'bg-cine-surface text-white font-bold border-t border-x border-cine-border'
                      : 'text-cine-muted hover:text-white'
                  }`}
                >
                  General & App Store Links
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSubTab('ads')}
                  className={`px-5 py-2.5 rounded-t-xl transition-all cursor-pointer ${
                    mobileSubTab === 'ads'
                      ? 'bg-cine-surface text-white font-bold border-t border-x border-cine-border'
                      : 'text-cine-muted hover:text-white'
                  }`}
                >
                  Google AdMob Monetization
                </button>
              </div>

              {/* Tab Contents */}
              <div className="p-6 md:p-8 space-y-6">
                {mobileSubTab === 'general' ? (
                  <div className="space-y-4 text-xs font-semibold">
                    {/* Mobile App Force Login Gatekeeper */}
                    <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-xl">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-white block">Force User Login on Flutter Mobile App</span>
                        <p className="text-[11px] text-cine-muted">Require users to log in or register before browsing movies or accessing the Flutter app.</p>
                      </div>
                      <input
                        type="checkbox"
                        id="forceLoginMobileToggle"
                        checked={settings.isForceLoginMobile === true}
                        onChange={(e) => setSettings({ ...settings, isForceLoginMobile: e.target.checked })}
                        className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                      />
                    </div>

                    {/* VIP Upgrade Banner & Badge Visibility Toggle */}
                    <div className="flex items-center justify-between bg-black/40 border border-cine-border p-4 rounded-xl">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-white block">Show VIP Upgrade Banner & Badge on App Home</span>
                        <p className="text-[11px] text-cine-muted">Display the "Upgrade to Dramora VIP" promo card and top-bar golden VIP badge on Flutter mobile home screen.</p>
                      </div>
                      <input
                        type="checkbox"
                        id="vipUpgradeBannerToggle"
                        checked={settings.isVipUpgradeBannerEnabled !== false}
                        onChange={(e) => setSettings({ ...settings, isVipUpgradeBannerEnabled: e.target.checked })}
                        className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Privacy Policy Link
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidPrivacyPolicy : settings.iosPrivacyPolicy}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidPrivacyPolicy' : 'iosPrivacyPolicy']: e.target.value,
                            })
                          }
                          placeholder="/privacy-policy or https://..."
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Terms of Service Link
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidTermsOfService : settings.iosTermsOfService}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidTermsOfService' : 'iosTermsOfService']: e.target.value,
                            })
                          }
                          placeholder="/terms or https://..."
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          {mobilePlatformTab === 'android' ? 'Google Play Store Link (Rate Us)' : 'Apple App Store Link (Rate Us)'}
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidRateUsLink : settings.iosRateUsLink}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidRateUsLink' : 'iosRateUsLink']: e.target.value,
                            })
                          }
                          placeholder="https://..."
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          App Update / Download Link
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidUpdateLink : settings.iosUpdateLink}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidUpdateLink' : 'iosUpdateLink']: e.target.value,
                            })
                          }
                          placeholder="https://..."
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Version Code (Integer)
                        </label>
                        <input
                          type="number"
                          value={mobilePlatformTab === 'android' ? settings.androidVersionCode : settings.iosVersionCode}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidVersionCode' : 'iosVersionCode']: Number(e.target.value),
                            })
                          }
                          placeholder="1"
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Version Name (Semver String)
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidVersionName : settings.iosVersionName}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidVersionName' : 'iosVersionName']: e.target.value,
                            })
                          }
                          placeholder="1.0.0"
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5 text-xs font-semibold">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-black/40 border border-cine-border p-4 rounded-xl">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id="mobileAdsToggle"
                          checked={mobilePlatformTab === 'android' ? settings.isAndroidAdsEnabled !== false : settings.isIosAdsEnabled !== false}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'isAndroidAdsEnabled' : 'isIosAdsEnabled']: e.target.checked,
                            })
                          }
                          className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                        />
                        <label htmlFor="mobileAdsToggle" className="text-xs font-bold text-white cursor-pointer">
                          Enable Google AdMob on {mobilePlatformTab === 'android' ? 'Android' : 'iOS'}
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (mobilePlatformTab === 'android') {
                            setSettings((prev) => ({
                              ...prev,
                              isAndroidAdsEnabled: true,
                              androidAdmobAppId: 'ca-app-pub-3940256099942544~3347511713',
                              androidBannerAdId: 'ca-app-pub-3940256099942544/6300978111',
                              androidInterstitialAdId: 'ca-app-pub-3940256099942544/1033173712',
                              androidRewardedAdId: 'ca-app-pub-3940256099942544/5224354917',
                              androidInterstitialInterval: 3,
                            }));
                            toast.success('Loaded official Android AdMob test IDs!');
                          } else {
                            setSettings((prev) => ({
                              ...prev,
                              isIosAdsEnabled: true,
                              iosAdmobAppId: 'ca-app-pub-3940256099942544~1458602516',
                              iosBannerAdId: 'ca-app-pub-3940256099942544/2934735716',
                              iosInterstitialAdId: 'ca-app-pub-3940256099942544/4411468910',
                              iosRewardedAdId: 'ca-app-pub-3940256099942544/1712485313',
                              iosInterstitialInterval: 3,
                            }));
                            toast.success('Loaded official iOS AdMob test IDs!');
                          }
                        }}
                        className="flex items-center gap-1.5 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Load Official Google Test Ad IDs</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                        Google AdMob App ID
                      </label>
                      <input
                        type="text"
                        value={mobilePlatformTab === 'android' ? settings.androidAdmobAppId || '' : settings.iosAdmobAppId || ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            [mobilePlatformTab === 'android' ? 'androidAdmobAppId' : 'iosAdmobAppId']: e.target.value,
                          })
                        }
                        placeholder={mobilePlatformTab === 'android' ? 'ca-app-pub-3940256099942544~3347511713' : 'ca-app-pub-3940256099942544~1458602516'}
                        className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 font-mono outline-none focus:border-cine-red"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Banner Ad Unit ID
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidBannerAdId || '' : settings.iosBannerAdId || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidBannerAdId' : 'iosBannerAdId']: e.target.value,
                            })
                          }
                          placeholder={mobilePlatformTab === 'android' ? 'ca-app-pub-3940256099942544/6300978111' : 'ca-app-pub-3940256099942544/2934735716'}
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Interstitial Ad Unit ID
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidInterstitialAdId || '' : settings.iosInterstitialAdId || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidInterstitialAdId' : 'iosInterstitialAdId']: e.target.value,
                            })
                          }
                          placeholder={mobilePlatformTab === 'android' ? 'ca-app-pub-3940256099942544/1033173712' : 'ca-app-pub-3940256099942544/4411468910'}
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Rewarded Ad Unit ID (Watch to Unlock)
                        </label>
                        <input
                          type="text"
                          value={mobilePlatformTab === 'android' ? settings.androidRewardedAdId || '' : settings.iosRewardedAdId || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidRewardedAdId' : 'iosRewardedAdId']: e.target.value,
                            })
                          }
                          placeholder={mobilePlatformTab === 'android' ? 'ca-app-pub-3940256099942544/5224354917' : 'ca-app-pub-3940256099942544/1712485313'}
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 font-mono outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase text-cine-muted mb-1.5 tracking-wider">
                          Interstitial Frequency (Every N Media Clicks)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={mobilePlatformTab === 'android' ? settings.androidInterstitialInterval || 3 : settings.iosInterstitialInterval || 3}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [mobilePlatformTab === 'android' ? 'androidInterstitialInterval' : 'iosInterstitialInterval']: Number(e.target.value),
                            })
                          }
                          className="w-full bg-black/30 border border-cine-border rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-cine-border flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    disabled={isSavingSettings}
                    className="flex items-center gap-2 bg-cine-red hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black px-8 py-3 rounded-xl glow-sapphire text-xs transition-all shadow-xl cursor-pointer"
                  >
                    {isSavingSettings ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" /> Save Mobile Settings
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
  );
}
