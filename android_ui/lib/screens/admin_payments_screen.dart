import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AdminPaymentsScreen extends StatefulWidget {
  const AdminPaymentsScreen({super.key});

  @override
  State<AdminPaymentsScreen> createState() => _AdminPaymentsScreenState();
}

class _AdminPaymentsScreenState extends State<AdminPaymentsScreen> {
  String _section = 'employees';
  List<dynamic> _users = [];
  bool _loading = true;
  Map<String, dynamic>? _selected;
  final _amount = TextEditingController();
  final _date = TextEditingController();
  final _desc = TextEditingController();

  @override
  void initState() {
    super.initState();
    _date.text = DateFormat('yyyy-MM-dd').format(DateTime.now());
    _fetch();
  }

  @override
  void dispose() {
    _amount.dispose();
    _date.dispose();
    _desc.dispose();
    super.dispose();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/payments?role=$_section');
      setState(() => _users = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _addPayment() async {
    if (_selected == null) return;
    try {
      await Api.dio.post('/payments/${_selected!['_id']}', data: {
        'amount': num.tryParse(_amount.text) ?? 0,
        'date': _date.text,
        'description': _desc.text,
      });
      showAppToast('Payment added');
      if (mounted) {
        Navigator.pop(context);
        setState(() => _selected = null);
        _fetch();
      }
    } catch (_) {
      showAppToast('Failed to add payment', error: true);
    }
  }

  void _openPay(Map<String, dynamic> u) {
    _amount.clear();
    _desc.clear();
    _date.text = DateFormat('yyyy-MM-dd').format(DateTime.now());
    setState(() => _selected = u);
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: Text('Add Payment — ${u['name']}'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: _amount,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Amount (₹)'),
            ),
            TextField(
              controller: _date,
              decoration: const InputDecoration(labelText: 'Date'),
            ),
            TextField(
              controller: _desc,
              decoration: const InputDecoration(hintText: 'Description'),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.pop(ctx);
              _addPayment();
            },
            child: const Text('Add Payment'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final fmt = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0);

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const LvsfSectionTitle(
            emoji: '💰',
            highlight: 'Payment',
            rest: ' Management',
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: () {
                    setState(() => _section = 'employees');
                    _fetch();
                  },
                  style: FilledButton.styleFrom(
                    backgroundColor: _section == 'employees'
                        ? AppColors.primary
                        : AppColors.bgInput,
                  ),
                  child: const Text('👷 Employees'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton(
                  onPressed: () {
                    setState(() => _section = 'managers');
                    _fetch();
                  },
                  style: FilledButton.styleFrom(
                    backgroundColor: _section == 'managers'
                        ? AppColors.primary
                        : AppColors.bgInput,
                  ),
                  child: const Text('👔 Managers / Rounders'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            ..._users.map((raw) {
              final u = raw as Map<String, dynamic>;
              final hist = (u['paymentHistory'] as List?) ?? [];
              final recent = hist.length > 3 ? hist.sublist(hist.length - 3) : hist;
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: LvsfCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          CircleAvatar(
                            backgroundColor: AppColors.primary,
                            child: Text(
                              (u['name'] as String? ?? '?')[0].toUpperCase(),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  u['name'] as String? ?? '',
                                  style: const TextStyle(fontWeight: FontWeight.w600),
                                ),
                                LvsfBadge(
                                  role: (u['role'] as String?) ?? 'employee',
                                ),
                              ],
                            ),
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              const Text(
                                'Total Paid',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: AppColors.textMuted,
                                ),
                              ),
                              Text(
                                fmt.format((u['totalPaid'] as num?)?.toDouble() ?? 0),
                                style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.success,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(width: 8),
                          FilledButton(
                            onPressed: () => _openPay(u),
                            child: const Text('+ Add'),
                          ),
                        ],
                      ),
                      if (recent.isNotEmpty) ...[
                        const Divider(height: 24),
                        const Text(
                          'RECENT PAYMENTS',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        ...recent.reversed.map((p) {
                          final pm = p as Map<String, dynamic>;
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 4),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '${pm['date']} · ${pm['description'] ?? 'Payment'}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textMuted,
                                  ),
                                ),
                                Text(
                                  '+${fmt.format((pm['amount'] as num?)?.toDouble() ?? 0)}',
                                  style: const TextStyle(
                                    color: AppColors.success,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          );
                        }),
                      ],
                    ],
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
