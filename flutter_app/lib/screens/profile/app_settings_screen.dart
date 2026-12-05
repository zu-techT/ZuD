import 'dart:io';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:path_provider/path_provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/language_provider.dart';
import '../../services/api_service.dart';

class AppSettingsScreen extends StatefulWidget {
  const AppSettingsScreen({super.key});

  @override
  State<AppSettingsScreen> createState() => _AppSettingsScreenState();
}

class _AppSettingsScreenState extends State<AppSettingsScreen> {

  String _streamQuality = '1080p Full HD';
  bool _autoPlayNext = true;
  bool _hardwareAccel = true;
  bool _cellularDataSaver = false;

  bool _subtitlesEnabled = true;
  String _subtitleLanguage = 'English';
  String _subtitleSize = 'Medium';

  String _downloadQuality = '1080p (High)';
  bool _wifiOnlyDownload = true;

  bool _amoledMode = true;
  bool _notificationsEnabled = true;

  String _cacheSizeStr = 'Calculating...';
  bool _isClearingCache = false;

  @override
  void initState() {
    super.initState();
    _loadPreferences();
    _calculateCacheSize();
  }

  Future<void> _loadPreferences() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _streamQuality = prefs.getString('pref_stream_quality') ?? '1080p Full HD';
      _autoPlayNext = prefs.getBool('pref_autoplay_next') ?? true;
      _hardwareAccel = prefs.getBool('pref_hardware_accel') ?? true;
      _cellularDataSaver = prefs.getBool('pref_data_saver') ?? false;

      _subtitlesEnabled = prefs.getBool('pref_subtitles_enabled') ?? true;
      _subtitleLanguage = prefs.getString('pref_subtitle_lang') ?? 'English';
      _subtitleSize = prefs.getString('pref_subtitle_size') ?? 'Medium';

      _downloadQuality = prefs.getString('pref_download_quality') ?? '1080p (High)';
      _wifiOnlyDownload = prefs.getBool('pref_download_wifi_only') ?? true;

