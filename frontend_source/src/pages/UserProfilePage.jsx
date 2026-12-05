import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import { User, Shield, Smartphone, Laptop, Tv, LogOut, Trash2, Lock, Globe, Crown, CheckCircle, AlertTriangle, RefreshCw, Camera, Calendar, X, Receipt, Clock, ExternalLink, FileText, XCircle } from 'lucide-react';

const PRESET_AVATARS = [
  '/uploads/images/avatars/avatar-1.svg',
  '/uploads/images/avatars/avatar-2.svg',
  '/uploads/images/avatars/avatar-3.svg',
  '/uploads/images/avatars/avatar-4.svg',
  '/uploads/images/avatars/avatar-5.svg',
  '/uploads/images/avatars/avatar-6.svg',
];

import { useTranslation } from '../context/LanguageContext';

export default function UserProfilePage({ onOpenPlans }) {
  const { user, logout, updateUserProfile } = useAuth();
  const { t, currentLang, languages: dynamicLanguages, setLanguage } = useTranslation();
  const navigate = useNavigate();

  // Active Tabs: 'overview', 'subscription', 'devices', 'settings', 'security'
  const [activeTab, setActiveTab] = useState('overview');

  // Subscription state
  const [subscription, setSubscription] = useState(null);
  const [loadingSub, setLoadingSub] = useState(true);

  // Devices state
  const [deviceData, setDeviceData] = useState({ devices: [], maxScreens: 1, activeScreens: 0, planName: 'Free Account' });
  const [loadingDevices, setLoadingDevices] = useState(true);
  const [revokingId, setRevokingId] = useState(null);

  // Profile Edit state
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [selectedLang, setSelectedLang] = useState('en');
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Delete Account modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteCountdown, setDeleteCountdown] = useState(10);

  // Offline Payment History state
  const [offlinePayments, setOfflinePayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // 10-second countdown effect for delete modal
  useEffect(() => {
    let timer;
    if (isDeleteModalOpen) {
      setDeleteCountdown(10);
      timer = setInterval(() => {
        setDeleteCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setDeleteCountdown(10);
      setDeleteConfirmation('');
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isDeleteModalOpen]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEditName(user.name || '');
    setEditAvatar(user.avatar || PRESET_AVATARS[0]);
    setSelectedLang(user.preferredLanguage || 'en');
    loadSubscription();
    loadDevices();
    loadPayments();
  }, [user]);

  const loadSubscription = async () => {
    setLoadingSub(true);
    try {
      const res = await api.getMySubscription();
      setSubscription(res.data || null);
    } catch (err) {
      console.error('Failed to load subscription:', err);
    } finally {
      setLoadingSub(false);
    }
  };

  const loadPayments = async () => {
    setLoadingPayments(true);
    try {
      const res = await api.getMyOfflinePayments();
      setOfflinePayments(res.data || []);
    } catch (err) {
      console.error('Failed to load payment history:', err);
    } finally {
      setLoadingPayments(false);
    }
  };

  const loadDevices = async () => {
    setLoadingDevices(true);
    try {
      const res = await api.getDevices();
      setDeviceData(res.data || { devices: [], maxScreens: 1, activeScreens: 0, planName: 'Free Account' });
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: editName,
        avatar: editAvatar,
        preferredLanguage: selectedLang,
      });
      if (updateUserProfile) {
        updateUserProfile(res.data);
      }
      toast.success('Profile settings updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setSavingPassword(true);
    try {
      await api.updateProfile({
        oldPassword,
        newPassword,
      });
      toast.success('Password changed successfully!');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeDevice = async (deviceId) => {
    setRevokingId(deviceId);
    try {
      await api.revokeDevice(deviceId);
      toast.success('Device session disconnected.');
      loadDevices();
    } catch (err) {
      toast.error(err.message || 'Failed to disconnect device');
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOtherDevices = async () => {
    if (!window.confirm('Log out of all other devices except your current browser?')) return;
    try {
      await api.revokeAllOtherDevices();
      toast.success('All other devices have been logged out.');
      loadDevices();
    } catch (err) {
      toast.error(err.message || 'Failed to log out devices');
    }
  };

  const handleCancelSubscription = async () => {
    if (!window.confirm('Are you sure you want to cancel your VIP subscription? Your perks will remain active until the end of your billing period.')) return;
    try {
      await api.cancelSubscription();
      toast.success('Subscription canceled.');
      loadSubscription();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel subscription');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation.trim().toUpperCase() !== 'DELETE') {
      toast.error('Please type DELETE to confirm account deletion');
      return;
    }

    setDeletingAccount(true);
    try {
      await api.deleteAccount();
      toast.success('Your account has been permanently deleted.');
      logout();
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Failed to delete account');
    } finally {
      setDeletingAccount(false);
      setIsDeleteModalOpen(false);
    }
  };

  const getDeviceIcon = (type) => {
    switch (type) {
      case 'android':
      case 'ios':
        return <Smartphone className="w-5 h-5 text-emerald-400" />;
      case 'tv':
        return <Tv className="w-5 h-5 text-sky-400" />;
      default:
        return <Laptop className="w-5 h-5 text-blue-400" />;
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-cine-dark text-white pt-24 pb-16 px-4 md:px-12 max-w-6xl mx-auto">
      {/* 1. Header Profile Banner */}
      <div className="bg-gradient-to-r from-cine-surface via-cine-surface to-red-950/30 border border-cine-border rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden mb-8">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cine-red/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          <div className="relative group">
            <img
              src={editAvatar}
              alt={user.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-white/20 shadow-xl"
            />
            <button
              onClick={() => setIsAvatarModalOpen(true)}
              className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 transition-opacity text-xs font-bold text-white cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>Change</span>
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mb-1">
              <h1 className="text-2xl sm:text-3xl font-black text-white">{user.name}</h1>
              {subscription ? (
                <span className="bg-gradient-to-r from-amber-400 to-amber-600 text-black font-black text-xs px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg">
                  <Crown className="w-3.5 h-3.5" /> VIP {subscription.plan?.name || 'MEMBER'}
                </span>
              ) : (
                <span className="bg-white/10 text-cine-muted font-bold text-xs px-3 py-1 rounded-full">
                  Free Account
                </span>
              )}
              {user.role === 'admin' && (
                <span className="bg-cine-red/20 text-cine-red border border-cine-red/40 font-bold text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Admin
                </span>
              )}
            </div>

            <p className="text-sm text-cine-muted mb-4">{user.email}</p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-300">
              <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                <Calendar className="w-3.5 h-3.5 text-cine-muted" />
                <span>Joined {new Date(user.createdAt || Date.now()).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>{deviceData.activeScreens} / {deviceData.maxScreens} Devices Active</span>
              </div>
            </div>
          </div>

          {/* Quick Action Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onOpenPlans && onOpenPlans()}
              className="bg-gradient-to-r from-cine-red to-red-700 hover:from-red-600 hover:to-red-800 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-lg glow-sapphire flex items-center gap-2 transition-all cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              <span>{subscription ? 'Manage VIP Plan' : 'Upgrade to VIP'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-cine-border pb-3 mb-8 overflow-x-auto">
        {[
          { id: 'overview', label: 'Membership & Plan', icon: Crown },
          {
            id: 'billing',
            label: 'Payment History',
            icon: Receipt,
            badge: offlinePayments.filter((p) => p.status === 'pending').length > 0
              ? `${offlinePayments.filter((p) => p.status === 'pending').length} Pending`
              : null,
          },
          { id: 'devices', label: 'Connected Devices', icon: Smartphone, badge: `${deviceData.activeScreens}/${deviceData.maxScreens}` },
          { id: 'settings', label: 'Account & Language', icon: Globe },
          { id: 'security', label: 'Security & Password', icon: Lock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-cine-red text-white shadow-lg glow-sapphire'
                  : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${isSelected ? 'bg-black/30 text-white' : 'bg-white/10 text-cine-muted'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Tab Contents */}

      {/* TAB 1: MEMBERSHIP & PLAN */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 sm:p-8 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              Current Subscription Details
            </h2>
            <p className="text-xs text-cine-muted mb-6">Manage your subscription perks, billing cycle, and screen allowances.</p>

            {loadingSub ? (
              <div className="py-12 flex justify-center">
                <div className="w-8 h-8 border-3 border-cine-red border-t-transparent rounded-full animate-spin" />
              </div>
            ) : subscription ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <span className="text-xs text-cine-muted block mb-1">Active Plan</span>
                    <span className="text-xl font-black text-white">{subscription.plan?.name}</span>
                    <span className="text-xs text-amber-400 font-bold block mt-1">${subscription.plan?.price}/{subscription.plan?.interval}</span>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <span className="text-xs text-cine-muted block mb-1">Status & Renewal</span>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-sm font-bold text-emerald-400 uppercase">{subscription.status}</span>
                    </div>
                    <span className="text-xs text-slate-300 block mt-1">
                      Expires {new Date(subscription.endDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <span className="text-xs text-cine-muted block mb-1">Screens & Quality</span>
                    <span className="text-sm font-bold text-white block">
                      {subscription.plan?.maxScreens || 2} Devices Simultaneously
                    </span>
                    <span className="text-xs text-cine-muted block mt-1">
                      {subscription.plan?.resolution || '1080p FHD'} Quality • {subscription.plan?.adFree ? '100% Ad-Free' : 'Standard'}
                    </span>
                  </div>
                </div>

                {/* Plan Perks Included */}
                {subscription.plan?.features && (
                  <div className="bg-white/5 border border-cine-border rounded-2xl p-5">
                    <h3 className="text-xs font-black uppercase text-slate-300 tracking-wider mb-3">Included in your plan:</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {subscription.plan.features.map((perk, i) => (
                        <div key={i} className="flex items-center gap-2 text-slate-200">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{perk}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-cine-border">
                  <button
                    onClick={() => onOpenPlans && onOpenPlans()}
                    className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    Change / Upgrade Plan
                  </button>
                  <button
                    onClick={handleCancelSubscription}
                    className="text-red-400 hover:text-red-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel Membership
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white/5 border border-cine-border rounded-2xl p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-cine-red/20 text-cine-red flex items-center justify-center mx-auto">
                  <Crown className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white">No Active VIP Subscription</h3>
                <p className="text-xs text-cine-muted max-w-md mx-auto">
                  You are currently on the free limited tier. Unlock unlimited 4K streaming, multi-device access, and zero ads by choosing a plan.
                </p>
                <button
                  onClick={() => onOpenPlans && onOpenPlans()}
                  className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Crown className="w-4 h-4" />
                  <span>Explore VIP Plans</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: PAYMENT HISTORY & INVOICES */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-amber-400" />
                  Manual & Offline Payment History
                </h2>
                <p className="text-xs text-cine-muted mt-0.5">
                  Track the verification status of your bank transfers, cash payments, or crypto transactions.
                </p>
              </div>
              <button
                onClick={loadPayments}
                disabled={loadingPayments}
                className="bg-white/5 hover:bg-white/10 text-white text-xs font-bold px-3 py-2 rounded-xl border border-cine-border flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingPayments ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loadingPayments ? (
              <div className="py-12 flex justify-center">
                <div className="w-8 h-8 border-3 border-cine-red border-t-transparent rounded-full animate-spin" />
              </div>
            ) : offlinePayments.length === 0 ? (
              <div className="bg-white/5 border border-cine-border rounded-2xl p-10 text-center space-y-3">
                <Receipt className="w-10 h-10 text-cine-muted mx-auto opacity-50" />
                <h3 className="text-sm font-bold text-white">No payment transactions yet</h3>
                <p className="text-xs text-cine-muted max-w-sm mx-auto">
                  When you submit an offline or manual payment proof, it will appear here with real-time verification status.
                </p>
                <button
                  onClick={() => onOpenPlans && onOpenPlans()}
                  className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Crown className="w-4 h-4" />
                  <span>View VIP Plans</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {offlinePayments.map((p) => (
                  <div
                    key={p._id}
                    className="bg-white/5 border border-cine-border rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-white/20 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      {p.methodLogo ? (
                        <img src={p.methodLogo} alt="" className="w-12 h-12 rounded-xl object-contain bg-white/5 p-1 border border-white/10 shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
                          <Receipt className="w-6 h-6 text-amber-400" />
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-white">{p.methodName || p.method}</h4>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 font-medium">
                            Plan: {p.plan?.name || 'VIP'}
                          </span>
                          <span className="text-xs font-black text-amber-400">
                            ${p.amount}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-cine-muted mt-1.5">
                          <span>Date: {new Date(p.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                          {p.transactionReference && (
                            <span className="font-mono bg-black/40 px-2 py-0.5 rounded border border-white/5">
                              Ref: {p.transactionReference}
                            </span>
                          )}
                        </div>
                        {p.status === 'rejected' && p.rejectionReason && (
                          <p className="text-xs text-red-400 mt-2 bg-red-500/10 border border-red-500/20 rounded-lg px-2.5 py-1">
                            Reason: {p.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                      {p.status === 'pending' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5 animate-spin" /> In Progress (Pending Admin Review)
                        </span>
                      )}
                      {p.status === 'approved' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                          <CheckCircle className="w-3.5 h-3.5" /> Approved & VIP Active
                        </span>
                      )}
                      {p.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5" /> Declined
                        </span>
                      )}

                      {p.receiptUrl && (
                        <a
                          href={p.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                          <ExternalLink className="w-3 h-3 text-cine-muted" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CONNECTED DEVICES */}
      {activeTab === 'devices' && (
        <div className="space-y-6">
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-emerald-400" />
                  Active Connected Devices
                </h2>
                <p className="text-xs text-cine-muted mt-0.5">
                  Your plan allows up to <span className="text-white font-bold">{deviceData.maxScreens} simultaneous device{deviceData.maxScreens > 1 ? 's' : ''}</span>. Manage your current sessions below.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={loadDevices}
                  disabled={loadingDevices}
                  className="bg-white/5 hover:bg-white/10 text-white text-xs font-bold px-3 py-2 rounded-xl border border-cine-border flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingDevices ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                {deviceData.devices.length > 1 && (
                  <button
                    onClick={handleRevokeAllOtherDevices}
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold px-3 py-2 rounded-xl border border-red-500/20 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out Other Devices</span>
                  </button>
                )}
              </div>
            </div>

            {/* Capacity Meter */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
              <div className="flex justify-between items-center text-xs font-bold mb-2">
                <span className="text-slate-300">Device Screen Allowance</span>
                <span className={deviceData.activeScreens >= deviceData.maxScreens ? 'text-amber-400' : 'text-emerald-400'}>
                  {deviceData.activeScreens} of {deviceData.maxScreens} screens used
                </span>
              </div>
              <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    deviceData.activeScreens >= deviceData.maxScreens ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, (deviceData.activeScreens / Math.max(1, deviceData.maxScreens)) * 100)}%` }}
                />
              </div>
            </div>

            {/* Devices List */}
            {loadingDevices ? (
              <div className="py-10 flex justify-center">
                <div className="w-8 h-8 border-3 border-cine-red border-t-transparent rounded-full animate-spin" />
              </div>
            ) : deviceData.devices.length === 0 ? (
              <div className="text-center py-10 text-xs text-cine-muted italic">
                No active device sessions found.
              </div>
            ) : (
              <div className="space-y-3">
                {deviceData.devices.map((d, index) => (
                  <div
                    key={d.deviceId || index}
                    className="bg-white/5 hover:bg-white/10 border border-cine-border rounded-2xl p-4 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                        {getDeviceIcon(d.deviceType)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-white truncate">{d.deviceName || 'Web Session'}</h4>
                          {index === 0 && (
                            <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded">
                              Current Session
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-cine-muted truncate mt-0.5">
                          IP: {d.ipAddress || 'Protected'} • Active {new Date(d.lastActive).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(d.lastActive).toLocaleDateString()})
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRevokeDevice(d.deviceId)}
                      disabled={revokingId === d.deviceId}
                      className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer shrink-0"
                      title="Disconnect device"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ACCOUNT & LANGUAGE */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 sm:p-8 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Globe className="w-5 h-5 text-cine-red" />
              Profile Details & Language Preferences
            </h2>
            <p className="text-xs text-cine-muted mb-6">Customize your display name, profile avatar, and UI language.</p>

            <form onSubmit={handleUpdateProfile} className="space-y-6 max-w-xl">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Display Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">{t('selectLanguage', 'Interface Language')}</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {dynamicLanguages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setSelectedLang(lang.code);
                        setLanguage(lang.code);
                      }}
                      className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        selectedLang === lang.code
                          ? 'border-cine-red bg-cine-red/10 text-white font-bold'
                          : 'border-cine-border bg-white/5 text-cine-muted hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="w-7 h-5 rounded overflow-hidden shrink-0 border border-white/20 bg-black/40 shadow-sm flex items-center justify-center">
                        <img
                          src={lang.flag || '/uploads/images/flags/us.svg'}
                          alt={lang.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/uploads/images/flags/us.svg';
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs truncate font-bold">{lang.name}</div>
                        <div className="text-[10px] text-cine-muted uppercase font-mono">{lang.country || lang.code}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Danger Zone: Delete Account */}
          <div className="bg-red-950/20 border border-red-500/30 rounded-3xl p-6 sm:p-8 shadow-xl">
            <h3 className="text-base font-bold text-red-400 flex items-center gap-2 mb-1">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Danger Zone - Permanent Account Deletion
            </h3>
            <p className="text-xs text-cine-muted mb-4 max-w-xl">
              Permanently delete your Dramora account, active subscriptions, and personal streaming history. This action cannot be undone.
            </p>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete My Account</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: SECURITY & PASSWORD */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 sm:p-8 shadow-xl max-w-xl">
            <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Lock className="w-5 h-5 text-cine-red" />
              Change Account Password
            </h2>
            <p className="text-xs text-cine-muted mb-6">Ensure your Dramora account is using a secure, strong password.</p>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {user.authProvider === 'local' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Current Password</label>
                  <input
                    type="password"
                    required
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer"
                >
                  {savingPassword ? 'Updating Password...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AVATAR SELECTION MODAL */}
      {isAvatarModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-white">Choose Profile Avatar</h3>
              <button
                onClick={() => setIsAvatarModalOpen(false)}
                className="text-cine-muted hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {PRESET_AVATARS.map((av, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setEditAvatar(av);
                    setIsAvatarModalOpen(false);
                  }}
                  className={`p-1 rounded-2xl border-2 transition-all cursor-pointer ${
                    editAvatar === av ? 'border-cine-red scale-105 shadow-lg glow-sapphire' : 'border-transparent hover:border-white/40'
                  }`}
                >
                  <img src={av} alt="Avatar" className="w-full h-20 rounded-xl object-cover" />
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-cine-border">
              <label className="block text-xs font-bold text-slate-300 mb-1">Or Paste Image URL</label>
              <input
                type="url"
                value={editAvatar}
                onChange={(e) => setEditAvatar(e.target.value)}
                placeholder="https://..."
                className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
              />
            </div>
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT CONFIRMATION MODAL */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-cine-surface border border-red-500/50 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold text-white">Are you absolutely sure?</h3>
              <p className="text-xs text-cine-muted mt-1">
                This action is irreversible. It will delete your account profile, cancel your active subscriptions, and clear your watchlist.
              </p>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1 font-bold">
                Type <span className="text-red-400 font-mono">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="DELETE"
                className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-sm text-white text-center font-bold outline-none focus:border-red-500"
              />
            </div>

            {deleteCountdown > 0 ? (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center justify-center gap-2.5 text-red-400 text-xs font-bold">
                <Clock className="w-4 h-4 animate-spin text-red-400" />
                <span>Security safety lock: Delete button available in {deleteCountdown}s...</span>
              </div>
            ) : null}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-cine-border text-xs font-bold text-cine-muted hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              {deleteCountdown > 0 ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-cine-muted cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Please wait ({deleteCountdown}s)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  disabled={deletingAccount || deleteConfirmation.trim().toUpperCase() !== 'DELETE'}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-xs font-bold text-white shadow-lg glow-sapphire transition-all cursor-pointer"
                >
                  {deletingAccount ? 'Deleting Account...' : 'Confirm Deletion'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
