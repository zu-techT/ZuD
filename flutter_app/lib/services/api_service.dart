import '../models/user_model.dart';
import '../models/movie_model.dart';
import '../models/series_model.dart';
import '../models/plan_model.dart';
import '../models/short_drama_model.dart';
import 'api_client.dart';
import 'auth_api_service.dart';
import 'media_api_service.dart';
import 'user_api_service.dart';

export 'api_client.dart' show ApiErrorType, ApiCheckResult, DeviceLimitException;

class ApiService {
  final ApiClient _client = ApiClient();
  final AuthApiService _auth = AuthApiService();
  final MediaApiService _media = MediaApiService();
  final UserApiService _user = UserApiService();

  static String? get activeProfileId => ApiClient.activeProfileId;
  static set activeProfileId(String? val) => ApiClient.activeProfileId = val;

  static bool get isKidsMode => ApiClient.isKidsMode;
  static set isKidsMode(bool val) => ApiClient.isKidsMode = val;

  static int get maxShortAdsPerDay => ApiClient.maxShortAdsPerDay;
  static set maxShortAdsPerDay(int val) => ApiClient.maxShortAdsPerDay = val;

  static int get adsWatchedToday => ApiClient.adsWatchedToday;
  static set adsWatchedToday(int val) => ApiClient.adsWatchedToday = val;

  Future<String?> getToken() => _client.getToken();
  Future<void> saveToken(String token) => _client.saveToken(token);
  Future<void> removeToken() => _client.removeToken();

  Future<ApiCheckResult> checkApiHealth() => _client.checkApiHealth();
  Future<Map<String, dynamic>?> getMobileConfig() => _user.getMobileConfig();

  Future<Map<String, dynamic>> register(String name, String email, String password) =>
      _auth.register(name, email, password);

  Future<Map<String, dynamic>> login(
    String email,
    String password, {
    String? kickDeviceId,
    bool force = false,
  }) =>
      _auth.login(email, password, kickDeviceId: kickDeviceId, force: force);

  Future<Map<String, dynamic>> socialLogin({
    required String provider,
    required String socialId,
    required String name,
    required String email,
    String? idToken,
    String? accessToken,
  }) =>
      _auth.socialLogin(
        provider: provider,
        socialId: socialId,
        name: name,
        email: email,
        idToken: idToken,
        accessToken: accessToken,
      );

  Future<String?> getOAuthUrl(String provider) => _auth.getOAuthUrl(provider);

  Future<Map<String, dynamic>> phoneLogin(String phoneNumber, String otpCode) =>
      _auth.phoneLogin(phoneNumber, otpCode);

  Future<UserModel> getMe() => _auth.getMe();

  Future<UserModel> updateProfile({
    String? name,
    String? avatar,
    String? preferredLanguage,
    String? oldPassword,
    String? newPassword,
    String? currentPassword,
  }) =>
      _auth.updateProfile(
        name: name,
        avatar: avatar,
        preferredLanguage: preferredLanguage,
        oldPassword: oldPassword,
        newPassword: newPassword,
        currentPassword: currentPassword,
      );

  Future<Map<String, dynamic>> getDevices() => _auth.getDevices();
  Future<bool> revokeDevice(String deviceId) => _auth.revokeDevice(deviceId);
  Future<bool> revokeAllOtherDevices() => _auth.revokeAllOtherDevices();
  Future<bool> deleteAccount({String? password}) => _auth.deleteAccount(password: password);
  Future<Map<String, dynamic>> forgotPassword(String email) => _auth.forgotPassword(email);

  Future<List<MovieModel>> getMovies({
    String? genre,
    String? search,
    String? actor,
    String? year,
    double? minRating,
    String? quality,
    String? sort,
    int limit = 60,
  }) =>
      _media.getMovies(
        genre: genre,
        search: search,
        actor: actor,
        year: year,
        minRating: minRating,
        quality: quality,
        sort: sort,
        limit: limit,
      );

  Future<List<MovieModel>> getFeaturedMovies() => _media.getFeaturedMovies();
  Future<List<MovieModel>> getTrendingMovies() => _media.getTrendingMovies();
  Future<List<Map<String, dynamic>>> getFeaturedGenresWithContent() =>
      _media.getFeaturedGenresWithContent();

  Future<List<SeriesModel>> getSeries({
    String? genre,
    String? search,
    String? actor,
    String? year,
    double? minRating,
    String? status,
    String? sort,
    int limit = 60,
  }) =>
      _media.getSeries(
        genre: genre,
        search: search,
        actor: actor,
        year: year,
        minRating: minRating,
        status: status,
        sort: sort,
        limit: limit,
      );

