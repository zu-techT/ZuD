import 'dart:io';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/config/app_config.dart';
import '../core/theme/app_theme.dart';

class DownloadService {
  static final DownloadService _instance = DownloadService._internal();
  factory DownloadService() => _instance;
  DownloadService._internal();

  final Dio _dio = Dio();

  String sanitizeFileName(String name) {
    return name.replaceAll(RegExp(r'[\\/:*?"<>|]'), '_').trim();
  }

  Future<String> getDownloadPath(String fileName) async {
    final dir = await getApplicationDocumentsDirectory();
    final clean = sanitizeFileName(fileName);
    return '${dir.path}/$clean.mp4';
  }

  Future<bool> isDownloaded(String fileName) async {
    try {
      final path = await getDownloadPath(fileName);
      final file = File(path);
      return await file.exists() && (await file.length()) > 1024;
    } catch (_) {
      return false;
    }
  }

  Future<void> deleteDownload(String fileName) async {
    try {
      final path = await getDownloadPath(fileName);
      final file = File(path);
      if (await file.exists()) {
        await file.delete();
      }
    } catch (_) {}
  }

  Future<String?> downloadMedia(
    String url,
    String fileName, {
    Function(int, int)? onProgress,
    CancelToken? cancelToken,
  }) async {
    try {
      if (Platform.isAndroid) {
        var status = await Permission.storage.request();
        if (!status.isGranted) {
          status = await Permission.photos.request();
        }
      }

      final savePath = await getDownloadPath(fileName);

      final response = await _dio.download(
        url,
        savePath,
        cancelToken: cancelToken,
        onReceiveProgress: (received, total) {
          if (onProgress != null && total != -1) {
            onProgress(received, total);
          }
        },
      );

      if (response.statusCode != null && (response.statusCode! < 200 || response.statusCode! >= 300)) {
        await deleteDownload(fileName);
        return null;
      }

      final contentType = response.headers.value('content-type')?.toLowerCase() ?? '';
      if (contentType.contains('text/html')) {
        await deleteDownload(fileName);
        return null;
      }

      final file = File(savePath);
      if (!await file.exists()) return null;
      final len = await file.length();
      if (len < 1024 * 100) {

        final bytes = await file.openRead(0, 150).first;
        final preview = String.fromCharCodes(bytes).toLowerCase();
        if (preview.contains('<html') || preview.contains('<!doctype') || preview.contains('{"success":false') || preview.contains('{"message"')) {
          await file.delete();
          return null;
        }
      }

      return savePath;
    } catch (_) {
      return null;
    }
  }

  /// Handles both Local (Direct In-App with Progress) and External (Browser) downloads
  Future<void> handleDownload(
    BuildContext context, {
    required String rawUrl,
    required String title,
    required String downloadType, // 'local' or 'external'
    VoidCallback? onDownloadComplete,
  }) async {
    if (rawUrl.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Download URL is not available.')),
      );
      return;
    }

    final resolved = AppConfig.resolveMediaUrl(rawUrl.trim());

    final lower = resolved.toLowerCase();
    final isEmbed = lower.contains('youtube.com') ||
        lower.contains('youtu.be') ||
        lower.contains('<iframe') ||
        lower.contains('/embed/');

