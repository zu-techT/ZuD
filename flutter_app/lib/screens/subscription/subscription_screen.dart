import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:file_picker/file_picker.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../models/plan_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../services/api_service.dart';
import '../auth/login_screen.dart';
import 'payment_history_screen.dart';
import 'stripe_checkout_screen.dart';

class SubscriptionScreen extends StatefulWidget {
  const SubscriptionScreen({super.key});

  @override
  State<SubscriptionScreen> createState() => _SubscriptionScreenState();
}

class _SubscriptionScreenState extends State<SubscriptionScreen> {
  final ApiService _api = ApiService();
  List<PlanModel> _plans = [];
  Map<String, dynamic>? _paymentConfig;
  bool _isLoading = true;
  String? _subscribingPlanId;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    try {
      final plans = await _api.getPlans();
      final config = await _api.getMobileConfig();
      if (mounted) {
        setState(() {
          _plans = plans;
          _paymentConfig = config?['payments'] as Map<String, dynamic>?;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _onChoosePlan(PlanModel plan) {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    final lang = Provider.of<LanguageProvider>(context, listen: false);
    if (!auth.isAuthenticated) {
      Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
      return;
    }

    final manualMethods = (_paymentConfig?['manualPaymentMethods'] as List<dynamic>?)
            ?.map((e) => e as Map<String, dynamic>)
            .where((m) => m['isActive'] != false)
            .toList() ??
        [];

    final isOfflineEnabled = _paymentConfig?['isOfflineEnabled'] != false;
    final bool isIos = Platform.isIOS;
    final isStripe = _paymentConfig?['isStripeEnabled'] == true && !isIos;
    final isPaypal = _paymentConfig?['isPaypalEnabled'] == true && !isIos;

    final isGooglePay = _paymentConfig?['isGooglePayEnabled'] == true && Platform.isAndroid;
    final isApplePay = isIos;

    showModalBottomSheet(
      context: context,
      backgroundColor: AppTheme.surfaceCard,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        lang.t('selectPaymentMethod', 'Select Payment Method'),
                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Subscribe to ${plan.name} (\$${plan.price}/${plan.interval})',
                        style: const TextStyle(fontSize: 12, color: AppTheme.textMuted),
                      ),
                    ],
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, color: Colors.white70),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              const SizedBox(height: 18),
              if (isIos) ...[
                ListTile(
                  tileColor: Colors.white.withOpacity(0.08),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  leading: const Icon(Icons.apple, color: Colors.white, size: 28),
                  title: const Text('Apple In-App Purchase', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: Text('Billed securely via your Apple ID (\$${plan.price}/${plan.interval})', style: const TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white38),
                  onTap: () {
                    Navigator.pop(ctx);
                    _handleAppleIAP(plan);
                  },
                ),
                const SizedBox(height: 8),
                ListTile(
                  tileColor: Colors.white.withOpacity(0.03),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  leading: const Icon(Icons.restore, color: Colors.white70, size: 22),
                  title: const Text('Restore Purchases', style: TextStyle(color: Colors.white70, fontWeight: FontWeight.w600, fontSize: 12)),
                  subtitle: const Text('Restore active subscriptions on this Apple ID', style: TextStyle(color: AppTheme.textMuted, fontSize: 10)),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white38),
                  onTap: () {
                    Navigator.pop(ctx);
                    _handleRestorePurchases();
                  },
                ),
                const SizedBox(height: 12),
              ],
              if (isStripe) ...[
                ListTile(
                  tileColor: Colors.white.withOpacity(0.05),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  leading: const Icon(Icons.credit_card, color: Colors.blueAccent),
                  title: Text(lang.t('creditCardStripe', 'Credit or Debit Card (Stripe)'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: Text(lang.t('instantCheckout', 'Instant secure card checkout'), style: const TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white38),
                  onTap: () {
                    Navigator.pop(ctx);
                    _handleWebPayment(plan, 'stripe');
                  },
                ),
                const SizedBox(height: 8),
              ],
              
              if (isPaypal)
                _buildGatewayTile(ctx, plan, 'PayPal', Icons.paypal, Colors.blue, 'paypal'),

                if (isOfflineEnabled && manualMethods.isNotEmpty) ...[
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8.0),
                  child: Text(
                    lang.t('manualTransfers', 'LOCAL & MANUAL BANK TRANSFERS'),
                    style: const TextStyle(color: AppTheme.accentGold, fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 0.8),
                  ),
                ),
                ...manualMethods.map((m) {
                  final name = m['name']?.toString() ?? 'Bank Transfer';
                  final logo = m['logoUrl']?.toString();
                  return Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      tileColor: Colors.white.withOpacity(0.05),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      leading: (logo != null && logo.isNotEmpty)
                          ? ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: Image.network(
                                logo,
                                width: 34,
                                height: 34,
                                fit: BoxFit.contain,
                                errorBuilder: (_, __, ___) => const Icon(Icons.account_balance, color: Colors.amber, size: 26),
                              ),
                            )
                          : const Icon(Icons.account_balance, color: Colors.amber, size: 26),
                      title: Text(name, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                      subtitle: const Text('Bank Transfer / Agency / Wallet', style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                      trailing: const Icon(Icons.chevron_right, color: Colors.white38),
                      onTap: () {
                        Navigator.pop(ctx);
                        _showManualPaymentSheet(plan, m);
                      },
                    ),
                  );
                }),
              ],

              if (!isStripe && !isPaypal && !isApplePay && !isGooglePay && (!isOfflineEnabled || manualMethods.isEmpty)) ...[
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.amber.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.amber.withOpacity(0.3)),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.info_outline, color: Colors.amber),
                      SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'No payment methods available at the moment. Please contact support.',
                          style: TextStyle(color: Colors.amber, fontSize: 13),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildGatewayTile(BuildContext ctx, PlanModel plan, String name, IconData icon, Color color, String gateway) {
    return Column(
      children: [
        ListTile(
          tileColor: Colors.white.withOpacity(0.05),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          leading: Icon(icon, color: color),
          title: Text('Pay with $name', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
          subtitle: const Text('Instant secure checkout', style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
          trailing: const Icon(Icons.chevron_right, color: Colors.white38),
          onTap: () {
            Navigator.pop(ctx);
            _handleWebPayment(plan, gateway);
          },
        ),
        const SizedBox(height: 8),
      ],
    );
  }

  Future<void> _handleAppleIAP(PlanModel plan) async {
    if (plan.price == 0) {
      await _directSubscribe(plan);
      return;
    }
    setState(() => _subscribingPlanId = plan.id);
    try {
      await Future.delayed(const Duration(milliseconds: 600));
      if (!mounted) return;
      setState(() => _subscribingPlanId = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: AppTheme.surfaceCard,
          behavior: SnackBarBehavior.floating,
          content: Text(
            'Apple In-App Purchase for "${plan.name}" (\$${plan.price}/${plan.interval}) requires StoreKit product configuration in App Store Connect.',
            style: const TextStyle(color: Colors.white, fontSize: 12),
          ),
        ),
      );
    } catch (e) {
      if (mounted) {
        setState(() => _subscribingPlanId = null);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppTheme.primaryRed,
            content: Text('Apple IAP error: $e'),
          ),
        );
      }
    }
  }

