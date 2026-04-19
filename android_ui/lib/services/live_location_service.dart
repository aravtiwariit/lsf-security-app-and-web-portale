import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

import 'api.dart';
import 'auth_notifier.dart';

/// Mirrors web `useBackgroundLocation`: POST `/location/update` while
/// `canShareLocation && isSharingLocation && isOnDuty` (non-admin).
class LiveLocationService {
  LiveLocationService._();
  static final LiveLocationService instance = LiveLocationService._();

  StreamSubscription<Position>? _sub;
  Timer? _timer;
  bool _running = false;

  /// Stop GPS stream/timers without calling API (e.g. before logout).
  Future<void> forceStop() => _stopInternal(sendStop: false);

  Future<void> sync(AuthNotifier auth) async {
    if (!auth.isLoggedIn) {
      await _stopInternal(sendStop: false);
      return;
    }
    final u = auth.user;
    if (u == null) {
      await _stopInternal(sendStop: false);
      return;
    }
    final role = u['role'] as String? ?? '';
    if (role == 'admin') {
      await _stopInternal(sendStop: false);
      return;
    }

    final can = u['canShareLocation'] == true;
    final sharing = u['isSharingLocation'] == true;
    final onDuty = u['isOnDuty'] == true;
    final enabled = can && sharing && onDuty;

    if (enabled) {
      await _start();
    } else {
      await _stopInternal(sendStop: true);
    }
  }

  Future<void> _start() async {
    if (_running) return;
    _running = true;

    var perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
    }
    if (perm == LocationPermission.denied ||
        perm == LocationPermission.deniedForever) {
      if (kDebugMode) {
        debugPrint('LiveLocationService: location permission denied');
      }
      _running = false;
      return;
    }

    try {
      _sub = Geolocator.getPositionStream(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          distanceFilter: 20,
        ),
      ).listen(
        (pos) => _send(pos.latitude, pos.longitude),
        onError: (_) {},
      );
    } catch (_) {}

    _timer = Timer.periodic(const Duration(seconds: 30), (_) async {
      try {
        final p = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.high,
          ),
        );
        _send(p.latitude, p.longitude);
      } catch (_) {}
    });
  }

  void _send(double lat, double lng) {
    Api.dio
        .post('/location/update', data: {
          'latitude': lat,
          'longitude': lng,
        })
        .then((_) {}, onError: (_) {});
  }

  Future<void> _stopInternal({required bool sendStop}) async {
    if (!_running && !sendStop) return;
    await _sub?.cancel();
    _sub = null;
    _timer?.cancel();
    _timer = null;
    _running = false;
    if (sendStop) {
      try {
        await Api.dio.post('/location/stop');
      } catch (_) {}
    }
  }
}
