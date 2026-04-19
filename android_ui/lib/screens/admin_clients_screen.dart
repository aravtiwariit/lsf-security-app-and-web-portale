import 'package:flutter/material.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../utils/export_download.dart';
import '../widgets/lvsf_widgets.dart';

class AdminClientsScreen extends StatefulWidget {
  const AdminClientsScreen({super.key});

  @override
  State<AdminClientsScreen> createState() => _AdminClientsScreenState();
}

class _AdminClientsScreenState extends State<AdminClientsScreen> {
  List<dynamic> _clients = [];
  bool _loading = true;
  String _search = '';
  bool _exporting = false;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/clients');
      setState(() => _clients = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load clients', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _delete(String id) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: const Text('Remove client?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.dio.delete('/clients/$id');
      showAppToast('Removed');
      _fetch();
    } catch (_) {
      showAppToast('Failed', error: true);
    }
  }

  Future<void> _exportExcel() async {
    setState(() => _exporting = true);
    try {
      await downloadExportExcel('/exports/clients', 'lvsf-clients.xlsx');
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  int _totalWorkers(Map<String, dynamic> c) {
    final w = c['workers'];
    if (w is! Map) return 0;
    return ((w['watchman']?['count'] ?? 0) as num).toInt() +
        ((w['bouncer']?['count'] ?? 0) as num).toInt() +
        ((w['sweeper']?['count'] ?? 0) as num).toInt();
  }

  void _showDetail(Map<String, dynamic> c) {
    final w = c['workers'] as Map?;
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: Text('🏢 ${c['buildingName']}'),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (c['address'] != null) _row('Address', '${c['address']}'),
              if (c['gstNumber'] != null) _row('GST Number', '${c['gstNumber']}'),
              if (c['mobileNumber'] != null) _row('Mobile', '${c['mobileNumber']}'),
              if (c['email'] != null) _row('Email', '${c['email']}'),
              if (w != null) ...[
                _row(
                  'Watchman',
                  '${w['watchman']?['count'] ?? 0} @ ₹${w['watchman']?['rate'] ?? 0}',
                ),
                _row(
                  'Bouncer',
                  '${w['bouncer']?['count'] ?? 0} @ ₹${w['bouncer']?['rate'] ?? 0}',
                ),
                _row(
                  'Sweeper',
                  '${w['sweeper']?['count'] ?? 0} @ ₹${w['sweeper']?['rate'] ?? 0}',
                ),
              ],
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  Widget _row(String a, String b) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(a, style: const TextStyle(color: AppColors.textMuted)),
          Flexible(child: Text(b, textAlign: TextAlign.right)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _clients.where((raw) {
      final c = raw as Map<String, dynamic>;
      final n = (c['buildingName'] as String? ?? '').toLowerCase();
      return n.contains(_search.toLowerCase());
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const LvsfSectionTitle(
            emoji: '🏢',
            highlight: 'Client',
            rest: ' List',
          ),
          const SizedBox(height: 16),
          TextField(
            decoration: const InputDecoration(
              hintText: '🔍 Search clients...',
            ),
            onChanged: (v) => setState(() => _search = v),
          ),
          const SizedBox(height: 10),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: _exporting ? null : _exportExcel,
              icon: const Icon(Icons.download, size: 18),
              label: Text(_exporting ? '…' : 'Download Excel'),
            ),
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            ...filtered.map((raw) {
              final c = raw as Map<String, dynamic>;
              final w = c['workers'] as Map?;
              final wm = w?['watchman'];
              final bm = w?['bouncer'];
              final sm = w?['sweeper'];
              return Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: LvsfCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  c['buildingName'] as String? ?? '',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 16,
                                  ),
                                ),
                                if (c['address'] != null)
                                  Text(
                                    '${c['address']}',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.primary.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              '${_totalWorkers(c)} workers',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: AppColors.primary,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          if (((wm?['count'] as num?)?.toInt() ?? 0) > 0)
                            _chip(
                              '👮 ${wm!['count']} Watchman',
                              const Color(0xFF2980B9),
                            ),
                          if (((bm?['count'] as num?)?.toInt() ?? 0) > 0)
                            _chip(
                              '💪 ${bm!['count']} Bouncer',
                              const Color(0xFF8E44AD),
                            ),
                          if (((sm?['count'] as num?)?.toInt() ?? 0) > 0)
                            _chip(
                              '🧹 ${sm!['count']} Sweeper',
                              const Color(0xFF16A085),
                            ),
                        ],
                      ),
                      if (c['mobileNumber'] != null)
                        Text(
                          '📞 ${c['mobileNumber']}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                      if (c['gstNumber'] != null)
                        Text(
                          '🏛️ GST: ${c['gstNumber']}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () => _showDetail(c),
                              child: const Text('View'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          FilledButton(
                            style: FilledButton.styleFrom(
                              backgroundColor: AppColors.danger,
                            ),
                            onPressed: () => _delete(c['_id'] as String),
                            child: const Text('Del'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            }),
          if (!_loading && filtered.isEmpty)
            const Padding(
              padding: EdgeInsets.all(48),
              child: Text(
                'No clients found.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.textMuted),
              ),
            ),
        ],
      ),
    );
  }

  Widget _chip(String t, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        t,
        style: TextStyle(fontSize: 11, color: color),
      ),
    );
  }
}
