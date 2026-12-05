import 'dart:async';
import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';

class DeleteAccountCountdownDialog extends StatefulWidget {
  final Future<void> Function() onConfirmDelete;

  const DeleteAccountCountdownDialog({super.key, required this.onConfirmDelete});

  @override
  State<DeleteAccountCountdownDialog> createState() => _DeleteAccountCountdownDialogState();
}

class _DeleteAccountCountdownDialogState extends State<DeleteAccountCountdownDialog> {
  int _secondsLeft = 10;
  Timer? _timer;
  bool _isDeleting = false;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_secondsLeft <= 1) {
        t.cancel();
        if (mounted) setState(() => _secondsLeft = 0);
      } else {
        if (mounted) setState(() => _secondsLeft--);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: AppTheme.surfaceCard,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      title: const Row(
        children: [
          Icon(Icons.warning_amber_rounded, color: AppTheme.primaryRed, size: 28),
          SizedBox(width: 8),
          Text('Delete Account', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Are you completely sure? This action is PERMANENT.\n\nAll your watchlists, active subscriptions, device connections, and streaming history will be wiped immediately.',
            style: TextStyle(color: AppTheme.textMuted, height: 1.4, fontSize: 13),
          ),
          const SizedBox(height: 16),
          if (_secondsLeft > 0)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.red.withOpacity(0.12),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.red.withOpacity(0.3)),
              ),
              child: Row(
                children: [
                  const SizedBox(
                    width: 14,
                    height: 14,
                    child: CircularProgressIndicator(strokeWidth: 2, color: AppTheme.primaryRed),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Safety lock: Delete button available in $_secondsLeft s...',
                      style: const TextStyle(color: Colors.redAccent, fontSize: 11, fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _isDeleting ? null : () => Navigator.pop(context),
          child: const Text('Keep Account'),
        ),
        if (_secondsLeft > 0)
          ElevatedButton(
            onPressed: null,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white10,
              disabledBackgroundColor: Colors.white10,
              disabledForegroundColor: Colors.white38,
            ),
            child: Text('Please wait ($_secondsLeft s)'),
          )
        else
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
            onPressed: _isDeleting
                ? null
                : () async {
                    setState(() => _isDeleting = true);
                    await widget.onConfirmDelete();
                  },
            child: _isDeleting
                ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                : const Text('Delete Forever', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
      ],
    );
  }
}
