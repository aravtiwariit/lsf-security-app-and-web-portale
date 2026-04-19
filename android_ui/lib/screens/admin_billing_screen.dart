import 'dart:io';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class _SvcControllers {
  _SvcControllers() {
    workers.text = '1';
    rate.text = '0';
    days.text = '30';
  }

  String type = 'Watchman';
  final workers = TextEditingController();
  final rate = TextEditingController();
  final days = TextEditingController();

  void dispose() {
    workers.dispose();
    rate.dispose();
    days.dispose();
  }

  Map<String, dynamic> toJson() => {
        'type': type,
        'workers': int.tryParse(workers.text) ?? 1,
        'rate': double.tryParse(rate.text) ?? 0,
        'days': int.tryParse(days.text) ?? 30,
      };
}

class AdminBillingScreen extends StatefulWidget {
  const AdminBillingScreen({super.key});

  @override
  State<AdminBillingScreen> createState() => _AdminBillingScreenState();
}

class _AdminBillingScreenState extends State<AdminBillingScreen> {
  bool _tabClient = true;
  List<dynamic> _clients = [];
  final _search = TextEditingController();
  Map<String, dynamic>? _selected;
  final _svcClient = <_SvcControllers>[_SvcControllers()];
  final _svcTemp = <_SvcControllers>[_SvcControllers()];
  final _from = TextEditingController();
  final _to = TextEditingController();
  String _taxType = 'SGST';
  final _taxRate = TextEditingController(text: '18');
  final _billNumber = TextEditingController();
  final _tempName = TextEditingController();
  final _tempDate = TextEditingController();
  bool _loading = false;

  List<_SvcControllers> get _active => _tabClient ? _svcClient : _svcTemp;

  @override
  void initState() {
    super.initState();
    _billNumber.text = 'LVSF-${DateTime.now().millisecondsSinceEpoch}';
    _tempDate.text = DateFormat('yyyy-MM-dd').format(DateTime.now());
    Api.dio.get('/clients').then((r) {
      if (mounted) setState(() => _clients = r.data as List<dynamic>);
    }).catchError((_) {});
  }

  @override
  void dispose() {
    _search.dispose();
    _from.dispose();
    _to.dispose();
    _taxRate.dispose();
    _billNumber.dispose();
    _tempName.dispose();
    _tempDate.dispose();
    for (final s in _svcClient) {
      s.dispose();
    }
    for (final s in _svcTemp) {
      s.dispose();
    }
    super.dispose();
  }

  double _subtotal() {
    var sum = 0.0;
    for (final s in _active) {
      final w = int.tryParse(s.workers.text) ?? 0;
      final r = double.tryParse(s.rate.text) ?? 0;
      final d = int.tryParse(s.days.text) ?? 0;
      sum += w * r * d;
    }
    return sum;
  }

  void _addService() {
    setState(() => _active.add(_SvcControllers()));
  }

  void _removeService(int i) {
    if (_active.length <= 1) return;
    setState(() {
      _active[i].dispose();
      _active.removeAt(i);
    });
  }

  void _pickClient(Map<String, dynamic> c) {
    for (final x in _svcClient) {
      x.dispose();
    }
    setState(() {
      _selected = c;
      _search.text = c['buildingName'] as String? ?? '';
      final w = c['workers'] as Map?;
      _svcClient.clear();
      void add(String t, String key) {
        final wk = w?[key] as Map?;
        final cnt = (wk?['count'] as num?)?.toInt() ?? 0;
        if (cnt <= 0) return;
        final row = _SvcControllers();
        row.type = t;
        row.workers.text = '$cnt';
        row.rate.text = '${(wk?['rate'] as num?)?.toDouble() ?? 0}';
        row.days.text = '30';
        _svcClient.add(row);
      }

      add('Watchman', 'watchman');
      add('Bouncer', 'bouncer');
      add('Sweeper', 'sweeper');
      if (_svcClient.isEmpty) {
        _svcClient.add(_SvcControllers());
      }
    });
  }

