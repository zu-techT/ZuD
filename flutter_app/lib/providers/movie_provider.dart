import 'package:flutter/foundation.dart';
import '../models/movie_model.dart';
import '../models/series_model.dart';
import '../services/api_service.dart';

class MovieProvider with ChangeNotifier {
  final ApiService _api = ApiService();

  List<MovieModel> _featured = [];
  List<MovieModel> _trending = [];
  List<MovieModel> _movies = [];
  List<SeriesModel> _series = [];
  List<Map<String, dynamic>> _featuredGenres = [];
  bool _isLoading = false;
  bool _isShortDramasEnabled = true;
  bool _isVipUpgradeBannerEnabled = true;
  bool _isVipHeaderBadgeEnabled = true;

  List<MovieModel> get featured => _featured;
  List<MovieModel> get trending => _trending;
  List<MovieModel> get movies => _movies;
  List<SeriesModel> get series => _series;
  List<Map<String, dynamic>> get featuredGenres => _featuredGenres;
  bool get isLoading => _isLoading;
  bool get isShortDramasEnabled => _isShortDramasEnabled;
  bool get isVipUpgradeBannerEnabled => _isVipUpgradeBannerEnabled;
  bool get isVipHeaderBadgeEnabled => _isVipHeaderBadgeEnabled;

  Future<void> fetchHomeData() async {
    _isLoading = true;
    notifyListeners();

    try {

      try {
        final config = await _api.getMobileConfig();
        if (config != null) {
          if (config['isShortDramasEnabled'] != null) {
            _isShortDramasEnabled = config['isShortDramasEnabled'] == true;
          } else if (config['features'] != null && config['features']['isShortDramasEnabled'] != null) {
            _isShortDramasEnabled = config['features']['isShortDramasEnabled'] == true;
          }

          if (config['isVipUpgradeBannerEnabled'] != null) {
            _isVipUpgradeBannerEnabled = config['isVipUpgradeBannerEnabled'] == true;
          } else if (config['features'] != null && config['features']['isVipUpgradeBannerEnabled'] != null) {
            _isVipUpgradeBannerEnabled = config['features']['isVipUpgradeBannerEnabled'] == true;
          }

          if (config['isVipHeaderBadgeEnabled'] != null) {
            _isVipHeaderBadgeEnabled = config['isVipHeaderBadgeEnabled'] == true;
          } else if (config['features'] != null && config['features']['isVipHeaderBadgeEnabled'] != null) {
            _isVipHeaderBadgeEnabled = config['features']['isVipHeaderBadgeEnabled'] == true;
          }
        }
      } catch (cfgErr) {
        if (kDebugMode) print('Config fetch error in MovieProvider: $cfgErr');
      }

      final futures = <Future>[
        _api.getFeaturedMovies().catchError((e) {
          if (kDebugMode) print('Featured error: $e');
          return <MovieModel>[];
        }),
        _api.getTrendingMovies().catchError((e) {
          if (kDebugMode) print('Trending error: $e');
          return <MovieModel>[];
        }),
        _api.getMovies().catchError((e) {
          if (kDebugMode) print('Movies error: $e');
          return <MovieModel>[];
        }),
        _api.getSeries().catchError((e) {
          if (kDebugMode) print('Series error: $e');
          return <SeriesModel>[];
        }),
        _api.getFeaturedGenresWithContent().catchError((e) {
          if (kDebugMode) print('Featured genres error: $e');
          return <Map<String, dynamic>>[];
        }),
      ];

      final results = await Future.wait(futures);

      _featured = results[0] as List<MovieModel>;
      _trending = results[1] as List<MovieModel>;
      _movies = results[2] as List<MovieModel>;
      _series = results[3] as List<SeriesModel>;
      _featuredGenres = (results[4] as List).whereType<Map<String, dynamic>>().toList();
    } catch (e) {
      if (kDebugMode) print('Error loading home data: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> searchMovies(String query) async {
    if (query.isEmpty) {
      fetchHomeData();
      return;
    }
    _isLoading = true;
    notifyListeners();

    try {
      _movies = await _api.getMovies(search: query);
    } catch (e) {
      if (kDebugMode) print('Search error: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}
