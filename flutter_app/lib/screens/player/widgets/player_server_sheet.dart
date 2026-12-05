import 'package:flutter/material.dart';

class StreamingServerItem {
  final String name;
  final String url;
  final String quality;

  StreamingServerItem({
    required this.name,
    required this.url,
    required this.quality,
  });
}

class PlayerServerSheet extends StatelessWidget {
  final List<StreamingServerItem> serverList;
  final int currentServerIndex;
  final ValueChanged<int> onSelectServer;

  const PlayerServerSheet({
    super.key,
    required this.serverList,
    required this.currentServerIndex,
    required this.onSelectServer,
  });

  static void show({
    required BuildContext context,
    required List<StreamingServerItem> serverList,
    required int currentServerIndex,
    required ValueChanged<int> onSelectServer,
  }) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF16161F),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => PlayerServerSheet(
        serverList: serverList,
        currentServerIndex: currentServerIndex,
        onSelectServer: onSelectServer,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Row(
                  children: [
                    Icon(Icons.dns_rounded, color: Color(0xFFE50914), size: 22),
                    SizedBox(width: 8),
                    Text(
                      'Streaming Servers',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.close, color: Colors.white70),
                  onPressed: () => Navigator.pop(context),
                ),
              ],
            ),
            const SizedBox(height: 6),
            const Text(
              'Switch server if current stream is buffering or unavailable',
              style: TextStyle(fontSize: 12, color: Colors.white54),
            ),
            const SizedBox(height: 16),
            ...serverList.asMap().entries.map((entry) {
              final idx = entry.key;
              final s = entry.value;
              final isSelected = idx == currentServerIndex;

              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFFE50914).withOpacity(0.18) : Colors.white.withOpacity(0.04),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isSelected ? const Color(0xFFE50914) : Colors.white.withOpacity(0.08),
                  ),
                ),
                child: ListTile(
                  dense: true,
                  leading: Icon(
                    isSelected ? Icons.play_circle_fill : Icons.play_circle_outline,
                    color: isSelected ? const Color(0xFFE50914) : Colors.white70,
                  ),
                  title: Text(
                    s.name,
                    style: TextStyle(
                      color: isSelected ? Colors.white : Colors.white70,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                    ),
                  ),
                  subtitle: Text(
                    'Direct Stream • ${s.quality}',
                    style: TextStyle(fontSize: 11, color: isSelected ? const Color(0xFFE50914) : Colors.white38),
                  ),
                  trailing: isSelected
                      ? const Icon(Icons.check_circle, color: Color(0xFFE50914), size: 20)
                      : const Icon(Icons.radio_button_unchecked, color: Colors.white38, size: 20),
                  onTap: () {
                    Navigator.pop(context);
                    onSelectServer(idx);
                  },
                ),
              );
            }),
          ],
        ),
      ),
    );
  }
}
