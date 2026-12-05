import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/constants/api_constants.dart';
import '../../providers/language_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_service.dart';
import '../../models/user_model.dart';
import '../auth/login_screen.dart';
import '../subscription/subscription_screen.dart';
import '../subscription/payment_history_screen.dart';
import '../../core/config/app_config.dart';
import '../watchlist/watchlist_screen.dart';
import 'widgets/delete_account_dialog.dart';
import 'widgets/profile_dialogs.dart';
import 'widgets/profile_device_dialog.dart';
import 'widgets/profile_tiles.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final ApiService _api = ApiService();
  bool _isLoadingDevices = false;
  List<DeviceSession> _devices = [];
  int _maxScreens = 1;
  int _activeScreens = 1;
  String _planName = 'Free Account';

  @override
  void initState() {
    super.initState();
    _loadDevices();
  }

  Future<void> _loadDevices() async {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    if (!auth.isAuthenticated) return;

    setState(() => _isLoadingDevices = true);
    try {
      final res = await _api.getDevices();
      final List rawList = res['devices'] ?? [];
      if (mounted) {
        setState(() {
          _devices = rawList.map((d) => DeviceSession.fromJson(d)).toList();
          _maxScreens = res['maxScreens'] ?? 1;
          _activeScreens = res['activeScreens'] ?? _devices.length;
          _planName = res['planName'] ?? 'Free Account';
          _isLoadingDevices = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoadingDevices = false);
    }
  }

  Future<void> _launchExternalUrl(String url) async {
    try {
      final uri = Uri.parse(url);
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
      } else if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not open link: $url')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error opening link: $e')),
        );
      }
    }
  }

  void _showDeleteAccountDialog(AuthProvider auth) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) => DeleteAccountCountdownDialog(
        onConfirmDelete: () async {
          Navigator.pop(dialogCtx);
          final ok = await auth.deleteAccount();
          if (ok && mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Your account has been deleted successfully.')),
            );
          } else if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(auth.errorMessage ?? 'Failed to delete account')),
            );
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final lang = Provider.of<LanguageProvider>(context);
    final user = auth.user;

    return Scaffold(
      appBar: AppBar(
        title: Text(lang.t('profile', 'My Account & Profile'), style: const TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          if (auth.isAuthenticated)
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'Refresh',
              onPressed: () {
                auth.refreshUser();
                _loadDevices();
              },
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          await auth.refreshUser();
          await _loadDevices();
        },
        color: AppTheme.primaryRed,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ProfileHeaderCard(
                user: user,
                auth: auth,
                onEditName: () => ProfileDialogs.showEditProfileDialog(context, auth),
              ),
              const SizedBox(height: 18),

              if (auth.isAuthenticated) ProfileActiveProfileBar(auth: auth),

              if (auth.isAuthenticated)
                Container(
                  margin: const EdgeInsets.only(bottom: 18),
                  child: ListTile(
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    tileColor: AppTheme.surfaceCard,
                    leading: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: AppTheme.primaryRed.withOpacity(0.15),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.bookmark_rounded, color: AppTheme.primaryRed, size: 22),
                    ),
                    title: const Text('My Watchlist', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14)),
                    subtitle: const Text('Saved movies, series, and short dramas', style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                    trailing: const Icon(Icons.chevron_right, color: AppTheme.textMuted),
                    onTap: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const WatchlistScreen()),
                      );
                    },
                  ),
                ),

              Container(
                margin: const EdgeInsets.only(bottom: 20),
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      user?.isVip == true ? const Color(0xFF0F3A2E) : const Color(0xFF2A1515),
                      AppTheme.surfaceCard,
                    ],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: user?.isVip == true ? AppTheme.emerald.withOpacity(0.5) : AppTheme.primaryRed.withOpacity(0.3),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: (user?.isVip == true ? AppTheme.emerald : AppTheme.primaryRed).withOpacity(0.2),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        user?.isVip == true ? Icons.verified : Icons.workspace_premium,
                        color: user?.isVip == true ? AppTheme.emeraldAccent : AppTheme.primaryRed,
                        size: 28,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user?.isVip == true ? 'VIP Subscription Active' : 'Unlock Unlimited VIP Streaming',
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            user?.isVip == true
                                ? 'Enjoy 4K UHD, ad-free streaming, and downloads'
                                : 'Subscribe to unlock all premium movies, series & episodes',
                            style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
                          ),
                        ],
                      ),
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: user?.isVip == true ? AppTheme.emerald : AppTheme.primaryRed,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      ),
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const SubscriptionScreen()),
                        );
                      },
                      child: Text(
                        user?.isVip == true ? 'Manage' : 'Upgrade',
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),

              if (auth.isAuthenticated) ...[
                const ProfileSectionHeader('Streaming Devices & Multi-Screen'),
                ProfileCardWrapper(
                  children: [
                    ProfileMenuTile(
                      icon: Icons.devices,
                      title: 'Active Device Sessions',
                      subtitle: '$_activeScreens / $_maxScreens Allowed screens active',
                      trailing: _isLoadingDevices
                          ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: AppTheme.primaryRed))
                          : null,
                      onTap: () => ProfileDeviceDialog.showManageDevicesDialog(
                        context: context,
                        devices: _devices,
                        maxScreens: _maxScreens,
                        activeScreens: _activeScreens,
                        planName: _planName,
                        api: _api,
                        onRefresh: _loadDevices,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
              ],

              const ProfileSectionHeader('Account & Preferences'),
              ProfileCardWrapper(
                children: [
                  if (auth.isAuthenticated) ...[
                    ProfileMenuTile(
                      icon: Icons.edit_note,
                      title: 'Edit Full Name',
                      onTap: () => ProfileDialogs.showEditProfileDialog(context, auth),
                    ),
                    const Divider(color: AppTheme.borderColor, height: 1),
                    ProfileMenuTile(
                      icon: Icons.lock_reset,
                      title: 'Change Password',
                      onTap: () => ProfileDialogs.showChangePasswordDialog(context, auth),
                    ),
                    const Divider(color: AppTheme.borderColor, height: 1),
                  ],
                  ProfileMenuTile(
                    icon: Icons.language,
                    title: 'App Language',
                    subtitle: lang.currentLanguageName,
                    onTap: () => ProfileDialogs.showLanguageDialog(context, auth, _api),
                  ),
                  if (auth.isAuthenticated) ...[
                    const Divider(color: AppTheme.borderColor, height: 1),
                    ProfileMenuTile(
                      icon: Icons.receipt_long,
                      title: 'Payment & Subscription History',
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const PaymentHistoryScreen()),
                        );
                      },
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 18),

              const ProfileSectionHeader('General & Support'),
              ProfileCardWrapper(
                children: [
                  ProfileMenuTile(
                    icon: Icons.star_rate_rounded,
                    title: 'Rate Dramora',
                    subtitle: 'Share your feedback on the App Store',
                    onTap: () => _launchExternalUrl('https://play.google.com/store/apps/details?id=${AppConfig.appPackageName}'),
                  ),
                  const Divider(color: AppTheme.borderColor, height: 1),
                  ProfileMenuTile(
                    icon: Icons.privacy_tip_outlined,
                    title: 'Privacy Policy',
                    onTap: () => _launchExternalUrl('${ApiConstants.baseUrl.replaceAll('/api/v1', '')}/privacy'),
                  ),
                  const Divider(color: AppTheme.borderColor, height: 1),
                  ProfileMenuTile(
                    icon: Icons.description_outlined,
                    title: 'Terms of Service',
                    onTap: () => _launchExternalUrl('${ApiConstants.baseUrl.replaceAll('/api/v1', '')}/terms'),
                  ),
                ],
              ),
              const SizedBox(height: 24),

              if (auth.isAuthenticated) ...[
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.white,
                      side: const BorderSide(color: AppTheme.borderColor),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: () async {
                      final confirm = await showDialog<bool>(
                        context: context,
                        builder: (ctx) => AlertDialog(
                          backgroundColor: AppTheme.surfaceCard,
                          title: const Text('Sign Out', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                          content: const Text('Are you sure you want to sign out from this device?', style: TextStyle(color: AppTheme.textMuted)),
                          actions: [
                            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                            ElevatedButton(
                              style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
                              onPressed: () => Navigator.pop(ctx, true),
                              child: const Text('Sign Out', style: TextStyle(color: Colors.white)),
                            ),
                          ],
                        ),
                      );
                      if (confirm == true) {
                        await auth.logout();
                      }
                    },
                    icon: const Icon(Icons.logout, size: 18, color: AppTheme.primaryRed),
                    label: const Text('Log Out', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
                const SizedBox(height: 12),
                Center(
                  child: TextButton.icon(
                    onPressed: () => _showDeleteAccountDialog(auth),
                    icon: const Icon(Icons.delete_forever, size: 16, color: Colors.redAccent),
                    label: const Text('Delete Account', style: TextStyle(color: Colors.redAccent, fontSize: 12)),
                  ),
                ),
              ] else ...[
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primaryRed,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: () {
                      Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
                    },
                    child: const Text('Sign In or Register', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],

              const SizedBox(height: 24),
              const Center(
                child: Text(
                  '${AppConfig.appName} v${AppConfig.appVersion} (${AppConfig.appVersionCode})\nPowered by Dramora Ecosystem',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppTheme.textMuted, fontSize: 11),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
