import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../core/constants.dart';

class CustomerNotificationItem {
  final String id;
  final String type;
  final String title;
  final String message;
  final String imageUrl;
  final String targetScreen;
  final String targetId;
  final DateTime createdAt;

  CustomerNotificationItem({
    required this.id,
    required this.type,
    required this.title,
    required this.message,
    required this.imageUrl,
    required this.targetScreen,
    required this.targetId,
    required this.createdAt,
  });

  factory CustomerNotificationItem.fromJson(Map<String, dynamic> json) {
    return CustomerNotificationItem(
      id: json['id'] ?? '',
      type: json['type'] ?? 'info',
      title: json['title'] ?? '',
      message: json['message'] ?? json['body'] ?? '',
      imageUrl: json['imageUrl'] ?? '',
      targetScreen: json['targetScreen'] ?? 'explore',
      targetId: json['targetId'] ?? '',
      createdAt: DateTime.tryParse(json['createdAt'] ?? '') ?? DateTime.now(),
    );
  }
}

class CustomerNotificationService {
  static final CustomerNotificationService _instance = CustomerNotificationService._internal();
  factory CustomerNotificationService() => _instance;
  CustomerNotificationService._internal();

  static const _platform = MethodChannel('com.locki.app/installer');
  static const String _keyLastSeen = 'locki_notif_last_seen';

  final ValueNotifier<int> unreadCountNotifier = ValueNotifier<int>(0);
  List<CustomerNotificationItem> cachedNotifications = [];
  Timer? _pollingTimer;
  bool _isChecking = false;

  void start() {
    checkNewNotifications();
    _pollingTimer?.cancel();
    _pollingTimer = Timer.periodic(const Duration(seconds: 25), (_) {
      checkNewNotifications();
    });
  }

  void stop() {
    _pollingTimer?.cancel();
  }

  Future<void> checkNewNotifications() async {
    if (_isChecking) return;
    _isChecking = true;
    try {
      final prefs = await SharedPreferences.getInstance();
      final lastSeenIso = prefs.getString(_keyLastSeen) ?? '';

      final uri = Uri.parse('${AppConstants.baseUrl}/notifications/customer');
      final res = await http.get(uri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['notifications'] != null) {
          final list = (data['notifications'] as List)
              .map((n) => CustomerNotificationItem.fromJson(Map<String, dynamic>.from(n)))
              .toList();
          cachedNotifications = list;

          int unread = 0;
          DateTime? lastSeen = lastSeenIso.isNotEmpty ? DateTime.tryParse(lastSeenIso) : null;

          for (final item in list) {
            if (lastSeen == null || item.createdAt.isAfter(lastSeen)) {
              unread++;
            }
          }

          // If there are unread items and this isn't the first cold launch without any lastSeen
          if (unread > 0 && lastSeen != null) {
            final latest = list.first;
            // Fire native Android status bar notification!
            await showNativeStatusBarNotification(
              title: latest.title,
              body: latest.message,
            );
          }

          unreadCountNotifier.value = unread;
        }
      }
    } catch (e) {
      debugPrint('[CustomerNotificationService] check error: $e');
    } finally {
      _isChecking = false;
    }
  }

  Future<void> markAllAsRead() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_keyLastSeen, DateTime.now().toIso8601String());
      unreadCountNotifier.value = 0;
    } catch (_) {}
  }

  static Future<void> showNativeStatusBarNotification({
    required String title,
    required String body,
  }) async {
    if (!kIsWeb && Platform.isAndroid) {
      try {
        await _platform.invokeMethod('showNativeNotification', {
          'title': title,
          'body': body,
        });
      } catch (e) {
        debugPrint('[CustomerNotificationService] native notif error: $e');
      }
    }
  }
}

