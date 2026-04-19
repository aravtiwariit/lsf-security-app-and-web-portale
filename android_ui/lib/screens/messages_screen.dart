import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:provider/provider.dart';
import 'package:record/record.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:video_player/video_player.dart';

import '../services/api.dart';
import '../services/auth_notifier.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

/// Same features as web `MessagesPage`: sidebar + chat, search, suggestions,
/// photo / video / voice, real-time Socket.IO `dm`, profile tap on header name.
class MessagesScreen extends StatefulWidget {
  const MessagesScreen({super.key, this.initialPartnerId});

  final String? initialPartnerId;

  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen> {
  List<dynamic> _conversations = [];
  List<dynamic> _suggestions = [];
  List<dynamic> _searchHits = [];
  final _searchCtrl = TextEditingController();
  final _draftCtrl = TextEditingController();
  Map<String, dynamic>? _partner;
  List<dynamic> _thread = [];
  bool _loadingList = true;
  bool _loadingThread = false;
  bool _sending = false;
  bool _recording = false;
  Timer? _poll;
  final _recorder = AudioRecorder();
  final _threadScroll = ScrollController();
  io.Socket? _socket;

  static const double _kWideBreakpoint = 760;

  @override
  void initState() {
    super.initState();
    _bootstrap();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _connectSocket();
    });
  }

  @override
  void didUpdateWidget(covariant MessagesScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialPartnerId != oldWidget.initialPartnerId) {
      if (widget.initialPartnerId != null &&
          widget.initialPartnerId!.isNotEmpty) {
        _openPartnerById(widget.initialPartnerId!);
      } else if (_partner != null) {
        _closeChat();
      }
    }
  }

  Future<void> _bootstrap() async {
    await Future.wait([_loadConversations(), _loadSuggestions()]);
    final id = widget.initialPartnerId;
    if (id != null && id.isNotEmpty && mounted) {
      await _openPartnerById(id);
    }
  }

  void _connectSocket() {
    final uid = context.read<AuthNotifier>().userId;
    if (uid == null) return;
    _socket?.dispose();
    try {
      final origin = Api.socketOrigin();
      _socket = io.io(
        origin,
        io.OptionBuilder()
            .setTransports(['websocket', 'polling'])
            .enableAutoConnect()
            .build(),
      );
      _socket!.onConnect((_) => _socket!.emit('register', uid));
      _socket!.on('dm', (data) {
        if (!mounted || data is! Map) return;
        final raw = data['message'];
        if (raw is! Map) return;
        final msg = Map<String, dynamic>.from(
          raw.map((k, v) => MapEntry(k.toString(), v)),
        );
        final partnerId = _partner?['_id']?.toString();
        final from = msg['fromUserId'];
        final to = msg['toUserId'];
        final fid = from is Map
            ? from['_id']?.toString()
            : from?.toString();
        final tid =
            to is Map ? to['_id']?.toString() : to?.toString();
        if (partnerId != null &&
            ((fid == partnerId && tid == uid) ||
                (tid == partnerId && fid == uid))) {
          setState(() => _thread = [..._thread, msg]);
          _scrollThreadToEnd();
        }
        _loadConversations();
      });
    } catch (_) {
      /* socket optional */
    }
  }

  void _scrollThreadToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_threadScroll.hasClients) return;
      _threadScroll.animateTo(
        _threadScroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 280),
        curve: Curves.easeOut,
      );
    });
  }

  @override
  void dispose() {
    _poll?.cancel();
    _socket?.dispose();
    _searchCtrl.dispose();
    _draftCtrl.dispose();
    _recorder.dispose();
    _threadScroll.dispose();
    super.dispose();
  }

  Future<void> _loadConversations() async {
    setState(() => _loadingList = true);
    try {
      final res = await Api.dio.get('/messages/conversations');
      setState(() => _conversations = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load conversations', error: true);
    } finally {
      if (mounted) setState(() => _loadingList = false);
    }
  }

  Future<void> _loadSuggestions() async {
    try {
      final res = await Api.dio.get('/messages/suggestions');
      setState(() => _suggestions = res.data as List<dynamic>);
    } catch (_) {}
  }

  Future<void> _search() async {
    final q = _searchCtrl.text.trim();
    if (q.isEmpty) {
      setState(() => _searchHits = []);
      return;
    }
    try {
      final res = await Api.dio.get(
        '/messages/user-search',
        queryParameters: {'q': q},
      );
      setState(() => _searchHits = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Search failed', error: true);
    }
  }

  Future<void> _openPartnerById(String id) async {
    try {
      final res = await Api.dio.get('/users/profile/$id');
      if (!mounted) return;
      _openChat(Map<String, dynamic>.from(res.data as Map));
    } catch (_) {
      showAppToast('User not found', error: true);
    }
  }

  void _openChat(Map<String, dynamic> u) {
    setState(() {
      _partner = u;
      _thread = [];
      _searchHits = [];
    });
    _loadThread();
    _poll?.cancel();
    _poll = Timer.periodic(
      const Duration(seconds: 10),
      (_) => _loadThread(silent: true),
    );
  }

  void _closeChat() {
    _poll?.cancel();
    setState(() {
      _partner = null;
      _thread = [];
    });
    _loadConversations();
  }

  Future<void> _loadThread({bool silent = false}) async {
    final p = _partner;
    if (p == null) return;
    if (!silent) setState(() => _loadingThread = true);
    try {
      final res = await Api.dio.get('/messages/thread/${p['_id']}');
      if (mounted) {
        setState(() => _thread = res.data as List<dynamic>);
        _scrollThreadToEnd();
      }
    } catch (_) {
      if (!silent) showAppToast('Failed to load messages', error: true);
    } finally {
      if (mounted && !silent) setState(() => _loadingThread = false);
    }
  }

  Future<void> _sendText() async {
    final p = _partner;
    final t = _draftCtrl.text.trim();
    if (p == null || t.isEmpty) return;
    setState(() => _sending = true);
    try {
      final res = await Api.dio.post<Map<String, dynamic>>(
        '/messages/send',
        data: {'toUserId': p['_id'], 'type': 'text', 'text': t},
      );
      _draftCtrl.clear();
      if (res.data != null) {
        setState(() => _thread = [..._thread, res.data]);
        _scrollThreadToEnd();
      }
      _loadConversations();
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Send failed', error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _sendMedia(String type, String dataUrl, String mime) async {
    final p = _partner;
    if (p == null) return;
    setState(() => _sending = true);
    try {
      final res = await Api.dio.post<Map<String, dynamic>>(
        '/messages/send',
        data: {
          'toUserId': p['_id'],
          'type': type,
          'mediaData': dataUrl,
          'mimeType': mime,
        },
      );
      if (res.data != null) {
        setState(() => _thread = [..._thread, res.data]);
        _scrollThreadToEnd();
      }
      _loadConversations();
      showAppToast('Sent');
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Send failed', error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _pickImage() async {
    final x = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
    );
    if (x == null || _partner == null) return;
    final bytes = await x.readAsBytes();
    if (bytes.length > 25 * 1024 * 1024) {
      showAppToast('Image too large', error: true);
      return;
    }
    final dataUrl = 'data:image/jpeg;base64,${base64Encode(bytes)}';
    await _sendMedia('image', dataUrl, 'image/jpeg');
  }

  Future<void> _pickVideo() async {
    final x = await ImagePicker().pickVideo(source: ImageSource.gallery);
    if (x == null || _partner == null) return;
    final bytes = await x.readAsBytes();
    if (bytes.length > 45 * 1024 * 1024) {
      showAppToast('Video too large', error: true);
      return;
    }
    final dataUrl = 'data:video/mp4;base64,${base64Encode(bytes)}';
    await _sendMedia('video', dataUrl, 'video/mp4');
  }

  Future<void> _ensureMic() async {
    final s = await Permission.microphone.request();
    if (!s.isGranted) {
      showAppToast('Microphone permission required', error: true);
    }
  }

  Future<void> _startVoice() async {
    if (_partner == null) {
      showAppToast('Select a chat first', error: true);
      return;
    }
    await _ensureMic();
    if (!await Permission.microphone.isGranted) return;
    if (!await _recorder.hasPermission()) {
      showAppToast('Cannot record', error: true);
      return;
    }
    final dir = await getTemporaryDirectory();
    final path = '${dir.path}/vm_${DateTime.now().millisecondsSinceEpoch}.m4a';
    await _recorder.start(
      const RecordConfig(encoder: AudioEncoder.aacLc),
      path: path,
    );
    setState(() => _recording = true);
  }

  Future<void> _stopVoice() async {
    if (!_recording) return;
    final path = await _recorder.stop();
    setState(() => _recording = false);
    if (path == null || _partner == null) return;
    try {
      final bytes = await File(path).readAsBytes();
      if (bytes.length < 100) return;
      final dataUrl = 'data:audio/mp4;base64,${base64Encode(bytes)}';
      await _sendMedia('audio', dataUrl, 'audio/mp4');
    } catch (_) {
      showAppToast('Voice send failed', error: true);
    }
  }

  bool _isMine(Map<String, dynamic> m, String? myId) {
    final from = m['fromUserId'];
    final fid = from is Map ? from['_id']?.toString() : from?.toString();
    return fid == myId;
  }

  Widget _titleBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 4, 12, 8),
      child: Row(
        children: [
          LvsfSecondaryButton(
            small: true,
            label: '← Feed',
            onPressed: () => context.go('/feed'),
          ),
          const SizedBox(width: 8),
          const Expanded(
            child: LvsfSectionTitle(
              emoji: '💬',
              highlight: 'Messages',
              rest: '',
            ),
          ),
        ],
      ),
    );
  }

  Widget _sidebarBody() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 24),
      children: [
        TextField(
          controller: _searchCtrl,
          style: const TextStyle(fontSize: 14),
          decoration: InputDecoration(
            labelText: 'Search name, employee ID, email',
            hintText: 'Press search or Enter',
            suffixIcon: IconButton(
              icon: const Icon(Icons.search),
              onPressed: _search,
            ),
            filled: true,
            fillColor: AppColors.bgInput,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(AppColors.radiusSm),
            ),
          ),
          onSubmitted: (_) => _search(),
        ),
        if (_searchHits.isNotEmpty) ...[
          const SizedBox(height: 12),
          const Text(
            'Results',
            style: TextStyle(
              color: AppColors.textMuted,
              fontSize: 11,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          ..._searchHits.map((u) {
            final m = u as Map<String, dynamic>;
            return _convTile(
              name: m['name']?.toString() ?? '',
              subtitle:
                  '${m['idNumber'] ?? ''} ${m['email'] ?? ''}'.trim(),
              unread: 0,
              selected: _partner?['_id'] == m['_id'],
              onTap: () => _openChat(Map<String, dynamic>.from(m)),
            );
          }),
        ],
        if (_suggestions.isNotEmpty) ...[
          const SizedBox(height: 16),
          const Text(
            'Message admin / manager / supervisor',
            style: TextStyle(
              color: AppColors.textMuted,
              fontSize: 11,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _suggestions.map((u) {
              final m = u as Map<String, dynamic>;
              final role = (m['role'] as String? ?? '').replaceAll('_', ' ');
              return FilterChip(
                label: Text(
                  '${m['name']} ($role)',
                  style: const TextStyle(fontSize: 12),
                ),
                selected: _partner?['_id'] == m['_id'],
                onSelected: (_) => _openChat(Map<String, dynamic>.from(m)),
                backgroundColor: AppColors.bgInput,
                selectedColor: AppColors.primary.withValues(alpha: 0.25),
                checkmarkColor: AppColors.primary,
              );
            }).toList(),
          ),
        ],
        const SizedBox(height: 20),
        const Text(
          'Recent chats',
          style: TextStyle(
            color: AppColors.textMuted,
            fontSize: 11,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 8),
        if (_loadingList)
          const Padding(
            padding: EdgeInsets.all(24),
            child: Center(child: LvsfSpinner()),
          )
        else if (_conversations.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Text(
              'No messages yet. Search or tap a name above.',
              style: TextStyle(color: AppColors.textMuted, fontSize: 13),
            ),
          )
        else
          ..._conversations.map((raw) {
            final c = raw as Map<String, dynamic>;
            final u = c['user'] as Map<String, dynamic>? ?? {};
            final last = c['lastMessage'] as Map<String, dynamic>? ?? {};
            final unread = (c['unread'] as num?)?.toInt() ?? 0;
            final preview = last['type'] == 'text'
                ? (last['text']?.toString() ?? '')
                : '📎 ${last['type']}';
            return _convTile(
              name: u['name']?.toString() ?? '',
              subtitle:
                  '${last['fromSelf'] == true ? 'You: ' : ''}$preview',
              unread: unread,
              leading: _avatarWidget(u, 40),
              selected: _partner?['_id'] == u['_id'],
              onTap: () => _openChat(Map<String, dynamic>.from(u)),
            );
          }),
      ],
    );
  }

  Widget _convTile({
    required String name,
    required String subtitle,
    required int unread,
    required VoidCallback onTap,
    Widget? leading,
    bool selected = false,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Material(
        color: selected
            ? AppColors.primary.withValues(alpha: 0.12)
            : AppColors.bgInput,
        borderRadius: BorderRadius.circular(AppColors.radiusSm),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppColors.radiusSm),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppColors.radiusSm),
              border: Border.all(
                color: selected
                    ? AppColors.primary.withValues(alpha: 0.45)
                    : AppColors.borderLight,
              ),
            ),
            child: Row(
              children: [
                leading ??
                    CircleAvatar(
                      backgroundColor: AppColors.primary,
                      child: Text(
                        name.isNotEmpty ? name[0].toUpperCase() : '?',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        subtitle,
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppColors.textMuted,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                if (unread > 0)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '$unread',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _avatarWidget(Map<String, dynamic> u, double size) {
    final p = u['profilePhoto'] as String?;
    if (p != null && p.startsWith('data:image')) {
      try {
        final i = p.indexOf(',');
        if (i > 0) {
          final bytes = base64Decode(p.substring(i + 1));
          return ClipOval(
            child: Image.memory(
              bytes,
              width: size,
              height: size,
              fit: BoxFit.cover,
            ),
          );
        }
      } catch (_) {}
    }
    if (p != null && p.startsWith('http')) {
      return ClipOval(
        child: Image.network(
          p,
          width: size,
          height: size,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _fallbackAvatar(u, size),
        ),
      );
    }
    return _fallbackAvatar(u, size);
  }

  Widget _fallbackAvatar(Map<String, dynamic> u, double size) {
    final name = u['name'] as String? ?? 'U';
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: AppColors.primary,
      child: Text(
        name.isNotEmpty ? name[0].toUpperCase() : '?',
        style: TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w700,
          fontSize: size * 0.35,
        ),
      ),
    );
  }

  Widget _emptyMainPane() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Text(
          'Select a conversation or search for someone to message.',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: AppColors.textMuted.withValues(alpha: 0.95),
            fontSize: 14,
          ),
        ),
      ),
    );
  }

  Widget _chatPane() {
    final p = _partner!;
    final myId = context.watch<AuthNotifier>().userId;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Material(
          color: AppColors.bgCard,
          child: ListTile(
            contentPadding: const EdgeInsets.symmetric(horizontal: 8),
            leading: IconButton(
              icon: const Icon(Icons.arrow_back, color: AppColors.textMuted),
              onPressed: _closeChat,
            ),
            title: InkWell(
              onTap: () => context.push('/user/${p['_id']}'),
              child: Row(
                children: [
                  _avatarWidget(p, 44),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          p['name']?.toString() ?? '',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 16,
                          ),
                        ),
                        Text(
                          [
                            if (p['idNumber'] != null) 'ID ${p['idNumber']}',
                            if (p['designation'] != null) p['designation'],
                          ].join(' · '),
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
        Expanded(
          child: Container(
            color: const Color(0x26000000),
            child: _loadingThread
                ? const Center(child: LvsfSpinner())
                : ListView.builder(
                    controller: _threadScroll,
                    padding: const EdgeInsets.all(16),
                    itemCount: _thread.length,
                    itemBuilder: (ctx, i) {
                      final m = _thread[i] as Map<String, dynamic>;
                      final mine = _isMine(m, myId);
                      return Align(
                        alignment: mine
                            ? Alignment.centerRight
                            : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(12),
                          constraints: BoxConstraints(
                            maxWidth: MediaQuery.sizeOf(context).width * 0.82,
                          ),
                          decoration: BoxDecoration(
                            color: mine
                                ? AppColors.primary.withValues(alpha: 0.22)
                                : AppColors.bgInput,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppColors.borderLight),
                          ),
                          child: _bubbleContent(m),
                        ),
                      );
                    },
                  ),
          ),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
          decoration: const BoxDecoration(
            color: AppColors.bgCard,
            border: Border(top: BorderSide(color: AppColors.borderLight)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  IconButton(
                    tooltip: 'Photo',
                    icon: const Icon(Icons.photo_camera_outlined),
                    onPressed: _sending ? null : _pickImage,
                  ),
                  IconButton(
                    tooltip: 'Video',
                    icon: const Icon(Icons.videocam_outlined),
                    onPressed: _sending ? null : _pickVideo,
                  ),
                  if (!_recording)
                    IconButton(
                      tooltip: 'Voice',
                      icon: const Icon(Icons.mic_none),
                      onPressed: _sending ? null : _startVoice,
                    )
                  else
                    IconButton(
                      tooltip: 'Stop & send',
                      icon: const Icon(Icons.stop_circle, color: AppColors.danger),
                      onPressed: _stopVoice,
                    ),
                ],
              ),
              if (_recording)
                const Text(
                  'Recording… tap stop to send',
                  style: TextStyle(color: AppColors.danger, fontSize: 12),
                ),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _draftCtrl,
                      decoration: const InputDecoration(
                        hintText: 'Type a message…',
                        isDense: true,
                        filled: true,
                      ),
                      onSubmitted: (_) => _sendText(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    onPressed: _sending ? null : _sendText,
                    child: const Text('Send'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _bubbleContent(Map<String, dynamic> m) {
    final type = m['type'] as String? ?? 'text';
    switch (type) {
      case 'text':
        return Text(m['text']?.toString() ?? '');
      case 'image':
        final url = m['mediaData'] as String? ?? '';
        if (url.startsWith('data:image')) {
          final i = url.indexOf(',');
          if (i > 0) {
            final bytes = base64Decode(url.substring(i + 1));
            return ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: Image.memory(bytes, fit: BoxFit.cover),
            );
          }
        }
        return const Text('Image');
      case 'video':
        final url = m['mediaData'] as String? ?? '';
        return TextButton.icon(
          onPressed: () => _playVideoDialog(url),
          icon: const Icon(Icons.play_circle_outline),
          label: const Text('Play video'),
        );
      case 'audio':
        return _AudioBubble(dataUrl: m['mediaData'] as String? ?? '');
      default:
        return const SizedBox();
    }
  }

  Future<void> _playVideoDialog(String dataUrl) async {
    if (!dataUrl.contains(',')) return;
    final bytes = base64Decode(dataUrl.split(',').last);
    final dir = await getTemporaryDirectory();
    final f = File('${dir.path}/v_${DateTime.now().millisecondsSinceEpoch}.mp4');
    await f.writeAsBytes(bytes);
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => _VideoPopup(file: f),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.bg,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final wide = constraints.maxWidth >= _kWideBreakpoint;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _titleBar(),
              Expanded(
                child: wide
                    ? Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          SizedBox(
                            width: 320,
                            child: LvsfCard(
                              padding: const EdgeInsets.only(top: 8),
                              child: _sidebarBody(),
                            ),
                          ),
                          const VerticalDivider(
                            width: 1,
                            thickness: 1,
                            color: AppColors.borderLight,
                          ),
                          Expanded(
                            child: LvsfCard(
                              padding: EdgeInsets.zero,
                              child: _partner == null
                                  ? _emptyMainPane()
                                  : _chatPane(),
                            ),
                          ),
                        ],
                      )
                    : _partner == null
                        ? Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            child: LvsfCard(
                              padding: const EdgeInsets.only(top: 8),
                              child: _sidebarBody(),
                            ),
                          )
                        : LvsfCard(
                            padding: EdgeInsets.zero,
                            child: _chatPane(),
                          ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _AudioBubble extends StatefulWidget {
  const _AudioBubble({required this.dataUrl});

  final String dataUrl;

  @override
  State<_AudioBubble> createState() => _AudioBubbleState();
}

class _AudioBubbleState extends State<_AudioBubble> {
  final _player = AudioPlayer();
  bool _playing = false;
  StreamSubscription<void>? _completeSub;

  @override
  void initState() {
    super.initState();
    _completeSub = _player.onPlayerComplete.listen((_) {
      if (mounted) setState(() => _playing = false);
    });
  }

  @override
  void dispose() {
    _completeSub?.cancel();
    _player.dispose();
    super.dispose();
  }

  Future<void> _toggle() async {
    final url = widget.dataUrl;
    if (!url.contains(',')) return;
    final bytes = base64Decode(url.split(',').last);
    if (_playing) {
      await _player.stop();
      setState(() => _playing = false);
    } else {
      await _player.play(BytesSource(Uint8List.fromList(bytes)));
      setState(() => _playing = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: _toggle,
      icon: Icon(_playing ? Icons.stop : Icons.play_arrow),
      label: Text(_playing ? 'Stop' : 'Voice message'),
    );
  }
}

class _VideoPopup extends StatefulWidget {
  const _VideoPopup({required this.file});

  final File file;

  @override
  State<_VideoPopup> createState() => _VideoPopupState();
}

class _VideoPopupState extends State<_VideoPopup> {
  late final VideoPlayerController _c;

  @override
  void initState() {
    super.initState();
    _c = VideoPlayerController.file(widget.file)
      ..initialize().then((_) {
        if (mounted) setState(() {});
      });
    _c.addListener(() {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_c.value.isInitialized) {
      return const AlertDialog(
        backgroundColor: AppColors.bgCard,
        content: SizedBox(height: 120, child: Center(child: LvsfSpinner())),
      );
    }
    return AlertDialog(
      backgroundColor: AppColors.bgCard,
      content: AspectRatio(
        aspectRatio: _c.value.aspectRatio,
        child: VideoPlayer(_c),
      ),
      actions: [
        TextButton(
          onPressed: () {
            _c.pause();
            Navigator.pop(context);
          },
          child: const Text('Close'),
        ),
        TextButton(
          onPressed: () {
            if (_c.value.isPlaying) {
              _c.pause();
            } else {
              _c.play();
            }
            setState(() {});
          },
          child: Text(_c.value.isPlaying ? 'Pause' : 'Play'),
        ),
      ],
    );
  }
}
