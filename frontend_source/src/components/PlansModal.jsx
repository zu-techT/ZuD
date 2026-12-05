import React, { useState, useEffect } from 'react';
import { X, Check, Crown, CreditCard, Landmark, Copy, Send, Paperclip, FileText, Monitor, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function PlansModal({ isOpen, onClose }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribingId, setSubscribingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [activeTab, setActiveTab] = useState('online'); // 'online' | 'local'
  const [settings, setSettings] = useState(null);
  const [selectedPlanForGateway, setSelectedPlanForGateway] = useState(null);

  // Dynamic Manual Payment Form State
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedMethodId, setSelectedMethodId] = useState('');
  const [senderName, setSenderName] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submittingLocal, setSubmittingLocal] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    if (isOpen) {
      setSuccessMsg('');
      setActiveTab('online');
      setSelectedPlanForGateway(null);
      fetchPlans();
      // Fetch dynamic settings & manual payment methods
      api.getSettings().then((res) => {
        if (res.data) {
          setSettings(res.data);
          const methodsRaw = res.data.offlinePaymentMethods || res.data.manualPaymentMethods || [];
          const activeManual = methodsRaw.filter(m => m.isActive !== false);
          
          if (activeManual.length > 0) {
            setSelectedMethodId(activeManual[0].id);
          }

          // Compute enabled payment methods
          const hasOnline = Boolean(
            res.data.isStripeEnabled ||
            res.data.isPaypalEnabled ||
            res.data.isRazorpayEnabled ||
            res.data.isCashfreeEnabled ||
            res.data.isPayuEnabled ||
            res.data.isFlutterwaveEnabled
          );
          const hasManual = res.data.isOfflinePaymentEnabled !== false && activeManual.length > 0;

          if (!hasOnline && hasManual) {
            setActiveTab('local');
          } else {
            setActiveTab('online');
          }
        }
      }).catch(() => {});
    }
  }, [isOpen]);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const res = await api.getPlans();
      const planList = res.data || [];
      setPlans(planList);
      if (planList.length > 0 && !selectedPlanId) {
        setSelectedPlanId(planList[0]._id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const initiatePlanSelection = (plan) => {
    if (!user) {
      toast.error('Please sign in to subscribe to a plan.');
      window.location.href = '/login';
      return;
    }
    if (!plan.price || plan.price === 0) {
      handleSubscribe(plan, 'free');
    } else {
      setSelectedPlanForGateway(plan);
    }
  };

  const handleSubscribe = async (plan, gateway = 'stripe') => {
    setSubscribingId(plan._id);
    try {
      const res = await api.subscribe(plan._id, gateway);
      // Free plan instant activation
      if (res.success && (!plan.price || plan.price === 0)) {
        setSuccessMsg(`🎉 You are now subscribed to ${plan.name}! Enjoy unlimited streaming.`);
        toast.success(`Subscribed to ${plan.name}!`);
        setTimeout(() => {
          setSuccessMsg('');
          onClose();
        }, 2000);
        return;
      }

      // Paid plan with checkout session URL
      if (res.success && res.data?.url) {
        toast.loading(`Redirecting to secure ${gateway} checkout...`);
        window.location.href = res.data.url;
        return;
      }

      if (res.success && res.data?.clientSecret) {
         toast.error(`Checkout returned clientSecret instead of URL. This gateway might require custom frontend integration.`);
         setSubscribingId(null);
         return;
      }

      toast.error(res.message || 'Failed to initiate checkout');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Error subscribing to plan');
    } finally {
      setSubscribingId(null);
      setSelectedPlanForGateway(null);
    }
  };

  const activeManualMethods = (settings?.offlinePaymentMethods || settings?.manualPaymentMethods || []).filter((m) => m.isActive !== false);
  const currentManualMethod = activeManualMethods.find((m) => m.id === selectedMethodId) || activeManualMethods[0];

  const handleReceiptUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingReceipt(true);
    setReceiptFileName(file.name);
    try {
      const res = await api.uploadFile(file, 'receipts');
      if (res.url) {
        setReceiptUrl(res.url);
        toast.success('Receipt uploaded successfully!');
      }
    } catch (err) {
      toast.error('Failed to upload receipt: ' + err.message);
      setReceiptFileName('');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleLocalPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to submit payment proof.');
      window.location.href = '/login';
      return;
    }

    const reqType = currentManualMethod?.requirementType || 'both';

    if ((reqType === 'both' || reqType === 'text') && !transactionRef.trim()) {
      toast.error('Please provide a valid transaction reference or payment code.');
      return;
    }

    if ((reqType === 'both' || reqType === 'screenshot') && !receiptUrl) {
      toast.error('Please attach your receipt file (screenshot or PDF).');
      return;
    }

    setSubmittingLocal(true);
    try {
      const res = await api.submitOfflinePayment({
        planId: selectedPlanId,
        method: currentManualMethod?.id || 'manual',
        methodName: currentManualMethod?.name || 'Manual Bank Transfer',
        methodLogo: currentManualMethod?.logoUrl || '',
        senderName: senderName.trim() || user.name,
        transactionRef: transactionRef.trim(),
        receiptUrl: receiptUrl,
      });

      if (res.success) {
        toast.success('Payment proof submitted successfully! Admin will verify and activate VIP shortly.');
        setSuccessMsg('🎉 Receipt submitted! Our team will review and activate your VIP access.');
        setTransactionRef('');
        setReceiptUrl('');
        setReceiptFileName('');
        setSenderName('');
        setTimeout(() => {
          setSuccessMsg('');
          onClose();
        }, 3000);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to submit payment details.');
    } finally {
      setSubmittingLocal(false);
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  if (!isOpen) return null;

  const hasOnlineGateways = Boolean(
    settings?.isStripeEnabled ||
    settings?.isPaypalEnabled ||
    settings?.isRazorpayEnabled ||
    settings?.isCashfreeEnabled ||
    settings?.isPayuEnabled ||
    settings?.isFlutterwaveEnabled
  );
  const hasManualPayments = settings?.isOfflinePaymentEnabled !== false && activeManualMethods.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in">
      <div className="relative w-full max-w-4xl bg-cine-surface border border-cine-border rounded-3xl p-6 md:p-8 shadow-2xl overflow-y-auto max-h-[92vh]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-white flex items-center justify-center border border-cine-border transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-6">
          <div className="inline-flex items-center gap-1.5 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2">
            <Crown className="w-3.5 h-3.5" />
            <span>VIP Streaming Pass</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
            Choose Your Streaming Plan
          </h2>
          <p className="text-xs text-cine-muted mt-1">
            Unlock 4K Ultra HD resolution, multi-screen streaming, and exclusive premieres.
          </p>

          {/* Payment Method Switcher Tabs (Only if both or either are enabled) */}
          {hasOnlineGateways && hasManualPayments && (
            <div className="inline-flex items-center bg-black/50 p-1 rounded-2xl border border-cine-border mt-4">
              <button
                type="button"
                onClick={() => setActiveTab('online')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'online'
                    ? 'bg-cine-red text-white shadow-lg'
                    : 'text-cine-muted hover:text-white'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Instant Card / Online</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('local')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'local'
                    ? 'bg-amber-500 text-black shadow-lg font-black'
                    : 'text-cine-muted hover:text-white'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>Manual & Bank Transfer</span>
              </button>
            </div>
          )}
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-center text-sm font-bold animate-pulse">
            {successMsg}
          </div>
        )}

        {/* TAB 1: ONLINE PLANS GRID */}
        {activeTab === 'online' && hasOnlineGateways && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan._id}
                className={`relative rounded-2xl p-6 border flex flex-col justify-between transition-all duration-300 ${
                  plan.isPopular
                    ? 'bg-gradient-to-b from-cine-red/20 to-cine-card border-cine-red shadow-2xl shadow-cine-red/20 scale-105'
                    : 'bg-cine-card border-cine-border hover:border-white/20'
                }`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase px-3 py-1 rounded-full shadow-md ${
                      plan.isPopular ? 'bg-cine-red text-white' : 'bg-white/20 text-white'
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div>
                  <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
                  <p className="text-xs text-cine-muted mb-4">{plan.description}</p>

                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-3xl font-black text-white">${plan.price}</span>
                    <span className="text-xs text-cine-muted">/{plan.interval}</span>
                  </div>

                  <div className="space-y-2.5 border-t border-cine-border/60 pt-4 mb-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Monitor className="w-3.5 h-3.5 text-amber-400" />
                      <span>Resolution: {plan.resolution || '1080p FHD'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                      <span>{plan.maxScreens || 1} Concurrent {plan.maxScreens === 1 ? 'Screen' : 'Screens'}</span>
                    </div>
                    {plan.features?.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => initiatePlanSelection(plan)}
                  disabled={subscribingId === plan._id}
                  className={`w-full py-3 rounded-xl font-bold text-xs transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer ${
                    plan.isPopular
                      ? 'bg-cine-red hover:bg-red-700 text-white glow-sapphire'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-cine-border'
                  }`}
                >
                  {subscribingId === plan._id ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Choose {plan.name}</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: DYNAMIC MANUAL & BANK TRANSFERS */}
        {(activeTab === 'local' || (!hasOnlineGateways && hasManualPayments)) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-black/40 border border-cine-border rounded-2xl p-6">
            {/* Left: Accounts Instructions */}
            <div className="space-y-4">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Landmark className="w-4 h-4 text-amber-400" />
                Select Payment Method & View Details
              </h3>

              {/* Methods selector pills */}
              <div className="flex flex-wrap gap-2">
                {activeManualMethods.map((m) => {
                  const isSelected = (currentManualMethod?.id === m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMethodId(m.id);
                      }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md'
                          : 'bg-black/30 border-cine-border text-cine-muted hover:text-white'
                      }`}
                    >
                      {m.logoUrl ? (
                        <img src={m.logoUrl} alt="" className="w-4 h-4 rounded object-contain" />
                      ) : (
                        <Landmark className="w-3.5 h-3.5" />
                      )}
                      <span>{m.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Method Details Box */}
              {currentManualMethod && (
                <div className="bg-cine-surface border border-cine-border rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {currentManualMethod.logoUrl && (
                        <img src={currentManualMethod.logoUrl} alt="" className="w-6 h-6 rounded object-contain bg-white/5 p-0.5" />
                      )}
                      <span className="text-sm font-bold text-white">{currentManualMethod.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(currentManualMethod.instructions, `${currentManualMethod.name} Details`)}
                      className="text-[11px] font-bold text-amber-400 hover:text-white flex items-center gap-1 cursor-pointer bg-amber-400/10 px-2.5 py-1 rounded-lg border border-amber-400/20 transition-colors"
                    >
                      <Copy className="w-3 h-3" /> Copy Details
                    </button>
                  </div>

                  <pre className="text-xs text-amber-300 bg-black/60 p-3 rounded-xl font-mono whitespace-pre-wrap select-all border border-white/5 leading-relaxed">
                    {currentManualMethod.instructions || 'Transfer details will appear here.'}
                  </pre>

                  <div className="text-[11px] text-cine-muted flex items-center gap-1.5">
                    <ShieldCheck className="w-3 h-3 text-amber-400" />
                    <span>
                      Required verification proof: <strong className="text-white">
                        {currentManualMethod.requirementType === 'both'
                          ? 'Screenshot / PDF Receipt AND Reference Number'
                          : currentManualMethod.requirementType === 'screenshot'
                          ? 'Screenshot or PDF Receipt File'
                          : 'Transaction Reference Number'}
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Verification Form */}
            <form onSubmit={handleLocalPaymentSubmit} className="space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Send className="w-4 h-4 text-cine-red" />
                  Submit Payment Verification
                </h3>

                {/* Select Plan */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Select VIP Plan *</label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full bg-cine-surface border border-cine-border rounded-xl px-3 py-2 text-xs text-white font-bold outline-none focus:border-cine-red"
                  >
                    {plans.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} - ${p.price} / {p.interval} ({p.resolution || 'HD'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sender Full Name */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Sender Full Name (Optional)</label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Name appearing on bank account / receipt"
                    className="w-full bg-cine-surface border border-cine-border rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cine-red"
                  />
                </div>

                {/* Transaction Reference / Code */}
                {(currentManualMethod?.requirementType === 'both' || currentManualMethod?.requirementType === 'text') && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Transaction Reference / Transfer Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="e.g. CIH-93821048 or TxID or Receipt #"
                      className="w-full bg-cine-surface border border-cine-border rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cine-red font-mono"
                    />
                  </div>
                )}

                {/* File Proof Upload (Images & PDF) */}
                {(currentManualMethod?.requirementType === 'both' || currentManualMethod?.requirementType === 'screenshot') && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Attach Receipt Proof (PNG, JPG, WEBP, or PDF) *
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-cine-border hover:border-amber-400 bg-cine-surface p-3 rounded-xl cursor-pointer transition-colors text-xs text-slate-300 hover:text-white">
                        <Paperclip className="w-4 h-4 text-amber-400" />
                        <span>{receiptFileName ? receiptFileName : 'Click to attach image or PDF receipt'}</span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleReceiptUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {uploadingReceipt && (
                      <span className="text-[10px] text-amber-400 mt-1 block animate-pulse">Uploading file...</span>
                    )}
                    {receiptUrl && !uploadingReceipt && (
                      <span className="text-[10px] text-emerald-400 mt-1 block flex items-center gap-1 font-bold">
                        <Check className="w-3 h-3" /> Receipt attached successfully
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingLocal || uploadingReceipt}
                className="w-full py-3 rounded-xl font-bold text-xs bg-amber-500 hover:bg-amber-400 text-black transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {submittingLocal ? (
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Submit for VIP Activation
              </button>
            </form>
          </div>
        )}

        {/* If no payment gateways are enabled */}
        {!hasOnlineGateways && !hasManualPayments && (
          <div className="text-center py-12 text-cine-muted text-xs border border-dashed border-cine-border rounded-2xl">
            Payment gateways are currently undergoing scheduled maintenance. Please contact customer support.
          </div>
        )}

        {/* Payment Gateway Selection Overlay */}
        {selectedPlanForGateway && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in rounded-3xl">
            <div className="bg-cine-surface border border-cine-border p-6 rounded-2xl w-full max-w-sm relative">
              <button
                onClick={() => setSelectedPlanForGateway(null)}
                className="absolute top-4 right-4 text-cine-muted hover:text-white bg-white/5 p-1 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-xl font-black text-white mb-1">Select Gateway</h3>
              <p className="text-xs text-cine-muted mb-6">Choose how you want to pay for {selectedPlanForGateway.name} (${selectedPlanForGateway.price})</p>
              
              <div className="space-y-3">
                {settings?.isStripeEnabled && (
                  <button onClick={() => handleSubscribe(selectedPlanForGateway, 'stripe')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer">
                    <span className="font-bold text-sm text-white">Stripe</span>
                    <CreditCard className="w-4 h-4 text-cine-muted" />
                  </button>
                )}
                {settings?.isPaypalEnabled && (
                  <button onClick={() => handleSubscribe(selectedPlanForGateway, 'paypal')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer">
                    <span className="font-bold text-sm text-blue-400">PayPal</span>
                    <CreditCard className="w-4 h-4 text-cine-muted" />
                  </button>
                )}
                {settings?.isRazorpayEnabled && (
                  <button onClick={() => handleSubscribe(selectedPlanForGateway, 'razorpay')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer">
                    <span className="font-bold text-sm text-cyan-400">Razorpay</span>
                    <CreditCard className="w-4 h-4 text-cine-muted" />
                  </button>
                )}
                {settings?.isCashfreeEnabled && (
                  <button onClick={() => handleSubscribe(selectedPlanForGateway, 'cashfree')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer">
                    <span className="font-bold text-sm text-orange-400">Cashfree</span>
                    <CreditCard className="w-4 h-4 text-cine-muted" />
                  </button>
                )}
                {settings?.isPayuEnabled && (
                  <button onClick={() => handleSubscribe(selectedPlanForGateway, 'payu')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer">
                    <span className="font-bold text-sm text-green-400">PayU</span>
                    <CreditCard className="w-4 h-4 text-cine-muted" />
                  </button>
                )}
                {settings?.isFlutterwaveEnabled && (
                  <button onClick={() => handleSubscribe(selectedPlanForGateway, 'flutterwave')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer">
                    <span className="font-bold text-sm text-amber-400">Flutterwave</span>
                    <CreditCard className="w-4 h-4 text-cine-muted" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
