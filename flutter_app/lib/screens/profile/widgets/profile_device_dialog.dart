import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/user_model.dart';
import '../../../services/api_service.dart';

class ProfileDeviceDialog {
  static IconData getDeviceIcon(String type) {
    switch (type.toLowerCase()) {
      case 'browser':
        return Icons.laptop_mac;
      case 'android':
        return Icons.phone_android;
      case 'ios':
        return Icons.phone_iphone;
      case 'tv':
        return Icons.tv;
      default:
        return Icons.devices;
    }
  }

  static Future<void> showManageDevicesDialog({
    required BuildContext context,
    required List<DeviceSession> devices,
    required int maxScreens,
    required int activeScreens,
    required String planName,
    required ApiService api,
    required VoidCallback onRefresh,
  }) async {
    await showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) {
          return AlertDialog(
            backgroundColor: AppTheme.surfaceCard,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            title: Row(
              children: [
                const Icon(Icons.devices, color: AppTheme.primaryRed),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Active Streaming Screens',
                    style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: AppTheme.primaryRed.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    '$activeScreens / $maxScreens Allowed',
                    style: const TextStyle(color: AppTheme.primaryRed, fontSize: 11, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
            content: SizedBox(
              width: double.maxFinite,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Plan: $planName (Max $maxScreens simultaneous screen${maxScreens > 1 ? 's' : ''})',
                    style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                  ),
                  const SizedBox(height: 12),
                  if (devices.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Center(
                        child: Text('No active device sessions found.', style: TextStyle(color: AppTheme.textMuted)),
                      ),
                    )
                  else
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxHeight: 280),
                      child: ListView.separated(
                        shrinkWrap: true,
                        itemCount: devices.length,
                        separatorBuilder: (_, __) => const Divider(color: Colors.white10, height: 1),
                        itemBuilder: (context, i) {
                          final dev = devices[i];
                          final isCurrent = dev.isCurrentDevice == true;
                          return ListTile(
                            contentPadding: EdgeInsets.zero,
                            leading: Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: isCurrent ? AppTheme.primaryRed.withOpacity(0.2) : Colors.white10,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                getDeviceIcon(dev.deviceType),
                                size: 20,
                                color: isCurrent ? AppTheme.primaryRed : Colors.white70,
                              ),
                            ),
                            title: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    dev.deviceName,
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontWeight: isCurrent ? FontWeight.bold : FontWeight.normal,
                                      fontSize: 13,
                                    ),
                                  ),
                                ),
                                if (isCurrent)
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: Colors.green.withOpacity(0.2),
                                      borderRadius: BorderRadius.circular(4),
                                    ),
                                    child: const Text('THIS DEVICE', style: TextStyle(color: Colors.green, fontSize: 9, fontWeight: FontWeight.bold)),
                                  ),
                              ],
                            ),
                            subtitle: Text(
                              'IP: ${dev.ipAddress} • Last Active: ${dev.lastActive}',
                              style: const TextStyle(color: AppTheme.textMuted, fontSize: 10),
                            ),
                            trailing: isCurrent
                                ? null
                                : IconButton(
                                    icon: const Icon(Icons.logout, size: 18, color: Colors.redAccent),
                                    tooltip: 'Log out device',
                                    onPressed: () async {
                                      Navigator.pop(ctx);
                                      try {
                                        await api.revokeDevice(dev.deviceId);
                                        onRefresh();
                                      } catch (_) {}
                                    },
                                  ),
                          );
                        },
                      ),
                    ),
                ],
              ),
            ),
            actions: [
              if (devices.length > 1)
                TextButton(
                  onPressed: () async {
                    Navigator.pop(ctx);
                    try {
                      await api.revokeAllOtherDevices();
                      onRefresh();
                    } catch (_) {}
                  },
                  child: const Text('Log Out Other Devices', style: TextStyle(color: Colors.redAccent, fontSize: 12)),
                ),
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Close'),
              ),
            ],
          );
        },
      ),
    );
  }
}
