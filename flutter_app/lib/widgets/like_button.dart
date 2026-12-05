import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../core/theme/app_theme.dart';

class LikeButton extends StatefulWidget {
  final String mediaId;
  final String mediaType;
  final int initialLikes;

  const LikeButton({
    super.key,
    required this.mediaId,
    required this.mediaType,
    this.initialLikes = 0,
  });

  @override
  State<LikeButton> createState() => _LikeButtonState();
}

class _LikeButtonState extends State<LikeButton> {
  bool _isLiked = false;
  int _likes = 0;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _likes = widget.initialLikes;
    _checkInitialLikeStatus();
  }

  void _checkInitialLikeStatus() async {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    if (auth.isAuthenticated) {
      final inWatchlist = await ApiService().checkInWatchlist(widget.mediaId);
      if (mounted) {
        setState(() {
          _isLiked = inWatchlist;
          _isLoading = false;
        });
        return;
      }
    }
    if (mounted) {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _toggleLike() async {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    if (!auth.isAuthenticated || auth.activeProfile == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please login and select a profile to like this.')),
      );
      return;
    }

    setState(() {
      _isLiked = !_isLiked;
      _likes += _isLiked ? 1 : -1;
    });

    final res = await ApiService().toggleLike(auth.activeProfile!.id, widget.mediaId, widget.mediaType);
    if (res != null && res['success'] == true) {
      setState(() {
        _isLiked = res['isLiked'];
        _likes = res['likes'] ?? _likes;
      });

      auth.fetchProfiles(); 
    } else {

      setState(() {
        _isLiked = !_isLiked;
        _likes += _isLiked ? 1 : -1;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const SizedBox.shrink();

    return IconButton(
      icon: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            _isLiked ? Icons.favorite : Icons.favorite_border,
            color: _isLiked ? AppTheme.primaryRed : Colors.white,
          ),
          if (_likes > 0)
            Text(
              '$_likes',
              style: const TextStyle(fontSize: 10, color: Colors.grey),
            ),
        ],
      ),
      onPressed: _toggleLike,
    );
  }
}
