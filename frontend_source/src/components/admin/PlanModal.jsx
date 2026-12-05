import React from 'react';
import { Smartphone, Monitor, ShieldCheck, Crown, Star, Download, Tv, Headphones, Users } from 'lucide-react';

export default function PlanModal({
  isPlanModalOpen,
  setIsPlanModalOpen,
  editingPlan,
  planForm,
  setPlanForm,
  handleSavePlan
}) {
  if (!isPlanModalOpen) return null;

  const generatePerksFromToggles = () => {
    const perks = [];
    perks.push(`${planForm.resolution || '1080p FHD'} Video Quality`);
    perks.push(`Watch on ${planForm.maxScreens || 2} Devices simultaneously`);
    perks.push(`Up to ${planForm.maxProfiles || 4} Profiles`);
    if (planForm.adFree) perks.push('Zero Advertisements (100% Ad-Free)');
    if (planForm.canDownload) perks.push('Offline Video Downloads');
    if (planForm.hasVipContent) perks.push('VIP Exclusive Premieres & Series');
    if (planForm.tvAppAccess) perks.push('Smart TV & Android TV App Access');
    if (planForm.prioritySupport) perks.push('24/7 VIP Dedicated Priority Support');

    setPlanForm({
      ...planForm,
      features: perks.join('\n')
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-xl p-6 shadow-2xl overflow-y-auto max-h-[92vh]">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-cine-border">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-cine-red" />
              {editingPlan ? 'Edit VIP Membership Plan' : 'Create New VIP Membership Plan'}
            </h2>
            <p className="text-xs text-cine-muted mt-0.5">Configure device limits, resolution, and real user feature permissions.</p>
          </div>
        </div>

        <form onSubmit={handleSavePlan} className="space-y-4 text-xs font-semibold">
          {/* Plan Name & Badge */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 mb-1">Plan Name *</label>
              <input
                type="text"
                required
                value={planForm.name}
                onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                placeholder="e.g. VIP Ultra 4K"
                className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Badge Tag</label>
              <input
                type="text"
                value={planForm.badge}
                onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })}
                placeholder="e.g. POPULAR, BEST VALUE, VIP"
                className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
              />
            </div>
          </div>

          {/* Pricing & Interval */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 mb-1">Price ($ USD) *</label>
              <input
                type="number"
                step="0.01"
                min="0.99"
                required
                value={planForm.price}
                onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Billing Interval *</label>
              <select
                value={planForm.interval}
                onChange={(e) => setPlanForm({ ...planForm, interval: e.target.value })}
                className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
              >
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
                <option value="lifetime">Lifetime Access</option>
              </select>
            </div>
          </div>

          {/* Multi-Device Limit, Max Profiles & Quality */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 bg-white/5 p-3.5 rounded-2xl border border-white/10">
            <div>
              <label className="block text-slate-200 mb-1 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-cine-red" />
                <span>Device Limit *</span>
              </label>
              <select
                value={planForm.maxScreens ?? 2}
                onChange={(e) => setPlanForm({ ...planForm, maxScreens: Number(e.target.value) })}
                className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
              >
                <option value={1}>1 Screen</option>
                <option value={2}>2 Screens</option>
                <option value={3}>3 Screens</option>
                <option value={4}>4 Screens</option>
                <option value={5}>5 Screens</option>
                <option value={8}>8 Screens</option>
              </select>
              <p className="text-[10px] text-cine-muted mt-1">Simultaneous stream limit.</p>
            </div>

            <div>
              <label className="block text-slate-200 mb-1 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cine-red" />
                <span>Max Profiles *</span>
              </label>
              <select
                value={planForm.maxProfiles ?? 4}
                onChange={(e) => setPlanForm({ ...planForm, maxProfiles: Number(e.target.value) })}
                className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
              >
                <option value={1}>1 Profile Only</option>
                <option value={2}>2 Profiles</option>
                <option value={3}>3 Profiles</option>
                <option value={4}>4 Profiles (Default)</option>
                <option value={5}>5 Profiles (Dramora Max)</option>
                <option value={8}>8 Profiles</option>
                <option value={10}>10 Profiles</option>
              </select>
              <p className="text-[10px] text-cine-muted mt-1">Allowed user profiles.</p>
            </div>

            <div>
              <label className="block text-slate-200 mb-1 flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-cine-red" />
                <span>Quality *</span>
              </label>
              <select
                value={planForm.resolution || '1080p FHD'}
                onChange={(e) => setPlanForm({ ...planForm, resolution: e.target.value })}
                className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
              >
                <option value="720p HD">720p Standard HD</option>
                <option value="1080p FHD">1080p Full HD</option>
                <option value="4K UHD + HDR">4K Ultra HD + HDR</option>
              </select>
              <p className="text-[10px] text-cine-muted mt-1">Maximum playback resolution.</p>
            </div>
          </div>

          {/* Functional Permission Toggles */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-200 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Feature Permissions (Real Platform Toggles)</span>
              </label>
              <button
                type="button"
                onClick={generatePerksFromToggles}
                className="text-[10px] text-cine-red hover:underline font-bold cursor-pointer"
              >
                Auto-sync feature bullets
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 p-2.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={planForm.adFree ?? true}
                  onChange={(e) => setPlanForm({ ...planForm, adFree: e.target.checked })}
                  className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                />
                <div>
                  <div className="text-white text-xs font-bold">100% Ad-Free</div>
                  <div className="text-[10px] text-cine-muted">Block banner & video ads</div>
                </div>
              </label>

              <label className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 p-2.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={planForm.canDownload ?? false}
                  onChange={(e) => setPlanForm({ ...planForm, canDownload: e.target.checked })}
                  className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                />
                <div>
                  <div className="text-white text-xs font-bold flex items-center gap-1">
                    <Download className="w-3 h-3 text-blue-400" /> Offline Downloads
                  </div>
                  <div className="text-[10px] text-cine-muted">Allow mobile offline caching</div>
                </div>
              </label>

              <label className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 p-2.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={planForm.hasVipContent ?? true}
                  onChange={(e) => setPlanForm({ ...planForm, hasVipContent: e.target.checked })}
                  className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                />
                <div>
                  <div className="text-white text-xs font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400" /> VIP Exclusives
                  </div>
                  <div className="text-[10px] text-cine-muted">Access VIP premieres</div>
                </div>
              </label>

              <label className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 p-2.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={planForm.tvAppAccess ?? true}
                  onChange={(e) => setPlanForm({ ...planForm, tvAppAccess: e.target.checked })}
                  className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                />
                <div>
                  <div className="text-white text-xs font-bold">Smart TV Access</div>
                  <div className="text-[10px] text-cine-muted">Android TV & Firestick support</div>
                </div>
              </label>

              <label className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 p-2.5 rounded-xl border border-cine-border cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={planForm.prioritySupport ?? false}
                  onChange={(e) => setPlanForm({ ...planForm, prioritySupport: e.target.checked })}
                  className="w-4 h-4 rounded accent-cine-red cursor-pointer"
                />
                <div>
                  <div className="text-white text-xs font-bold flex items-center gap-1">
                    <Headphones className="w-3 h-3 text-sky-400" /> VIP Support
                  </div>
                  <div className="text-[10px] text-cine-muted">24/7 dedicated assistance</div>
                </div>
              </label>
            </div>
          </div>

          {/* Mobile In-App Purchase Product IDs (Google Play & Apple App Store) */}
          <div className="grid grid-cols-2 gap-4 bg-cine-dark/60 p-3.5 rounded-2xl border border-cine-border">
            <div>
              <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                <span className="text-emerald-400">🤖</span> Google Play Product ID
              </label>
              <input
                type="text"
                value={planForm.googleProductId || ''}
                onChange={(e) => setPlanForm({ ...planForm, googleProductId: e.target.value })}
                placeholder="e.g. com.dramora.standard.monthly"
                className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
              />
              <span className="text-[10px] text-cine-muted mt-1 block">In-App Purchase SKU in Google Play Console</span>
            </div>
            <div>
              <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                <span className="text-blue-400">🍎</span> Apple App Store Product ID
              </label>
              <input
                type="text"
                value={planForm.appleProductId || ''}
                onChange={(e) => setPlanForm({ ...planForm, appleProductId: e.target.value })}
                placeholder="e.g. com.dramora.ios.standard.monthly"
                className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white font-mono outline-none focus:border-cine-red"
              />
              <span className="text-[10px] text-cine-muted mt-1 block">Auto-Renewable Subscription ID in App Store Connect</span>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Description</label>
            <input
              type="text"
              value={planForm.description}
              onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              placeholder="Short tagline for checkout"
              className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white outline-none focus:border-cine-red"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Perks & Features (One per line for pricing card)</label>
            <textarea
              rows={4}
              required
              value={planForm.features}
              onChange={(e) => setPlanForm({ ...planForm, features: e.target.value })}
              placeholder={"1080p FHD Quality\nWatch on 2 Devices simultaneously\nZero Advertisements\nVIP Exclusive Premieres"}
              className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-mono"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={planForm.isPopular ?? false}
                onChange={(e) => setPlanForm({ ...planForm, isPopular: e.target.checked })}
                className="w-4 h-4 rounded accent-cine-red cursor-pointer"
              />
              <span>Mark as "Most Popular / Recommended"</span>
            </label>

            <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={planForm.isActive ?? true}
                onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
              />
              <span className="text-emerald-400 font-bold">Active & Published</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-cine-border">
            <button
              type="button"
              onClick={() => setIsPlanModalOpen(false)}
              className="px-4 py-2 text-cine-muted hover:text-white text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-cine-red hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-lg glow-sapphire cursor-pointer"
            >
              {editingPlan ? 'Update Plan' : 'Create VIP Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
