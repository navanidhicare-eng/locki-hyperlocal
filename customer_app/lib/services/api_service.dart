import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../core/constants.dart';
import '../models/category_model.dart';
import '../models/service_model.dart';
import '../models/order_model.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  static const String _keyToken = 'locki_customer_token';
  static const String _keyUser = 'locki_customer_user';
  static const String _keyLocTitle = 'locki_location_title';
  static const String _keyLocSub = 'locki_location_sub';

  String? _authToken;
  Map<String, dynamic>? currentUser;

  static String selectedLocationTitle = 'Chodavaram, Anakapalli';
  static String selectedLocationSubtitle = 'Station Road / Near RTC Complex';

  bool get isLoggedIn => _authToken != null && _authToken!.isNotEmpty;

  // Load saved session on app startup
  Future<void> initAuth() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString(_keyToken);
      final userStr = prefs.getString(_keyUser);
      if (token != null && token.isNotEmpty) {
        _authToken = token;
        if (userStr != null && userStr.isNotEmpty) {
          try {
            currentUser = jsonDecode(userStr);
          } catch (_) {}
        }
      }
      await loadSelectedLocation();
      print('[Locki Auth] Init completed. LoggedIn: $isLoggedIn, Token: $_authToken');
    } catch (e) {
      print('[Locki Auth] SharedPreferences error: $e');
    }
  }

  Future<void> loadSelectedLocation() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final title = prefs.getString(_keyLocTitle);
      final sub = prefs.getString(_keyLocSub);
      if (title != null && title.isNotEmpty) {
        selectedLocationTitle = title;
        selectedLocationSubtitle = sub ?? '';
      } else if (currentUser != null && currentUser?['address'] != null && currentUser!['address'].toString().trim().isNotEmpty) {
        final addr = currentUser!['address'].toString().trim();
        selectedLocationTitle = addr.contains(',') ? addr.split(',').first.trim() : addr;
        selectedLocationSubtitle = addr;
      } else {
        selectedLocationTitle = 'Chodavaram, Anakapalli';
        selectedLocationSubtitle = 'Station Road / Near RTC Complex';
      }
    } catch (_) {}
  }

  Future<void> saveSelectedLocation(String title, String subtitle) async {
    selectedLocationTitle = title;
    selectedLocationSubtitle = subtitle;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_keyLocTitle, title);
      await prefs.setString(_keyLocSub, subtitle);
    } catch (_) {}
  }

  Future<void> _persistAuth() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (_authToken != null) {
        await prefs.setString(_keyToken, _authToken!);
      }
      if (currentUser != null) {
        await prefs.setString(_keyUser, jsonEncode(currentUser));
      }
      print('[Locki Auth] Persisted session. Token: $_authToken, User: ${currentUser?['name']}');
    } catch (e) {
      print('[Locki Auth] Failed to persist: $e');
    }
  }

  Future<void> _clearPersistedAuth() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_keyToken);
      await prefs.remove(_keyUser);
      print('[Locki Auth] Cleared session from SharedPreferences');
    } catch (e) {
      print('[Locki Auth] Failed to clear: $e');
    }
  }

  // Custom customer login
  Future<Map<String, dynamic>> login({
    required String identifier,
    required String password,
  }) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'identifier': identifier.trim(),
          'password': password.trim(),
          'role': 'customer',
        }),
      );
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        _authToken = data['token'];
        currentUser = data['user'];
        await _persistAuth();
        return {'success': true, 'message': data['message'], 'user': currentUser};
      }
      return {'success': false, 'message': data['message'] ?? 'Login failed. Please verify credentials.'};
    } catch (e) {
      return {'success': false, 'message': 'Connection error: Could not reach server.'};
    }
  }

  // Customer registration
  Future<Map<String, dynamic>> register({
    required String name,
    required String phone,
    required String email,
    required String password,
    String address = 'Hyderabad',
  }) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/auth/register'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'name': name.trim(),
          'phone': phone.trim(),
          'email': email.trim().isEmpty ? '${phone.trim()}@customer.loki' : email.trim(),
          'password': password.trim(),
          'role': 'customer',
          'address': address.trim().isEmpty ? 'Hyderabad' : address.trim(),
        }),
      );
      final data = jsonDecode(res.body);
      if (res.statusCode == 201 && data['success'] == true) {
        _authToken = data['token'];
        currentUser = data['user'];
        await _persistAuth();
        return {'success': true, 'message': data['message'], 'user': currentUser};
      }
      return {'success': false, 'message': data['message'] ?? 'Registration failed.'};
    } catch (e) {
      return {'success': false, 'message': 'Connection error: Could not reach server.'};
    }
  }

  void logout() {
    _authToken = null;
    currentUser = null;
    _clearPersistedAuth();
  }

  // Authenticate demo customer if not logged in
  Future<bool> ensureCustomerAuth() async {
    if (_authToken != null && _authToken!.isNotEmpty) return true;
    final res = await login(identifier: 'customer@loki.com', password: '123456');
    return res['success'] == true;
  }

  // Fetch active promotions & ads from Super Admin backend
  Future<Map<String, dynamic>> fetchPromotions() async {
    try {
      final res = await http.get(Uri.parse('${AppConstants.baseUrl}/promotions?active=true'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['grouped'] != null) {
          return Map<String, dynamic>.from(data['grouped']);
        }
      }
    } catch (e) {
      print('Fetch promotions error: $e');
    }
    return {};
  }

  // Fetch all service categories
  Future<List<ServiceCategory>> fetchCategories() async {
    try {
      final res = await http.get(Uri.parse('${AppConstants.baseUrl}/categories'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final list = data['categories'] as List;
        return list.map((c) => ServiceCategory.fromJson(c)).toList();
      }
    } catch (e) {
      print('Fetch categories error: $e');
    }
    return [];
  }

  // Fetch services for category
  Future<List<ServiceItem>> fetchServices({String? categoryId}) async {
    try {
      String url = '${AppConstants.baseUrl}/services';
      if (categoryId != null) {
        url += '?categoryId=$categoryId';
      }
      final res = await http.get(Uri.parse(url));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final list = data['services'] as List;
        return list.map((s) => ServiceItem.fromJson(s)).toList();
      }
    } catch (e) {
      print('Fetch services error: $e');
    }
    return [];
  }

  // Unified Smart Search (Services, Categories, Subcategories, Rentals, Stores)
  Future<Map<String, dynamic>?> smartSearch(String query) async {
    try {
      final uri = Uri.parse('${AppConstants.baseUrl}/search?q=${Uri.encodeComponent(query)}');
      final res = await http.get(uri).timeout(const Duration(seconds: 8));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true) {
          return Map<String, dynamic>.from(data);
        }
      }
    } catch (e) {
      print('Smart search error: $e');
    }
    return null;
  }

  // Place a new booking
  Future<OrderModel?> placeOrder({
    required String serviceId,
    required String customerAddress,
    required String paymentMethod,
    String notes = '',
  }) async {
    await ensureCustomerAuth();
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/orders'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $_authToken',
        },
        body: jsonEncode({
          'serviceId': serviceId,
          'customerAddress': customerAddress,
          'paymentMethod': paymentMethod,
          'notes': notes,
        }),
      );
      if (res.statusCode == 201) {
        final data = jsonDecode(res.body);
        return OrderModel.fromJson(data['order']);
      }
    } catch (e) {
      print('Place order error: $e');
    }
    return null;
  }

  // Fetch verified providers in a category (with phone & location)
  Future<List<Map<String, dynamic>>> fetchProvidersByCategory(String categoryId, {String? mandal}) async {
    try {
      String url = '${AppConstants.baseUrl}/providers/by-category/$categoryId';
      if (mandal != null && mandal.isNotEmpty) {
        url += '?mandal=${Uri.encodeComponent(mandal)}';
      }
      final res = await http.get(Uri.parse(url));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final list = (data['providers'] as List?) ?? [];
        return list.map((p) => p as Map<String, dynamic>).toList();
      }
    } catch (e) {
      print('Fetch providers by category error: $e');
    }
    return [];
  }

  // Fetch products for shops / storefront
  Future<List<Map<String, dynamic>>> fetchShopProducts({
    String? businessId,
    String? providerId,
    String? search,
    String? category,
  }) async {
    try {
      final params = <String>[];
      if (businessId != null && businessId.isNotEmpty) {
        params.add('businessId=${Uri.encodeComponent(businessId)}');
      }
      if (providerId != null && providerId.isNotEmpty) {
        params.add('providerId=${Uri.encodeComponent(providerId)}');
      }
      if (search != null && search.isNotEmpty) {
        params.add('search=${Uri.encodeComponent(search)}');
      }
      if (category != null && category.isNotEmpty && category != 'all') {
        params.add('category=${Uri.encodeComponent(category)}');
      }
      final query = params.isNotEmpty ? '?${params.join('&')}' : '';
      final res = await http.get(Uri.parse('${AppConstants.baseUrl}/products$query'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['products'] is List) {
          return List<Map<String, dynamic>>.from(data['products']);
        }
      }
    } catch (e) {
      print('Fetch shop products error: $e');
    }
    return [];
  }

  // Quick Service Request (Category -> Sub -> Child -> Problem Description -> Dispatch)
  Future<Map<String, dynamic>?> submitQuickRequest({
    required String categoryId,
    String? subCategoryId,
    String? childTaskId,
    String? childTaskName,
    required String problemDescription,
    required String customerAddress,
    required String customerMandal,
    String? customerPhone,
    String? customerName,
    String? providerId,
    String? paymentMethod,
    double? amount,
  }) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/orders/quick-request'),
        headers: {
          'Content-Type': 'application/json',
          if (_authToken != null) 'Authorization': 'Bearer $_authToken',
        },
        body: jsonEncode({
          'categoryId': categoryId,
          'subCategoryId': subCategoryId,
          'childTaskId': childTaskId,
          'childTaskName': childTaskName,
          'problemDescription': problemDescription,
          'customerAddress': customerAddress,
          'customerMandal': customerMandal,
          'customerPhone': customerPhone ?? currentUser?['phone'] ?? '9010737882',
          'customerName': customerName ?? currentUser?['name'] ?? 'Customer',
          'providerId': providerId,
          'paymentMethod': paymentMethod ?? 'Cash on Service / UPI',
          'amount': amount ?? 299,
        }),
      );
      if (res.statusCode == 201 || res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return data;
      }
    } catch (e) {
      print('Submit quick request error: $e');
    }
    return null;
  }

  // Fetch customer orders
  Future<List<OrderModel>> fetchMyOrders() async {
    try {
      final phone = currentUser?['phone'] ?? '9010737882';
      final res = await http.get(
        Uri.parse('${AppConstants.baseUrl}/orders/my?phone=${Uri.encodeComponent(phone)}'),
        headers: {
          if (_authToken != null) 'Authorization': 'Bearer $_authToken',
        },
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final list = (data['orders'] as List?) ?? [];
        return list.map((o) => OrderModel.fromJson(o)).toList();
      }
    } catch (e) {
      print('Fetch my orders error: $e');
    }
    return [];
  }

  // Fetch rental marketplace items with optional filtering
  Future<List<Map<String, dynamic>>> fetchRentals({
    String? category,
    String? subCategory,
    String? childCategory,
    String? listingType,
    String? search,
    String? status,
  }) async {
    try {
      String url = '${AppConstants.baseUrl}/rentals';
      final params = <String>[];
      if (status != null && status.isNotEmpty && status != 'all') {
        params.add('status=${Uri.encodeComponent(status)}');
      }
      if (category != null && category.isNotEmpty && category != 'all') {
        params.add('category=${Uri.encodeComponent(category)}');
      }
      if (subCategory != null && subCategory.isNotEmpty && subCategory != 'all') {
        params.add('subCategory=${Uri.encodeComponent(subCategory)}');
      }
      if (childCategory != null && childCategory.isNotEmpty && childCategory != 'all') {
        params.add('childCategory=${Uri.encodeComponent(childCategory)}');
      }
      if (listingType != null && listingType.isNotEmpty && listingType != 'all') {
        params.add('listingType=${Uri.encodeComponent(listingType)}');
      }
      if (search != null && search.trim().isNotEmpty) {
        params.add('search=${Uri.encodeComponent(search.trim())}');
      }
      if (params.isNotEmpty) {
        url += '?${params.join('&')}';
      }

      final res = await http.get(Uri.parse(url));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['data'] is List) {
          return List<Map<String, dynamic>>.from(data['data']);
        }
      }
    } catch (e) {
      print('Fetch rentals error: $e');
    }
    return [];
  }

  // Fetch Resale / Buy & Sell Items (Used Goods, Vehicles, Mobiles, Furniture, Cattle)
  Future<List<Map<String, dynamic>>> fetchResaleItems({
    String? subCategory,
    String? mandal,
    String? search,
    String? status,
    double? minPrice,
    double? maxPrice,
  }) async {
    try {
      String url = '${AppConstants.baseUrl}/resale';
      final params = <String>[];
      if (status != null && status.isNotEmpty && status != 'all') {
        params.add('status=${Uri.encodeComponent(status)}');
      }
      if (subCategory != null && subCategory.isNotEmpty && subCategory != 'all') {
        params.add('subCategory=${Uri.encodeComponent(subCategory)}');
      }
      if (mandal != null && mandal.isNotEmpty && mandal != 'all') {
        params.add('mandal=${Uri.encodeComponent(mandal)}');
      }
      if (search != null && search.trim().isNotEmpty) {
        params.add('search=${Uri.encodeComponent(search.trim())}');
      }
      if (minPrice != null) params.add('minPrice=$minPrice');
      if (maxPrice != null) params.add('maxPrice=$maxPrice');

      if (params.isNotEmpty) {
        url += '?${params.join('&')}';
      }

      final res = await http.get(Uri.parse(url));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['items'] is List) {
          return List<Map<String, dynamic>>.from(data['items']);
        }
      }
    } catch (e) {
      print('Fetch resale error: $e');
    }
    return [];
  }

  // Post a Used Item for Sale
  Future<Map<String, dynamic>?> postResaleItem({
    required String title,
    required String subCategory,
    required double price,
    bool isNegotiable = true,
    String condition = 'Good Condition',
    String description = '',
    List<String> images = const [],
    required String sellerPhone,
    String? sellerWhatsapp,
    String? sellerName,
    String? location,
    String? district,
    String? mandal,
    String? village,
  }) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/resale'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'title': title,
          'subCategory': subCategory,
          'price': price,
          'isNegotiable': isNegotiable,
          'condition': condition,
          'description': description,
          'images': images,
          'sellerPhone': sellerPhone,
          'sellerWhatsapp': sellerWhatsapp ?? sellerPhone,
          'sellerName': sellerName ?? (currentUser?['name'] ?? 'Verified Citizen'),
          'location': location ?? '$selectedLocationTitle, $selectedLocationSubtitle',
          'district': district ?? 'Anakapalli',
          'mandal': mandal ?? 'Chodavaram',
          'village': village ?? 'Chodavaram Town',
        }),
      );
      if (res.statusCode == 201 || res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['item'] != null) {
          return Map<String, dynamic>.from(data['item']);
        }
      }
    } catch (e) {
      print('Post resale item error: $e');
    }
    return null;
  }

  // Mark Resale Item as SOLD
  Future<bool> markResaleItemSold(String id) async {
    try {
      final res = await http.patch(
        Uri.parse('${AppConstants.baseUrl}/resale/$id/status'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'status': 'sold'}),
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return data['success'] == true;
      }
    } catch (e) {
      print('Mark resale sold error: $e');
    }
    return false;
  }

  // Fetch Locations (Districts -> Mandals -> Villages) configured in Admin Location Management
  Future<List<dynamic>> fetchLocations() async {
    try {
      final res = await http.get(Uri.parse('${AppConstants.baseUrl}/locations'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['locations'] is List) {
          return data['locations'];
        }
      }
    } catch (e) {
      print('Fetch locations error: $e');
    }
    return [];
  }

  // Create a new rental listing post (Direct Owner or Customer)
  Future<bool> createRentalPost(Map<String, dynamic> postData) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/rentals'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(postData),
      );
      if (res.statusCode == 200 || res.statusCode == 201) {
        final data = jsonDecode(res.body);
        return data['success'] == true;
      }
    } catch (e) {
      print('Create rental post error: $e');
    }
    return false;
  }

  // Update an existing rental listing post
  Future<bool> updateRentalPost(String id, Map<String, dynamic> updateData) async {
    try {
      final res = await http.put(
        Uri.parse('${AppConstants.baseUrl}/rentals/$id'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(updateData),
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return data['success'] == true;
      }
    } catch (e) {
      print('Update rental post error: $e');
    }
    return false;
  }

  // Delete a rental listing post
  Future<bool> deleteRentalPost(String id) async {
    try {
      final res = await http.delete(
        Uri.parse('${AppConstants.baseUrl}/rentals/$id'),
        headers: {'Content-Type': 'application/json'},
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return data['success'] == true;
      }
    } catch (e) {
      print('Delete rental post error: $e');
    }
    return false;
  }

  // --- COLLEGES & SCHOOLS (EDUCATION DIRECTORY) METHODS ---

  // 1. Fetch institutes with filters
  Future<List<Map<String, dynamic>>> fetchInstitutes({
    String? subCategory,
    String? type,
    String? mandal,
    String? search,
  }) async {
    try {
      String url = '${AppConstants.baseUrl}/institutes';
      final params = <String>[];
      if (subCategory != null && subCategory.isNotEmpty && subCategory != 'All') {
        params.add('subCategory=${Uri.encodeComponent(subCategory)}');
      }
      if (type != null && type.isNotEmpty && type != 'all') {
        params.add('type=${Uri.encodeComponent(type)}');
      }
      if (mandal != null && mandal.isNotEmpty && mandal != 'All') {
        params.add('mandal=${Uri.encodeComponent(mandal)}');
      }
      if (search != null && search.trim().isNotEmpty) {
        params.add('search=${Uri.encodeComponent(search.trim())}');
      }
      if (params.isNotEmpty) {
        url += '?${params.join('&')}';
      }

      final res = await http.get(Uri.parse(url));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['data'] != null) {
          return List<Map<String, dynamic>>.from(data['data']);
        }
      }
    } catch (e) {
      print('Fetch institutes error: $e');
    }
    return [];
  }

  // 2. Fetch single institute details
  Future<Map<String, dynamic>?> fetchInstituteById(String id) async {
    try {
      final res = await http.get(Uri.parse('${AppConstants.baseUrl}/institutes/$id'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['data'] != null) {
          return Map<String, dynamic>.from(data['data']);
        }
      }
    } catch (e) {
      print('Fetch institute by id error: $e');
    }
    return null;
  }

  // 3. Submit student admission enquiry
  Future<Map<String, dynamic>?> submitAdmissionInquiry({
    required String instituteId,
    required String studentName,
    required String phone,
    String? parentName,
    String? desiredCourse,
    String? currentClass,
    String? village,
    String? message,
  }) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/institutes/$instituteId/inquiries'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'studentName': studentName,
          'phone': phone,
          'parentName': parentName ?? '',
          'desiredCourse': desiredCourse ?? '',
          'currentClass': currentClass ?? '',
          'village': village ?? '$selectedLocationTitle, $selectedLocationSubtitle',
          'message': message ?? '',
        }),
      );
      if (res.statusCode == 201 || res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return data;
      }
    } catch (e) {
      print('Submit admission inquiry error: $e');
    }
    return null;
  }

  // --- LOCAL JOBS & VACANCIES METHODS ---

  // 1. Fetch jobs with filters
  Future<List<Map<String, dynamic>>> fetchJobs({
    String? subCategory,
    String? jobType,
    String? mandal,
    String? search,
    String? status,
    String? userId,
  }) async {
    try {
      String url = '${AppConstants.baseUrl}/jobs';
      final params = <String>[];
      if (subCategory != null && subCategory.isNotEmpty && subCategory != 'All') {
        params.add('subCategory=${Uri.encodeComponent(subCategory)}');
      }
      if (jobType != null && jobType.isNotEmpty && jobType != 'all') {
        params.add('jobType=${Uri.encodeComponent(jobType)}');
      }
      if (mandal != null && mandal.isNotEmpty && mandal != 'All') {
        params.add('mandal=${Uri.encodeComponent(mandal)}');
      }
      if (search != null && search.trim().isNotEmpty) {
        params.add('search=${Uri.encodeComponent(search.trim())}');
      }
      if (status != null && status.isNotEmpty) {
        params.add('status=${Uri.encodeComponent(status)}');
      }
      if (userId != null && userId.isNotEmpty) {
        params.add('userId=${Uri.encodeComponent(userId)}');
      }
      if (params.isNotEmpty) {
        url += '?${params.join('&')}';
      }

      final res = await http.get(Uri.parse(url));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['data'] != null) {
          return List<Map<String, dynamic>>.from(data['data']);
        }
      }
    } catch (e) {
      print('Fetch jobs error: $e');
    }
    return [];
  }

  // 2. Fetch single job by ID
  Future<Map<String, dynamic>?> fetchJobById(String id) async {
    try {
      final res = await http.get(Uri.parse('${AppConstants.baseUrl}/jobs/$id'));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true && data['data'] != null) {
          return Map<String, dynamic>.from(data['data']);
        }
      }
    } catch (e) {
      print('Fetch job by id error: $e');
    }
    return null;
  }

  // 3. Post a new job vacancy
  Future<Map<String, dynamic>?> postJob(Map<String, dynamic> jobData) async {
    try {
      final res = await http.post(
        Uri.parse('${AppConstants.baseUrl}/jobs'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(jobData),
      );
      if (res.statusCode == 201 || res.statusCode == 200) {
        final data = jsonDecode(res.body);
        return data;
      }
    } catch (e) {
      print('Post job error: $e');
    }
    return null;
  }

  // 4. Update job (e.g. mark filled or update details)
  Future<bool> updateJob(String id, Map<String, dynamic> updateData) async {
    try {
      final res = await http.put(
        Uri.parse('${AppConstants.baseUrl}/jobs/$id'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(updateData),
      );
      return res.statusCode == 200;
    } catch (e) {
      print('Update job error: $e');
      return false;
    }
  }

  // 5. Delete job post
  Future<bool> deleteJob(String id) async {
    try {
      final res = await http.delete(Uri.parse('${AppConstants.baseUrl}/jobs/$id'));
      return res.statusCode == 200;
    } catch (e) {
      print('Delete job error: $e');
      return false;
    }
  }
}
