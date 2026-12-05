import React, { useState } from 'react';
import { Search, Trash2, Pencil, Plus, Shield, ShieldAlert, ShieldCheck, User, Mail, Lock, Upload, X, Check } from 'lucide-react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';

export const PERMISSION_MODULES = [
  { key: 'movies', label: 'Movies Catalog', desc: 'Add, edit, delete movies and video servers' },
  { key: 'series', label: 'TV Shows & Series', desc: 'Manage series, seasons, and episode streams' },
  { key: 'shortdramas', label: 'Short Dramas', desc: 'Manage vertical short dramas, episodes, and coin locks' },
  { key: 'actors', label: 'Cast & Actors', desc: 'Manage actors, directors, and cast members' },
  { key: 'genres', label: 'Genres & Categories', desc: 'Create and organize video genres' },
  { key: 'languages', label: 'Languages', desc: 'Edit system languages and UI keywords' },
  { key: 'plans', label: 'VIP Plans & Pricing', desc: 'Manage subscription tiers and offline payments' },
  { key: 'users', label: 'User Accounts & Roles', desc: 'Manage user profiles and RBAC permissions' },
  { key: 'reviews', label: 'Community Reviews', desc: 'Moderate and delete user ratings & reviews' },
  { key: 'pages', label: 'Custom Pages', desc: 'Manage static CMS pages (Privacy, Terms, etc.)' },
  { key: 'settings', label: 'System Settings & API', desc: 'Access keys, AdMob, payment gateways, and SEO' },
];

