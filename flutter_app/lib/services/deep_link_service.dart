import 'dart:async';
import 'package:app_links/app_links.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../screens/main_nav_screen.dart';

class DeepLinkService {
  static final DeepLinkService _instance = DeepLinkService._internal();
  factory DeepLinkService() => _instance;
  DeepLinkService._internal();

  final AppLinks _appLinks = AppLinks();
  StreamSubscription<Uri>? _linkSub;
  GlobalKey<NavigatorState>? _navigatorKey;

  void init(GlobalKey<NavigatorState> navigatorKey) {
    _navigatorKey = navigatorKey;
    _initDeepLinks();
  }

  Future<void> _initDeepLinks() async {
    try {
      final initialUri = await _appLinks.getInitialLink();
      if (initialUri != null) {
        _handleUri(initialUri);
      }
    } catch (e) {
      debugPrint('DeepLink error reading initial link: $e');
    }

    _linkSub = _appLinks.uriLinkStream.listen(
      (uri) => _handleUri(uri),
      onError: (err) {
        debugPrint('DeepLink stream error: $err');
      },
    );
  }

  Future<void> _handleUri(Uri uri) async {
    debugPrint('DeepLink received: $uri');
    final isCallback = uri.scheme == 'dramora' &&
        (uri.host == 'login-callback' || uri.path.contains('login-callback'));

    if (isCallback) {
      final token = uri.queryParameters['token'];
      final error = uri.queryParameters['error'];

      final navContext = _navigatorKey?.currentContext;
      if (navContext == null) return;

      if (token != null && token.isNotEmpty) {
        final auth = Provider.of<AuthProvider>(navContext, listen: false);
        final success = await auth.loginWithToken(token);
        if (success && navContext.mounted) {
          ScaffoldMessenger.of(navContext).showSnackBar(
            const SnackBar(
              backgroundColor: Color(0xFF10B981),
              content: Text('Signed in successfully with Social Account!'),
            ),
          );
          Navigator.of(navContext).pushAndRemoveUntil(
            MaterialPageRoute(builder: (_) => const MainNavScreen()),
            (route) => false,
          );
        } else if (navContext.mounted) {
          ScaffoldMessenger.of(navContext).showSnackBar(
            SnackBar(
              backgroundColor: const Color(0xFFE50914),
              content: Text(auth.errorMessage ?? 'Failed to authenticate session.'),
            ),
          );
        }
      } else if (error != null && navContext.mounted) {
        ScaffoldMessenger.of(navContext).showSnackBar(
          SnackBar(
            backgroundColor: const Color(0xFFE50914),
            content: Text(error),
          ),
        );
      }
    }
  }

  void dispose() {
    _linkSub?.cancel();
  }
}
