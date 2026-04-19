import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AdminBillHistoryScreen extends StatefulWidget {
  const AdminBillHistoryScreen({super.key});

  @override
  State<AdminBillHistoryScreen> createState() => _AdminBillHistoryScreenState();
}

class _AdminBillHistoryScreenState extends State<AdminBillHistoryScreen> {
  List<dynamic> _rows = [];
  bool _loading = true;
  late final TextEditingController _month;
  final _client = TextEditingController();
  final _amount = TextEditingController();
  bool _paid = false;

  @override
  void initState() {
    super.initState();
    _month = TextEditingController(text: DateFormat('yyyy-MM').format(DateTime.now()));
    _load();
  }

  @override
  void dispose() {
    _month.dispose();
    _client.dispose();
    _amount.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get(
        '/bill-records',
        queryParameters: {'month': _month.text.trim()},
      );
      setState(() => _rows = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _add() async {
    if (_client.text.trim().isEmpty || _amount.text.trim().isEmpty) {
      showAppToast('Client and amount required', error: true);
      return;
    }
    try {
      await Api.dio.post('/bill-records', data: {
        'month': _month.text.trim(),
        'clientName': _client.text.trim(),
        'amount': num.tryParse(_amount.text) ?? 0,
        'paid': _paid,
      });
      _client.clear();
      _amount.clear();
      setState(() => _paid = false);
      showAppToast('Added');
      _load();
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed', error: true);
    }
  }

  Future<void> _togglePaid(Map<String, dynamic> r) async {
    try {
      await Api.dio.patch('/bill-records/${r['_id']}', data: {
        'paid': !(r['paid'] == true),
      });
      _load();
    } catch (_) {
      showAppToast('Update failed', error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final total = _rows.fold<double>(
      0,
      (s, r) => s + (num.tryParse('${(r as Map)['amount']}') ?? 0),
    );

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              LvsfSecondaryButton(
                small: true,
                label: '← Back',
                onPressed: () => context.canPop() ? context.pop() : context.go('/home'),
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '📑',
                  highlight: 'Bill',
                  rest: ' history',
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          LvsfCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _month,
                        decoration: const InputDecoration(
                          hintText: 'YYYY-MM',
                          labelText: 'Month',
                        ),
                      ),
                    ),
                    TextButton(onPressed: _load, child: const Text('Load')),
                  ],
                ),
                Text(
                  'Total ₹${total.toStringAsFixed(0)} · ${_rows.length} bills',
                  style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          LvsfCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Add record', style: TextStyle(fontWeight: FontWeight.w700)),
                TextField(
                  controller: _client,
                  decoration: const InputDecoration(labelText: 'Client name'),
                ),
                TextField(
                  controller: _amount,
                  decoration: const InputDecoration(labelText: 'Amount'),
                  keyboardType: TextInputType.number,
                ),
                CheckboxListTile(
                  value: _paid,
                  onChanged: (v) => setState(() => _paid = v ?? false),
                  title: const Text('Paid'),
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: EdgeInsets.zero,
                ),
                FilledButton(onPressed: _add, child: const Text('Add')),
              ],
            ),
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            ..._rows.map((raw) {
              final r = raw as Map<String, dynamic>;
              final paid = r['paid'] == true;
              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: LvsfCard(
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              r['clientName']?.toString() ?? '',
                              style: const TextStyle(fontWeight: FontWeight.w700),
                            ),
                            Text(
                              '₹${r['amount']} · ${paid ? 'Paid' : 'Unpaid'}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      TextButton(
                        onPressed: () => _togglePaid(r),
                        child: Text(paid ? 'Mark unpaid' : 'Mark paid'),
                      ),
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
