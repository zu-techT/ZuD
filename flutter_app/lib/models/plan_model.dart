class PlanModel {
  final String id;
  final String name;
  final String description;
  final double price;
  final String interval;
  final String resolution;
  final int maxScreens;
  final List<String> features;
  final String? badge;
  final bool isPopular;
  final String? googleProductId;
  final String? appleProductId;

  PlanModel({
    required this.id,
    required this.name,
    required this.description,
    required this.price,
    required this.interval,
    required this.resolution,
    required this.maxScreens,
    required this.features,
    this.badge,
    this.isPopular = false,
    this.googleProductId,
    this.appleProductId,
  });

  factory PlanModel.fromJson(Map<String, dynamic> json) {
    return PlanModel(
      id: json['_id'] ?? json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      price: (json['price'] is num) ? (json['price'] as num).toDouble() : 0.0,
      interval: json['interval'] ?? 'month',
      resolution: json['resolution'] ?? '1080p',
      maxScreens: json['maxScreens'] ?? 2,
      features: (json['features'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? [],
      badge: json['badge'],
      isPopular: json['isPopular'] ?? false,
      googleProductId: json['googleProductId'],
      appleProductId: json['appleProductId'],
    );
  }
}
