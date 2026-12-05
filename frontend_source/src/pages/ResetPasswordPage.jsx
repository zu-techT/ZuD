import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Play, Lock, AlertCircle, CheckCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { api, getInitialSettings } from '../services/api';
import BrandText from '../components/common/BrandText';
import RecaptchaWidget from '../components/common/RecaptchaWidget';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [appSettings, setAppSettings] = useState(() => getInitialSettings() || {});

  useEffect(() => {
    document.title = 'Reset Password - Dramora';
    if (!appSettings?.siteName) {
      api.getSettings().then((res) => {
        if (res.data) setAppSettings(res.data);
      }).catch(() => {});
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetPassword(token, {
        password,
        recaptchaToken,
      });

      setSuccess(res.message || 'Password reset successful! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Invalid or expired password reset link. Please request a new one.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cine-dark flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cine-red/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-cine-surface/90 backdrop-blur-xl border border-cine-border rounded-3xl p-8 shadow-2xl relative z-10 animate-fade-in">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 font-black text-2xl tracking-wider text-white">
            {appSettings?.logoUrl ? (
              <img src={appSettings.logoUrl} alt={appSettings.siteName || 'Dramora'} style={{ maxHeight: '36px', maxWidth: '180px', objectFit: 'contain' }} className="h-9 max-w-[180px] object-contain" />
            ) : (
              <>
                <div className="w-9 h-9 rounded-xl bg-cine-red flex items-center justify-center shadow-lg glow-sapphire">
                  <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                </div>
                <BrandText name={appSettings?.siteName || 'Dramora'} />
              </>
            )}
          </Link>
          <h2 className="text-lg font-bold text-white mt-3">Create New Password</h2>
          <p className="text-xs text-cine-muted mt-0.5">Please choose a strong, secure password</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-500/15 border border-red-500/30 text-red-300 p-3.5 rounded-xl text-xs mb-4">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-4 rounded-2xl text-xs space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-400">
              <CheckCircle className="w-5 h-5" /> Password Updated!
            </div>
            <p className="leading-relaxed">{success}</p>
            <div className="pt-2">
              <Link
                to="/login"
                className="w-full inline-block text-center bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
              >
                Go to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 pr-10 text-sm text-white outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cine-muted hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm New Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-all"
              />
            </div>

            {/* Google reCAPTCHA Verification Widget */}
            {appSettings?.recaptcha?.enabled && appSettings?.recaptcha?.siteKey && appSettings.recaptcha.showOnForgotPassword !== false && (
              <RecaptchaWidget
                siteKey={appSettings.recaptcha.siteKey}
                version={appSettings.recaptcha.version || 'v2'}
                onVerify={(tok) => setRecaptchaToken(tok)}
                onExpire={() => setRecaptchaToken('')}
                action="resetpassword"
              />
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-gradient-to-r from-cine-red to-red-700 hover:from-red-600 hover:to-red-800 text-white font-bold py-3 rounded-xl shadow-lg glow-sapphire hover:scale-[1.02] transition-all text-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving Password...
                </>
              ) : (
                'Save New Password'
              )}
            </button>

            <div className="text-center pt-2">
              <Link to="/login" className="text-xs text-cine-muted hover:text-white transition-colors">
                ← Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
