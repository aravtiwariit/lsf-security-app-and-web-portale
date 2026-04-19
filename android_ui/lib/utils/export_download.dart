import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import '../services/api.dart';
import '../utils/app_toast.dart';

const _xlsxMime =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/// GET binary export (same pattern as billing PDF). [path] is under `/api`, e.g. `exports/clients`.
Future<void> downloadExportExcel(String path, String filename) async {
  final route = path.startsWith('/') ? path : '/$path';
  try {
    final res = await Api.dio.get<Uint8List>(
      route,
      options: Options(
        responseType: ResponseType.bytes,
        followRedirects: false,
        receiveTimeout: const Duration(seconds: 60),
        headers: {Headers.acceptHeader: '*/*'},
      ),
    );
    final bytes = res.data;
    if (bytes == null || bytes.isEmpty) {
      showAppToast('Empty file', error: true);
      return;
    }
    if (bytes.length >= 2 && bytes[0] == 0x7b && bytes[1] == 0x22) {
      try {
        final msg = String.fromCharCodes(bytes);
        if (msg.contains('message')) {
          showAppToast('Export failed (check admin access)', error: true);
          return;
        }
      } catch (_) {}
    }
    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/$filename');
    await file.writeAsBytes(bytes, flush: true);
    try {
      await Share.shareXFiles([
        XFile(
          file.path,
          mimeType: _xlsxMime,
          name: filename,
        ),
      ], subject: filename);
    } catch (e, st) {
      debugPrint('Share failed: $e\n$st');
      showAppToast('File saved in app temp — try opening from Files', error: true);
      return;
    }
    showAppToast('Pick Save to Drive / Downloads from share sheet');
  } on DioException catch (e) {
    final m = e.response?.data;
    if (m is List<int> && m.isNotEmpty) {
      try {
        final t = String.fromCharCodes(m);
        if (t.contains('message')) {
          final short = t.length > 120 ? '${t.substring(0, 120)}…' : t;
          showAppToast(short, error: true);
          return;
        }
      } catch (_) {}
    }
    if (e.response?.statusCode == 403) {
      showAppToast('Admin or manager access required', error: true);
      return;
    }
    debugPrint('downloadExportExcel: $e');
    showAppToast('Download failed', error: true);
  } catch (e, st) {
    debugPrint('downloadExportExcel: $e\n$st');
    showAppToast('Download failed', error: true);
  }
}
