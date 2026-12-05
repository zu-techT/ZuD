import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:provider/provider.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import '../../models/user_model.dart';
import '../../providers/auth_provider.dart';
import '../main_nav_screen.dart';

class ProfileSelectionScreen extends StatefulWidget {
  const ProfileSelectionScreen({super.key});

  @override
  State<ProfileSelectionScreen> createState() => _ProfileSelectionScreenState();
}

class _ProfileSelectionScreenState extends State<ProfileSelectionScreen> {
  bool _isLoading = true;
  bool _isManageMode = false;

  static const List<String> presetAvatars = [
    '/uploads/images/avatars/avatar-1.svg',
    '/uploads/images/avatars/avatar-2.svg',
    '/uploads/images/avatars/avatar-3.svg',
    '/uploads/images/avatars/avatar-4.svg',
    '/uploads/images/avatars/avatar-5.svg',
    '/uploads/images/avatars/avatar-6.svg',
    '/uploads/images/avatars/avatar-7.svg',
    '/uploads/images/avatars/avatar-8.svg',
    '/uploads/images/avatars/avatar-9.svg',
    '/uploads/images/avatars/avatar-10.svg',
    '/uploads/images/avatars/avatar-11.svg',
    '/uploads/images/avatars/avatar-12.svg',
    '/uploads/images/avatars/avatar-13.svg',
    '/uploads/images/avatars/avatar-14.svg',
    '/uploads/images/avatars/avatar-15.svg',
    '/uploads/images/avatars/avatar-16.svg',
    '/uploads/images/avatars/avatar-17.svg',
    '/uploads/images/avatars/avatar-18.svg',
    '/uploads/images/avatars/avatar-19.svg',
    '/uploads/images/avatars/avatar-20.svg',
  ];

  @override
  void initState() {
    super.initState();
    _loadProfiles();
  }

  Future<void> _loadProfiles() async {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    await auth.fetchProfiles();
    if (mounted) {
      setState(() => _isLoading = false);
    }
  }

