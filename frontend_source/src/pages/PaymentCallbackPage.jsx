import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, ArrowRight, RefreshCw, Crown } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function PaymentCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const status = searchParams.get('status');
  const sessionId = searchParams.get('session_id');

  const [loading, setLoading] = useState(status === 'success');
  const [verified, setVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [planInfo, setPlanInfo] = useState(null);

  useEffect(() => {
    if (status === 'success' && sessionId) {
      verifyPayment();
    } else if (status === 'cancel') {
      setLoading(false);
    } else {
      setLoading(false);
      setErrorMsg('No payment session provided.');
    }
  }, [status, sessionId]);

  const verifyPayment = async () => {
    setLoading(true);
    try {
      const res = await api.verifySession(sessionId);
      if (res.success) {
        setVerified(true);
        setPlanInfo(res.data);
        toast.success('🎉 Payment confirmed! VIP Plan Activated.');
        await refreshUser();
      } else {
        setErrorMsg(res.message || 'Payment verification failed');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Payment verification error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-cine-surface border border-cine-border rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
        {loading && (
          <div className="py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-cine-red/10 border border-cine-red/30 flex items-center justify-center mx-auto text-cine-red animate-pulse">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <h2 className="text-xl font-black text-white">Verifying Payment...</h2>
            <p className="text-xs text-cine-muted">
              Securely confirming your transaction with Stripe. Please wait...
            </p>
          </div>
        )}

        {!loading && (verified || status === 'success') && (
          <div className="py-6 space-y-5 animate-fade-in">
            {/* Green glowing celebration icon */}
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/20">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                <Crown className="w-3.5 h-3.5" />
                VIP Activated Successfully
              </span>
              <h2 className="text-2xl font-black text-white">Payment Confirmed!</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                🎉 Welcome to Dramora VIP! Your subscription is now fully active. Enjoy unlimited ultra HD streaming, exclusive movies, and zero advertisements.
              </p>
            </div>

            <div className="pt-4 flex flex-col gap-3">
              <Link
                to="/browse"
                className="w-full bg-cine-red hover:bg-red-700 text-white font-bold text-sm py-3.5 rounded-xl shadow-lg glow-sapphire flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <span>Start Streaming Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/profile"
                className="w-full bg-white/5 hover:bg-white/10 text-white font-semibold text-xs py-3 rounded-xl border border-white/10 transition-colors"
              >
                View VIP Profile & Membership
              </Link>
            </div>
          </div>
        )}

        {!loading && (status === 'cancel' || errorMsg) && (
          <div className="py-6 space-y-5 animate-fade-in">
            {/* Red cancel / error icon */}
            <div className="w-20 h-20 rounded-full bg-sky-500/10 border border-sky-500/30 flex items-center justify-center mx-auto text-sky-400 shadow-lg shadow-rose-500/20">
              <XCircle className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-bold">
                Payment Not Completed
              </span>
              <h2 className="text-2xl font-black text-white">
                {status === 'cancel' ? 'Payment Cancelled' : 'Payment Failed'}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {errorMsg
                  ? errorMsg
                  : '❌ The transaction was cancelled and your account was not charged. You can retry at any time or choose another payment method.'}
              </p>
            </div>

            <div className="pt-4 flex flex-col gap-3">
              <Link
                to="/"
                className="w-full bg-white/10 hover:bg-white/15 text-white font-bold text-sm py-3.5 rounded-xl border border-white/20 flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Return to VIP Plans</span>
              </Link>
              <Link
                to="/"
                className="w-full text-cine-muted hover:text-white font-medium text-xs py-2 transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
