import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_theme.dart';
import '../../services/api_service.dart';

class PaymentHistoryScreen extends StatefulWidget {
  const PaymentHistoryScreen({super.key});

  @override
  State<PaymentHistoryScreen> createState() => _PaymentHistoryScreenState();
}

class _PaymentHistoryScreenState extends State<PaymentHistoryScreen> {
  final ApiService _api = ApiService();
  bool _isLoading = true;
  List<Map<String, dynamic>> _payments = [];

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    setState(() => _isLoading = true);
    try {
      final list = await _api.getMyOfflinePayments();
      if (mounted) {
        setState(() {
          _payments = list;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Widget _buildStatusBadge(String status) {
    Color bg;
    Color fg;
    IconData icon;
    String label;

    switch (status.toLowerCase()) {
      case 'approved':
        bg = Colors.green.withOpacity(0.15);
        fg = Colors.greenAccent;
        icon = Icons.check_circle_rounded;
        label = 'Approved & Active';
        break;
      case 'rejected':
        bg = Colors.red.withOpacity(0.15);
        fg = Colors.redAccent;
        icon = Icons.cancel_rounded;
        label = 'Declined';
        break;
      default:
        bg = Colors.amber.withOpacity(0.15);
        fg = Colors.amber;
        icon = Icons.hourglass_top_rounded;
        label = 'In Progress (Reviewing)';
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: fg.withOpacity(0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: fg, size: 14),
          const SizedBox(width: 5),
          Text(
            label,
            style: TextStyle(color: fg, fontSize: 11, fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Payment History & Orders', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadHistory,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed))
          : _payments.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(32.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.receipt_long_outlined, size: 64, color: Colors.white.withOpacity(0.3)),
                        const SizedBox(height: 16),
                        const Text(
                          'No Payment Records Found',
                          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                        ),
                        const SizedBox(height: 8),
                        const Text(
                          'When you submit an offline bank transfer or manual payment, track its real-time approval status here.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadHistory,
                  color: AppTheme.primaryRed,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _payments.length,
                    itemBuilder: (context, index) {
                      final item = _payments[index];
                      final plan = item['plan'] as Map<String, dynamic>?;
                      final planName = plan?['name'] ?? 'VIP Plan';
                      final amount = item['amount']?.toString() ?? '0';
                      final status = item['status']?.toString() ?? 'pending';
                      final methodName = item['methodName'] ?? item['method'] ?? 'Bank Transfer';
                      final methodLogo = item['methodLogo'] as String?;
                      final receiptUrl = item['receiptUrl'] as String?;
                      final ref = item['transactionReference'] as String?;
                      final reason = item['rejectionReason'] as String?;
                      final createdAtStr = item['createdAt'] as String?;

                      String dateFormatted = '';
                      if (createdAtStr != null) {
                        try {
                          final dt = DateTime.parse(createdAtStr);
                          dateFormatted = DateFormat('MMM dd, yyyy • hh:mm a').format(dt);
                        } catch (_) {
                          dateFormatted = createdAtStr;
                        }
                      }

                      return Container(
                        margin: const EdgeInsets.only(bottom: 14),
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: AppTheme.surfaceCard,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: AppTheme.borderColor),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    if (methodLogo != null && methodLogo.isNotEmpty)
                                      ClipRRect(
                                        borderRadius: BorderRadius.circular(8),
                                        child: Image.network(
                                          methodLogo,
                                          width: 32,
                                          height: 32,
                                          fit: BoxFit.contain,
                                          errorBuilder: (_, __, ___) => const Icon(Icons.account_balance, color: Colors.amber, size: 28),
                                        ),
                                      )
                                    else
                                      const Icon(Icons.account_balance, color: Colors.amber, size: 28),
                                    const SizedBox(width: 10),
                                    Text(
                                      methodName,
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: Colors.white),
                                    ),
                                  ],
                                ),
                                _buildStatusBadge(status),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Divider(color: Colors.white.withOpacity(0.08), height: 1),
                            const SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text('Plan', style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                                    const SizedBox(height: 2),
                                    Text(planName, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 13)),
                                  ],
                                ),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    const Text('Amount Paid', style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                                    const SizedBox(height: 2),
                                    Text('\$$amount', style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.accentGold, fontSize: 15)),
                                  ],
                                ),
                              ],
                            ),
                            if (ref != null && ref.isNotEmpty) ...[
                              const SizedBox(height: 10),
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                decoration: BoxDecoration(
                                  color: Colors.black.withOpacity(0.3),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  'Ref / Code: $ref',
                                  style: const TextStyle(fontFamily: 'monospace', color: Colors.white70, fontSize: 11),
                                ),
                              ),
                            ],
                            if (status == 'rejected' && reason != null && reason.isNotEmpty) ...[
                              const SizedBox(height: 10),
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: Colors.red.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: Colors.redAccent.withOpacity(0.3)),
                                ),
                                child: Text(
                                  'Reason: $reason',
                                  style: const TextStyle(color: Colors.redAccent, fontSize: 11),
                                ),
                              ),
                            ],
                            const SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  dateFormatted,
                                  style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
                                ),
                                if (receiptUrl != null && receiptUrl.isNotEmpty)
                                  InkWell(
                                    onTap: () async {
                                      final uri = Uri.parse(receiptUrl);
                                      if (await canLaunchUrl(uri)) {
                                        await launchUrl(uri, mode: LaunchMode.externalApplication);
                                      }
                                    },
                                    child: const Row(
                                      children: [
                                        Icon(Icons.attachment, size: 14, color: Colors.white70),
                                        SizedBox(width: 4),
                                        Text('View Receipt', style: TextStyle(color: Colors.white70, fontSize: 11, decoration: TextDecoration.underline)),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