  Widget _buildAvatarWidget(String avatarPath, {double size = 90}) {
    final cleanUrl = AppConfig.resolveImageUrl(avatarPath);
    final isSvg = avatarPath.endsWith('.svg');

    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: SizedBox(
        width: size,
        height: size,
        child: isSvg
            ? SvgPicture.network(
                cleanUrl,
                fit: BoxFit.cover,
                placeholderBuilder: (_) => Container(color: Colors.white12),
              )
            : Image.network(
                cleanUrl,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => Container(
                  color: Colors.white12,
                  child: const Icon(Icons.person, color: Colors.white54),
                ),
              ),
      ),
    );
  }

  void _onProfileTapped(UserProfile profile) {
    if (_isManageMode) {
      _showEditProfileDialog(profile);
    } else {
      if (profile.hasPin) {
        _showPinChallengeDialog(profile);
      } else {
        _selectAndContinue(profile);
      }
    }
  }

  void _selectAndContinue(UserProfile profile) {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    auth.setActiveProfile(profile);
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const MainNavScreen()),
    );
  }

  void _showPinChallengeDialog(UserProfile profile) {
    final pinCtrl = TextEditingController();
    String? errorText;
    bool verifying = false;

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          backgroundColor: AppTheme.surfaceCard,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Row(
            children: [
              const Icon(Icons.lock, color: AppTheme.primaryRed, size: 20),
              const SizedBox(width: 8),
              Text(
                'Unlock "${profile.name}"',
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'This profile is protected with a 4-digit security PIN.',
                style: TextStyle(color: AppTheme.textMuted, fontSize: 12),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: pinCtrl,
                keyboardType: TextInputType.number,
                maxLength: 4,
                obscureText: true,
                autofocus: true,
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white, fontSize: 24, letterSpacing: 12, fontWeight: FontWeight.bold),
                decoration: InputDecoration(
                  counterText: '',
                  hintText: '••••',
                  hintStyle: const TextStyle(color: Colors.white24),
                  errorText: errorText,
                  filled: true,
                  fillColor: Colors.white.withOpacity(0.06),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: AppTheme.primaryRed, width: 2),
                  ),
                ),
                onSubmitted: (_) async {
                  if (pinCtrl.text.length < 4) return;
                  setDialogState(() {
                    verifying = true;
                    errorText = null;
                  });
                  final auth = Provider.of<AuthProvider>(context, listen: false);
                  final ok = await auth.verifyPin(profile.id, pinCtrl.text);
                  if (ok) {
                    if (context.mounted) Navigator.pop(ctx);
                    _selectAndContinue(profile);
                  } else {
                    setDialogState(() {
                      verifying = false;
                      errorText = 'Incorrect PIN code';
                    });
                  }
                },
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel', style: TextStyle(color: AppTheme.textMuted)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.primaryRed,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: verifying
                  ? null
                  : () async {
                      if (pinCtrl.text.length < 4) {
                        setDialogState(() => errorText = 'Enter 4-digit PIN');
                        return;
                      }
                      setDialogState(() {
                        verifying = true;
                        errorText = null;
                      });
                      final auth = Provider.of<AuthProvider>(context, listen: false);
                      final ok = await auth.verifyPin(profile.id, pinCtrl.text);
                      if (ok) {
                        if (context.mounted) Navigator.pop(ctx);
                        _selectAndContinue(profile);
                      } else {
                        setDialogState(() {
                          verifying = false;
                          errorText = 'Incorrect PIN code';
                        });
                      }
                    },
              child: verifying
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Text('Unlock & Watch', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  void _showAddProfileDialog() {
    final nameCtrl = TextEditingController();
    final pinCtrl = TextEditingController();
    String selectedAvatar = presetAvatars[0];
    bool isKids = false;
    bool saving = false;
    String? errorText;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          backgroundColor: AppTheme.surfaceCard,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Add New Profile', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppTheme.primaryRed, width: 2),
                    ),
                    child: _buildAvatarWidget(selectedAvatar, size: 80),
                  ),
                ),
                const SizedBox(height: 14),
                const Text('Choose Avatar (20 Presets)', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                SizedBox(
                  height: 52,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: presetAvatars.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (_, idx) {
                      final av = presetAvatars[idx];
                      final isSel = av == selectedAvatar;
                      return GestureDetector(
                        onTap: () => setDialogState(() => selectedAvatar = av),
                        child: Container(
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: isSel ? AppTheme.primaryRed : Colors.white24,
                              width: isSel ? 2.5 : 1,
                            ),
                          ),
                          child: _buildAvatarWidget(av, size: 48),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 16),
                const Text('Profile Name *', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                TextField(
                  controller: nameCtrl,
                  style: const TextStyle(color: Colors.white, fontSize: 14),
                  decoration: InputDecoration(
                    hintText: 'e.g. Cinema Fan, Sarah, Kids',
                    hintStyle: const TextStyle(color: Colors.white30),
                    errorText: errorText,
                    filled: true,
                    fillColor: Colors.white.withOpacity(0.06),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                  ),
                ),
                const SizedBox(height: 14),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Kids Profile?', style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.bold)),
                  subtitle: const Text('Only shows kid-friendly family movies and animations', style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                  value: isKids,
                  activeColor: AppTheme.primaryRed,
                  onChanged: (val) => setDialogState(() => isKids = val),
                ),
                const SizedBox(height: 8),
                const Text('Optional 4-Digit Security PIN', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                TextField(
                  controller: pinCtrl,
                  keyboardType: TextInputType.number,
                  maxLength: 4,
                  obscureText: true,
                  style: const TextStyle(color: Colors.white, fontSize: 14, letterSpacing: 6),
                  decoration: InputDecoration(
                    counterText: '',
                    hintText: 'Leave empty for no lock',
                    hintStyle: const TextStyle(color: Colors.white30, letterSpacing: 0),
                    filled: true,
                    fillColor: Colors.white.withOpacity(0.06),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel', style: TextStyle(color: AppTheme.textMuted)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
              onPressed: saving
                  ? null
                  : () async {
                      if (nameCtrl.text.trim().isEmpty) {
                        setDialogState(() => errorText = 'Name is required');
                        return;
                      }
                      setDialogState(() => saving = true);
                      final auth = Provider.of<AuthProvider>(context, listen: false);
                      final p = await auth.addProfile(
                        name: nameCtrl.text.trim(),
                        avatar: selectedAvatar,
                        isKids: isKids,
                        pin: pinCtrl.text.trim().isNotEmpty ? pinCtrl.text.trim() : null,
                      );
                      if (p != null) {
                        if (context.mounted) Navigator.pop(ctx);
                        setState(() {});
                      } else {
                        setDialogState(() {
                          saving = false;
                          errorText = auth.errorMessage ?? 'Failed to add profile';
                        });
                      }
                    },
              child: saving
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Text('Create Profile', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  void _showEditProfileDialog(UserProfile profile) {
    final nameCtrl = TextEditingController(text: profile.name);
    final pinCtrl = TextEditingController();
    String selectedAvatar = profile.avatar;
    bool isKids = profile.isKids;
    bool saving = false;
    bool removePin = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          backgroundColor: AppTheme.surfaceCard,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Edit Profile', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              IconButton(
                icon: const Icon(Icons.delete_outline, color: Colors.redAccent, size: 20),
                tooltip: 'Delete Profile',
                onPressed: () async {
                  final confirm = await showDialog<bool>(
                    context: ctx,
                    builder: (delCtx) => AlertDialog(
                      backgroundColor: AppTheme.surfaceCard,
                      title: const Text('Delete Profile?', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                      content: Text('Are you sure you want to delete "${profile.name}"? Watch history for this profile will be removed.', style: const TextStyle(color: AppTheme.textMuted)),
                      actions: [
                        TextButton(onPressed: () => Navigator.pop(delCtx, false), child: const Text('Cancel')),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
                          onPressed: () => Navigator.pop(delCtx, true),
                          child: const Text('Delete', style: TextStyle(color: Colors.white)),
                        ),
                      ],
                    ),
                  );

                  if (confirm == true) {
                    if (!context.mounted) return;
                    final auth = Provider.of<AuthProvider>(context, listen: false);
                    final ok = await auth.deleteProfile(profile.id);
                    if (ok && context.mounted) {
                      Navigator.pop(ctx);
                      setState(() {});
                    }
                  }
                },
              ),
            ],
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppTheme.primaryRed, width: 2),
                    ),
                    child: _buildAvatarWidget(selectedAvatar, size: 80),
                  ),
                ),
                const SizedBox(height: 14),
                const Text('Choose Avatar (20 Presets)', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                SizedBox(
                  height: 52,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: presetAvatars.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (_, idx) {
                      final av = presetAvatars[idx];
                      final isSel = av == selectedAvatar;
                      return GestureDetector(
                        onTap: () => setDialogState(() => selectedAvatar = av),
                        child: Container(
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: isSel ? AppTheme.primaryRed : Colors.white24,
                              width: isSel ? 2.5 : 1,
                            ),
                          ),
                          child: _buildAvatarWidget(av, size: 48),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 16),
                const Text('Profile Name', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                TextField(
                  controller: nameCtrl,
                  style: const TextStyle(color: Colors.white, fontSize: 14),
                  decoration: InputDecoration(
                    filled: true,
                    fillColor: Colors.white.withOpacity(0.06),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                  ),
                ),
                const SizedBox(height: 14),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Kids Mode', style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.bold)),
                  value: isKids,
                  activeColor: AppTheme.primaryRed,
                  onChanged: (val) => setDialogState(() => isKids = val),
                ),
                const SizedBox(height: 8),
                if (profile.hasPin) ...[
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Remove existing PIN lock', style: TextStyle(color: Colors.white, fontSize: 12)),
                    value: removePin,
                    activeColor: AppTheme.primaryRed,
                    onChanged: (val) => setDialogState(() => removePin = val == true),
                  ),
                ],
                if (!removePin) ...[
                  const Text('Set New 4-Digit Security PIN', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 6),
                  TextField(
                    controller: pinCtrl,
                    keyboardType: TextInputType.number,
                    maxLength: 4,
                    obscureText: true,
                    style: const TextStyle(color: Colors.white, fontSize: 14, letterSpacing: 6),
                    decoration: InputDecoration(
                      counterText: '',
                      hintText: profile.hasPin ? '•••• (Leave unchanged)' : 'Leave empty for no lock',
                      hintStyle: const TextStyle(color: Colors.white30, letterSpacing: 0),
                      filled: true,
                      fillColor: Colors.white.withOpacity(0.06),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                    ),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel', style: TextStyle(color: AppTheme.textMuted)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
              onPressed: saving
                  ? null
                  : () async {
                      setDialogState(() => saving = true);
                      final auth = Provider.of<AuthProvider>(context, listen: false);
                      String? newPin;
                      if (removePin) {
                        newPin = '';
                      } else if (pinCtrl.text.trim().isNotEmpty) {
                        newPin = pinCtrl.text.trim();
                      }

                      final p = await auth.editProfile(
                        profileId: profile.id,
                        name: nameCtrl.text.trim().isNotEmpty ? nameCtrl.text.trim() : profile.name,
                        avatar: selectedAvatar,
                        isKids: isKids,
                        pin: newPin,
                      );
                      if (p != null) {
                        if (context.mounted) Navigator.pop(ctx);
                        setState(() {});
                      } else {
                        setDialogState(() => saving = false);
                      }
                    },
              child: saving
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Text('Save Changes', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final user = auth.user;
    final profiles = user?.profiles ?? [];
    final maxProfiles = auth.isAdmin ? 10 : (user?.planMaxProfiles ?? 4);

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: Text(
          _isManageMode ? 'Manage Profiles' : 'Who\'s watching?',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
        ),
        centerTitle: true,
        actions: [
          TextButton(
            onPressed: () => setState(() => _isManageMode = !_isManageMode),
            child: Text(
              _isManageMode ? 'Done' : 'Manage',
              style: const TextStyle(
                color: AppTheme.primaryRed,
                fontWeight: FontWeight.bold,
                fontSize: 14,
              ),
            ),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed))
          : profiles.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Text('No profiles found.', style: TextStyle(color: Colors.white, fontSize: 16)),
                      const SizedBox(height: 16),
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
                        onPressed: _showAddProfileDialog,
                        icon: const Icon(Icons.add, color: Colors.white),
                        label: const Text('Create First Profile', style: TextStyle(color: Colors.white)),
                      ),
                    ],
                  ),
                )
              : GridView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 24),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    childAspectRatio: 0.82,
                    crossAxisSpacing: 24,
                    mainAxisSpacing: 24,
                  ),
                  itemCount: profiles.length < maxProfiles ? profiles.length + 1 : profiles.length,
                  itemBuilder: (context, index) {
                    if (index == profiles.length) {
                      return GestureDetector(
                        onTap: _showAddProfileDialog,
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: double.infinity,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: Colors.white24, width: 2),
                                color: Colors.white.withOpacity(0.04),
                              ),
                              child: const AspectRatio(
                                aspectRatio: 1,
                                child: Icon(Icons.add, color: Colors.white70, size: 44),
                              ),
                            ),
                            const SizedBox(height: 10),
                            const Text(
                              'Add Profile',
                              style: TextStyle(color: Colors.white70, fontSize: 14, fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      );
                    }

                    final profile = profiles[index];
                    final isActive = auth.activeProfile?.id == profile.id;

                    return GestureDetector(
                      onTap: () => _onProfileTapped(profile),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Expanded(
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                Container(
                                  width: double.infinity,
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(16),
                                    border: Border.all(
                                      color: isActive ? AppTheme.primaryRed : Colors.transparent,
                                      width: 2.5,
                                    ),
                                  ),
                                  child: ClipRRect(
                                    borderRadius: BorderRadius.circular(14),
                                    child: _buildAvatarWidget(profile.avatar, size: double.infinity),
                                  ),
                                ),

                                if (_isManageMode)
                                  Container(
                                    width: double.infinity,
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(14),
                                      color: Colors.black.withOpacity(0.55),
                                    ),
                                    child: const Center(
                                      child: Icon(Icons.edit, color: Colors.white, size: 32),
                                    ),
                                  ),

                                if (profile.hasPin && !_isManageMode)
                                  Positioned(
                                    top: 8,
                                    right: 8,
                                    child: Container(
                                      padding: const EdgeInsets.all(4),
                                      decoration: BoxDecoration(
                                        color: Colors.black.withOpacity(0.7),
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(Icons.lock, color: AppTheme.accentGold, size: 12),
                                    ),
                                  ),

                                if (profile.isKids)
                                  Positioned(
                                    bottom: 8,
                                    left: 8,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: AppTheme.primaryRed,
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: const Text(
                                        'KIDS',
                                        style: TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            profile.name,
                            style: TextStyle(
                              color: isActive ? AppTheme.primaryRed : Colors.white,
                              fontSize: 14,
                              fontWeight: isActive ? FontWeight.bold : FontWeight.w600,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    );
                  },
                ),
    );
  }
}