export default function UsersTab({
  usersList = [],
  userFilterSearch = '',
  setUserFilterSearch,
  handleToggleRole: propToggleRole,
  handleToggleAdmin,
  handleToggleStatus,
  handleDeleteUser,
  onUserUpdated
}) {
  const handleToggleRole = propToggleRole || handleToggleAdmin;

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    isSuperAdmin: false,
    permissions: [],
    adminTitle: '',
    avatar: '/uploads/images/avatars/avatar-1.svg',
    isActive: true,
  });

  const openAddModal = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'user',
      isSuperAdmin: false,
      permissions: [],
      adminTitle: '',
      avatar: '/uploads/images/avatars/avatar-1.svg',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    const isSuper = u.isSuperAdmin === true || (u.role === 'admin' && (!u.permissions || u.permissions.length === 0));
    setFormData({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'user',
      isSuperAdmin: isSuper,
      permissions: Array.isArray(u.permissions) && u.permissions.length > 0 ? [...u.permissions] : (isSuper ? ['all'] : []),
      adminTitle: u.adminTitle || '',
      avatar: u.avatar || '/uploads/images/avatars/avatar-1.svg',
      isActive: u.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const res = await api.uploadFile(data, 'avatars');
      if (res.url) {
        setFormData((prev) => ({ ...prev, avatar: res.url }));
        toast.success('Avatar uploaded successfully!');
      }
    } catch (err) {
      toast.error('Avatar upload failed: ' + err.message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const togglePermission = (key) => {
    setFormData((prev) => {
      const exists = prev.permissions.includes(key);
      const updated = exists
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key];
      return { ...prev, permissions: updated };
    });
  };

  const applyPreset = (presetType) => {
    if (presetType === 'all') {
      setFormData((prev) => ({
        ...prev,
        permissions: PERMISSION_MODULES.map((m) => m.key),
      }));
    } else if (presetType === 'content') {
      setFormData((prev) => ({
        ...prev,
        adminTitle: prev.adminTitle || 'Content Moderator',
        permissions: ['movies', 'series', 'shortdramas', 'genres', 'actors'],
      }));
    } else if (presetType === 'support') {
      setFormData((prev) => ({
        ...prev,
        adminTitle: prev.adminTitle || 'Support Admin',
        permissions: ['users', 'reviews'],
      }));
    } else if (presetType === 'clear') {
      setFormData((prev) => ({
        ...prev,
        permissions: [],
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    if (!editingUser && !formData.password.trim()) {
      toast.error('Password is required when creating a new user');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = { ...formData };
      if (!payload.password) {
        delete payload.password; // Do not send empty password on update
      }

      if (editingUser) {
        await api.updateUser(editingUser._id, payload);
        toast.success(`User "${payload.name}" updated successfully!`);
      } else {
        await api.createUser(payload);
        toast.success(`User "${payload.name}" created successfully!`);
      }

      setIsModalOpen(false);
      if (onUserUpdated) {
        onUserUpdated();
      }
    } catch (err) {
      toast.error('Failed to save user: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredUsers = usersList.filter(
    (u) =>
      !userFilterSearch ||
      u.name?.toLowerCase().includes(userFilterSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userFilterSearch.toLowerCase()) ||
      u.adminTitle?.toLowerCase().includes(userFilterSearch.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Top Search & Add Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-cine-surface border border-cine-border rounded-2xl p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-cine-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search users by name, email, or role..."
            value={userFilterSearch}
            onChange={(e) => setUserFilterSearch(e.target.value)}
            className="w-full bg-white/5 border border-cine-border rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-cine-red"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <span className="text-xs text-cine-muted font-bold">{usersList.length} Registered Accounts</span>
          <button
            onClick={openAddModal}
            className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl glow-sapphire flex items-center gap-1.5 transition-all cursor-pointer shadow"
          >
            <Plus className="w-4 h-4" />
            <span>Add User / Admin</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-cine-surface border border-cine-border rounded-2xl overflow-x-auto shadow-xl">
        <table className="w-full text-left text-xs md:text-sm">
          <thead className="bg-white/5 text-cine-muted uppercase text-[11px] font-bold border-b border-cine-border">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role & Permissions</th>
              <th className="p-4">Account Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cine-border/50 font-medium">
            {filteredUsers.map((u) => {
              const isSuper = u.isSuperAdmin === true;
              const hasCustomPerms = u.role === 'admin' && !isSuper && Array.isArray(u.permissions);

              return (
                <tr key={u._id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-bold text-white flex items-center gap-3">
                    <img
                      src={u.avatar || '/uploads/images/avatars/avatar-1.svg'}
                      alt={u.name}
                      className="w-9 h-9 rounded-full object-cover border border-white/10"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span>{u.name}</span>
                        {isSuper && (
                          <span className="text-[10px] font-mono bg-sky-500/20 text-sky-400 border border-sky-500/30 px-1.5 py-0.2 rounded font-black">
                            SUPER
                          </span>
                        )}
                      </div>
                      {u.adminTitle && (
                        <p className="text-[11px] text-amber-400/90 font-medium">{u.adminTitle}</p>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-cine-muted font-mono text-xs">{u.email}</td>
                  <td className="p-4">
                    {u.role === 'admin' ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="bg-amber-400/20 text-amber-300 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                            <Shield className="w-3 h-3" />
                            <span>{isSuper ? 'Super Admin' : (u.adminTitle || 'Custom Admin')}</span>
                          </span>
                        </div>
                        {hasCustomPerms && (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {u.permissions.length === 0 ? (
                              <span className="text-[10px] text-zinc-500 italic">No modules assigned</span>
                            ) : (
                              u.permissions.map((p) => (
                                <span
                                  key={p}
                                  className="text-[9px] bg-white/5 text-zinc-300 px-1.5 py-0.2 rounded border border-white/10 font-mono"
                                >
                                  {p}
                                </span>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="bg-white/10 text-cine-muted px-2 py-0.5 rounded text-[10px]">
                        Standard User
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    <button
                      onClick={() => openEditModal(u)}
                      className="p-1.5 rounded bg-blue-500/15 hover:bg-blue-500 text-blue-400 hover:text-white transition-colors cursor-pointer inline-flex items-center"
                      title="Edit User & Permissions"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleToggleRole(u._id, u.role)}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                    >
                      {u.role === 'admin' ? 'Set User' : 'Set Admin'}
                    </button>
                    <button
                      onClick={() => handleToggleStatus(u._id)}
                      className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-black text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      {u.isActive ? 'Disable' : 'Enable'}
                    </button>
                    {handleDeleteUser && (
                      <button
                        onClick={() => handleDeleteUser(u._id)}
                        className="p-1.5 rounded bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white transition-colors cursor-pointer inline-flex items-center"
                        title="Delete User"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit User & Permissions Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-cine-surface border border-cine-border rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-cine-border">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cine-red/10 border border-cine-red/20 text-cine-red">
                  {formData.role === 'admin' ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-black text-white">
                    {editingUser ? `Edit Account: ${editingUser.name}` : 'Create New User / Administrator'}
                  </h3>
                  <p className="text-xs text-cine-muted">Configure profile details, credentials, and custom administrative permissions</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-cine-muted hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
              {/* Avatar Upload & Preview */}
              <div className="flex items-center gap-4 bg-white/5 p-3.5 rounded-2xl border border-cine-border">
                <img
                  src={formData.avatar || '/uploads/images/avatars/avatar-1.svg'}
                  alt="Avatar Preview"
                  className="w-14 h-14 rounded-full object-cover border-2 border-cine-border shrink-0 shadow"
                />
                <div className="flex-1 space-y-1.5">
                  <label className="block text-slate-300 font-bold">Profile Picture / Avatar</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Avatar Image URL..."
                      value={formData.avatar}
                      onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                      className="flex-1 bg-cine-dark border border-cine-border rounded-xl px-3 py-1.5 text-xs text-white outline-none font-mono"
                    />
                    <label className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-1.5 rounded-xl cursor-pointer flex items-center gap-1 shrink-0 border border-white/10 transition-all">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingAvatar ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingAvatar}
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-cine-red" />
                    <span>Full Name</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-cine-red" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="user@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-slate-300 mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-cine-red" />
                  <span>
                    {editingUser ? 'Reset Password (Leave blank to keep current)' : 'Account Password'}
                  </span>
                </label>
                <input
                  type="password"
                  placeholder={editingUser ? 'Enter new password...' : 'Minimum 6 characters'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red font-mono"
                />
              </div>

              {/* Role & Super Admin Switch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-slate-300 mb-1">Account Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => {
                      const newRole = e.target.value;
                      setFormData({
                        ...formData,
                        role: newRole,
                        isSuperAdmin: newRole === 'admin' ? true : false,
                        permissions: newRole === 'admin' ? ['all'] : [],
                      });
                    }}
                    className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red font-bold"
                  >
                    <option value="user">Standard User</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Account Status</label>
                  <select
                    value={formData.isActive ? 'active' : 'disabled'}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'active' })}
                    className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red font-bold"
                  >
                    <option value="active">Active (Can Log In)</option>
                    <option value="disabled">Disabled (Blocked)</option>
                  </select>
                </div>
              </div>

              {/* GRANULAR PERMISSIONS SECTION (If role === 'admin') */}
              {formData.role === 'admin' && (
                <div className="bg-cine-dark/80 border border-cine-border p-4 rounded-2xl space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-amber-400" />
                      <span className="font-bold text-white text-xs uppercase tracking-wider">
                        Role & Permissions (RBAC)
                      </span>
                    </div>
                    {/* Super Admin Toggle */}
                    <label className="flex items-center gap-2 cursor-pointer bg-white/5 px-2.5 py-1 rounded-xl border border-white/10 hover:bg-white/10 transition-all">
                      <input
                        type="checkbox"
                        checked={formData.isSuperAdmin}
                        onChange={(e) => setFormData({ ...formData, isSuperAdmin: e.target.checked })}
                        className="accent-rose-500 rounded"
                      />
                      <span className="text-[11px] font-black text-sky-400">
                        Super Admin (Full Unrestricted Access)
                      </span>
                    </label>
                  </div>

                  {!formData.isSuperAdmin ? (
                    <>
                      {/* Job Title */}
                      <div>
                        <label className="block text-slate-300 mb-1 text-[11px]">
                          Admin Job Title / Badge (e.g. Movies Moderator, Support Lead)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Content Manager"
                          value={formData.adminTitle}
                          onChange={(e) => setFormData({ ...formData, adminTitle: e.target.value })}
                          className="w-full bg-cine-surface border border-cine-border rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                        />
                      </div>

                      {/* Quick Presets */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-zinc-400 font-bold mr-1">Presets:</span>
                        <button
                          type="button"
                          onClick={() => applyPreset('all')}
                          className="text-[10px] bg-white/5 hover:bg-white/15 text-zinc-300 px-2 py-0.5 rounded-lg border border-white/10 cursor-pointer"
                        >
                          All Modules
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPreset('content')}
                          className="text-[10px] bg-white/5 hover:bg-white/15 text-cyan-300 px-2 py-0.5 rounded-lg border border-white/10 cursor-pointer"
                        >
                          Content (Movies & Series)
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPreset('support')}
                          className="text-[10px] bg-white/5 hover:bg-white/15 text-amber-300 px-2 py-0.5 rounded-lg border border-white/10 cursor-pointer"
                        >
                          Users & Reviews
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPreset('clear')}
                          className="text-[10px] bg-red-500/10 hover:bg-red-500/20 text-red-400 px-2 py-0.5 rounded-lg border border-red-500/20 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>

                      {/* Module Checkboxes Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                        {PERMISSION_MODULES.map((mod) => {
                          const isChecked = formData.permissions.includes(mod.key);
                          return (
                            <label
                              key={mod.key}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isChecked
                                  ? 'bg-cine-red/10 border-cine-red/50 text-white'
                                  : 'bg-cine-surface border-cine-border text-zinc-400 hover:bg-white/5'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => togglePermission(mod.key)}
                                className="accent-cine-red mt-0.5"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-xs text-white">{mod.label}</p>
                                <p className="text-[10px] text-cine-muted line-clamp-1">{mod.desc}</p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="p-3 bg-sky-500/10 border border-sky-500/20 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>This administrator has full, unrestricted access across every section of Dramora.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-cine-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-cine-muted hover:text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-cine-red hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl glow-sapphire text-xs transition-all cursor-pointer flex items-center gap-2 shadow disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