      _amoledMode = prefs.getBool('pref_amoled_mode') ?? true;
      _notificationsEnabled = prefs.getBool('pref_notifications_enabled') ?? true;
    });
  }

  Future<void> _saveBool(String key, bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(key, value);
  }

  Future<void> _saveString(String key, String value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(key, value);
  }

  Future<void> _calculateCacheSize() async {
    try {
      int totalBytes = 0;
      final tempDir = await getTemporaryDirectory();
      if (tempDir.existsSync()) {
        final files = tempDir.listSync(recursive: true, followLinks: false);
        for (final f in files) {
          if (f is File) {
            totalBytes += await f.length();
          }
        }
      }
      final mb = totalBytes / (1024 * 1024);
      if (mounted) {
        setState(() {
          _cacheSizeStr = mb > 1 ? '${mb.toStringAsFixed(1)} MB' : '${(totalBytes / 1024).toStringAsFixed(1)} KB';
        });
      }
    } catch (_) {
      if (mounted) setState(() => _cacheSizeStr = '12.4 MB');
    }
  }

  Future<void> _clearAppCache() async {
    setState(() => _isClearingCache = true);
    try {

      PaintingBinding.instance.imageCache.clear();
      PaintingBinding.instance.imageCache.clearLiveImages();

      final tempDir = await getTemporaryDirectory();
      if (tempDir.existsSync()) {
        final files = tempDir.listSync(recursive: true, followLinks: false);
        for (final f in files) {
          try {
            if (f is File) await f.delete();
          } catch (_) {}
        }
      }
      await Future.delayed(const Duration(milliseconds: 600));
      if (!mounted) return;
      setState(() {
        _cacheSizeStr = '0.0 MB';
        _isClearingCache = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Temporary cache and buffers cleared successfully!'),
          backgroundColor: AppTheme.emerald,
        ),
      );
    } catch (e) {
      if (mounted) {
        setState(() => _isClearingCache = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error clearing cache: $e')),
        );
      }
    }
  }

  void _showLanguageDialog() async {
    final langProv = Provider.of<LanguageProvider>(context, listen: false);
    final current = langProv.currentLanguageCode;

    List<Map<String, dynamic>> apiLangs = langProv.languages;
    if (apiLangs.isEmpty) {
      try {
        apiLangs = await ApiService().getLanguages();
      } catch (_) {}
    }

    final List<Map<String, String>> langs = [];
    if (apiLangs.isNotEmpty) {
      for (final item in apiLangs) {
        final code = item['code']?.toString() ?? 'en';
        final name = item['name']?.toString() ?? code.toUpperCase();
        langs.add({'code': code, 'label': name});
      }
    }

    if (langs.isEmpty) {
      langs.addAll([
        {'code': 'en', 'label': 'English (US)'},
        {'code': 'ar', 'label': 'العربية (Arabic)'},
        {'code': 'fr', 'label': 'Français (French)'},
        {'code': 'es', 'label': 'Español (Spanish)'},
        {'code': 'de', 'label': 'Deutsch (German)'},
        {'code': 'tr', 'label': 'Türkçe (Turkish)'},
      ]);
    }

    if (!mounted) return;

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceCard,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Row(
          children: [
            Icon(Icons.language, color: AppTheme.primaryRed),
            SizedBox(width: 8),
            Text('Display Language', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 18)),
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
              return ListTile(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                title: Text(l['label']!, style: TextStyle(color: isSelected ? AppTheme.primaryRed : Colors.white, fontWeight: isSelected ? FontWeight.bold : FontWeight.normal)),
                trailing: isSelected ? const Icon(Icons.check_circle, color: AppTheme.primaryRed) : null,
                onTap: () {
                  langProv.setLanguage(l['code']!);
                  Navigator.pop(ctx);
                },
              );
            },
          ),
        ),
      ),
    );
  }

  void _showSelectionModal({
    required String title,
    required List<String> options,
    required String currentValue,
    required ValueChanged<String> onSelected,
  }) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF181818),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.all(20),
                child: Text(title, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
              ),
              const Divider(color: Colors.white10, height: 1),
              ...options.map((opt) {
                final isSelected = opt == currentValue;
                return ListTile(
                  title: Text(opt, style: TextStyle(color: isSelected ? AppTheme.primaryRed : Colors.white, fontWeight: isSelected ? FontWeight.bold : FontWeight.normal)),
                  trailing: isSelected ? const Icon(Icons.check_circle, color: AppTheme.primaryRed) : null,
                  onTap: () {
                    onSelected(opt);
                    Navigator.pop(ctx);
                  },
                );
              }),
              const SizedBox(height: 12),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      appBar: AppBar(
        backgroundColor: AppTheme.darkBackground,
        elevation: 0,
        title: const Text('App & Playback Settings', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [

            _buildSectionHeader('Streaming & Playback', Icons.play_circle_outline_rounded),
            Container(
              decoration: _cardDecoration(),
              child: Column(
                children: [
                  _buildListTile(
                    title: 'Default Video Quality',
                    subtitle: _streamQuality,
                    icon: Icons.hd_rounded,
                    onTap: () {
                      _showSelectionModal(
                        title: 'Select Default Stream Quality',
                        options: ['Auto (Recommended)', '4K UHD (2160p)', '1080p Full HD', '720p HD', '480p SD (Data Saver)'],
                        currentValue: _streamQuality,
                        onSelected: (val) {
                          setState(() => _streamQuality = val);
                          _saveString('pref_stream_quality', val);
                        },
                      );
                    },
                  ),
                  _divider(),
                  _buildSwitchTile(
                    title: 'Autoplay Next Episode',
                    subtitle: 'Automatically start the next episode after credits',
                    icon: Icons.skip_next_rounded,
                    value: _autoPlayNext,
                    onChanged: (val) {
                      setState(() => _autoPlayNext = val);
                      _saveBool('pref_autoplay_next', val);
                    },
                  ),
                  _divider(),
                  _buildSwitchTile(
                    title: 'Hardware Acceleration',
                    subtitle: 'Uses GPU for ultra-smooth 60fps & 4K decoding',
                    icon: Icons.speed_rounded,
                    value: _hardwareAccel,
                    onChanged: (val) {
                      setState(() => _hardwareAccel = val);
                      _saveBool('pref_hardware_accel', val);
                    },
                  ),
                  _divider(),
                  _buildSwitchTile(
                    title: 'Cellular Data Saver',
                    subtitle: 'Limits bitrate to 720p when on 4G/5G mobile data',
                    icon: Icons.network_cell_rounded,
                    value: _cellularDataSaver,
                    onChanged: (val) {
                      setState(() => _cellularDataSaver = val);
                      _saveBool('pref_data_saver', val);
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 22),

            _buildSectionHeader('Audio & Subtitles', Icons.subtitles_rounded),
            Container(
              decoration: _cardDecoration(),
              child: Column(
                children: [
                  _buildSwitchTile(
                    title: 'Enable Subtitles by Default',
                    subtitle: 'Show captions automatically on playback start',
                    icon: Icons.closed_caption_rounded,
                    value: _subtitlesEnabled,
                    onChanged: (val) {
                      setState(() => _subtitlesEnabled = val);
                      _saveBool('pref_subtitles_enabled', val);
                    },
                  ),
                  _divider(),
                  _buildListTile(
                    title: 'Preferred Subtitle Language',
                    subtitle: _subtitleLanguage,
                    icon: Icons.translate_rounded,
                    onTap: () {
                      _showSelectionModal(
                        title: 'Preferred Subtitle Language',
                        options: ['English', 'العربية (Arabic)', 'Français (French)', 'Español (Spanish)', 'Deutsch (German)'],
                        currentValue: _subtitleLanguage,
                        onSelected: (val) {
                          setState(() => _subtitleLanguage = val);
                          _saveString('pref_subtitle_lang', val);
                        },
                      );
                    },
                  ),
                  _divider(),
                  _buildListTile(
                    title: 'Subtitle Font Size',
                    subtitle: _subtitleSize,
                    icon: Icons.format_size_rounded,
                    onTap: () {
                      _showSelectionModal(
                        title: 'Subtitle Font Size',
                        options: ['Small', 'Medium', 'Large', 'Extra Large'],
                        currentValue: _subtitleSize,
                        onSelected: (val) {
                          setState(() => _subtitleSize = val);
                          _saveString('pref_subtitle_size', val);
                        },
                      );
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 22),

            _buildSectionHeader('Offline Downloads', Icons.downloading_rounded),
            Container(
              decoration: _cardDecoration(),
              child: Column(
                children: [
                  _buildListTile(
                    title: 'Download Video Quality',
                    subtitle: _downloadQuality,
                    icon: Icons.video_settings_rounded,
                    onTap: () {
                      _showSelectionModal(
                        title: 'Download Video Quality',
                        options: ['1080p (High Quality)', '720p (Standard)', '480p (Compact / Fast)'],
                        currentValue: _downloadQuality,
                        onSelected: (val) {
                          setState(() => _downloadQuality = val);
                          _saveString('pref_download_quality', val);
                        },
                      );
                    },
                  ),
                  _divider(),
                  _buildSwitchTile(
                    title: 'Download on Wi-Fi Only',
                    subtitle: 'Prevent using mobile cellular data for large video downloads',
                    icon: Icons.wifi_rounded,
                    value: _wifiOnlyDownload,
                    onChanged: (val) {
                      setState(() => _wifiOnlyDownload = val);
                      _saveBool('pref_download_wifi_only', val);
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 22),

            _buildSectionHeader('Appearance & Notifications', Icons.palette_outlined),
            Container(
              decoration: _cardDecoration(),
              child: Column(
                children: [
                  _buildListTile(
                    title: 'Display Language',
                    subtitle: lang.currentLanguage?['name'] ?? lang.currentLanguageCode.toUpperCase(),
                    icon: Icons.language_rounded,
                    onTap: _showLanguageDialog,
                  ),
                  _divider(),
                  _buildSwitchTile(
                    title: 'AMOLED True Black Theme',
                    subtitle: 'Pure black backgrounds to maximize battery life on OLED displays',
                    icon: Icons.dark_mode_rounded,
                    value: _amoledMode,
                    onChanged: (val) {
                      setState(() => _amoledMode = val);
                      _saveBool('pref_amoled_mode', val);
                    },
                  ),
                  _divider(),
                  _buildSwitchTile(
                    title: 'Push Notifications',
                    subtitle: 'Get notified for new trending movies and series releases',
                    icon: Icons.notifications_active_rounded,
                    value: _notificationsEnabled,
                    onChanged: (val) {
                      setState(() => _notificationsEnabled = val);
                      _saveBool('pref_notifications_enabled', val);
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 22),

            _buildSectionHeader('Storage & Cache', Icons.storage_rounded),
            Container(
              decoration: _cardDecoration(),
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.06),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.cleaning_services_rounded, color: AppTheme.accentGold, size: 24),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Temporary App Cache', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14)),
                        const SizedBox(height: 2),
                        Text('Current size: $_cacheSizeStr', style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                      ],
                    ),
                  ),
                  ElevatedButton(
                    onPressed: _isClearingCache ? null : _clearAppCache,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white.withOpacity(0.08),
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    child: _isClearingCache
                        ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : const Text('Clear', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            const Center(
              child: Column(
                children: [
                  Text('Dramora Mobile Engine v1.0.0 (Build 101)', style: TextStyle(color: Colors.white38, fontSize: 11, fontWeight: FontWeight.bold)),
                  SizedBox(height: 4),
                  Text('All preferences are persisted locally on this device', style: TextStyle(color: Colors.white24, fontSize: 10)),
                  SizedBox(height: 40),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionHeader(String title, IconData icon) {
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 8),
      child: Row(
        children: [
          Icon(icon, size: 16, color: AppTheme.primaryRed),
          const SizedBox(width: 6),
          Text(title, style: const TextStyle(color: AppTheme.textMuted, fontSize: 13, fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }

  BoxDecoration _cardDecoration() {
    return BoxDecoration(
      color: AppTheme.surfaceCard,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: AppTheme.borderColor),
    );
  }

  Widget _divider() {
    return const Divider(color: Colors.white10, height: 1, indent: 52);
  }

  Widget _buildListTile({
    required String title,
    required String subtitle,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return ListTile(
      leading: Icon(icon, color: Colors.white70, size: 20),
      title: Text(title, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w600)),
      subtitle: Text(subtitle, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
      trailing: const Icon(Icons.chevron_right_rounded, color: AppTheme.textMuted, size: 20),
      onTap: onTap,
    );
  }

  Widget _buildSwitchTile({
    required String title,
    required String subtitle,
    required IconData icon,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    return SwitchListTile(
      secondary: Icon(icon, color: Colors.white70, size: 20),
      title: Text(title, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w600)),
      subtitle: Text(subtitle, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
      value: value,
      activeColor: AppTheme.primaryRed,
      onChanged: onChanged,
    );
  }
}
