import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_svg/flutter_svg.dart';
import '../../../core/constants/api_constants.dart';
import '../../../core/theme/app_theme.dart';
import '../../../providers/auth_provider.dart';
import '../../../providers/language_provider.dart';
import '../../../services/api_service.dart';

class ProfileDialogs {
  static void showEditProfileDialog(BuildContext context, AuthProvider auth) {
    final nameCtrl = TextEditingController(text: auth.user?.name ?? '');
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceCard,
        title: const Text('Edit Profile Name', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
        content: TextField(
          controller: nameCtrl,
          style: const TextStyle(color: Colors.white),
          decoration: InputDecoration(
            labelText: 'Full Name',
            labelStyle: const TextStyle(color: AppTheme.textMuted),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppTheme.borderColor),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppTheme.primaryRed),
            ),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
            onPressed: () async {
              if (nameCtrl.text.trim().isNotEmpty) {
                Navigator.pop(ctx);
                final ok = await auth.updateProfile(name: nameCtrl.text.trim());
                if (ok && context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Profile updated successfully!')),
                  );
                }
              }
            },
            child: const Text('Save', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  static void showChangePasswordDialog(BuildContext context, AuthProvider auth) {
    final oldPassCtrl = TextEditingController();
    final newPassCtrl = TextEditingController();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceCard,
        title: const Text('Change Password', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: oldPassCtrl,
              obscureText: true,
              style: const TextStyle(color: Colors.white),
              decoration: InputDecoration(
                labelText: 'Current Password',
                labelStyle: const TextStyle(color: AppTheme.textMuted),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: const BorderSide(color: AppTheme.borderColor),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: const BorderSide(color: AppTheme.primaryRed),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: newPassCtrl,
              obscureText: true,
              style: const TextStyle(color: Colors.white),
              decoration: InputDecoration(
                labelText: 'New Password (min 6 characters)',
                labelStyle: const TextStyle(color: AppTheme.textMuted),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: const BorderSide(color: AppTheme.borderColor),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: const BorderSide(color: AppTheme.primaryRed),
                ),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
            onPressed: () async {
              if (newPassCtrl.text.length < 6) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('New password must be at least 6 characters')),
                );
                return;
              }
              Navigator.pop(ctx);
              final ok = await auth.updateProfile(
                oldPassword: oldPassCtrl.text,
                newPassword: newPassCtrl.text,
              );
              if (ok && context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Password updated successfully!')),
                );
              } else if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(auth.errorMessage ?? 'Failed to update password')),
                );
              }
            },
            child: const Text('Update', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  static void showLanguageDialog(BuildContext context, AuthProvider auth, ApiService api) async {
    final langProv = Provider.of<LanguageProvider>(context, listen: false);
    final current = langProv.currentLanguageCode;

    List<Map<String, dynamic>> apiLangs = langProv.languages;
    if (apiLangs.isEmpty) {
      try {
        apiLangs = await api.getLanguages();
      } catch (_) {}
    }

    final List<Map<String, String>> langs = [];
    if (apiLangs.isNotEmpty) {
      for (final item in apiLangs) {
        final code = item['code']?.toString() ?? 'en';
        final name = item['name']?.toString() ?? code.toUpperCase();
        final flag = item['flag']?.toString() ?? '';
        langs.add({
          'code': code,
          'label': name,
          'flag': flag.isNotEmpty ? flag : '/uploads/images/flags/us.svg',
        });
      }
    }

    if (langs.isEmpty) {
      langs.addAll([
        {'code': 'en', 'label': 'English (US)', 'flag': '/uploads/images/flags/us.svg'},
        {'code': 'ar', 'label': 'العربية (Arabic)', 'flag': '/uploads/images/flags/ma.svg'},
        {'code': 'fr', 'label': 'Français (French)', 'flag': '/uploads/images/flags/fr.svg'},
        {'code': 'es', 'label': 'Español (Spanish)', 'flag': '/uploads/images/flags/es.svg'},
        {'code': 'de', 'label': 'Deutsch (German)', 'flag': '/uploads/images/flags/de.svg'},
        {'code': 'tr', 'label': 'Türkçe (Turkish)', 'flag': '/uploads/images/flags/tr.svg'},
        {'code': 'it', 'label': 'Italiano (Italian)', 'flag': '/uploads/images/flags/it.svg'},
        {'code': 'pt', 'label': 'Português (Portuguese)', 'flag': '/uploads/images/flags/br.svg'},
      ]);
    }

    if (!context.mounted) return;

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceCard,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Row(
          children: [
            Icon(Icons.language, color: AppTheme.primaryRed),
            SizedBox(width: 8),
            Text('Select Language', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 18)),
          ],
        ),
        content: SizedBox(
          width: double.maxFinite,
          child: ListView.builder(
            shrinkWrap: true,
            itemCount: langs.length,
            itemBuilder: (context, i) {
              final l = langs[i];
              final isSelected = current.toLowerCase() == l['code']!.toLowerCase();
              final flagStr = l['flag'] ?? '';
              final isSvg = flagStr.endsWith('.svg');

              final cleanBase = ApiConstants.baseUrl.replaceAll('/api/v1', '');
              final fullFlagUrl = flagStr.startsWith('http') ? flagStr : '$cleanBase$flagStr';

              return ListTile(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                leading: isSvg
                    ? ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: SizedBox(
                          width: 32,
                          height: 22,
                          child: SvgPicture.network(
                            fullFlagUrl,
                            fit: BoxFit.cover,
                            placeholderBuilder: (_) => Container(
                              color: Colors.white12,
                              child: const Icon(Icons.flag, size: 14, color: Colors.white38),
                            ),
                          ),
                        ),
                      )
                    : Text(flagStr, style: const TextStyle(fontSize: 22)),
                title: Text(
                  l['label']!,
                  style: TextStyle(
                    color: isSelected ? AppTheme.primaryRed : Colors.white,
                    fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  ),
                ),
                subtitle: Text(
                  l['code']!.toUpperCase(),
                  style: const TextStyle(fontSize: 11, color: AppTheme.textMuted),
                ),
                trailing: isSelected ? const Icon(Icons.check_circle, color: AppTheme.primaryRed) : null,
                onTap: () async {
                  final messenger = ScaffoldMessenger.of(context);
                  Navigator.pop(ctx);
                  await langProv.setLanguage(l['code']!);
                  final ok = await auth.updateProfile(preferredLanguage: l['code']);
                  if (ok && context.mounted) {
                    messenger.showSnackBar(
                      SnackBar(
                        backgroundColor: Colors.green,
                        content: Text('🎉 Language changed to ${l['label']}'),
                      ),
                    );
                  }
                },
              );
            },
          ),
        ),
      ),
    );
  }
}