    if (isEmbed) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Row(
              children: [
                Icon(Icons.info_outline, color: Colors.amber, size: 20),
                SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'This title uses an external embedded player which cannot be downloaded offline. You can watch it online anytime!',
                    style: TextStyle(color: Colors.white, fontSize: 13),
                  ),
                ),
              ],
            ),
            backgroundColor: const Color(0xFF1E293B),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            duration: const Duration(seconds: 4),
          ),
        );
      }
      return;
    }

    final isExternal = downloadType == 'external' ||
        (!resolved.endsWith('.mp4') &&
            !resolved.endsWith('.mkv') &&
            !resolved.endsWith('.m3u8') &&
            (resolved.contains('mega.nz') ||
                resolved.contains('drive.google.com') ||
                resolved.contains('mediafire.com') ||
                resolved.contains('1fichier.com') ||
                resolved.contains('dropbox.com')));

    if (isExternal) {
      final uri = Uri.tryParse(resolved);
      if (uri != null) {
        try {
          if (context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: const Row(
                  children: [
                    Icon(Icons.open_in_browser_rounded, color: Colors.white, size: 20),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Opening download in external browser (Chrome/Safari)...',
                        style: TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
                backgroundColor: Colors.blueAccent.shade700,
                behavior: SnackBarBehavior.floating,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                duration: const Duration(seconds: 3),
              ),
            );
          }
          await launchUrl(uri, mode: LaunchMode.externalApplication);
        } catch (_) {
          if (context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Could not open download link in browser.')),
            );
          }
        }
      }
      return;
    }

    final alreadyDownloaded = await isDownloaded(title);
    if (alreadyDownloaded) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(Icons.check_circle_rounded, color: Colors.greenAccent, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    '"$title" is already downloaded! Available in the Downloads tab.',
                    style: const TextStyle(color: Colors.white),
                  ),
                ),
              ],
            ),
            backgroundColor: const Color(0xFF1E293B),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      }
      return;
    }

    if (!context.mounted) return;

    final CancelToken cancelToken = CancelToken();
    final ValueNotifier<double> progressNotifier = ValueNotifier<double>(0.0);
    final ValueNotifier<String> sizeNotifier = ValueNotifier<String>('0 MB / -- MB');

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) {
        return PopScope(
          canPop: false,
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop) {
              cancelToken.cancel('User cancelled');
              Navigator.of(dialogCtx).pop();
            }
          },
          child: Dialog(
            backgroundColor: const Color(0xFF1E1E1E),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryRed.withOpacity(0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.download_rounded, color: AppTheme.primaryRed, size: 32),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Downloading "$title"',
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Saving offline directly into Dramora...',
                    style: TextStyle(color: AppTheme.textMuted, fontSize: 12),
                  ),
                  const SizedBox(height: 20),
                  ValueListenableBuilder<double>(
                    valueListenable: progressNotifier,
                    builder: (_, progress, __) {
                      return Column(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: LinearProgressIndicator(
                              value: progress > 0 ? progress : null,
                              backgroundColor: Colors.white12,
                              color: AppTheme.primaryRed,
                              minHeight: 8,
                            ),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                '${(progress * 100).toStringAsFixed(0)}%',
                                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                              ),
                              ValueListenableBuilder<String>(
                                valueListenable: sizeNotifier,
                                builder: (_, sizeText, __) {
                                  return Text(
                                    sizeText,
                                    style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
                                  );
                                },
                              ),
                            ],
                          ),
                        ],
                      );
                    },
                  ),
                  const SizedBox(height: 20),
                  TextButton(
                    onPressed: () {
                      cancelToken.cancel('User cancelled download');
                      Navigator.of(dialogCtx).pop();
                    },
                    child: const Text('Cancel', style: TextStyle(color: Colors.redAccent)),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );

    final result = await downloadMedia(
      resolved,
      title,
      cancelToken: cancelToken,
      onProgress: (received, total) {
        if (total > 0) {
          final progress = received / total;
          progressNotifier.value = progress;
          final recMb = (received / (1024 * 1024)).toStringAsFixed(1);
          final totMb = (total / (1024 * 1024)).toStringAsFixed(1);
          sizeNotifier.value = '$recMb MB / $totMb MB';
        }
      },
    );

    if (context.mounted && Navigator.of(context).canPop()) {
      Navigator.of(context, rootNavigator: true).pop();
    }

    if (result != null) {
      onDownloadComplete?.call();
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(Icons.check_circle_rounded, color: Colors.greenAccent, size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    '✅ "$title" downloaded successfully! Ready to watch offline in Downloads.',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ),
            backgroundColor: const Color(0xFF0F172A),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            duration: const Duration(seconds: 4),
          ),
        );
      }
    } else if (!cancelToken.isCancelled) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Download failed: The media stream is unavailable, returned an error, or cannot be saved offline.'),
            backgroundColor: Colors.redAccent,
          ),
        );
      }
    }
  }
}
