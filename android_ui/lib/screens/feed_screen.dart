import 'dart:convert';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart' as img_picker;
import 'package:permission_handler/permission_handler.dart';
import 'package:provider/provider.dart';

import '../services/api.dart';
import '../services/auth_notifier.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class FeedScreen extends StatefulWidget {
  const FeedScreen({super.key, this.highlightPostId});

  /// Deep link from admin notifications (`/feed?post=...`).
  final String? highlightPostId;

  @override
  State<FeedScreen> createState() => _FeedScreenState();
}

class _FeedScreenState extends State<FeedScreen> {
  List<dynamic> _posts = [];
  bool _loading = true;
  final Map<String, GlobalKey> _postKeys = {};
  bool _posting = false;
  final Map<String, bool> _showComments = {};
  final Map<String, TextEditingController> _commentCtrls = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    WidgetsBinding.instance.addPostFrameCallback((_) => _scrollToHighlight());
  }

  @override
  void dispose() {
    for (final c in _commentCtrls.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/feed');
      setState(() => _posts = res.data as List<dynamic>);
      WidgetsBinding.instance.addPostFrameCallback((_) => _scrollToHighlight());
    } catch (_) {
      showAppToast('Failed to load feed', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _scrollToHighlight() {
    final id = widget.highlightPostId;
    if (id == null || id.isEmpty) return;
    final key = _postKeys[id];
    final ctx = key?.currentContext;
    if (ctx != null) {
      Scrollable.ensureVisible(
        ctx,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeInOut,
        alignment: 0.2,
      );
    }
  }

  Future<void> _newPost() async {
    final draft = await showDialog<({Uint8List bytes, String caption})?>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => const _FeedCreatePostDialog(),
    );
    if (draft == null || !mounted) return;

    final dataUrl =
        'data:image/jpeg;base64,${base64Encode(draft.bytes)}';
    final cap = draft.caption;

    setState(() => _posting = true);
    try {
      Map<String, dynamic>? loc;
      try {
        final p = await Geolocator.requestPermission();
        if (p == LocationPermission.always ||
            p == LocationPermission.whileInUse) {
          final pos = await Geolocator.getCurrentPosition();
          loc = {
            'latitude': pos.latitude,
            'longitude': pos.longitude,
          };
        }
      } catch (_) {}

      final res = await Api.dio.post<Map<String, dynamic>>(
        '/feed',
        data: {
          'photo': dataUrl,
          'caption': cap,
          if (loc != null) 'location': loc,
        },
      );
      final created = res.data;
      if (created != null) {
        setState(() => _posts = [created, ..._posts]);
      }
      showAppToast('Posted!');
    } catch (_) {
      showAppToast('Failed to post', error: true);
    } finally {
      if (mounted) setState(() => _posting = false);
    }
  }

  Future<void> _like(String postId) async {
    try {
      final res = await Api.dio.post<Map<String, dynamic>>('/feed/$postId/like');
      if (!mounted) return;
      final liked = res.data?['liked'] == true;
      final uid = context.read<AuthNotifier>().userId;
      setState(() {
        _posts = _posts.map((p) {
          if (p['_id'] != postId) return p;
          final likes = List<String>.from(
            (p['likes'] as List?)?.map((e) => e.toString()) ?? [],
          );
          if (liked && uid != null && !likes.contains(uid)) {
            likes.add(uid);
          } else if (!liked && uid != null) {
            likes.remove(uid);
          }
          return {...p as Map<String, dynamic>, 'likes': likes};
        }).toList();
      });
    } catch (_) {}
  }

  Future<void> _comment(String postId) async {
    final c = _commentCtrls[postId];
    final text = c?.text.trim() ?? '';
    if (text.isEmpty) return;
    try {
      final res = await Api.dio.post('/feed/$postId/comment', data: {'text': text});
      setState(() {
        _posts = _posts.map((p) {
          if (p['_id'] != postId) return p;
          return {...p as Map<String, dynamic>, 'comments': res.data};
        }).toList();
        c?.clear();
      });
    } catch (_) {
      showAppToast('Failed to comment', error: true);
    }
  }

  Future<void> _delete(String postId) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: const Text('Delete post?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.dio.delete('/feed/$postId');
      setState(() => _posts = _posts.where((p) => p['_id'] != postId).toList());
      showAppToast('Post deleted');
    } catch (_) {
      showAppToast('Failed to delete', error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthNotifier>();
    final myId = auth.userId;

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: LvsfSectionTitle(
                  emoji: '📸',
                  highlight: 'Team',
                  rest: ' Feed',
                ),
              ),
              TextButton.icon(
                onPressed: () => context.push('/messages'),
                icon: const Icon(Icons.mail_outline, size: 20),
                label: const Text('Messages'),
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.primaryLight,
                ),
              ),
              FilledButton.icon(
                onPressed: _posting ? null : _newPost,
                icon: const Icon(Icons.camera_alt, size: 18),
                label: const Text('New Post'),
              ),
            ],
          ),
          const SizedBox(height: 20),
          if (_loading)
            const Center(child: Padding(
              padding: EdgeInsets.all(48),
              child: LvsfSpinner(),
            ))
          else if (_posts.isEmpty)
            const Padding(
              padding: EdgeInsets.all(48),
              child: Text(
                'No posts yet. Be the first to post!',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.textMuted),
              ),
            )
          else
            ..._posts.map((raw) {
              final post = raw as Map<String, dynamic>;
              final id = post['_id'] as String;
              final userId = post['userId'];
              final uMap = userId is Map ? userId : <String, dynamic>{};
              final authorId = uMap['_id'] as String?;
              final authorName = uMap['name'] as String? ?? 'U';
              final photo = post['photo'] as String? ?? '';
              final caption = post['caption'] as String? ?? '';
              final likes = (post['likes'] as List?) ?? [];
              final comments = (post['comments'] as List?) ?? [];
              final created = post['createdAt'] as String?;
              final client = uMap['assignedClient'] is Map
                  ? (uMap['assignedClient'] as Map)['buildingName'] as String?
                  : null;

              final liked =
                  myId != null && likes.map((e) => e.toString()).contains(myId);

              _commentCtrls.putIfAbsent(id, TextEditingController.new);

              _postKeys.putIfAbsent(id, GlobalKey.new);

              return Padding(
                key: _postKeys[id],
                padding: const EdgeInsets.only(bottom: 16),
                child: _FeedPostCard(
                  authorId: authorId,
                  authorName: authorName,
                  profilePhoto: uMap['profilePhoto'] as String?,
                  subtitle:
                      '${client != null ? '$client · ' : ''}${_fmt(created)}',
                  imageUrl: photo,
                  caption: caption,
                  likeCount: likes.length,
                  commentCount: comments.length,
                  liked: liked,
                  canDelete: authorId == myId || auth.isAdmin,
                  showComments: _showComments[id] == true,
                  onToggleComments: () => setState(
                    () => _showComments[id] = !(_showComments[id] == true),
                  ),
                  onLike: () => _like(id),
                  onDelete: () => _delete(id),
                  comments: comments,
                  commentController: _commentCtrls[id]!,
                  onSendComment: () => _comment(id),
                ),
              );
            }),
        ],
      ),
    );
  }

  String _fmt(String? iso) {
    if (iso == null) return '';
    final d = DateTime.tryParse(iso);
    if (d == null) return '';
    return '${d.day.toString().padLeft(2, '0')} ${_m(d.month)} ${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
  }

  String _m(int m) {
    const n = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return n[m - 1];
  }
}