  Future<SeriesModel?> getSeriesById(String id) => _media.getSeriesById(id);
  Future<List<SeriesModel>> getFeaturedSeries() => _media.getFeaturedSeries();

  Future<List<ShortDramaModel>> getShortDramas() => _media.getShortDramas();

  Future<Map<String, dynamic>> unlockShortDramaEpisode(String dramaId, String episodeId) =>
      _media.unlockShortDramaEpisode(dramaId, episodeId);

  Future<Map<String, dynamic>?> likeShortDramaEpisode(
    String dramaId,
    String episodeId, {
    bool increment = true,
  }) =>
      _media.likeShortDramaEpisode(dramaId, episodeId, increment: increment);

  Future<void> trackShortDramaView(String dramaId, String episodeId) =>
      _media.trackShortDramaView(dramaId, episodeId);

  Future<List<Map<String, dynamic>>> getShortDramaComments(String dramaId, String episodeId) =>
      _media.getShortDramaComments(dramaId, episodeId);

  Future<List<UserProfile>> getProfiles() => _user.getProfiles();

  Future<UserProfile> createProfile({
    required String name,
    required String avatar,
    bool isKids = false,
    String? pin,
  }) =>
      _user.createProfile(name: name, avatar: avatar, isKids: isKids, pin: pin);

  Future<UserProfile> updateProfileItem({
    required String profileId,
    String? name,
    String? avatar,
    bool? isKids,
    String? pin,
    bool removePin = false,
  }) =>
      _user.updateProfileItem(
        profileId: profileId,
        name: name,
        avatar: avatar,
        isKids: isKids,
        pin: pin,
        removePin: removePin,
      );

  Future<bool> deleteProfileItem(String profileId) => _user.deleteProfileItem(profileId);
  Future<bool> verifyProfilePin(String profileId, String pin) =>
      _user.verifyProfilePin(profileId, pin);

  Future<List<Map<String, dynamic>>> getWatchlist() => _user.getWatchlist();
  Future<Map<String, dynamic>> addToWatchlistMap(String itemId, String itemType) =>
      _user.addToWatchlistMap(itemId, itemType);
  Future<bool> addToWatchlist(String itemId, String itemType) =>
      _user.addToWatchlist(itemId, itemType);
  Future<bool> removeFromWatchlist(String id) => _user.removeFromWatchlist(id);
  Future<Map<String, dynamic>> checkInWatchlistMap(String itemId, String itemType) =>
      _user.checkInWatchlistMap(itemId, itemType);
  Future<bool> checkInWatchlist(String itemId) => _user.checkInWatchlist(itemId);
  Future<Map<String, dynamic>?> toggleLike(String profileId, String mediaId, String mediaType) =>
      _user.toggleLike(profileId, mediaId, mediaType);
  Future<void> saveWatchProgress(String profileId, Map<String, dynamic> progressData) =>
      _user.saveWatchProgress(profileId, progressData);
  Future<List<dynamic>> getWatchProgress(String profileId) =>
      _user.getWatchProgress(profileId);
  Future<void> removeWatchProgress(String profileId, String mediaId) =>
      _user.removeWatchProgress(profileId, mediaId);

  Future<List<PlanModel>> getPlans() => _user.getPlans();
  Future<Map<String, dynamic>?> createCheckoutSession(String planId, String gateway) =>
      _user.createCheckoutSession(planId, gateway);
  Future<Map<String, dynamic>> verifyStripeSession(String sessionId) =>
      _user.verifyStripeSession(sessionId);
  Future<bool> subscribe(String planId) => _user.subscribe(planId);
  Future<Map<String, dynamic>> submitOfflinePayment({
    required String planId,
    String? method,
    String? methodName,
    String? methodLogo,
    String? transactionReference,
    String? receiptUrl,
    String? senderName,
    String? notes,
    String? receiptImageUrl,
    String? bankAccountName,
    String? transferReference,
    String? userNotes,
  }) =>
      _user.submitOfflinePayment(
        planId: planId,
        method: method,
        methodName: methodName,
        methodLogo: methodLogo,
        transactionReference: transactionReference,
        receiptUrl: receiptUrl,
        senderName: senderName,
        notes: notes,
        receiptImageUrl: receiptImageUrl,
        bankAccountName: bankAccountName,
        transferReference: transferReference,
        userNotes: userNotes,
      );
  Future<List<Map<String, dynamic>>> getMyOfflinePayments() => _user.getMyOfflinePayments();
  Future<String> uploadFile(List<int> bytes, String filename) =>
      _user.uploadFile(bytes, filename);
  Future<List<Map<String, dynamic>>> getLanguages() => _user.getLanguages();
}
