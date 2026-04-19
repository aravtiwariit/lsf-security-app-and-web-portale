import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AdminUniformScreen extends StatefulWidget {
  const AdminUniformScreen({super.key});

  @override
  State<AdminUniformScreen> createState() => _AdminUniformScreenState();
}

class _AdminUniformScreenState extends State<AdminUniformScreen> {
  final Map<String, TextEditingController> _qty = {};
  final Map<String, TextEditingController> _price = {};
  bool _loading = true;
  bool _saving = false;

  static const _keys = ['shirt', 'pant', 'shoe', 'cap'];
  static const _labels = {
    'shirt': 'Shirt',
    'pant': 'Pant',
    'shoe': 'Shoes',
    'cap': 'Cap',
  };

  @override
  void initState() {
    super.initState();
    for (final k in _keys) {
      _qty[k] = TextEditingController();
      _price[k] = TextEditingController();
    }
    _load();
  }

  @override
  void dispose() {
    for (final c in _qty.values) {
      c.dispose();
    }
    for (final c in _price.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/uniform/stock');
      final m = res.data as Map<String, dynamic>?;
      if (m != null) {
        for (final k in _keys) {
          final row = m[k] as Map?;
          _qty[k]!.text = '${row?['qty'] ?? 0}';
          _price[k]!.text = '${row?['unitPrice'] ?? 0}';
        }
      }
    } catch (_) {
      showAppToast('Failed to load stock', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      final body = <String, dynamic>{};
      for (final k in _keys) {
        body[k] = {
          'qty': num.tryParse(_qty[k]!.text) ?? 0,
          'unitPrice': num.tryParse(_price[k]!.text) ?? 0,
        };
      }
      await Api.dio.put('/uniform/stock', data: body);
      showAppToast('Stock saved');
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Save failed', error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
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
                  emoji: '👔',
                  highlight: 'Uniform',
                  rest: ' stock',
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            LvsfCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final k in _keys) ...[
                    Text(
                      _labels[k]!,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        color: AppColors.primary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      controller: _qty[k],
                      decoration: const InputDecoration(labelText: 'Quantity'),
                      keyboardType: TextInputType.number,
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _price[k],
                      decoration: const InputDecoration(labelText: 'Unit price ₹'),
                      keyboardType: TextInputType.number,
                    ),
                    const SizedBox(height: 16),
                  ],
                  FilledButton(
                    onPressed: _saving ? null : _save,
                    child: Text(_saving ? 'Saving…' : 'Save inventory'),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