/// Live camera preview + capture only (matches web `FeedPage`; no gallery).
class _FeedCreatePostDialog extends StatefulWidget {
  const _FeedCreatePostDialog();

  @override
  State<_FeedCreatePostDialog> createState() => _FeedCreatePostDialogState();
}

class _FeedCreatePostDialogState extends State<_FeedCreatePostDialog> {
  CameraController? _controller;
  bool _busy = true;
  String? _error;
  Uint8List? _captured;
  final _caption = TextEditingController();

  @override
  void initState() {
    super.initState();
    _openCamera();
  }

  Future<void> _openCamera() async {
    setState(() {
      _busy = true;
      _error = null;
      _captured = null;
    });
    await _controller?.dispose();
    _controller = null;

    try {
      if (!kIsWeb) {
        final status = await Permission.camera.request();
        if (!status.isGranted) {
          if (!mounted) return;
          setState(() {
            _busy = false;
            _error = 'Camera permission denied';
          });
          return;
        }
      }

      final cameras = await availableCameras();
      if (cameras.isEmpty) {
        if (kIsWeb) {
          await _cameraOnlyPickerFallback();
          return;
        }
        if (!mounted) return;
        setState(() {
          _busy = false;
          _error = 'No camera found';
        });
        return;
      }

      CameraDescription cam = cameras.first;
      for (final c in cameras) {
        if (c.lensDirection == CameraLensDirection.back) {
          cam = c;
          break;
        }
      }

      final controller = CameraController(
        cam,
        ResolutionPreset.medium,
        enableAudio: false,
        imageFormatGroup: ImageFormatGroup.jpeg,
      );
      await controller.initialize();
      if (!mounted) {
        await controller.dispose();
        return;
      }
      setState(() {
        _controller = controller;
        _busy = false;
      });
    } catch (_) {
      if (kIsWeb) {
        await _cameraOnlyPickerFallback();
        return;
      }
      if (!mounted) return;
      setState(() {
        _busy = false;
        _error = 'Camera unavailable';
      });
    }
  }