  Future<void> _handleRestorePurchases() async {
    try {
      final auth = Provider.of<AuthProvider>(context, listen: false);
      await auth.checkAuth();
      if (!mounted) return;
      if (auth.user?.isVip == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: Colors.green,
            behavior: SnackBarBehavior.floating,
            content: Text('✅ Active VIP subscription restored successfully!'),
          ),
        );
        Navigator.pop(context);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppTheme.surfaceCard,
            behavior: SnackBarBehavior.floating,
            content: Text(
              'No active Apple ID subscriptions found to restore.',
              style: TextStyle(color: Colors.white),
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppTheme.primaryRed,
            content: Text('Failed to restore purchases: $e'),
          ),
        );
      }
    }
  }

  Future<void> _handleWebPayment(PlanModel plan, String gateway) async {
    setState(() => _subscribingPlanId = plan.id);
    try {
      final sessionData = await _api.createCheckoutSession(plan.id, gateway);
      setState(() => _subscribingPlanId = null);

      if (sessionData == null || sessionData['url'] == null) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              backgroundColor: AppTheme.primaryRed,
              content: Text('❌ Could not initialize Stripe checkout. Please try again.'),
            ),
          );
        }
        return;
      }

      final checkoutUrl = sessionData['url'] as String;
      final sessionId = sessionData['sessionId'] as String?;

      if (!mounted) return;

      final result = await Navigator.push<Map<String, dynamic>>(
        context,
        MaterialPageRoute(
          builder: (_) => StripeCheckoutScreen(
            checkoutUrl: checkoutUrl,
            planName: 'Dramora ${plan.name} Plan',
          ),
        ),
      );

      if (!mounted) return;

      final status = result?['status'];
      final returnedSessionId = result?['sessionId'] ?? sessionId;

      if (status == 'success' && returnedSessionId != null) {
        final verifyRes = await _api.verifyStripeSession(returnedSessionId);
        if (!mounted) return;
        if (verifyRes['success'] == true) {
          final auth = Provider.of<AuthProvider>(context, listen: false);
          await auth.checkAuth();

          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                backgroundColor: Colors.green,
                behavior: SnackBarBehavior.floating,
                content: Row(
                  children: [
                    const Icon(Icons.check_circle, color: Colors.white),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text('🎉 Subscribed to ${plan.name}! VIP Plan Activated.'),
                    ),
                  ],
                ),
              ),
            );
            Navigator.pop(context);
          }
        } else {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                backgroundColor: AppTheme.primaryRed,
                behavior: SnackBarBehavior.floating,
                content: Text(verifyRes['message']?.toString() ?? '❌ Payment verification failed.'),
              ),
            );
          }
        }
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              backgroundColor: AppTheme.primaryRed,
              behavior: SnackBarBehavior.floating,
              content: Row(
                children: [
                  Icon(Icons.cancel, color: Colors.white),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text('❌ Payment Cancelled or Failed. Your card was not charged.'),
                  ),
                ],
              ),
            ),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _subscribingPlanId = null);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppTheme.primaryRed,
            content: Text('Payment error: $e'),
          ),
        );
      }
    }
  }

  Future<void> _directSubscribe(PlanModel plan) async {
    setState(() => _subscribingPlanId = plan.id);
    final success = await _api.subscribe(plan.id);
    setState(() => _subscribingPlanId = null);

    if (mounted) {
      if (success) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: Colors.green,
            content: Text('🎉 Subscribed to ${plan.name}!'),
          ),
        );
        Navigator.pop(context);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppTheme.primaryRed,
            content: Text('Subscription failed. Please check payment credentials.'),
          ),
        );
      }
    }
  }

  void _showManualPaymentSheet(PlanModel plan, Map<String, dynamic> method) {
    final methodName = method['name']?.toString() ?? 'Manual Payment';
    final methodLogo = method['logoUrl']?.toString();
    final instructions = method['instructions']?.toString() ?? '';
    final reqType = method['requirementType']?.toString() ?? 'both';

    PlatformFile? pickedFile;
    final refController = TextEditingController();
    bool isSubmitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (bContext) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          child: Padding(
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 20,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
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
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(methodName, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
                              Text('Plan: ${plan.name} • \$${plan.price}', style: const TextStyle(fontSize: 12, color: AppTheme.accentGold, fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ],
                      ),
                      IconButton(
                        icon: const Icon(Icons.close, color: Colors.white70),
                        onPressed: () => Navigator.pop(ctx),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Text('Account Details & Payment Instructions:', style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 6),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.4),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.white.withOpacity(0.1)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          instructions.isNotEmpty ? instructions : 'Please transfer the exact amount and submit your receipt proof below.',
                          style: const TextStyle(color: Colors.amber, fontFamily: 'monospace', fontSize: 12, height: 1.4),
                        ),
                        if (instructions.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Align(
                            alignment: Alignment.centerRight,
                            child: InkWell(
                              onTap: () {
                                Clipboard.setData(ClipboardData(text: instructions));
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Account instructions copied to clipboard!')),
                                );
                              },
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: Colors.white.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: const Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.copy, size: 12, color: Colors.white),
                                    SizedBox(width: 4),
                                    Text('Copy Details', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  if (reqType == 'both' || reqType == 'screenshot') ...[
                    const Text('Attach Receipt Proof (Image or PDF) *', style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 6),
                    InkWell(
                      onTap: () async {
                        try {
                          final result = await FilePicker.platform.pickFiles(
                            type: FileType.custom,
                            allowedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
                            withData: true,
                          );
                          if (result != null && result.files.isNotEmpty) {
                            setModalState(() {
                              pickedFile = result.files.first;
                            });
                          }
                        } catch (e) {
                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text('Error picking file: $e')),
                            );
                          }
                        }
                      },
                      child: Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.05),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: pickedFile != null ? Colors.green : Colors.white.withOpacity(0.15),
                          ),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              pickedFile != null ? Icons.check_circle : Icons.upload_file,
                              color: pickedFile != null ? Colors.green : AppTheme.primaryRed,
                              size: 22,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                pickedFile != null
                                    ? pickedFile!.name
                                    : 'Select Screenshot or PDF Document',
                                style: TextStyle(
                                  color: pickedFile != null ? Colors.greenAccent : Colors.white70,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.white.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: const Text('Browse', style: TextStyle(color: Colors.white, fontSize: 11)),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                  ],
                  if (reqType == 'both' || reqType == 'text') ...[
                    const Text('Transaction Reference / Sender Info *', style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: refController,
                      style: const TextStyle(color: Colors.white, fontSize: 13),
                      decoration: InputDecoration(
                        hintText: 'Enter bank transaction number or sender name',
                        hintStyle: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                        filled: true,
                        fillColor: Colors.white.withOpacity(0.05),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.white.withOpacity(0.15))),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton(
                      onPressed: isSubmitting
                          ? null
                          : () async {
                              if ((reqType == 'both' || reqType == 'screenshot') && pickedFile == null) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Please select an image or PDF receipt first.')),
                                );
                                return;
                              }
                              if ((reqType == 'both' || reqType == 'text') && refController.text.trim().isEmpty) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Please enter transaction reference code.')),
                                );
                                return;
                              }

                              setModalState(() => isSubmitting = true);
                              try {
                                String? receiptUrl;
                                if (pickedFile != null) {
                                  List<int>? bytes = pickedFile!.bytes;
                                  if (bytes == null && pickedFile!.path != null) {
                                    bytes = await File(pickedFile!.path!).readAsBytes();
                                  }
                                  if (bytes != null) {
                                    receiptUrl = await _api.uploadFile(bytes, pickedFile!.name);
                                  }
                                }

                                await _api.submitOfflinePayment(
                                  planId: plan.id,
                                  method: method['id'] ?? methodName,
                                  methodName: methodName,
                                  methodLogo: methodLogo,
                                  transactionReference: refController.text.trim().isNotEmpty ? refController.text.trim() : null,
                                  receiptUrl: receiptUrl,
                                );

                                if (ctx.mounted) {
                                  Navigator.pop(ctx);
                                }
                                if (mounted) {
                                  showDialog(
                                    context: context,
                                    builder: (dCtx) => AlertDialog(
                                      backgroundColor: AppTheme.surfaceCard,
                                      title: const Row(
                                        children: [
                                          Icon(Icons.check_circle, color: Colors.green, size: 24),
                                          SizedBox(width: 8),
                                          Text('Proof Submitted!', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                                        ],
                                      ),
                                      content: const Text(
                                        'Your payment proof has been submitted successfully.\n\nOur team is reviewing your transaction and your VIP membership will be activated as soon as it is confirmed.',
                                        style: TextStyle(color: AppTheme.textMuted, fontSize: 13, height: 1.4),
                                      ),
                                      actions: [
                                        TextButton(
                                          onPressed: () => Navigator.pop(dCtx),
                                          child: const Text('OK'),
                                        ),
                                        ElevatedButton(
                                          style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
                                          onPressed: () {
                                            Navigator.pop(dCtx);
                                            Navigator.push(
                                              context,
                                              MaterialPageRoute(builder: (_) => const PaymentHistoryScreen()),
                                            );
                                          },
                                          child: const Text('View Payment Orders', style: TextStyle(color: Colors.white)),
                                        ),
                                      ],
                                    ),
                                  );
                                }
                              } catch (err) {
                                setModalState(() => isSubmitting = false);
                                if (mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(backgroundColor: AppTheme.primaryRed, content: Text('Error: ${err.toString().replaceAll('Exception: ', '')}')),
                                  );
                                }
                              }
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.primaryRed,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: isSubmitting
                          ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                          : const Text('Submit Verification Proof', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);
    return Scaffold(
      appBar: AppBar(
        title: Text(lang.t('vipPlans', 'VIP Streaming Plans'), style: const TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.receipt_long_outlined),
            tooltip: lang.t('paymentHistory', 'Payment History & Orders'),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const PaymentHistoryScreen()),
              );
            },
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed))
          : ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _plans.length,
              itemBuilder: (context, index) {
                final plan = _plans[index];
                return Container(
                  margin: const EdgeInsets.only(bottom: 16),
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: plan.isPopular
                        ? AppTheme.primaryRed.withOpacity(0.15)
                        : AppTheme.surfaceCard,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: plan.isPopular
                          ? AppTheme.primaryRed
                          : AppTheme.borderColor,
                      width: plan.isPopular ? 1.5 : 1,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            plan.name,
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                          if (plan.badge != null)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: plan.isPopular ? AppTheme.primaryRed : Colors.white24,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                plan.badge!,
                                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(plan.description, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                      const SizedBox(height: 16),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.baseline,
                        textBaseline: TextBaseline.alphabetic,
                        children: [
                          Text(
                            '\$${plan.price}',
                            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white),
                          ),
                          Text('/${plan.interval}', style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                        ],
                      ),
                      const SizedBox(height: 16),
                      ...plan.features.map(
                        (f) => Padding(
                          padding: const EdgeInsets.only(bottom: 8.0),
                          child: Row(
                            children: [
                              const Icon(Icons.check_circle, color: Colors.green, size: 16),
                              const SizedBox(width: 8),
                              Text(f, style: const TextStyle(color: Colors.white70, fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      SizedBox(
                        width: double.infinity,
                        height: 46,
                        child: ElevatedButton(
                          onPressed: () => _onChoosePlan(plan),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: plan.isPopular ? AppTheme.primaryRed : Colors.white12,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          child: _subscribingPlanId == plan.id
                              ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                                )
                              : Text(
                                  plan.price == 0 ? lang.t('startFree', 'Start Free') : lang.t('subscribeNow', 'Subscribe Now'),
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                                ),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
    );
  }
}
