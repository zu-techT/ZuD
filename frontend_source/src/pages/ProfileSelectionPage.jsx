import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, PRESET_AVATARS, getInitialSettings } from '../services/api';
import BrandText from '../components/common/BrandText';
import { Plus, Pencil, Lock, Trash2, X, Check, Upload, ArrowLeft, ShieldCheck, Key, Play } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfileSelectionPage() {
  const { user, activeProfile, setActiveProfile, refreshUser } = useAuth();
  const navigate = useNavigate();

  const profiles = user?.profiles || [];

  // Manage Profiles mode
  const [isManageMode, setIsManageMode] = useState(false);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [pinChallengeProfile, setPinChallengeProfile] = useState(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formAvatar, setFormAvatar] = useState(PRESET_AVATARS[0]);
  const [formIsKids, setFormIsKids] = useState(false);
  const [formPin, setFormPin] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // PIN challenge states
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const fileInputRef = useRef(null);

  const openAddModal = () => {
    setFormName('');
    setFormAvatar(PRESET_AVATARS[(profiles.length % PRESET_AVATARS.length)]);
    setFormIsKids(false);
    setFormPin('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingProfile(p);
    setFormName(p.name);
    setFormAvatar(p.avatar);
    setFormIsKids(!!p.isKids);
    setFormPin(p.pin || '');
  };

  // Avatar custom upload
  const handleCustomAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, WEBP, SVG)');
      return;
    }
    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.uploadFile(formData, 'avatars');
      if (res.url) {
        setFormAvatar(res.url);
        toast.success('Custom avatar uploaded!');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to upload custom avatar');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Add Profile Submit
  const handleSaveNewProfile = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Please enter a profile name');
      return;
    }
    if (formPin && !/^\d{4}$/.test(formPin.trim())) {
      toast.error('PIN code must be exactly 4 digits');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createProfile({
        name: formName.trim(),
        avatar: formAvatar,
        isKids: formIsKids,
        pin: formPin.trim() || null,
      });
      if (res.success) {
        toast.success(`Profile "${formName.trim()}" created successfully!`);
        await refreshUser();
        setIsAddModalOpen(false);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to create profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Profile Submit
  const handleSaveEditProfile = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Profile name cannot be empty');
      return;
    }
    if (formPin && !/^\d{4}$/.test(formPin.trim())) {
      toast.error('PIN code must be exactly 4 digits');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.updateProfile(editingProfile._id, {
        name: formName.trim(),
        avatar: formAvatar,
        isKids: formIsKids,
        pin: formPin.trim() || '',
      });
      if (res.success) {
        toast.success('Profile updated successfully!');
        await refreshUser();
        // If this was activeProfile, update local active profile state as well
        if (activeProfile?._id === editingProfile._id) {
          setActiveProfile({ ...activeProfile, name: formName.trim(), avatar: formAvatar, isKids: formIsKids, pin: formPin.trim() || null });
        }
        setEditingProfile(null);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Profile Submit
  const handleDeleteProfile = async (profileId) => {
    if (!window.confirm('Are you sure you want to delete this profile? All watch history and personal recommendations will be permanently removed.')) {
      return;
    }
    try {
      const res = await api.deleteProfile(profileId);
      if (res.success) {
        toast.success('Profile deleted');
        if (activeProfile?._id === profileId) {
          setActiveProfile(null);
        }
        await refreshUser();
        setEditingProfile(null);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete profile');
    }
  };

  // Click on a Profile card
  const handleProfileClick = (p) => {
    if (isManageMode) {
      openEditModal(p);
      return;
    }

    // Check if profile has a PIN lock
    if (p.pin) {
      setPinChallengeProfile(p);
      setEnteredPin('');
      setPinError('');
      return;
    }

    // Direct activation
    setActiveProfile(p);
    navigate('/');
  };

  // Verify PIN challenge
  const handleVerifyPin = async (e) => {
    if (e) e.preventDefault();
    if (enteredPin.length !== 4) {
      setPinError('Please enter a 4-digit PIN');
      return;
    }

    try {
      const res = await api.verifyProfilePin(pinChallengeProfile._id, enteredPin);
      if (res.verified) {
        setActiveProfile(pinChallengeProfile);
        setPinChallengeProfile(null);
        navigate('/');
      }
    } catch (err) {
      setPinError('Incorrect PIN code. Please try again.');
      setEnteredPin('');
    }
  };

  return (
    <div className="min-h-screen bg-[#111] flex flex-col items-center justify-center relative p-6 select-none animate-in fade-in duration-300">
      {/* Top Brand Logo */}
      <div className="absolute top-8 left-8 flex items-center gap-2">
        {getInitialSettings()?.logoUrl ? (
          <img src={getInitialSettings().logoUrl} alt={getInitialSettings().siteName || 'Logo'} style={{ maxHeight: '32px', maxWidth: '150px', objectFit: 'contain' }} className="h-8 max-w-[150px] object-contain" />
        ) : (
          <>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cine-red to-red-800 flex items-center justify-center text-white glow-sapphire">
              <Play className="w-4 h-4 fill-current" />
            </div>
            <span className="text-xl font-black tracking-wider text-white">
              <BrandText name={getInitialSettings()?.siteName || 'Dramora'} />
            </span>
          </>
        )}
      </div>

      {/* Optional: Back to Browse button if already signed into a profile */}
      {activeProfile && (
        <button
          onClick={() => navigate('/')}
          className="absolute top-8 right-8 flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl transition-all border border-zinc-800"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Browse
        </button>
      )}

      {/* Heading */}
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-5xl text-white font-extrabold tracking-tight">
          {isManageMode ? 'Manage Profiles' : "Who's watching?"}
        </h1>
        <p className="text-xs md:text-sm text-zinc-400 mt-2">
          {isManageMode
            ? 'Select any profile below to edit avatar, name, or security PIN.'
            : 'Select your profile to resume watching with your personalized history.'}
        </p>
      </div>

      {/* Profiles Grid */}
      <div className="flex flex-wrap justify-center gap-6 md:gap-10 max-w-5xl px-4">
        {profiles.map((p) => (
          <div
            key={p._id}
            onClick={() => handleProfileClick(p)}
            className="flex flex-col items-center group cursor-pointer transition-transform duration-200 hover:scale-105"
          >
            <div className="relative w-28 h-28 md:w-36 md:h-36 rounded-2xl border-2 border-transparent group-hover:border-cine-red transition-all overflow-hidden bg-zinc-900 shadow-2xl">
              <img
                src={p.avatar || PRESET_AVATARS[0]}
                alt={p.name}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = PRESET_AVATARS[0]; }}
              />

              {/* Kids Badge */}
              {p.isKids && (
                <div className="absolute top-2 left-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shadow">
                  KIDS
                </div>
              )}

              {/* PIN Lock Indicator */}
              {p.pin && !isManageMode && (
                <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm p-1.5 rounded-lg text-amber-400 border border-amber-400/30">
                  <Lock className="w-3.5 h-3.5" />
                </div>
              )}

              {/* Manage Mode Overlay */}
              {isManageMode && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center text-white gap-1 group-hover:bg-black/40 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-white/20 border border-white/40 flex items-center justify-center group-hover:bg-cine-red group-hover:border-cine-red transition-all shadow-lg">
                    <Pencil className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200 mt-1">Edit</span>
                </div>
              )}
            </div>

            <span className="text-zinc-400 group-hover:text-white mt-3 text-sm md:text-base font-bold transition-colors truncate max-w-[120px]">
              {p.name}
            </span>
          </div>
        ))}

        {/* Add Profile Tile (Up to 4-5 profiles depending on Plan) */}
        {profiles.length < 5 && (
          <div
            onClick={openAddModal}
            className="flex flex-col items-center group cursor-pointer transition-transform duration-200 hover:scale-105"
          >
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-2xl border-2 border-dashed border-zinc-700 group-hover:border-white bg-zinc-900/50 flex flex-col items-center justify-center transition-all shadow-xl">
              <Plus className="w-10 h-10 text-zinc-500 group-hover:text-white transition-colors" />
            </div>
            <span className="text-zinc-500 group-hover:text-white mt-3 text-sm md:text-base font-bold transition-colors">
              Add Profile
            </span>
          </div>
        )}
      </div>

      {/* Manage Profiles / Done Toggle Button */}
      <div className="mt-14 flex items-center gap-4">
        <button
          onClick={() => setIsManageMode(!isManageMode)}
          className={`px-8 py-2.5 text-xs md:text-sm font-bold tracking-wider uppercase transition-all rounded-xl cursor-pointer ${
            isManageMode
              ? 'bg-white text-black hover:bg-zinc-200 shadow-xl'
              : 'border border-zinc-600 text-zinc-400 hover:text-white hover:border-white bg-transparent'
          }`}
        >
          {isManageMode ? 'Done' : 'Manage Profiles'}
        </button>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: ADD PROFILE                                     */}
      {/* ======================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-xl p-6 md:p-8 shadow-2xl overflow-y-auto max-h-[92vh] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-cine-border mb-6">
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-cine-red" /> Add Profile
              </h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewProfile} className="space-y-6">
              {/* Profile Name & Avatar Preview */}
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden border-2 border-cine-red bg-zinc-900 shadow-xl shrink-0">
                  <img src={formAvatar} alt="Selected Avatar" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-zinc-300 mb-1.5">Profile Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    placeholder="e.g. John, Mom, Kids Room"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-white/5 border border-cine-border rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-cine-red font-semibold"
                    autoFocus
                  />
                </div>
              </div>

              {/* Avatar Selector Gallery */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-zinc-300">Choose Streaming Avatar</label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                    className="text-[11px] font-bold text-cine-red hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> {isUploadingAvatar ? 'Uploading...' : 'Upload Custom Image'}
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleCustomAvatarUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-5 md:grid-cols-10 gap-2.5 max-h-48 overflow-y-auto p-2 bg-black/40 border border-cine-border/50 rounded-2xl">
                  {PRESET_AVATARS.map((avUrl, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setFormAvatar(avUrl)}
                      className={`w-10 h-10 md:w-11 md:h-11 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        formAvatar === avUrl ? 'border-cine-red scale-110 shadow-lg glow-sapphire' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={avUrl} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Kids Profile Switch */}
              <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-cine-border">
                <div>
                  <h4 className="text-xs font-bold text-white">Kids Profile?</h4>
                  <p className="text-[11px] text-zinc-400">Only show child-safe movies and family series under age 12.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsKids}
                    onChange={(e) => setFormIsKids(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Profile PIN Lock */}
              <div className="bg-white/5 p-4 rounded-2xl border border-cine-border space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Profile Security PIN (Optional)</span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Require a 4-digit PIN code to access this profile. Leave empty for open access.
                </p>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="e.g. 1234"
                  value={formPin}
                  onChange={(e) => setFormPin(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-36 bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-center text-sm font-mono tracking-widest text-white outline-none focus:border-amber-400"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-cine-border">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-zinc-400 hover:text-white bg-white/5 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-cine-red hover:bg-red-700 text-white rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: EDIT PROFILE                                    */}
      {/* ======================================================== */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-xl p-6 md:p-8 shadow-2xl overflow-y-auto max-h-[92vh] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-cine-border mb-6">
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Pencil className="w-5 h-5 text-cine-red" /> Edit Profile
              </h2>
              <button
                onClick={() => setEditingProfile(null)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProfile} className="space-y-6">
              {/* Profile Name & Avatar Preview */}
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden border-2 border-cine-red bg-zinc-900 shadow-xl shrink-0">
                  <img src={formAvatar} alt="Selected Avatar" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-zinc-300 mb-1.5">Profile Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-white/5 border border-cine-border rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-cine-red font-semibold"
                  />
                </div>
              </div>

              {/* Avatar Selector Gallery */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-zinc-300">Change Streaming Avatar</label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                    className="text-[11px] font-bold text-cine-red hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> {isUploadingAvatar ? 'Uploading...' : 'Upload Custom Image'}
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleCustomAvatarUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-5 md:grid-cols-10 gap-2.5 max-h-48 overflow-y-auto p-2 bg-black/40 border border-cine-border/50 rounded-2xl">
                  {PRESET_AVATARS.map((avUrl, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setFormAvatar(avUrl)}
                      className={`w-10 h-10 md:w-11 md:h-11 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        formAvatar === avUrl ? 'border-cine-red scale-110 shadow-lg glow-sapphire' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={avUrl} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Kids Profile Switch */}
              <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-cine-border">
                <div>
                  <h4 className="text-xs font-bold text-white">Kids Profile?</h4>
                  <p className="text-[11px] text-zinc-400">Only show child-safe movies and family series under age 12.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsKids}
                    onChange={(e) => setFormIsKids(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Profile PIN Lock */}
              <div className="bg-white/5 p-4 rounded-2xl border border-cine-border space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <span>Profile Security PIN (4 Digits)</span>
                  </div>
                  {formPin && (
                    <button
                      type="button"
                      onClick={() => setFormPin('')}
                      className="text-[11px] text-red-400 hover:underline font-bold cursor-pointer"
                    >
                      Remove PIN
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400">
                  {formPin ? 'PIN lock is active. Clear the input above to remove protection.' : 'Enter 4 digits to lock this profile.'}
                </p>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="e.g. 1234"
                  value={formPin}
                  onChange={(e) => setFormPin(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-36 bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-center text-sm font-mono tracking-widest text-white outline-none focus:border-amber-400"
                />
              </div>

              {/* Actions & Delete button */}
              <div className="flex items-center justify-between pt-4 border-t border-cine-border">
                {profiles.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteProfile(editingProfile._id)}
                    className="flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 hover:bg-red-500/10 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" /> Delete Profile
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProfile(null)}
                    className="px-5 py-2.5 text-xs font-bold text-zinc-400 hover:text-white bg-white/5 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-cine-red hover:bg-red-700 text-white rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: PIN CHALLENGE                                   */}
      {/* ======================================================== */}
      {pinChallengeProfile && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-sm p-6 md:p-8 shadow-2xl text-center space-y-6 animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-400 mx-auto shadow-xl">
              <img src={pinChallengeProfile.avatar} alt={pinChallengeProfile.name} className="w-full h-full object-cover" />
            </div>

            <div>
              <h3 className="text-lg font-black text-white flex items-center justify-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" /> {pinChallengeProfile.name} is Locked
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Enter your 4-digit PIN code to access this profile.
              </p>
            </div>

            <form onSubmit={handleVerifyPin} className="space-y-4">
              <input
                type="password"
                maxLength={4}
                autoFocus
                value={enteredPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setEnteredPin(val);
                  setPinError('');
                  if (val.length === 4) {
                    api.verifyProfilePin(pinChallengeProfile._id, val)
                      .then((res) => {
                        if (res.verified) {
                          setActiveProfile(pinChallengeProfile);
                          setPinChallengeProfile(null);
                          navigate('/');
                        }
                      })
                      .catch(() => {
                        setPinError('Incorrect PIN code');
                        setEnteredPin('');
                      });
                  }
                }}
                placeholder="����"
                className="w-40 bg-black/60 border-2 border-amber-400/60 focus:border-amber-400 rounded-2xl px-4 py-3 text-2xl font-mono tracking-widest text-center text-white outline-none mx-auto shadow-lg"
              />

              {pinError && (
                <p className="text-xs font-bold text-red-400 animate-pulse">
                  {pinError}
                </p>
              )}

              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPinChallengeProfile(null)}
                  className="px-6 py-2.5 text-xs font-bold text-zinc-400 hover:text-white bg-white/5 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
