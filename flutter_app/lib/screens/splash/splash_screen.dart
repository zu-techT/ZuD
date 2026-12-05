import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../services/api_service.dart';
import '../../services/ad_service.dart';
import '../auth/login_screen.dart';
import '../main_nav_screen.dart';
import '../onboarding/onboarding_screen.dart';
import 'package:onesignal_flutter/onesignal_flutter.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  final ApiService _apiService = ApiService();
  bool _isLoading = true;
  ApiCheckResult? _errorResult;

  @override
  void initState() {
    super.initState();
    _initApp();
  }

  Future<void> _initApp() async {
    setState(() {
      _isLoading = true;
      _errorResult = null;
    });

    final stopwatch = Stopwatch()..start();
    final checkResult = await _apiService.checkApiHealth();

    final elapsed = stopwatch.elapsedMilliseconds;
    if (elapsed < 1200) {
      await Future.delayed(Duration(milliseconds: 1200 - elapsed));
    }

    if (!mounted) return;
    if (!checkResult.isSuccess) {
      setState(() {
        _isLoading = false;
        _errorResult = checkResult;
      });
      return;
    }
    final config = checkResult.config;
    await AdService.instance.init(config);
    if (config != null && config['oneSignalAppId'] != null && config['oneSignalAppId'].toString().isNotEmpty) {
      try {
        OneSignal.Debug.setLogLevel(OSLogLevel.verbose);
        OneSignal.initialize(config['oneSignalAppId']);
        OneSignal.Notifications.requestPermission(true);
      } catch (e) {
        debugPrint("OneSignal initialization error: $e");
      }
    }

    if (!mounted) return;
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    await authProvider.checkAuth();

    if (!mounted) return;
    final prefs = await SharedPreferences.getInstance();
    if (!mounted) return;

    final bool seenOnboarding = prefs.getBool('dramora_seen_onboarding') ?? false;

    if (!seenOnboarding) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => OnboardingScreen(config: config)),
      );
      return;
    }
    final isForceLogin = config?['features']?['isForceLogin'] == true ||
        config?['isForceLoginMobile'] == true;

    if (isForceLogin && !authProvider.isAuthenticated) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const LoginScreen(isForceLogin: true)),
      );
    } else {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const MainNavScreen()),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      body: Stack(
        children: [
          Positioned(
            top: -50,
            right: -50,
            child: Container(
              width: 250,
              height: 250,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppTheme.primaryRed.withOpacity(0.15),
              ),
            ),
          ),
          Positioned(
            bottom: -80,
            left: -80,
            child: Container(
              width: 280,
              height: 280,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.red.shade900.withOpacity(0.12),
              ),
            ),
          ),

          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 96,
                      height: 96,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(24),
                        boxShadow: [
                          BoxShadow(
                            color: AppTheme.primaryRed.withOpacity(0.45),
                            blurRadius: 28,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(24),
                        child: Image.asset(
                          'assets/images/app_logo.png',
                          width: 96,
                          height: 96,
                          fit: BoxFit.contain,
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    RichText(
                      text: const TextSpan(
                        style: TextStyle(
                          fontSize: 30,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.5,
                        ),
                        children: [
                          TextSpan(text: 'Dram', style: TextStyle(color: Colors.white)),
                          TextSpan(text: 'ora', style: TextStyle(color: AppTheme.primaryRed)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Unlimited Short Dramas, Movies & TV Shows',
                      style: TextStyle(
                        color: AppTheme.textMuted,
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                      ),
                    ),

                    const SizedBox(height: 48),
                    if (_isLoading) ...[
                      const SizedBox(
                        width: 26,
                        height: 26,
                        child: CircularProgressIndicator(
                          color: AppTheme.primaryRed,
                          strokeWidth: 2.5,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        lang.t('checkingConnection', 'Verifying connection...'),
                        style: const TextStyle(
                          color: AppTheme.textMuted,
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                    if (!_isLoading && _errorResult != null) ...[
                      _buildErrorCard(lang, _errorResult!),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorCard(LanguageProvider lang, ApiCheckResult result) {
    IconData icon;
    Color iconColor;
    String title;
    String description;

    switch (result.errorType) {
      case ApiErrorType.noInternet:
        icon = Icons.wifi_off_rounded;
        iconColor = Colors.amberAccent;
        title = lang.t('noInternetTitle', 'No Internet Connection');
        description = lang.t(
          'noInternetMsg',
          'Please check your Wi-Fi or cellular network settings and try again.',
        );
        break;
      case ApiErrorType.invalidApiKey:
        icon = Icons.vpn_key_off_rounded;
        iconColor = Colors.deepOrangeAccent;
        title = lang.t('invalidApiKeyTitle', 'Invalid API Key');
        description = lang.t(
          'invalidApiKeyMsg',
          'The API Access Key is invalid or unauthorized. Please verify your settings in the Admin CMS.',
        );
        break;
      case ApiErrorType.serverUnavailable:
      default:
        icon = Icons.cloud_off_rounded;
        iconColor = AppTheme.primaryRed;
        title = lang.t('serverUnavailableTitle', 'Server Unavailable');
        description = lang.t(
          'serverUnavailableMsg',
          'Unable to connect to the Dramora server. The server might be undergoing maintenance or is temporarily unreachable.',
        );
        break;
    }

    return Container(
      width: double.infinity,
      constraints: const BoxConstraints(maxWidth: 380),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCard,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: iconColor.withOpacity(0.4), width: 1.5),
        boxShadow: [
          BoxShadow(
            color: iconColor.withOpacity(0.15),
            blurRadius: 24,
            spreadRadius: 2,
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: iconColor.withOpacity(0.12),
            ),
            child: Icon(icon, color: iconColor, size: 36),
          ),
          const SizedBox(height: 16),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            description,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 12,
              color: AppTheme.textMuted,
              height: 1.45,
            ),
          ),
          const SizedBox(height: 22),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: ElevatedButton.icon(
              onPressed: _initApp,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: Text(
                lang.t('retryConnection', 'Retry Connection'),
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.primaryRed,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                elevation: 4,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
