import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

class AdService {
  static final AdService instance = AdService._internal();
  AdService._internal();

  bool isInitialized = false;
  bool isAdsEnabled = true;
  int interstitialInterval = 3;
  int _actionCounter = 0;
  static const String _androidDefaultBanner = 'ca-app-pub-3940256099942544/6300978111';
  static const String _androidDefaultInterstitial = 'ca-app-pub-3940256099942544/1033173712';
  static const String _androidDefaultRewarded = 'ca-app-pub-3940256099942544/5224354917';

  static const String _iosDefaultBanner = 'ca-app-pub-3940256099942544/2934735716';
  static const String _iosDefaultInterstitial = 'ca-app-pub-3940256099942544/4411468910';
  static const String _iosDefaultRewarded = 'ca-app-pub-3940256099942544/1712485313';

  String bannerAdUnitId = _androidDefaultBanner;
  String interstitialAdUnitId = _androidDefaultInterstitial;
  String rewardedAdUnitId = _androidDefaultRewarded;

  InterstitialAd? _interstitialAd;
  bool _isInterstitialLoading = false;

  RewardedAd? _rewardedAd;
  bool _isRewardedLoading = false;

  /// Initialize AdMob with remote config from /settings/mobile-config
  Future<void> init([Map<String, dynamic>? config]) async {
    try {
      if (config != null) {
        final platformConfig = (Platform.isIOS ? config['ios'] : config['android']) as Map<String, dynamic>?;
        if (platformConfig != null) {
          isAdsEnabled = platformConfig['isAdsEnabled'] != false;
          interstitialInterval = platformConfig['interstitialInterval'] ?? 3;

          final banner = platformConfig['bannerAdId']?.toString().trim();
          final interstitial = platformConfig['interstitialAdId']?.toString().trim();
          final rewarded = platformConfig['rewardedAdId']?.toString().trim();

          if (banner != null && banner.isNotEmpty) bannerAdUnitId = banner;
          if (interstitial != null && interstitial.isNotEmpty) interstitialAdUnitId = interstitial;
          if (rewarded != null && rewarded.isNotEmpty) rewardedAdUnitId = rewarded;
        }
      } else {
        if (Platform.isIOS) {
          bannerAdUnitId = _iosDefaultBanner;
          interstitialAdUnitId = _iosDefaultInterstitial;
          rewardedAdUnitId = _iosDefaultRewarded;
        } else {
          bannerAdUnitId = _androidDefaultBanner;
          interstitialAdUnitId = _androidDefaultInterstitial;
          rewardedAdUnitId = _androidDefaultRewarded;
        }
      }

      if (isAdsEnabled) {
        await MobileAds.instance.initialize();
        isInitialized = true;
        loadInterstitialAd();
        loadRewardedAd();
      }
    } catch (e) {
      debugPrint('AdService initialization error: $e');
    }
  }

  /// Create Adaptive Banner Ad Widget
  BannerAd? createBannerAd({
    Function(Ad)? onAdLoaded,
    Function(Ad, LoadAdError)? onAdFailed,
  }) {
    if (!isAdsEnabled) return null;

    final bannerAd = BannerAd(
      adUnitId: bannerAdUnitId,
      size: AdSize.banner,
      request: const AdRequest(),
      listener: BannerAdListener(
        onAdLoaded: (ad) {
          debugPrint('AdMob: Banner Ad loaded successfully.');
          onAdLoaded?.call(ad);
        },
        onAdFailedToLoad: (ad, error) {
          debugPrint('AdMob: Banner Ad failed to load: $error');
          ad.dispose();
          onAdFailed?.call(ad, error);
        },
      ),
    );

    bannerAd.load();
    return bannerAd;
  }

  /// Preload Interstitial Ad
  void loadInterstitialAd() {
    if (!isAdsEnabled || _isInterstitialLoading || _interstitialAd != null) return;
    _isInterstitialLoading = true;

    InterstitialAd.load(
      adUnitId: interstitialAdUnitId,
      request: const AdRequest(),
      adLoadCallback: InterstitialAdLoadCallback(
        onAdLoaded: (ad) {
          _interstitialAd = ad;
          _isInterstitialLoading = false;
          debugPrint('AdMob: Interstitial Ad loaded.');
        },
        onAdFailedToLoad: (error) {
          _interstitialAd = null;
          _isInterstitialLoading = false;
          debugPrint('AdMob: Interstitial failed to load: $error');
        },
      ),
    );
  }

  /// Show Interstitial Ad (frequency capped by interval)
  void showInterstitialAd({VoidCallback? onDismissed}) {
    if (!isAdsEnabled) {
      onDismissed?.call();
      return;
    }

    _actionCounter++;
    if (_actionCounter % interstitialInterval != 0) {
      onDismissed?.call();
      return;
    }

    if (_interstitialAd != null) {
      _interstitialAd!.fullScreenContentCallback = FullScreenContentCallback(
        onAdDismissedFullScreenContent: (ad) {
          ad.dispose();
          _interstitialAd = null;
          loadInterstitialAd();
          onDismissed?.call();
        },
        onAdFailedToShowFullScreenContent: (ad, error) {
          ad.dispose();
          _interstitialAd = null;
          loadInterstitialAd();
          onDismissed?.call();
        },
      );
      _interstitialAd!.show();
    } else {
      loadInterstitialAd();
      onDismissed?.call();
    }
  }

  /// Preload Rewarded Ad
  void loadRewardedAd() {
    if (!isAdsEnabled || _isRewardedLoading || _rewardedAd != null) return;
    _isRewardedLoading = true;

    RewardedAd.load(
      adUnitId: rewardedAdUnitId,
      request: const AdRequest(),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) {
          _rewardedAd = ad;
          _isRewardedLoading = false;
          debugPrint('AdMob: Rewarded Ad loaded.');
        },
        onAdFailedToLoad: (error) {
          _rewardedAd = null;
          _isRewardedLoading = false;
          debugPrint('AdMob: Rewarded Ad failed to load: $error');
        },
      ),
    );
  }

  /// Show Rewarded Ad with reward callback
  void showRewardedAd({
    required Function(RewardItem reward) onRewarded,
    VoidCallback? onDismissed,
  }) {
    if (!isAdsEnabled) {
      onDismissed?.call();
      return;
    }

    if (_rewardedAd != null) {
      _rewardedAd!.fullScreenContentCallback = FullScreenContentCallback(
        onAdDismissedFullScreenContent: (ad) {
          ad.dispose();
          _rewardedAd = null;
          loadRewardedAd();
          onDismissed?.call();
        },
        onAdFailedToShowFullScreenContent: (ad, error) {
          ad.dispose();
          _rewardedAd = null;
          loadRewardedAd();
          onDismissed?.call();
        },
      );

      _rewardedAd!.show(
        onUserEarnedReward: (ad, reward) {
          debugPrint('AdMob: User earned reward: ${reward.amount} ${reward.type}');
          onRewarded(reward);
        },
      );
    } else {
      loadRewardedAd();
      onDismissed?.call();
    }
  }
}
