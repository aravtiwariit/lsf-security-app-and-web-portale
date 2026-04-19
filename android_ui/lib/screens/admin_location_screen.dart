import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AdminLocationScreen extends StatefulWidget {
  const AdminLocationScreen({super.key});

  @override
  State<AdminLocationScreen> createState() => _AdminLocationScreenState();
}

class _AdminLocationScreenState extends State<AdminLocationScreen> {
  List<dynamic> _rows = [];
  bool _loading = true;
  bool _showMap = true;
  String? _selectedId;
  Timer? _timer;

  static const _roleColors = {
    'admin': Color(0xFFC0392B),
    'manager': Color(0xFFF39C12),
    'rounder_supervisor': Color(0xFF8E44AD),
    'employee': Color(0xFF27AE60),
  };

  @override
  void initState() {
    super.initState();
    _load();
    _timer = Timer.periodic(const Duration(seconds: 30), (_) => _load());
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final res = await Api.dio.get('/location');
      if (mounted) {
        setState(() {
          _rows = res.data as List<dynamic>;
          _loading = false;
        });
      }
    } catch (_) {
      showAppToast('Failed to load locations', error: true);
      if (mounted) setState(() => _loading = false);
    }
  }

  bool _isLive(Map<String, dynamic> loc) {
    final ts = loc['timestamp'];
    if (ts == null) return false;
    final t = DateTime.tryParse(ts.toString());
    if (t == null) return false;
    final age = DateTime.now().difference(t).inMilliseconds;
    return loc['isActive'] == true && age <= 120000;
  }

  @override
  Widget build(BuildContext context) {
    final withLoc = _rows.where((r) {
      final m = r as Map<String, dynamic>;
      return m['location'] != null;
    }).toList();

    LatLng? center;
    double zoom = 14;
    if (withLoc.isNotEmpty) {
      final first = (withLoc.first as Map)['location'] as Map;
      center = LatLng(
        (first['latitude'] as num).toDouble(),
        (first['longitude'] as num).toDouble(),
      );
    } else {
      center = const LatLng(20.5937, 78.9629);
      zoom = 5;
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '📍',
                  highlight: 'Live',
                  rest: ' Location Map',
                ),
              ),
              OutlinedButton(
                onPressed: () => setState(() => _showMap = !_showMap),
                child: Text(_showMap ? '🗺️ Hide Map' : '🗺️ Show Map'),
              ),
              const SizedBox(width: 8),
              OutlinedButton(
                onPressed: _load,
                child: const Text('🔄 Refresh'),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else ...[
            ..._rows.map((raw) {
              final r = raw as Map<String, dynamic>;
              final u = r['user'] as Map<String, dynamic>?;
              final loc = r['location'] as Map<String, dynamic>?;
              final id = u?['_id'] as String?;
              final name = u?['name'] as String? ?? '';
              final role = u?['role'] as String? ?? '';
              final col = _roleColors[role] ?? AppColors.primary;
              final has = loc != null;
              final live = has && _isLive(loc);
              final sel = id != null && id == _selectedId;

              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Material(
                  color: AppColors.bgCard,
                  borderRadius: BorderRadius.circular(AppColors.radius),
                  child: InkWell(
                    onTap: has
                        ? () {
                            setState(() => _selectedId = id);
                            /* map could animate here */
                          }
                        : null,
                    borderRadius: BorderRadius.circular(AppColors.radius),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(AppColors.radius),
                        border: Border.all(
                          color: sel ? col : AppColors.borderLight,
                          width: sel ? 2 : 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          Stack(
                            children: [
                              CircleAvatar(
                                backgroundColor: col,
                                child: Text(
                                  name.isNotEmpty ? name[0].toUpperCase() : '?',
                                ),
                              ),
                              Positioned(
                                right: 0,
                                bottom: 0,
                                child: Container(
                                  width: 10,
                                  height: 10,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: has && live
                                        ? AppColors.success
                                        : AppColors.textMuted,
                                    border: Border.all(
                                      color: AppColors.bgCard,
                                      width: 2,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Flexible(
                                      child: Text(
                                        name,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(
                                          color: has && live
                                              ? AppColors.success
                                              : AppColors.textMuted,
                                        ),
                                      ),
                                      child: Text(
                                        !has
                                            ? 'NO DATA'
                                            : live
                                                ? 'LIVE'
                                                : 'PAST',
                                        style: TextStyle(
                                          fontSize: 10,
                                          color: has && live
                                              ? AppColors.success
                                              : AppColors.textMuted,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                if (has)
                                  Text(
                                    '🕐 ${loc['timestamp']} · 📍 ${(loc['latitude'] as num).toStringAsFixed(4)}, ${(loc['longitude'] as num).toStringAsFixed(4)}',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }),
            if (_rows.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'No users found',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppColors.textMuted),
                ),
              ),
            if (_showMap && withLoc.isNotEmpty) ...[
              const SizedBox(height: 16),
              SizedBox(
                height: 400,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(AppColors.radius),
                  child: FlutterMap(
                    options: MapOptions(
                      initialCenter: center,
                      initialZoom: zoom,
                    ),
                    children: [
                      TileLayer(
                        urlTemplate:
                            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'com.lvsf.lvsf_app',
                      ),
                      MarkerLayer(
                        markers: withLoc.map((raw) {
                          final r = raw as Map<String, dynamic>;
                          final u = r['user'] as Map<String, dynamic>?;
                          final loc = r['location'] as Map<String, dynamic>;
                          final role = u?['role'] as String? ?? '';
                          final col = _roleColors[role] ?? AppColors.primary;
                          final name = u?['name'] as String? ?? '?';
                          return Marker(
                            point: LatLng(
                              (loc['latitude'] as num).toDouble(),
                              (loc['longitude'] as num).toDouble(),
                            ),
                            width: 40,
                            height: 40,
                            child: CircleAvatar(
                              backgroundColor: Colors.white,
                              child: CircleAvatar(
                                backgroundColor: col,
                                radius: 14,
                                child: Text(
                                  name.isNotEmpty ? name[0].toUpperCase() : '?',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ],
      ),
    );
  }
}
