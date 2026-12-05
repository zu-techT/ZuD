import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Play, AlertCircle, CheckCircle, Lock, Smartphone, X, Monitor, Laptop, Tv, ShieldAlert, LogOut, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, getInitialSettings } from '../services/api';
import BrandText from '../components/common/BrandText';
import RecaptchaWidget from '../components/common/RecaptchaWidget';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [appSettings, setAppSettings] = useState(() => getInitialSettings() || {});

  // Forgot Password State
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState('');

  // Device Limit State
  const [deviceLimitData, setDeviceLimitData] = useState(null);
  const [showDeviceLimitModal, setShowDeviceLimitModal] = useState(false);
  const [kickingDeviceId, setKickingDeviceId] = useState(null);

  // Social & Providers State
  const [authProviders, setAuthProviders] = useState(null);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const { login, register, phoneLogin, loginWithToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isForced = location.search.includes('forced=true');

  useEffect(() => {
    document.title = isRegister ? 'Create Account - Dramora' : 'Sign In - Dramora';

    // Handle OAuth Callback Redirect (e.g. ?token=XYZ or ?error=XYZ)
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const authError = params.get('error');

    if (authError) {
      setError(decodeURIComponent(authError));
    } else if (token) {
      setLoading(true);
      loginWithToken(token)
        .then((u) => {
          setSuccess('Social authentication successful! Redirecting...');
          setTimeout(() => {
            if (u?.role === 'admin') {
              navigate('/admin/overview');
            } else {
              navigate('/');
            }
          }, 800);
        })
        .catch((err) => {
          setError(err.message || 'Failed to authenticate with token.');
          setLoading(false);
        });
    }

    api.getAuthProviders()
      .then((res) => {
        if (res.data) setAuthProviders(res.data);
      })
      .catch((err) => console.error('Error fetching auth providers:', err));

    api.getSettings()
      .then((res) => {
        if (res.data) setAppSettings(res.data);
      })
      .catch((err) => console.error('Error fetching settings for reCAPTCHA:', err));
  }, [isRegister, location.search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const res = await register(name, email, password, { recaptchaToken });
        if (res.data?.role === 'admin') {
          setSuccess('Account created successfully! Redirecting...');
          setTimeout(() => navigate('/admin/overview'), 1200);
        } else {
          setSuccess('Account created successfully! Redirecting...');
          setTimeout(() => navigate('/'), 1000);
        }
      } else {
        const res = await login(email, password, { recaptchaToken });
        setSuccess('Logged in successfully! Redirecting...');
        setTimeout(() => {
          if (res.data?.role === 'admin') {
            navigate('/admin/overview');
          } else {
            navigate('/');
          }
        }, 1000);
      }
    } catch (err) {
      if (err.deviceLimitReached || err.data?.deviceLimitReached) {
        setDeviceLimitData({
          maxScreens: err.maxScreens || err.data?.maxScreens || 1,
          activeDevices: err.activeDevices || err.data?.activeDevices || [],
        });
        setShowDeviceLimitModal(true);
      } else {
        setError(err.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setForgotSuccess('');

    if (!forgotEmail || !forgotEmail.trim()) {
      setError('Please provide your registered email address.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await api.forgotPassword({
        email: forgotEmail.trim(),
        recaptchaToken,
      });
      setForgotSuccess(res?.message || 'Password reset link sent! Check your inbox.');
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to request password reset. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleKickDeviceAndLogin = async (deviceId) => {
    setKickingDeviceId(deviceId);
    setError('');
    try {
      const res = await login(email, password, { kickDeviceId: deviceId });
      setShowDeviceLimitModal(false);
      setSuccess('Signed in successfully! Redirecting...');
      setTimeout(() => {
        if (res.data?.role === 'admin') navigate('/admin/overview');
        else navigate('/');
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to disconnect device session.');
    } finally {
      setKickingDeviceId(null);
    }
  };

  const handleForceLogin = async () => {
    setKickingDeviceId('force');
    setError('');
    try {
      const res = await login(email, password, { force: true });
      setShowDeviceLimitModal(false);
      setSuccess('Signed in successfully! Redirecting...');
      setTimeout(() => {
        if (res.data?.role === 'admin') navigate('/admin/overview');
        else navigate('/');
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to force login.');
    } finally {
      setKickingDeviceId(null);
    }
  };

  const handleSocialLogin = async (provider) => {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await api.getOAuthUrl(provider);
      if (res.url) {
        window.location.href = res.url;
      } else {
        throw new Error(res.message || `${provider.toUpperCase()} authentication is not configured in Admin Settings.`);
      }
    } catch (err) {
      setError(err.message || `Failed to initiate ${provider.toUpperCase()} login. Please configure credentials in Admin Settings.`);
      setLoading(false);
    }
  };

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    if (!phoneNumber) return;
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await phoneLogin({
        phoneNumber,
        otpCode: otpCode || '123456',
        name: `User ${phoneNumber.slice(-4)}`,
      });

      setSuccess('Phone verified successfully! Redirecting...');
      setShowPhoneModal(false);
      setTimeout(() => {
        if (res.data?.role === 'admin') navigate('/admin/overview');
        else navigate('/');
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to authenticate phone number');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-cover bg-center" style={{
      backgroundImage: `url('/placeholder-backdrop.svg')`
    }}>
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-cine-dark/85 backdrop-blur-md" />

      {/* Auth Card */}
      <div className="relative z-10 w-full max-w-md bg-cine-surface/90 border border-cine-border rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
        {/* Brand */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-2xl font-black text-white group">
            {appSettings?.logoUrl ? (
              <img src={appSettings.logoUrl} alt={appSettings.siteName || 'Dramora'} style={{ maxHeight: '36px', maxWidth: '180px', objectFit: 'contain' }} className="h-9 max-w-[180px] object-contain" />
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cine-red to-red-800 flex items-center justify-center text-white glow-sapphire">
                  <Play className="w-4 h-4 fill-current" />
                </div>
                <BrandText name={appSettings?.siteName || 'Dramora'} />
              </>
            )}
          </Link>
          <h2 className="text-lg font-bold text-white mt-3">
            {isForgotPassword ? 'Reset Your Password' : isRegister ? 'Create Your Account' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-cine-muted mt-0.5">
            {isForgotPassword
              ? 'Enter your email to receive a password reset link'
              : 'Unlimited movies, TV shows & originals'}
          </p>
        </div>

        {/* Force Login Alert Banner */}
        {isForced && !isForgotPassword && (
          <div className="flex items-center gap-2.5 bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 p-3.5 rounded-2xl text-xs mb-5 animate-pulse">
            <Lock className="w-4 h-4 flex-shrink-0 text-yellow-400" />
            <span>
              {authProviders?.forceLoginMessage || 'Authentication Required: Please sign in or register to browse Dramora.'}
            </span>
          </div>
        )}

        {/* Tab Switcher */}
        {!isForgotPassword && (
          <div className="flex bg-white/5 p-1 rounded-full border border-cine-border mb-6">
            <button
              type="button"
              onClick={() => { setIsRegister(false); setError(''); setSuccess(''); }}
              className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                !isRegister ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsRegister(true); setError(''); setSuccess(''); }}
              className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                isRegister ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:text-white'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Alerts */}
        {error && (
          <div className="flex items-center gap-2 bg-red-500/15 border border-red-500/30 text-red-300 p-3 rounded-xl text-xs mb-4">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-3 rounded-xl text-xs mb-4">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Forgot Password View */}
        {isForgotPassword ? (
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
            {forgotSuccess ? (
              <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-4 rounded-2xl text-xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-400">
                  <CheckCircle className="w-5 h-5" /> Reset Link Sent!
                </div>
                <p className="leading-relaxed">{forgotSuccess}</p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setForgotSuccess('');
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
                  >
                    Return to Sign In
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Registered Email Address</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-all"
                  />
                  <p className="text-[11px] text-cine-muted mt-1">We will send you a secure link to reset your password.</p>
                </div>

                {/* Google reCAPTCHA Verification Widget for Forgot Password */}
                {appSettings?.recaptcha?.enabled && appSettings?.recaptcha?.siteKey && appSettings.recaptcha.showOnForgotPassword !== false && (
                  <RecaptchaWidget
                    siteKey={appSettings.recaptcha.siteKey}
                    version={appSettings.recaptcha.version || 'v2'}
                    onVerify={(tok) => setRecaptchaToken(tok)}
                    onExpire={() => setRecaptchaToken('')}
                    action="forgotpassword"
                  />
                )}

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full mt-2 bg-gradient-to-r from-cine-red to-red-700 hover:from-red-600 hover:to-red-800 text-white font-bold py-3 rounded-xl shadow-lg glow-sapphire hover:scale-[1.02] transition-all text-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  {forgotLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Sending Link...
                    </>
                  ) : (
                    'Send Password Reset Link'
                  )}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setError('');
                      setSuccess('');
                    }}
                    className="text-xs text-cine-muted hover:text-white transition-colors cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </>
            )}
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Standard Sign In / Register Form */}
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-all"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300">Password</label>
                {!isRegister && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setError('');
                      setSuccess('');
                      setForgotSuccess('');
                      setForgotEmail(email);
                    }}
                    className="text-xs text-cine-muted hover:text-cine-red transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-all"
              />
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-all"
                />
              </div>
            )}

            {/* Google reCAPTCHA Verification Widget */}
            {appSettings?.recaptcha?.enabled && appSettings?.recaptcha?.siteKey && (
              (isRegister && appSettings.recaptcha.showOnRegister !== false) ||
              (!isRegister && appSettings.recaptcha.showOnLogin !== false)
            ) && (
              <RecaptchaWidget
                siteKey={appSettings.recaptcha.siteKey}
                version={appSettings.recaptcha.version || 'v2'}
                onVerify={(tok) => setRecaptchaToken(tok)}
                onExpire={() => setRecaptchaToken('')}
                action={isRegister ? 'register' : 'login'}
              />
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-gradient-to-r from-cine-red to-red-700 hover:from-red-600 hover:to-red-800 text-white font-bold py-3 rounded-xl shadow-lg glow-sapphire hover:scale-[1.02] transition-all text-sm disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Processing...' : isRegister ? 'Create Account' : 'Sign In to Stream'}
            </button>
          </form>
        )}

        {/* Social Logins */}
        {!isForgotPassword && (authProviders?.google?.enabled || authProviders?.facebook?.enabled || authProviders?.twitter?.enabled || authProviders?.phone?.enabled) && (
          <div className="mt-6 space-y-3.5">
            <div className="relative flex items-center justify-center">
              <div className="border-t border-white/10 w-full" />
              <span className="bg-cine-surface px-3 text-[10px] font-extrabold uppercase tracking-widest text-cine-muted absolute">
                Or Continue With
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {authProviders?.google?.enabled && (
                <button
                  type="button"
                  onClick={() => handleSocialLogin('google')}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-cine-border hover:border-white/20 text-white py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  <span>Google</span>
                </button>
              )}

              {authProviders?.facebook?.enabled && (
                <button
                  type="button"
                  onClick={() => handleSocialLogin('facebook')}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-[#1877F2]/10 hover:bg-[#1877F2]/20 border border-[#1877F2]/30 text-white py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                >
                  <span className="w-4 h-4 rounded-full bg-[#1877F2] text-white flex items-center justify-center text-[10px] font-black">
                    f
                  </span>
                  <span>Facebook</span>
                </button>
              )}

              {authProviders?.twitter?.enabled && (
                <button
                  type="button"
                  onClick={() => handleSocialLogin('twitter')}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-cine-border hover:border-white/20 text-white py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                >
                  <span className="font-mono text-xs font-black">𝕏</span>
                  <span>Twitter</span>
                </button>
              )}

              {authProviders?.phone?.enabled && (
                <button
                  type="button"
                  onClick={() => setShowPhoneModal(true)}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Phone OTP</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="text-center mt-6">
          <Link to="/" className="text-xs text-cine-muted hover:text-white transition-colors">
            ← Return to Homepage
          </Link>
        </div>
      </div>

      {/* Phone OTP Modal */}
      {showPhoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl relative space-y-4">
            <button
              type="button"
              onClick={() => setShowPhoneModal(false)}
              className="absolute top-4 right-4 text-cine-muted hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Phone Authentication</h3>
              <p className="text-xs text-cine-muted">Enter your phone number to receive a verification code</p>
            </div>

            <form onSubmit={handlePhoneSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+1 234 567 8900"
                  className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none"
                />
              </div>

              {otpSent ? (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Verification Code (Test: 123456)</label>
                  <input
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-white/5 border border-cine-border focus:border-cine-red rounded-xl px-4 py-2.5 text-sm text-white font-mono tracking-widest text-center outline-none"
                  />
                </div>
              ) : null}

              <button
                type={otpSent ? 'submit' : 'button'}
                onClick={otpSent ? undefined : () => setOtpSent(true)}
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 text-white font-bold py-2.5 rounded-xl transition-all shadow cursor-pointer mt-2"
              >
                {loading ? 'Verifying...' : otpSent ? 'Verify & Sign In' : 'Send Verification SMS'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Concurrent Device Limit Exceeded Modal */}
      {showDeviceLimitModal && deviceLimitData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-lg bg-cine-surface border border-cine-border rounded-3xl shadow-2xl p-6 md:p-8 space-y-6">
            <button
              onClick={() => setShowDeviceLimitModal(false)}
              className="absolute top-5 right-5 text-cine-muted hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Screen Limit Reached</h3>
                <p className="text-xs text-cine-muted">
                  Your plan allows up to <span className="text-amber-400 font-bold">{deviceLimitData.maxScreens} simultaneous screen(s)</span>.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              You are currently streaming or signed in on all available devices. Disconnect one of your active sessions below to sign in on this device:
            </p>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {deviceLimitData.activeDevices.map((d, index) => {
                const isMobile = d.deviceType === 'mobile' || (d.deviceName || '').toLowerCase().includes('phone') || (d.deviceName || '').toLowerCase().includes('android') || (d.deviceName || '').toLowerCase().includes('ios');
                const isTv = d.deviceType === 'tv' || (d.deviceName || '').toLowerCase().includes('tv');
                return (
                  <div
                    key={d.deviceId || index}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-cine-border/70 hover:border-cine-border transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-cine-muted shrink-0">
                        {isTv ? <Tv className="w-4 h-4 text-sky-400" /> : isMobile ? <Smartphone className="w-4 h-4 text-emerald-400" /> : <Monitor className="w-4 h-4 text-blue-400" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-white truncate">{d.deviceName || 'Active Session'}</p>
                          <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-white/10 text-cine-muted">
                            {d.deviceType || 'web'}
                          </span>
                        </div>
                        <p className="text-[11px] text-cine-muted truncate">
                          {d.ipAddress ? `IP: ${d.ipAddress} • ` : ''}Last active: {d.lastActive ? new Date(d.lastActive).toLocaleDateString() : 'Just now'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleKickDeviceAndLogin(d.deviceId)}
                      disabled={!!kickingDeviceId}
                      className="ml-3 shrink-0 flex items-center gap-1.5 bg-cine-red/10 hover:bg-cine-red text-cine-red hover:text-white border border-cine-red/30 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {kickingDeviceId === d.deviceId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <LogOut className="w-3.5 h-3.5" />
                      )}
                      <span>Disconnect</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-cine-border/50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowDeviceLimitModal(false)}
                className="px-4 py-2 text-xs font-bold text-cine-muted hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleForceLogin}
                disabled={!!kickingDeviceId}
                className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-black text-xs px-4 py-2.5 rounded-xl shadow transition-all cursor-pointer disabled:opacity-50"
              >
                {kickingDeviceId === 'force' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Disconnect Oldest & Sign In</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
