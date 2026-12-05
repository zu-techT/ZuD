import React, { useState, useEffect } from 'react';
import { Database, Globe, User, CheckCircle, Eye, EyeOff, Loader2, ArrowRight, Lock } from 'lucide-react';
import { api } from '../services/api';
import toast from 'react-hot-toast';

export default function InstallPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [dbSuccess, setDbSuccess] = useState(false);
  const [dbName, setDbName] = useState('');

  // Form States (4-Step Clean Setup)
  const [formData, setFormData] = useState({
    mongoUri: '',
    siteName: 'Dramora',
    siteUrl: window.location.origin,
    email: '',
    username: 'admin',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  // Auto-detect MongoDB URI directly from .env on load
  useEffect(() => {
    window.__setInstallStep = (s) => setStep(s);
    api.client.get('/install/status').then((res) => {
      if (res.data?.envMongoUri) {
        setIsEnvDb(true);
        setFormData((prev) => ({
          ...prev,
          mongoUri: res.data.envMongoUri,
        }));
      }
    }).catch(() => {});
  }, []);

  const handleTestDatabase = async () => {
    if (!formData.mongoUri) return toast.error('MongoDB URI not found in .env.');
    setLoading(true);
    try {
      const res = await api.client.post('/install/test-db', { mongoUri: formData.mongoUri });
      if (res.data?.success) {
        setDbSuccess(true);
        setDbName(res.data.dbName || 'dramora_db');
        toast.success('Database Connected Successfully!');
      } else {
        setDbSuccess(false);
        toast.error('Connection failed.');
      }
    } catch (err) {
      setDbSuccess(false);
      const msg = err.data?.message || err.response?.data?.message || err.message || 'Failed to connect to database.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFinishSetup = async () => {
    if (formData.password !== formData.confirmPassword) {
      return toast.error('Passwords do not match!');
    }
    if (!formData.email || !formData.username || !formData.password) {
      return toast.error('Please fill all admin fields.');
    }

    setLoading(true);
    try {
      const res = await api.client.post('/install/setup', formData);
      if (res.data?.success) {
        setStep(4);
      } else {
        toast.error(res.data?.message || 'Installation failed.');
      }
    } catch (err) {
      const msg = err.data?.message || err.response?.data?.message || err.message || 'Installation failed.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cine-dark text-white flex items-center justify-center p-4 font-sans">
      <div className="max-w-3xl w-full bg-cine-surface border border-cine-border rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-primary/20 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center mb-10">
          <h1 className="text-3xl font-black mb-2 flex items-center justify-center gap-2">
            <span className="text-brand-primary">Dramora</span> Installer
          </h1>
          <p className="text-sm text-cine-muted">Set up your streaming platform in 4 easy steps.</p>
        </div>

        {/* Steps Indicator (1 to 4) */}
        <div className="flex items-center justify-between mb-8 px-8 relative">
          <div className="absolute left-12 right-12 top-1/2 -translate-y-1/2 h-0.5 bg-white/10 z-0" />
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${step >= s ? 'bg-brand-primary text-white' : 'bg-cine-dark border border-white/20 text-cine-muted'}`}>
              {step > s ? <CheckCircle className="w-5 h-5" /> : s}
            </div>
          ))}
        </div>

        {/* Step 1: Database Setup (Locked from .env) */}
        {step === 1 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-6">
              <Database className="w-12 h-12 text-brand-primary mx-auto mb-3" />
              <h2 className="text-xl font-bold">Database Setup</h2>
              <p className="text-xs text-cine-muted">Connection URI is automatically detected and locked from your .env file.</p>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  MongoDB URI *
                  <Lock className="w-3.5 h-3.5 text-brand-primary" />
                </label>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <CheckCircle className="w-3 h-3 text-emerald-400" /> Auto-detected from .env (Locked)
                </span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={formData.mongoUri || 'mongodb://localhost:27017/dramora'}
                  readOnly={true}
                  placeholder="mongodb://localhost:27017/dramora"
                  className="w-full bg-black/60 border border-brand-primary/40 text-slate-200 rounded-xl p-3.5 pr-10 text-sm outline-none transition-colors font-mono cursor-not-allowed select-none"
                />
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-primary">
                  <Lock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-[11px] text-cine-muted mt-2 flex items-center gap-1.5">
                🔒 Loaded securely from <span className="font-mono text-brand-primary">.env</span> file. Manual modifications in installer are disabled for production integrity.
              </p>
            </div>

            {dbSuccess ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl flex items-center gap-3 text-emerald-400">
                <CheckCircle className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-sm font-bold">Connection Successful!</div>
                  <div className="text-xs opacity-80">Database connected: {dbName}</div>
                </div>
              </div>
            ) : (
              <button
                onClick={handleTestDatabase}
                disabled={loading || !formData.mongoUri}
                className="w-full bg-brand-primary hover:bg-brand-hover text-white font-bold py-3.5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Test Database Connection'}
              </button>
            )}

            {dbSuccess && (
              <button
                onClick={() => setStep(2)}
                className="w-full bg-brand-primary hover:bg-brand-hover text-white font-bold py-3.5 rounded-xl shadow-lg glow-sapphire transition-all flex items-center justify-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Step 2: Website Settings */}
        {step === 2 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-6">
              <Globe className="w-12 h-12 text-sky-400 mx-auto mb-3" />
              <h2 className="text-xl font-bold">Website Information</h2>
              <p className="text-xs text-cine-muted">General settings for your streaming platform.</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">Website Name *</label>
                <input
                  type="text"
                  value={formData.siteName}
                  onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-3.5 text-sm outline-none focus:border-brand-primary transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">Site Public URL *</label>
                <input
                  type="url"
                  value={formData.siteUrl}
                  onChange={(e) => setFormData({ ...formData, siteUrl: e.target.value })}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-3.5 text-sm outline-none focus:border-brand-primary transition-colors"
                />
              </div>
            </div>

            <button
              onClick={() => setStep(3)}
              disabled={!formData.siteName || !formData.siteUrl}
              className="w-full bg-brand-primary hover:bg-brand-hover text-white font-bold py-3.5 rounded-xl shadow-lg glow-sapphire transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 3: Admin Account */}
        {step === 3 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-6">
              <User className="w-12 h-12 text-amber-500 mx-auto mb-3" />
              <h2 className="text-xl font-bold">Admin Account</h2>
              <p className="text-xs text-cine-muted">Create the main Super Admin account to manage your site.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">Admin Username *</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-3.5 text-sm outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">Admin Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-3.5 text-sm outline-none focus:border-amber-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-3.5 text-sm outline-none focus:border-amber-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">Confirm Password *</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="w-full bg-black/40 border border-cine-border rounded-xl p-3.5 text-sm outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            <button
              onClick={handleFinishSetup}
              disabled={loading || !formData.email || !formData.password || !formData.confirmPassword}
              className="w-full bg-brand-primary hover:bg-brand-hover text-white font-bold py-3.5 rounded-xl shadow-lg glow-sapphire transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Finish Installation'}
            </button>
          </div>
        )}

        {/* Step 4: Installation Complete */}
        {step === 4 && (
          <div className="space-y-8 animate-fade-in text-center py-6">
            <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20 mb-2">
              <CheckCircle className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-3xl font-black mb-2">Installation Successful!</h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                Dramora has been successfully installed. The setup wizard is now permanently locked for security.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="bg-white/10 hover:bg-white/20 text-white font-bold py-3.5 px-8 rounded-xl transition-all"
              >
                Go to Website
              </a>
              <a
                href="/admin"
                target="_blank"
                rel="noreferrer"
                className="bg-brand-primary hover:bg-brand-hover text-white font-bold py-3.5 px-8 rounded-xl shadow-lg glow-sapphire transition-all"
              >
                Go to Admin Panel
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
