import '../config/app_config.dart';

class ApiConstants {
  static const String baseUrl = AppConfig.apiBaseUrl;

  static const String register = '/auth/register';
  static const String login = '/auth/login';
  static const String me = '/auth/me';
  static const String updateProfile = '/auth/profile';

  static const String movies = '/movies';
  static const String featuredMovies = '/movies/featured';
  static const String trendingMovies = '/movies/trending';

  static const String series = '/series';
  static const String featuredSeries = '/series/featured';
  static const String genres = '/genres';
  static const String watchlist = '/watchlist';
  static const String plans = '/subscriptions/plans';
  static const String subscribe = '/subscriptions/subscribe';
  static const String mySubscription = '/subscriptions/my-subscription';
  static const String reviews = '/reviews';
  static const String mobileConfig = '/settings/mobile-config';
}
