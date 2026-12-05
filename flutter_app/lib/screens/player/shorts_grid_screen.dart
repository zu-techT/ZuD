import 'package:flutter/material.dart';
import '../../models/short_drama_model.dart';
import '../../services/api_service.dart';
import 'short_drama_player_screen.dart';

class ShortsGridScreen extends StatefulWidget {
  const ShortsGridScreen({super.key});

  @override
  State<ShortsGridScreen> createState() => _ShortsGridScreenState();
}

class _ShortsGridScreenState extends State<ShortsGridScreen> {
  final ApiService _apiService = ApiService();
  List<ShortDramaModel> _dramas = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchDramas();
  }

  Future<void> _fetchDramas() async {
    try {
      final dramas = await _apiService.getShortDramas();
      setState(() {
        _dramas = dramas;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(
        backgroundColor: Colors.black,
        body: Center(child: CircularProgressIndicator(color: Colors.red)),
      );
    }

    if (_dramas.isEmpty) {
      return const Scaffold(
        backgroundColor: Colors.black,
        body: Center(child: Text("No Short Dramas Available", style: TextStyle(color: Colors.white))),
      );
    }

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        title: const Text('Shorts', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: GridView.builder(
        padding: const EdgeInsets.all(12),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          childAspectRatio: 0.65,
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
        ),
        itemCount: _dramas.length,
        itemBuilder: (context, index) {
          final drama = _dramas[index];
          return GestureDetector(
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => ShortDramaPlayerScreen(drama: drama),
                ),
              );
            },
            child: ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.network(
                    drama.posterUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) =>
                        Container(color: Colors.grey[900]),
                  ),
                  Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Colors.transparent, Colors.black.withOpacity(0.9)],
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: 12,
                    left: 12,
                    right: 12,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          drama.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            const Icon(Icons.video_library, color: Colors.white70, size: 14),
                            const SizedBox(width: 4),
                            Text(
                              '${drama.episodes.length} EP',
                              style: const TextStyle(color: Colors.white70, fontSize: 12),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const Center(
                    child: CircleAvatar(
                      backgroundColor: Colors.black45,
                      radius: 20,
                      child: Icon(Icons.play_arrow, color: Colors.white, size: 24),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