  Future<void> _generate() async {
    if (_tabClient && _selected == null) {
      showAppToast('Please select a client', error: true);
      return;
    }
    if (_tabClient && (_from.text.isEmpty || _to.text.isEmpty)) {
      showAppToast('Please enter date range', error: true);
      return;
    }
    setState(() => _loading = true);
    try {
      final endpoint = _tabClient ? '/billing/generate' : '/billing/temporary';
      final services = _active.map((s) => s.toJson()).toList();
      final body = _tabClient
          ? {
              'clientId': _selected!['_id'],
              'fromDate': _from.text,
              'toDate': _to.text,
              'services': services,
              'taxType': _taxType,
              'taxRate': num.tryParse(_taxRate.text) ?? 0,
              'billNumber': _billNumber.text,
            }
          : {
              'clientName': _tempName.text,
              'date': _tempDate.text,
              'services': services,
              'taxType': _taxType,
              'taxRate': num.tryParse(_taxRate.text) ?? 0,
            };

      final res = await Api.dio.post<Uint8List>(
        endpoint,
        data: body,
        options: Options(responseType: ResponseType.bytes),
      );
      final bytes = res.data;
      if (bytes == null || bytes.isEmpty) throw Exception('empty');
      final dir = await getTemporaryDirectory();
      final file = File(
        '${dir.path}/bill_${DateTime.now().millisecondsSinceEpoch}.pdf',
      );
      await file.writeAsBytes(bytes);
      await Share.shareXFiles([XFile(file.path)], text: 'LVSF Bill');
      showAppToast('Bill downloaded!');
      _billNumber.text = 'LVSF-${DateTime.now().millisecondsSinceEpoch}';
    } catch (_) {
      showAppToast('Failed to generate bill', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sub = _subtotal();
    final tax = sub * (num.tryParse(_taxRate.text) ?? 0) / 100;

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const LvsfSectionTitle(emoji: '🧾', highlight: 'Billing', rest: ''),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: () => setState(() => _tabClient = true),
                  style: FilledButton.styleFrom(
                    backgroundColor:
                        _tabClient ? AppColors.primary : AppColors.bgInput,
                  ),
                  child: const Text('📋 Client Bill'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton(
                  onPressed: () => setState(() => _tabClient = false),
                  style: FilledButton.styleFrom(
                    backgroundColor:
                        !_tabClient ? AppColors.primary : AppColors.bgInput,
                  ),
                  child: const Text('⚡ Temporary Bill'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          LvsfCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_tabClient) ...[
                  TextField(
                    controller: _billNumber,
                    decoration: const InputDecoration(labelText: 'Bill Number'),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _search,
                    decoration: const InputDecoration(
                      labelText: 'Search Client',
                    ),
                    onChanged: (_) => setState(() => _selected = null),
                  ),
                  ..._clients
                      .where((c) {
                        final m = c as Map<String, dynamic>;
                        if (_search.text.isEmpty) return false;
                        return (m['buildingName'] as String? ?? '')
                            .toLowerCase()
                            .contains(_search.text.toLowerCase());
                      })
                      .take(8)
                      .map((c) {
                        final m = c as Map<String, dynamic>;
                        return ListTile(
                          dense: true,
                          title: Text(m['buildingName'] as String? ?? ''),
                          onTap: () => _pickClient(m),
                        );
                      }),
                  if (_selected != null)
                    Text(
                      'Selected: ${_selected!['buildingName']}',
                      style: const TextStyle(color: AppColors.success),
                    ),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _from,
                          decoration: const InputDecoration(
                            labelText: 'From Date',
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _to,
                          decoration: const InputDecoration(
                            labelText: 'To Date',
                          ),
                        ),
                      ),
                    ],
                  ),
                ] else ...[
                  TextField(
                    controller: _tempName,
                    decoration: const InputDecoration(
                      labelText: 'Client / Event Name',
                    ),
                  ),
                  TextField(
                    controller: _tempDate,
                    decoration: const InputDecoration(labelText: 'Date'),
                  ),
                ],
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: _taxType,
                        decoration: const InputDecoration(labelText: 'Tax'),
                        items: const [
                          DropdownMenuItem(value: 'SGST', child: Text('SGST')),
                          DropdownMenuItem(value: 'IGST', child: Text('IGST')),
                          DropdownMenuItem(value: 'CGST', child: Text('CGST')),
                        ],
                        onChanged: (v) => setState(() => _taxType = v ?? 'SGST'),
                      ),
                    ),
                    Expanded(
                      child: TextField(
                        controller: _taxRate,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(
                          labelText: 'Tax Rate %',
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                const Text(
                  'Services',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    color: AppColors.primary,
                  ),
                ),
                ..._active.asMap().entries.map((e) {
                  final i = e.key;
                  final s = e.value;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: DropdownButtonFormField<String>(
                            initialValue: s.type,
                            items: const [
                              DropdownMenuItem(
                                value: 'Watchman',
                                child: Text('Watchman'),
                              ),
                              DropdownMenuItem(
                                value: 'Bouncer',
                                child: Text('Bouncer'),
                              ),
                              DropdownMenuItem(
                                value: 'Sweeper',
                                child: Text('Sweeper'),
                              ),
                            ],
                            onChanged: (v) =>
                                setState(() => s.type = v ?? 'Watchman'),
                          ),
                        ),
                        SizedBox(
                          width: 48,
                          child: TextField(
                            controller: s.workers,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(labelText: 'W'),
                            onChanged: (_) => setState(() {}),
                          ),
                        ),
                        SizedBox(
                          width: 64,
                          child: TextField(
                            controller: s.rate,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(labelText: '₹'),
                            onChanged: (_) => setState(() {}),
                          ),
                        ),
                        SizedBox(
                          width: 48,
                          child: TextField(
                            controller: s.days,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(labelText: 'D'),
                            onChanged: (_) => setState(() {}),
                          ),
                        ),
                        IconButton(
                          onPressed: () => _removeService(i),
                          icon: const Icon(Icons.close, color: AppColors.danger),
                        ),
                      ],
                    ),
                  );
                }),
                TextButton(
                  onPressed: _addService,
                  child: const Text('+ Add Service'),
                ),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.bgInput,
                    borderRadius: BorderRadius.circular(AppColors.radiusSm),
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Subtotal'),
                          Text('₹${sub.toStringAsFixed(0)}'),
                        ],
                      ),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('$_taxType (${_taxRate.text}%)'),
                          Text('₹${tax.toStringAsFixed(0)}'),
                        ],
                      ),
                      const Divider(),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'TOTAL',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                          Text(
                            '₹${(sub + tax).toStringAsFixed(0)}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                              fontSize: 18,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: _loading ? null : _generate,
                  child: Text(
                    _loading
                        ? '⏳ Generating...'
                        : '📄 Generate & Download PDF Bill',
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
