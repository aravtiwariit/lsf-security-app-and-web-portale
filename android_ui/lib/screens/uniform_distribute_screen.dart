import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class UniformDistributeScreen extends StatefulWidget {
  const UniformDistributeScreen({super.key});

  @override
  State<UniformDistributeScreen> createState() =>
      _UniformDistributeScreenState();
}

class _UniformDistributeScreenState extends State<UniformDistributeScreen> {
  final _q = TextEditingController();
  List<dynamic> _results = [];
  Map<String, dynamic>? _selected;
  final Map<String, int> _qty = {
    'shirt': 0,
    'pant': 0,
    'shoe': 0,
    'cap': 0,
  };
  bool _searching = false;
  bool _submitting = false;

  static const _kinds = [
    ('shirt', 'Shirt'),
    ('pant', 'Pant'),
    ('shoe', 'Shoes'),
    ('cap', 'Cap'),
  ];

  @override
  void dispose() {
    _q.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    if (_q.text.trim().isEmpty) return;
    setState(() => _searching = true);
    try {
      final res = await Api.dio.get(
        '/users/search',
        queryParameters: {'q': _q.text.trim()},
      );
      setState(() => _results = res.data as List<dynamic>);
      if (_results.isEmpty) showAppToast('No users found', error: true);
    } catch (_) {
      showAppToast('Search failed', error: true);
    } finally {
      if (mounted) setState(() => _searching = false);
    }
  }

  Future<void> _submit() async {
    if (_selected == null) {
      showAppToast('Select employee', error: true);
      return;
    }
    final items = <Map<String, dynamic>>[];
    for (final e in _qty.entries) {
      if (e.value > 0) {
        items.add({'kind': e.key, 'quantity': e.value});
      }
    }
    if (items.isEmpty) {
      showAppToast('Enter quantities', error: true);
      return;
    }
    setState(() => _submitting = true);
    try {
      await Api.dio.post('/uniform/distribute', data: {
        'employeeUserId': _selected!['_id'],
        'items': items,
      });
      showAppToast('Uniform issued');
      if (mounted) context.pop();
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed', error: true);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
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
                  emoji: '📦',
                  highlight: 'Issue',
                  rest: ' uniform',
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          LvsfCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  controller: _q,
                  decoration: const InputDecoration(
                    labelText: 'Search name or employee ID',
                  ),
                  onSubmitted: (_) => _search(),
                ),
                const SizedBox(height: 8),
                FilledButton(
                  onPressed: _searching ? null : _search,
                  child: const Text('Search'),
                ),
                if (_results.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  ..._results.map((raw) {
                    final u = raw as Map<String, dynamic>;
                    final id = u['_id'] as String?;
                    final sel = _selected?['_id'] == id;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Material(
                        color: AppColors.bgInput,
                        borderRadius: BorderRadius.circular(AppColors.radiusSm),
                        child: InkWell(
                          onTap: () => setState(() {
                            _selected = u;
                            for (final k in _qty.keys) {
                              _qty[k] = 0;
                            }
                          }),
                          borderRadius: BorderRadius.circular(AppColors.radiusSm),
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(AppColors.radiusSm),
                              border: Border.all(
                                color: sel ? AppColors.primary : AppColors.borderLight,
                                width: sel ? 2 : 1,
                              ),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    '${u['name']}  ${u['idNumber'] ?? ''}',
                                    style: const TextStyle(fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }),
                ],
              ],
            ),
          ),
          if (_selected != null) ...[
            const SizedBox(height: 16),
            LvsfCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Quantities for ${_selected!['name']}',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 12),
                  for (final e in _kinds)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: TextFormField(
                        key: ValueKey('${_selected!['_id']}_${e.$1}'),
                        initialValue: '${_qty[e.$1] ?? 0}',
                        decoration: InputDecoration(labelText: e.$2),
                        keyboardType: TextInputType.number,
                        onChanged: (v) => setState(() {
                          final n = int.tryParse(v) ?? 0;
                          _qty[e.$1] = n < 0 ? 0 : n;
                        }),
                      ),
                    ),
                  FilledButton(
                    onPressed: _submitting ? null : _submit,
                    child: Text(_submitting ? '…' : 'Confirm issue'),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
