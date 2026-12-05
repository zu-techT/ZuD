import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, CheckCircle, Landmark, Check, XCircle, Clock, RefreshCw, Users, Save, Shield, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

export default function PlansTab({
  plans,
  handleOpenAddPlan,
  handleOpenEditPlan,
  handleDeletePlan,
}) {
  const [offlinePayments, setOfflinePayments] = useState([]);
  const [allSubscriptions, setAllSubscriptions] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  // Free Tier CMS State
  const [freePlan, setFreePlan] = useState({
    name: 'Free / Guest Tier',
    maxScreens: 1,
    maxProfiles: 2,
    resolution: '720p HD',
    adFree: false,
    canDownload: false,
    features: [
      '720p Standard Resolution',
      'Stream on 1 Screen at a time',
      'Up to 2 User Profiles',
      'Standard Content Library',
      'Ad-Supported Viewing Experience',
    ],
  });
  const [savingFreePlan, setSavingFreePlan] = useState(false);
  const [freeFeaturesText, setFreeFeaturesText] = useState('');

  const fetchOfflinePayments = async () => {
    setLoadingPayments(true);
    try {
      const res = await api.getAdminOfflinePayments();
      setOfflinePayments(res.data || []);
      const subsRes = await api.getAllSubscriptions();
      setAllSubscriptions(subsRes.data || []);
    } catch (err) {
      console.error('Failed to load payments or subscriptions:', err);
    } finally {
      setLoadingPayments(false);
    }
  };

  useEffect(() => {
    fetchOfflinePayments();
    api.getPlans().then((res) => {
      if (res.freePlan) {
        setFreePlan(res.freePlan);
        setFreeFeaturesText(Array.isArray(res.freePlan.features) ? res.freePlan.features.join('\n') : '');
      }
    }).catch((err) => console.error('Failed to load free plan config:', err));
  }, []);

  const handleSaveFreePlan = async (e) => {
    e?.preventDefault();
    setSavingFreePlan(true);
    try {
      const payload = {
        ...freePlan,
        features: freeFeaturesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await api.updateFreePlanConfig(payload);
      if (res.data) setFreePlan(res.data);
      toast.success('Default Free Plan settings saved successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to save Free Plan settings');
    } finally {
      setSavingFreePlan(false);
    }
  };

  const handleApprove = async (id) => {
    setProcessingId(id);
    try {
      const res = await api.approveOfflinePayment(id);
      toast.success(res.message || 'Payment approved! VIP access activated.');
      fetchOfflinePayments();
    } catch (err) {
      toast.error(err.message || 'Failed to approve payment');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Reason for rejection (optional):', 'Invalid or unverified transaction code');
    if (reason === null) return;

    setProcessingId(id);
    try {
      await api.rejectOfflinePayment(id, reason);
      toast.success('Payment marked as rejected.');
      fetchOfflinePayments();
    } catch (err) {
      toast.error(err.message || 'Failed to reject payment');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Default Free Plan Tier Configuration (Persistent Card) */}
      <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-cine-border/60">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-white/10 text-slate-200 text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider">
                Default / Guest Tier
              </span>
              <h2 className="text-lg font-bold text-white">Free Plan Configuration</h2>
            </div>
            <p className="text-xs text-cine-muted">
              Configure baseline limits and permissions for non-subscribed users (screens, profiles, quality, ads).
            </p>
          </div>

          <button
            onClick={handleSaveFreePlan}
            disabled={savingFreePlan}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow transition-all cursor-pointer disabled:opacity-50 self-start md:self-auto"
          >
            {savingFreePlan ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Free Plan</span>
          </button>
        </div>

        <form onSubmit={handleSaveFreePlan} className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-5 text-xs font-semibold">
          <div>
            <label className="block text-slate-300 mb-1">Tier Name</label>
            <input
              type="text"
              value={freePlan.name || ''}
              onChange={(e) => setFreePlan({ ...freePlan, name: e.target.value })}
              className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
              placeholder="e.g. Free Tier"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Max Screens (Concurrent)</label>
            <select
              value={freePlan.maxScreens || 1}
              onChange={(e) => setFreePlan({ ...freePlan, maxScreens: Number(e.target.value) })}
              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
            >
              <option value={1}>1 Screen / Single Device</option>
              <option value={2}>2 Screens</option>
              <option value={3}>3 Screens</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Max User Profiles</label>
            <select
              value={freePlan.maxProfiles || 2}
              onChange={(e) => setFreePlan({ ...freePlan, maxProfiles: Number(e.target.value) })}
              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
            >
              <option value={1}>1 Profile Only</option>
              <option value={2}>2 Profiles (Standard)</option>
              <option value={3}>3 Profiles</option>
              <option value={4}>4 Profiles</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">Streaming Quality</label>
            <select
              value={freePlan.resolution || '720p HD'}
              onChange={(e) => setFreePlan({ ...freePlan, resolution: e.target.value })}
              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
            >
              <option value="480p SD">480p SD</option>
              <option value="720p HD">720p Standard HD</option>
              <option value="1080p FHD">1080p Full HD</option>
            </select>
          </div>

          <div className="md:col-span-4 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-cine-border cursor-pointer hover:bg-white/10 transition-colors">
              <input
                type="checkbox"
                checked={!!freePlan.adFree}
                onChange={(e) => setFreePlan({ ...freePlan, adFree: e.target.checked })}
                className="w-4 h-4 text-cine-red rounded"
              />
              <div>
                <span className="text-white font-bold block">Ad-Free (No Ads)</span>
                <span className="text-[10px] text-cine-muted">Uncheck to serve ads to free users</span>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-cine-border cursor-pointer hover:bg-white/10 transition-colors">
              <input
                type="checkbox"
                checked={!!freePlan.canDownload}
                onChange={(e) => setFreePlan({ ...freePlan, canDownload: e.target.checked })}
                className="w-4 h-4 text-cine-red rounded"
              />
              <div>
                <span className="text-white font-bold block">Offline Downloads</span>
                <span className="text-[10px] text-cine-muted">Allow free users to download videos</span>
              </div>
            </label>
          </div>

          <div className="md:col-span-4 pt-1">
            <label className="block text-slate-300 mb-1">Feature Bullet Points (one per line)</label>
            <textarea
              rows={3}
              value={freeFeaturesText}
              onChange={(e) => setFreeFeaturesText(e.target.value)}
              placeholder="e.g. 720p Resolution&#10;Stream on 1 Screen&#10;Up to 2 Profiles"
              className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red font-mono"
            />
          </div>
        </form>
      </div>

      {/* 2. VIP Plans Header & Cards */}
      <div className="flex justify-between items-center bg-cine-surface border border-cine-border rounded-2xl p-5">
        <div>
          <h2 className="text-lg font-bold text-white">VIP Membership Plans & Pricing</h2>
          <p className="text-xs text-cine-muted">Manage subscription tiers, monthly/yearly rates, and perks.</p>
        </div>
        <button
          onClick={handleOpenAddPlan}
          className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add VIP Plan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((p) => (
          <div
            key={p._id}
            className="bg-cine-surface border border-cine-border rounded-2xl p-6 flex flex-col justify-between relative group hover:border-white/30 transition-all"
          >
            <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-80 group-hover:opacity-100">
              <button
                onClick={() => handleOpenEditPlan(p)}
                className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors cursor-pointer"
                title="Edit Plan"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleDeletePlan(p._id)}
                className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                title="Delete Plan"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <div className="flex justify-between items-center mb-3 pr-16">
                <span className="text-xs font-black uppercase text-cine-red tracking-wider">
                  {p.badge || 'Tier'}
                </span>
                {p.isPopular && (
                  <span className="bg-amber-400/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded">
                    POPULAR
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-white mb-1">{p.name}</h3>
              <div className="flex items-baseline gap-1 my-2">
                <span className="text-3xl font-black text-white">${p.price}</span>
                <span className="text-xs text-cine-muted">/{p.interval}</span>
              </div>

              {/* Hardware & Feature Pills */}
              <div className="flex flex-wrap gap-1.5 my-2.5">
                <span className="bg-white/10 text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                  📱 {p.maxScreens || 1} {p.maxScreens === 1 ? 'Device' : 'Devices'}
                </span>
                <span className="bg-white/10 text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                  👥 {p.maxProfiles || 4} Profiles
                </span>
                <span className="bg-white/10 text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                  📺 {p.resolution || '1080p FHD'}
                </span>
                {p.adFree && (
                  <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    Ad-Free
                  </span>
                )}
                {p.canDownload && (
                  <span className="bg-blue-500/10 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    Downloads
                  </span>
                )}
                {p.googleProductId && (
                  <span className="bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono px-2 py-0.5 rounded-md flex items-center gap-1">
                    🤖 {p.googleProductId}
                  </span>
                )}
                {p.appleProductId && (
                  <span className="bg-blue-950/60 border border-blue-500/30 text-blue-300 text-[10px] font-mono px-2 py-0.5 rounded-md flex items-center gap-1">
                    🍎 {p.appleProductId}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-300 mb-4">{p.description}</p>
              <ul className="space-y-2 text-xs text-cine-muted border-t border-cine-border/50 pt-4">
                {p.features?.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-slate-200">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* 2. Offline & Local Payments Section */}
      <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cine-border pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Landmark className="w-4 h-4 text-amber-400" />
              Manual & Local Payment Verification Requests
            </h3>
            <p className="text-xs text-cine-muted mt-0.5">
              Review and approve manual transfers & uploaded receipts to grant VIP access.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchOfflinePayments}
            disabled={loadingPayments}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white bg-white/5 border border-cine-border px-3 py-1.5 rounded-xl transition-colors cursor-pointer w-fit"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPayments ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loadingPayments ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-3 border-cine-red border-t-transparent rounded-full animate-spin" />
          </div>
        ) : offlinePayments.length === 0 ? (
          <div className="text-center py-10 text-xs text-cine-muted italic">
            No local payment verification requests currently waiting.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-cine-border/60 text-cine-muted uppercase text-[10px] font-black tracking-wider">
                <tr>
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Plan</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3">Transaction Ref / Note</th>
                  <th className="py-3 px-3">Proof / Receipt</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cine-border/30">
                {offlinePayments.map((p) => {
                  const isPending = p.status === 'pending';
                  const isApproved = p.status === 'approved';
                  return (
                    <tr key={p._id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-bold text-white block">{p.user?.name || 'User'}</span>
                        <span className="text-[10px] text-cine-muted">{p.user?.email}</span>
                        {p.senderName && <span className="text-[10px] text-amber-300 block">Sender: {p.senderName}</span>}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-300">
                        {p.plan?.name || 'VIP Plan'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {p.methodLogo && <img src={p.methodLogo} alt="" className="w-4 h-4 rounded object-contain" />}
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/10 text-white">
                            {p.methodName || p.method}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <code className="text-amber-300 font-mono text-[11px] bg-black/40 px-2 py-0.5 rounded border border-white/5 block w-fit">
                          {p.transactionRef}
                        </code>
                        {p.notes && <span className="text-[10px] text-cine-muted mt-1 block italic">{p.notes}</span>}
                      </td>
                      <td className="py-3 px-3">
                        {p.receiptUrl ? (
                          <a
                            href={p.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-1 rounded text-[10px] font-bold transition-all"
                          >
                            📎 {p.receiptUrl.toLowerCase().endsWith('.pdf') ? 'View PDF Receipt' : 'View Image Receipt'}
                          </a>
                        ) : (
                          <span className="text-[10px] text-cine-muted italic">No file attached</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold text-white">
                        ${p.amount}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                            isApproved
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : isPending
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-red-500/20 text-red-300 border border-red-500/30'
                          }`}
                        >
                          {isPending && <Clock className="w-3 h-3" />}
                          {isApproved && <Check className="w-3 h-3" />}
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        {isPending ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApprove(p._id)}
                              disabled={processingId === p._id}
                              className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-bold text-[11px] transition-all cursor-pointer shadow disabled:opacity-50"
                              title="Approve and activate VIP"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve VIP
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(p._id)}
                              disabled={processingId === p._id}
                              className="inline-flex items-center gap-1 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition-all cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] text-cine-muted">
                            {new Date(p.updatedAt).toLocaleDateString()}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Subscriptions / Payment History */}
        <div className="pt-8 border-t border-cine-border/50">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-xl font-black text-white">VIP Subscriptions & Payment History</h2>
          </div>
          
          <div className="bg-white/5 border border-cine-border/50 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-cine-border/60 text-cine-muted uppercase text-[10px] font-black tracking-wider">
                <tr>
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Plan</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Valid Until</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cine-border/30">
                {allSubscriptions.length === 0 ? (
                  <tr><td colSpan="6" className="py-4 text-center text-cine-muted">No subscriptions found.</td></tr>
                ) : (
                  allSubscriptions.map((sub) => (
                    <tr key={sub._id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-3 font-bold text-white">{sub.user?.name || 'Unknown'} <span className="text-[10px] font-normal text-cine-muted block">{sub.user?.email || ''}</span></td>
                      <td className="py-3 px-3 text-emerald-400 font-bold">{sub.plan?.name || 'Deleted Plan'}</td>
                      <td className="py-3 px-3 uppercase text-xs">{sub.paymentMethod}</td>
                      <td className="py-3 px-3 font-bold text-amber-400">${sub.amountPaid}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-1 rounded text-[10px] font-black uppercase ${sub.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-400'}`}>
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        {new Date(sub.endDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
