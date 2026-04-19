import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AddClientScreen extends StatefulWidget {
  const AddClientScreen({super.key});

  @override
  State<AddClientScreen> createState() => _AddClientScreenState();
}

class _AddClientScreenState extends State<AddClientScreen> {
  final _building = TextEditingController();
  final _address = TextEditingController();
  final _gst = TextEditingController();
  final _mobile = TextEditingController();
  final _email = TextEditingController();
  final _wm = TextEditingController();
  final _wr = TextEditingController();
  final _bm = TextEditingController();
  final _br = TextEditingController();
  final _sm = TextEditingController();
  final _sr = TextEditingController();
  bool _loading = false;

  @override
  void dispose() {
    _building.dispose();
    _address.dispose();
    _gst.dispose();
    _mobile.dispose();
    _email.dispose();
    _wm.dispose();
    _wr.dispose();
    _bm.dispose();
    _br.dispose();
    _sm.dispose();
    _sr.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_building.text.trim().isEmpty) {
      showAppToast('Building name is required', error: true);
      return;
    }
    setState(() => _loading = true);
    try {
      await Api.dio.post('/clients', data: {
        'buildingName': _building.text.trim(),
        'address': _address.text.trim(),
        'gstNumber': _gst.text.trim(),
        'mobileNumber': _mobile.text.trim(),
        'email': _email.text.trim(),
        'workers': {
          'watchman': {
            'count': int.tryParse(_wm.text) ?? 0,
            'rate': double.tryParse(_wr.text) ?? 0,
          },
          'bouncer': {
            'count': int.tryParse(_bm.text) ?? 0,
            'rate': double.tryParse(_br.text) ?? 0,
          },
          'sweeper': {
            'count': int.tryParse(_sm.text) ?? 0,
            'rate': double.tryParse(_sr.text) ?? 0,
          },
        },
      });
      showAppToast('Client added successfully!');
      if (mounted) context.pop();
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed to add client', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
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
                onPressed: () {
                  if (context.canPop()) {
                    context.pop();
                  } else {
                    context.go('/home');
                  }
                },
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '🏢',
                  highlight: 'Add',
                  rest: ' Client',
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          LvsfCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  controller: _building,
                  decoration: const InputDecoration(
                    labelText: 'BUILDING / COMPANY NAME *',
                    hintText: 'e.g. Galaxy Apartments',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _address,
                  decoration: const InputDecoration(
                    labelText: 'ADDRESS',
                    hintText: 'Full address',
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _gst,
                        decoration: const InputDecoration(
                          labelText: 'GST NUMBER',
                          hintText: '22AAAAA0000A1Z5',
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextField(
                        controller: _mobile,
                        keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(
                          labelText: 'MOBILE NUMBER',
                          hintText: '9876543210',
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(
                    labelText: 'EMAIL',
                    hintText: 'client@example.com',
                  ),
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.bgInput,
                    borderRadius: BorderRadius.circular(AppColors.radiusSm),
                    border: const Border(
                      left: BorderSide(color: AppColors.primary, width: 3),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Workers & Rates',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                        ),
                      ),
                      const SizedBox(height: 12),
                      _workerRow('Watchman', _wm, _wr),
                      _workerRow('Bouncer', _bm, _br),
                      _workerRow('Sweeper', _sm, _sr),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _loading ? null : () => context.pop(),
                        child: const Text('Cancel'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      flex: 2,
                      child: FilledButton(
                        onPressed: _loading ? null : _submit,
                        child: Text(_loading ? '⏳ Adding...' : '✅ Add Client'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _workerRow(String label, TextEditingController c, TextEditingController r) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          SizedBox(
            width: 100,
            child: Text(label, style: const TextStyle(fontWeight: FontWeight.w600)),
          ),
          Expanded(
            child: TextField(
              controller: c,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(hintText: 'Count'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              controller: r,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(hintText: 'Rate (₹/month)'),
            ),
          ),
        ],
      ),
    );
  }
}