  /// Web only: `image_picker` camera source (no gallery). Used if `camera` init fails.
  Future<void> _cameraOnlyPickerFallback() async {
    try {
      final x = await img_picker.ImagePicker().pickImage(
        source: img_picker.ImageSource.camera,
        imageQuality: 80,
      );
      if (!mounted) return;
      if (x == null) {
        Navigator.of(context).pop();
        return;
      }
      final bytes = await x.readAsBytes();
      setState(() {
        _captured = bytes;
        _busy = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _error = 'Camera unavailable';
      });
    }
  }

  Future<void> _capture() async {
    final c = _controller;
    if (c == null || !c.value.isInitialized) return;
    setState(() => _busy = true);
    try {
      final shot = await c.takePicture();
      final bytes = await shot.readAsBytes();
      await c.dispose();
      if (!mounted) return;
      setState(() {
        _controller = null;
        _captured = bytes;
        _busy = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _busy = false);
      showAppToast('Capture failed', error: true);
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    _caption.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppColors.bgCard,
      insetPadding: const EdgeInsets.all(16),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 8, 8),
                child: Row(
                  children: [
                    const Text(
                      '📸 Create Post',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close),
                    ),
                  ],
                ),
              ),
              if (_error != null) ...[
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Text(
                    _error!,
                    style: const TextStyle(color: AppColors.danger),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                  child: OutlinedButton(
                    onPressed: _busy ? null : _openCamera,
                    child: const Text('Retry'),
                  ),
                ),
              ],
              if (_busy && _captured == null && _controller == null && _error == null)
                const Padding(
                  padding: EdgeInsets.all(48),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (_captured != null) ...[
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(AppColors.radiusSm),
                    child: Image.memory(
                      _captured!,
                      height: 280,
                      width: double.infinity,
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: TextField(
                    controller: _caption,
                    decoration: const InputDecoration(
                      labelText: 'Caption',
                      hintText: 'Write something...',
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  child: Row(
                    children: [
                      OutlinedButton(
                        onPressed: _busy ? null : _openCamera,
                        child: const Text('Retake'),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: FilledButton(
                          onPressed: _busy
                              ? null
                              : () {
                                  Navigator.of(context).pop((
                                    bytes: _captured!,
                                    caption: _caption.text.trim(),
                                  ));
                                },
                          child: const Text('Post'),
                        ),
                      ),
                    ],
                  ),
                ),
              ] else if (_controller != null &&
                  _controller!.value.isInitialized) ...[
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(AppColors.radiusSm),
                    child: AspectRatio(
                      aspectRatio: _controller!.value.aspectRatio,
                      child: CameraPreview(_controller!),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: FilledButton.icon(
                    onPressed: _busy ? null : _capture,
                    icon: const Icon(Icons.camera_alt),
                    label: const Text('Capture Photo'),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _FeedPostCard extends StatelessWidget {
  const _FeedPostCard({
    this.authorId,
    required this.authorName,
    this.profilePhoto,
    required this.subtitle,
    required this.imageUrl,
    required this.caption,
    required this.likeCount,
    required this.commentCount,
    required this.liked,
    required this.canDelete,
    required this.showComments,
    required this.onToggleComments,
    required this.onLike,
    required this.onDelete,
    required this.comments,
    required this.commentController,
    required this.onSendComment,
  });

  final String? authorId;
  final String authorName;
  final String? profilePhoto;
  final String subtitle;
  final String imageUrl;
  final String caption;
  final int likeCount;
  final int commentCount;
  final bool liked;
  final bool canDelete;
  final bool showComments;
  final VoidCallback onToggleComments;
  final VoidCallback onLike;
  final VoidCallback onDelete;
  final List<dynamic> comments;
  final TextEditingController commentController;
  final VoidCallback onSendComment;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.bgCard,
        borderRadius: BorderRadius.circular(AppColors.radius),
        border: Border.all(color: AppColors.borderLight),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                _Avatar(name: authorName, photo: profilePhoto),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      InkWell(
                        onTap: authorId != null && authorId!.isNotEmpty
                            ? () => context.push('/user/$authorId')
                            : null,
                        child: Text(
                          authorName,
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 14,
                            color: authorId != null
                                ? AppColors.primaryLight
                                : null,
                            decoration: authorId != null
                                ? TextDecoration.underline
                                : TextDecoration.none,
                          ),
                        ),
                      ),
                      Text(
                        subtitle,
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                if (canDelete)
                  IconButton(
                    onPressed: onDelete,
                    icon: const Icon(Icons.delete_outline, size: 20),
                    color: AppColors.textMuted,
                  ),
              ],
            ),
          ),
          if (imageUrl.isNotEmpty) _postImage(imageUrl),
          if (caption.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Text(caption, style: const TextStyle(fontSize: 13)),
            ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: const BoxDecoration(
              border: Border(top: BorderSide(color: AppColors.borderLight)),
            ),
            child: Row(
              children: [
                TextButton.icon(
                  onPressed: onLike,
                  icon: Text(liked ? '❤️' : '🤍', style: const TextStyle(fontSize: 16)),
                  label: Text('$likeCount'),
                ),
                TextButton.icon(
                  onPressed: onToggleComments,
                  icon: const Text('💬', style: TextStyle(fontSize: 16)),
                  label: Text('$commentCount'),
                ),
              ],
            ),
          ),
          if (showComments) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              child: Column(
                children: [
                  ...comments.map((c) {
                    final cm = c as Map<String, dynamic>;
                    final uid = cm['userId'];
                    final un = uid is Map ? uid['name'] as String? ?? 'U' : 'U';
                    final up = uid is Map ? uid['profilePhoto'] as String? : null;
                    final text = cm['text'] as String? ?? '';
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _Avatar(name: un, photo: up, size: 28),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 8,
                              ),
                              decoration: BoxDecoration(
                                color: AppColors.bgInput,
                                borderRadius: BorderRadius.circular(
                                  AppColors.radiusSm,
                                ),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    un,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 11,
                                    ),
                                  ),
                                  Text(text, style: const TextStyle(fontSize: 12)),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: commentController,
                          style: const TextStyle(fontSize: 12),
                          decoration: const InputDecoration(
                            hintText: 'Write a comment...',
                            isDense: true,
                          ),
                          onSubmitted: (_) => onSendComment(),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: onSendComment,
                        child: const Text('Send'),
                      ),
                    ],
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

Widget _postImage(String url) {
  Widget img;
  if (url.startsWith('data:image')) {
    try {
      final i = url.indexOf(',');
      final bytes = base64Decode(url.substring(i + 1));
      img = Image.memory(bytes, fit: BoxFit.contain);
    } catch (_) {
      return const SizedBox(height: 200);
    }
  } else {
    img = Image.network(url, fit: BoxFit.contain);
  }
  return Container(
    width: double.infinity,
    constraints: const BoxConstraints(maxHeight: 520),
    color: const Color(0xFF0A0A14),
    alignment: Alignment.center,
    child: img,
  );
}

class _Avatar extends StatelessWidget {
  const _Avatar({required this.name, this.photo, this.size = 36});

  final String name;
  final String? photo;
  final double size;

  @override
  Widget build(BuildContext context) {
    if (photo != null && photo!.startsWith('http')) {
      return ClipOval(
        child: Image.network(
          photo!,
          width: size,
          height: size,
          fit: BoxFit.cover,
        ),
      );
    }
    if (photo != null && photo!.startsWith('data:image')) {
      try {
        final i = photo!.indexOf(',');
        final bytes = base64Decode(photo!.substring(i + 1));
        return ClipOval(
          child: Image.memory(
            bytes,
            width: size,
            height: size,
            fit: BoxFit.cover,
          ),
        );
      } catch (_) {}
    }
    return Container(
      width: size,
      height: size,
      decoration: const BoxDecoration(
        shape: BoxShape.circle,
        color: AppColors.primary,
      ),
      alignment: Alignment.center,
      child: Text(
        name.isNotEmpty ? name[0].toUpperCase() : '?',
        style: TextStyle(
          fontWeight: FontWeight.w700,
          fontSize: size * 0.35,
          color: Colors.white,
        ),
      ),
    );
  }
}
