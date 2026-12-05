import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/constants/api_constants.dart';
import '../models/movie_model.dart';
import '../models/series_model.dart';
import '../models/short_drama_model.dart';
import 'api_client.dart';

class MediaApiService {
  final ApiClient _client = ApiClient();

  Future<List<MovieModel>> getMovies({
    String? genre,
    String? search,
    String? actor,
    String? year,
    double? minRating,
    String? quality,
    String? sort,
    int limit = 60,
  }) async {
    try {
      var query = 'limit=$limit&';
      if (ApiClient.isKidsMode) query += 'isKids=true&';
      if (genre != null && genre.isNotEmpty && genre != 'all') query += 'genre=${Uri.encodeComponent(genre)}&';
      if (search != null && search.isNotEmpty) query += 'search=${Uri.encodeComponent(search)}&';
      if (actor != null && actor.isNotEmpty) query += 'actor=${Uri.encodeComponent(actor)}&';
      if (year != null && year.isNotEmpty && year != 'all') query += 'year=${Uri.encodeComponent(year)}&';
      if (minRating != null && minRating > 0) query += 'minRating=$minRating&';
      if (quality != null && quality.isNotEmpty && quality != 'all') query += 'quality=${Uri.encodeComponent(quality)}&';
      if (sort != null && sort.isNotEmpty) query += 'sort=${Uri.encodeComponent(sort)}&';

      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.movies}?$query');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final List list = data['data'] ?? [];
        return list.map((item) {
          try {
            return MovieModel.fromJson(item);
          } catch (_) {
            return null;
          }
        }).whereType<MovieModel>().toList();
      }
    } catch (_) {}
    return [];
  }

  Future<List<MovieModel>> getFeaturedMovies() async {
    try {
      final kidsParam = ApiClient.isKidsMode ? '?isKids=true' : '';
      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.featuredMovies}$kidsParam');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final List list = data['data'] ?? [];
        return list.map((item) {
          try {
            return MovieModel.fromJson(item);
          } catch (_) {
            return null;
          }
        }).whereType<MovieModel>().toList();
      }
    } catch (_) {}
    return [];
  }

  Future<List<MovieModel>> getTrendingMovies() async {
    try {
      final kidsParam = ApiClient.isKidsMode ? '?isKids=true' : '';
      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.trendingMovies}$kidsParam');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final List list = data['data'] ?? [];
        return list.map((item) {
          try {
            return MovieModel.fromJson(item);
          } catch (_) {
            return null;
          }
        }).whereType<MovieModel>().toList();
      }
    } catch (_) {}
    return [];
  }

  Future<List<Map<String, dynamic>>> getFeaturedGenresWithContent() async {
    try {
      final kidsParam = ApiClient.isKidsMode ? '?isKids=true' : '';
      final url = Uri.parse('${ApiConstants.baseUrl}/genres/featured-content$kidsParam');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return List<Map<String, dynamic>>.from(data['data'] ?? []);
      }
    } catch (_) {}
    return [];
  }

  Future<List<SeriesModel>> getSeries({
    String? genre,
    String? search,
    String? actor,
    String? year,
    double? minRating,
    String? status,
    String? sort,
    int limit = 60,
  }) async {
    try {
      var query = 'limit=$limit&';
      if (ApiClient.isKidsMode) query += 'isKids=true&';
      if (genre != null && genre.isNotEmpty && genre != 'all') query += 'genre=${Uri.encodeComponent(genre)}&';
      if (search != null && search.isNotEmpty) query += 'search=${Uri.encodeComponent(search)}&';
      if (actor != null && actor.isNotEmpty) query += 'actor=${Uri.encodeComponent(actor)}&';
      if (year != null && year.isNotEmpty && year != 'all') query += 'year=${Uri.encodeComponent(year)}&';
      if (minRating != null && minRating > 0) query += 'minRating=$minRating&';
      if (status != null && status.isNotEmpty && status != 'all') query += 'status=${Uri.encodeComponent(status)}&';
      if (sort != null && sort.isNotEmpty) query += 'sort=${Uri.encodeComponent(sort)}&';

      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.series}?$query');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final List list = data['data'] ?? [];
        return list.map((item) {
          try {
            return SeriesModel.fromJson(item);
          } catch (_) {
            return null;
          }
        }).whereType<SeriesModel>().toList();
      }
    } catch (_) {}
    return [];
  }

  Future<SeriesModel?> getSeriesById(String id) async {
    try {
      final kidsParam = ApiClient.isKidsMode ? '?isKids=true' : '';
      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.series}/$id$kidsParam');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return SeriesModel.fromJson(data['data']);
      }
    } catch (_) {}
    return null;
  }

  Future<List<SeriesModel>> getFeaturedSeries() async {
    try {
      final kidsParam = ApiClient.isKidsMode ? '?isKids=true' : '';
      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.featuredSeries}$kidsParam');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final List list = data['data'] ?? [];
        return list.map((item) {
          try {
            return SeriesModel.fromJson(item);
          } catch (_) {
            return null;
          }
        }).whereType<SeriesModel>().toList();
      }
    } catch (_) {}
    return [];
  }

  Future<List<ShortDramaModel>> getShortDramas() async {
    try {
      final kidsParam = ApiClient.isKidsMode ? '?isKids=true' : '';
      final url = Uri.parse('${ApiConstants.baseUrl}/shorts$kidsParam');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        ApiClient.maxShortAdsPerDay = data['maxAds'] ?? 5;
        ApiClient.adsWatchedToday = data['adsWatchedToday'] ?? 0;
        final List list = data['data'] ?? [];
        return list.map((item) => ShortDramaModel.fromJson(item)).toList();
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>> unlockShortDramaEpisode(String dramaId, String episodeId) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/shorts/$dramaId/unlock/$episodeId');
    final res = await http.post(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return data;
    } else {
      throw Exception(data['message'] ?? 'Failed to unlock episode');
    }
  }

  Future<Map<String, dynamic>?> likeShortDramaEpisode(String dramaId, String episodeId, {bool increment = true}) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/shorts/$dramaId/like/$episodeId');
      final res = await http.post(
        url,
        headers: await _client.getHeaders(),
        body: jsonEncode({'increment': increment}),
      );
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return data;
      }
    } catch (_) {}
    return null;
  }

  Future<void> trackShortDramaView(String dramaId, String episodeId) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/shorts/$dramaId/view/$episodeId');
      await http.post(url, headers: await _client.getHeaders());
    } catch (_) {}
  }

  Future<List<Map<String, dynamic>>> getShortDramaComments(String dramaId, String episodeId) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/shorts/$dramaId/episodes/$episodeId/comments');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return List<Map<String, dynamic>>.from(data['data'] ?? []);
      }
    } catch (_) {}
    return [];
  }
}
