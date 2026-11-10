import 'dart:async';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/constants.dart';
import '../models/category_model.dart';
import '../models/service_model.dart';
import '../services/api_service.dart';
import 'category_detail_screen.dart';
import 'institute_detail_screen.dart';
import 'job_detail_screen.dart';
import 'quick_request_screen.dart';
import 'rental_marketplace_screen.dart';
import 'resale_detail_screen.dart';
import 'service_detail_screen.dart';
import 'shop_marketplace_screen.dart';

class SmartSearchScreen extends StatefulWidget {
  final String? initialQuery;

  const SmartSearchScreen({Key? key, this.initialQuery}) : super(key: key);

  @override
  State<SmartSearchScreen> createState() => _SmartSearchScreenState();
}

class _SmartSearchScreenState extends State<SmartSearchScreen> {
  final ApiService _api = ApiService();
  final TextEditingController _searchController = TextEditingController();
  final FocusNode _searchFocusNode = FocusNode();

  Timer? _debounceTimer;
  bool _isLoading = false;
  String _activeFilter = 'all'; // 'all' | 'services' | 'categories' | 'rentals' | 'products'

  List<String> _recentSearches = [];
  List<String> _trendingKeywords = [
    'Plumber',
    'Electrician',
    'AC Service',
    'Bike Mechanic',
    'House Rental',
    'Tent House',
    'Water Tank Cleaning',
    'Kirana Store'
  ];

  List<ServiceItem> _services = [];
  List<ServiceCategory> _categories = [];
  List<Map<String, dynamic>> _subCategories = [];
  List<Map<String, dynamic>> _rentals = [];
  List<Map<String, dynamic>> _products = [];
  List<Map<String, dynamic>> _resaleItems = [];
  List<Map<String, dynamic>> _institutes = [];
  List<Map<String, dynamic>> _jobs = [];
  List<String> _suggestions = [];

  static const String _keyRecent = 'locki_smart_search_recent';

  @override
  void initState() {
    super.initState();
    _loadRecentSearches();
    _loadInitialData();

    if (widget.initialQuery != null && widget.initialQuery!.isNotEmpty) {
      _searchController.text = widget.initialQuery!;
      _performSearch(widget.initialQuery!);
    } else {
      _loadRecommendations();
    }
  }

  @override
  void dispose() {
    _debounceTimer?.cancel();
    _searchController.dispose();
    _searchFocusNode.dispose();
    super.dispose();
  }

  Future<void> _loadRecentSearches() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final list = prefs.getStringList(_keyRecent) ?? [];
      if (mounted) {
        setState(() {
          _recentSearches = list;
        });
      }
    } catch (_) {}
  }

  Future<void> _saveRecentSearch(String query) async {
    final clean = query.trim();
    if (clean.isEmpty) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      _recentSearches.remove(clean);
      _recentSearches.insert(0, clean);
      if (_recentSearches.length > 8) {
        _recentSearches = _recentSearches.sublist(0, 8);
      }
      await prefs.setStringList(_keyRecent, _recentSearches);
      if (mounted) setState(() {});
    } catch (_) {}
  }

  Future<void> _clearRecentSearches() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_keyRecent);
      if (mounted) {
        setState(() {
          _recentSearches.clear();
        });
      }
    } catch (_) {}
  }

  Future<void> _loadInitialData() async {
    final cats = await _api.fetchCategories();
    if (mounted) {
      setState(() {
        _categories = cats;
      });
    }
  }

  Future<void> _loadRecommendations() async {
    setState(() => _isLoading = true);
    final data = await _api.smartSearch('');
    if (mounted && data != null) {
      setState(() {
        _isLoading = false;
        if (data['trendingKeywords'] is List) {
          _trendingKeywords = List<String>.from(data['trendingKeywords']);
        }
        if (data['services'] is List) {
          _services = (data['services'] as List)
              .map((s) => ServiceItem.fromJson(Map<String, dynamic>.from(s)))
              .toList();
        }
        if (data['categories'] is List) {
          _categories = (data['categories'] as List)
              .map((c) => ServiceCategory.fromJson(Map<String, dynamic>.from(c)))
              .toList();
        }
        if (data['rentals'] is List) {
          _rentals = List<Map<String, dynamic>>.from(data['rentals']);
        }
        if (data['products'] is List) {
          _products = List<Map<String, dynamic>>.from(data['products']);
        }
        if (data['resaleItems'] is List) {
          _resaleItems = List<Map<String, dynamic>>.from(data['resaleItems']);
        }
      });
    } else if (mounted) {
      setState(() => _isLoading = false);
    }
  }

  void _onSearchChanged(String query) {
    _debounceTimer?.cancel();
    _debounceTimer = Timer(const Duration(milliseconds: 250), () {
      _performSearch(query);
    });
  }

  Future<void> _performSearch(String query) async {
    final clean = query.trim();
    if (clean.isEmpty) {
      _loadRecommendations();
      return;
    }

    setState(() => _isLoading = true);

    final data = await _api.smartSearch(clean);
    if (!mounted) return;

    if (data != null && data['success'] == true) {
      setState(() {
        _isLoading = false;
        _suggestions = List<String>.from(data['suggestions'] ?? []);
        _services = (data['services'] as List? ?? [])
            .map((s) => ServiceItem.fromJson(Map<String, dynamic>.from(s)))
            .toList();
        _categories = (data['categories'] as List? ?? [])
            .map((c) => ServiceCategory.fromJson(Map<String, dynamic>.from(c)))
            .toList();
        _subCategories = List<Map<String, dynamic>>.from(data['subCategories'] ?? []);
        _rentals = List<Map<String, dynamic>>.from(data['rentals'] ?? []);
        _products = List<Map<String, dynamic>>.from(data['products'] ?? []);
        _resaleItems = List<Map<String, dynamic>>.from(data['resaleItems'] ?? []);
        _institutes = List<Map<String, dynamic>>.from(data['institutes'] ?? []);
        _jobs = List<Map<String, dynamic>>.from(data['jobs'] ?? []);
      });
    } else {
      setState(() {
        _isLoading = false;
        _services.clear();
        _subCategories.clear();
        _rentals.clear();
        _products.clear();
        _resaleItems.clear();
        _institutes.clear();
        _jobs.clear();
      });
    }
  }

  void _applySearchQuery(String text) {
    _searchController.text = text;
    _searchController.selection = TextSelection.fromPosition(TextPosition(offset: text.length));
    _saveRecentSearch(text);
    _performSearch(text);
  }

  ServiceCategory _resolveCategory(String categoryId) {
    try {
      return _categories.firstWhere((c) => c.id == categoryId);
    } catch (_) {
      return ServiceCategory(
        id: categoryId,
        name: 'Local Service',
        icon: 'wrench',
        color: AppConstants.primary,
        description: 'Verified professional service',
        servicesCount: 1,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isQueryEmpty = _searchController.text.trim().isEmpty;
    final totalResults = _services.length + _categories.length + _subCategories.length + _rentals.length + _products.length + _resaleItems.length;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(70),
        child: AppBar(
          backgroundColor: Colors.white,
          elevation: 0.5,
          automaticallyImplyLeading: false,
          flexibleSpace: SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              child: Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.arrow_back_ios_new, size: 20, color: AppConstants.secondary),
                    onPressed: () => Navigator.pop(context),
                  ),
                  Expanded(
                    child: Container(
                      height: 46,
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          const SizedBox(width: 12),
                          const Icon(Icons.search, color: AppConstants.textDim, size: 20),
                          const SizedBox(width: 10),
                          Expanded(
                            child: TextField(
                              controller: _searchController,
                              focusNode: _searchFocusNode,
                              autofocus: true,
                              textInputAction: TextInputAction.search,
                              onSubmitted: (val) {
                                _saveRecentSearch(val);
                                _performSearch(val);
                              },
                              onChanged: _onSearchChanged,
                              style: const TextStyle(fontSize: 14, color: AppConstants.secondary, fontWeight: FontWeight.w600),
                              decoration: const InputDecoration(
                                hintText: 'Search plumber, electrician, rentals, kirana...',
                                hintStyle: TextStyle(fontSize: 13, color: AppConstants.textDim, fontWeight: FontWeight.normal),
                                border: InputBorder.none,
                                isDense: true,
                                contentPadding: EdgeInsets.zero,
                              ),
                            ),
                          ),
                          if (_searchController.text.isNotEmpty)
                            IconButton(
                              icon: const Icon(Icons.close, size: 18, color: AppConstants.textMuted),
                              onPressed: () {
                                _searchController.clear();
                                _performSearch('');
                              },
                            )
                          else
                            IconButton(
                              icon: const Icon(Icons.mic, color: AppConstants.primary, size: 19),
                              onPressed: () {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('Speak e.g. "Plumber" or "Electrician" to search'),
                                    duration: Duration(seconds: 2),
                                  ),
                                );
                              },
                            ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                ],
              ),
            ),
          ),
        ),
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppConstants.primary),
            )
          : isQueryEmpty
              ? _buildEmptySearchState()
              : _buildSearchResultsState(totalResults),
    );
  }

  // When search query is empty (Recommendations & History)
  Widget _buildEmptySearchState() {
    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      children: [
        // 1. Recent Searches
        if (_recentSearches.isNotEmpty) ...[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Recent Searches',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppConstants.secondary),
              ),
              TextButton(
                onPressed: _clearRecentSearches,
                style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(50, 24)),
                child: const Text('Clear All', style: TextStyle(fontSize: 12, color: AppConstants.textMuted)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _recentSearches.map((term) {
              return InkWell(
                onTap: () => _applySearchQuery(term),
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.history, size: 14, color: AppConstants.textMuted),
                      const SizedBox(width: 6),
                      Text(term, style: const TextStyle(fontSize: 12, color: AppConstants.secondary, fontWeight: FontWeight.w500)),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 20),
        ],

        // 2. Trending Searches
        const Text(
          '🔥 Trending in Chodavaram & Anakapalli',
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppConstants.secondary),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _trendingKeywords.map((kw) {
            return InkWell(
              onTap: () => _applySearchQuery(kw),
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF4EF),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFFFD3C2)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.trending_up, size: 14, color: AppConstants.primary),
                    const SizedBox(width: 6),
                    Text(
                      kw,
                      style: const TextStyle(fontSize: 12, color: AppConstants.primary, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),

        const SizedBox(height: 24),

        // 3. Quick Service Request Help Box
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFFDE4915), Color(0xFFB8350B)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(14),
            boxShadow: [
              BoxShadow(color: AppConstants.primary.withOpacity(0.2), blurRadius: 10, offset: const Offset(0, 4))
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.bolt, color: Colors.white, size: 24),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: const [
                    Text('Need Urgent Doorstep Service?', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                    SizedBox(height: 2),
                    Text('Raise a 1-tap quick request for instant technician dispatch.', style: TextStyle(color: Colors.white70, fontSize: 11)),
                  ],
                ),
              ),
              ElevatedButton(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const QuickRequestScreen()),
                  );
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: AppConstants.primary,
                  elevation: 0,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11),
                ),
                child: const Text('Book Now'),
              ),
            ],
          ),
        ),

        const SizedBox(height: 24),

        // 4. Popular Services Preview
        if (_services.isNotEmpty) ...[
          const Text(
            'Popular Services',
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppConstants.secondary),
          ),
          const SizedBox(height: 10),
          ..._services.take(4).map((srv) => _buildServiceTile(srv)).toList(),
        ],
      ],
    );
  }

  // When search query is entered
  Widget _buildSearchResultsState(int totalResults) {
    if (totalResults == 0) {
      return _buildNoResultsView();
    }

    return Column(
      children: [
        // Filter Pills
        Container(
          color: Colors.white,
          padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildFilterChip('all', 'All ($totalResults)'),
                if (_services.isNotEmpty) _buildFilterChip('services', 'Services (${_services.length})'),
                if (_categories.isNotEmpty || _subCategories.isNotEmpty)
                  _buildFilterChip('categories', 'Categories (${_categories.length + _subCategories.length})'),
                if (_rentals.isNotEmpty) _buildFilterChip('rentals', 'Rentals (${_rentals.length})'),
                if (_products.isNotEmpty) _buildFilterChip('products', 'Store Items (${_products.length})'),
                if (_resaleItems.isNotEmpty) _buildFilterChip('resale', 'Resale Items (${_resaleItems.length})'),
                if (_institutes.isNotEmpty) _buildFilterChip('education', 'Colleges & Schools (${_institutes.length})'),
                if (_jobs.isNotEmpty) _buildFilterChip('jobs', 'Jobs & Vacancies (${_jobs.length})'),
              ],
            ),
          ),
        ),
        const Divider(height: 1, color: Color(0xFFE2E8F0)),

        // Suggestions Quick Bar
        if (_suggestions.isNotEmpty)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: const Color(0xFFF1F5F9),
            child: Row(
              children: [
                const Icon(Icons.lightbulb_outline, size: 14, color: AppConstants.accentGold),
                const SizedBox(width: 8),
                const Text('Related: ', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppConstants.textMuted)),
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: _suggestions.map((sug) {
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: InkWell(
                            onTap: () => _applySearchQuery(sug),
                            child: Text(
                              sug,
                              style: const TextStyle(fontSize: 11, color: AppConstants.primary, decoration: TextDecoration.underline),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              ],
            ),
          ),

        // Result Items List
        Expanded(
          child: ListView(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            children: [
              // 1. SERVICES
              if ((_activeFilter == 'all' || _activeFilter == 'services') && _services.isNotEmpty) ...[
                _buildSectionHeader('🛠️ Home & Repair Services (${_services.length})'),
                ..._services.map((srv) => _buildServiceTile(srv)).toList(),
                const SizedBox(height: 12),
              ],

              // 2. SUB-CATEGORIES & CATEGORIES
              if ((_activeFilter == 'all' || _activeFilter == 'categories') &&
                  (_categories.isNotEmpty || _subCategories.isNotEmpty)) ...[
                _buildSectionHeader('📂 Service Categories (${_categories.length + _subCategories.length})'),
                ..._categories.map((c) => _buildCategoryTile(c)).toList(),
                ..._subCategories.map((sub) => _buildSubCategoryTile(sub)).toList(),
                const SizedBox(height: 12),
              ],

              // 3. RENTALS & MARKETPLACE
              if ((_activeFilter == 'all' || _activeFilter == 'rentals') && _rentals.isNotEmpty) ...[
                _buildSectionHeader('🏠 Rentals, Properties & Equipment (${_rentals.length})'),
                ..._rentals.map((r) => _buildRentalTile(r)).toList(),
                const SizedBox(height: 12),
              ],

              // 4. STORE PRODUCTS & KIRANA
              if ((_activeFilter == 'all' || _activeFilter == 'products') && _products.isNotEmpty) ...[
                _buildSectionHeader('🛍️ Local Stores & Products (${_products.length})'),
                ..._products.map((p) => _buildProductTile(p)).toList(),
                const SizedBox(height: 12),
              ],

              // 5. RESALE & USED GOODS (Buy & Sell)
              if ((_activeFilter == 'all' || _activeFilter == 'resale') && _resaleItems.isNotEmpty) ...[
                _buildSectionHeader('🤝 Used Goods & Resale (${_resaleItems.length})'),
                ..._resaleItems.map((item) => _buildResaleTile(item)).toList(),
                const SizedBox(height: 12),
              ],

              // 6. COLLEGES & SCHOOLS (Education Directory)
              if ((_activeFilter == 'all' || _activeFilter == 'education') && _institutes.isNotEmpty) ...[
                _buildSectionHeader('🎓 Colleges & Schools (${_institutes.length})'),
                ..._institutes.map((inst) => _buildInstituteTile(inst)).toList(),
                const SizedBox(height: 12),
              ],

              // 7. LOCAL JOBS & VACANCIES
              if ((_activeFilter == 'all' || _activeFilter == 'jobs') && _jobs.isNotEmpty) ...[
                _buildSectionHeader('💼 Local Jobs & Vacancies (${_jobs.length})'),
                ..._jobs.map((job) => _buildJobTile(job)).toList(),
                const SizedBox(height: 12),
              ],

              const SizedBox(height: 30),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(String key, String label) {
    final isSelected = _activeFilter == key;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) => setState(() => _activeFilter = key),
        selectedColor: AppConstants.primary,
        backgroundColor: const Color(0xFFF1F5F9),
        labelStyle: TextStyle(
          color: isSelected ? Colors.white : AppConstants.secondary,
          fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
          fontSize: 12,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        side: BorderSide(color: isSelected ? AppConstants.primary : const Color(0xFFE2E8F0)),
      ),
    );
  }

  Widget _buildSectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8, top: 4),
      child: Text(
        title,
        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppConstants.secondary),
      ),
    );
  }

  // Service Result Card
  Widget _buildServiceTile(ServiceItem srv) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: AppConstants.primary.withOpacity(0.08),
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(Icons.build_circle_outlined, color: AppConstants.primary, size: 24),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  srv.name,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Row(
                  children: [
                    const Icon(Icons.star, color: Colors.amber, size: 13),
                    const SizedBox(width: 3),
                    Text(srv.rating.toString(), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    const SizedBox(width: 8),
                    Text('• ${srv.duration}', style: const TextStyle(fontSize: 11, color: AppConstants.textMuted)),
                  ],
                ),
                if (srv.description.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    srv.description,
                    style: const TextStyle(fontSize: 11, color: AppConstants.textDim),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '₹${srv.basePrice.toInt()}',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppConstants.primary),
              ),
              const SizedBox(height: 4),
              InkWell(
                onTap: () {
                  _saveRecentSearch(_searchController.text);
                  final cat = _resolveCategory(srv.categoryId);
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => ServiceDetailScreen(service: srv, category: cat),
                    ),
                  );
                },
                borderRadius: BorderRadius.circular(6),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppConstants.primary,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text('Book', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // Category Result Card
  Widget _buildCategoryTile(ServiceCategory cat) {
    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => CategoryDetailScreen(category: cat)),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: cat.color.withOpacity(0.12),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(Icons.category, color: cat.color, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(cat.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary)),
                  const SizedBox(height: 2),
                  Text(cat.description, style: const TextStyle(fontSize: 11, color: AppConstants.textMuted), maxLines: 1, overflow: TextOverflow.ellipsis),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: AppConstants.textDim, size: 18),
          ],
        ),
      ),
    );
  }

  // SubCategory Result Card
  Widget _buildSubCategoryTile(Map<String, dynamic> sub) {
    final catColor = Color(int.tryParse('0xFF${(sub['categoryColor'] ?? '#DE4915').replaceAll('#', '')}') ?? 0xFFDE4915);
    final child = sub['childCategory'];

    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        final cat = _resolveCategory(sub['categoryId'] ?? '');
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => CategoryDetailScreen(category: cat)),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: catColor.withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(Icons.handyman_outlined, color: catColor, size: 20),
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
                          sub['name'] ?? '',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: catColor.withOpacity(0.12),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          sub['categoryName'] ?? '',
                          style: TextStyle(fontSize: 9, color: catColor, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  if (child != null) ...[
                    const SizedBox(height: 2),
                    Text('Subtask: ${child['name']}', style: const TextStyle(fontSize: 11, color: AppConstants.primary, fontWeight: FontWeight.w600)),
                  ] else if (sub['description'] != null && sub['description'].toString().isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(sub['description'], style: const TextStyle(fontSize: 11, color: AppConstants.textMuted), maxLines: 1, overflow: TextOverflow.ellipsis),
                  ],
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: AppConstants.textDim, size: 18),
          ],
        ),
      ),
    );
  }

  // Rental Result Card
  Widget _buildRentalTile(Map<String, dynamic> r) {
    final title = r['title'] ?? 'Rental Item';
    final price = r['rentPrice'] ?? 0;
    final period = r['rentPeriod'] ?? 'month';
    final location = r['location'] ?? 'Chodavaram';

    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const RentalMarketplaceScreen()),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: Colors.teal.withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.home_work_outlined, color: Colors.teal, size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 12, color: AppConstants.textDim),
                      const SizedBox(width: 3),
                      Expanded(
                        child: Text(location, style: const TextStyle(fontSize: 11, color: AppConstants.textMuted), overflow: TextOverflow.ellipsis),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  '₹$price',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.teal),
                ),
                Text('/$period', style: const TextStyle(fontSize: 10, color: AppConstants.textDim)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // Store Product Result Card
  Widget _buildProductTile(Map<String, dynamic> p) {
    final name = p['name'] ?? 'Product';
    final price = p['price'] ?? 0;
    final store = p['businessName'] ?? p['storeName'] ?? 'Local Store';

    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const ShopMarketplaceScreen()),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: Colors.purple.withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.shopping_bag_outlined, color: Colors.purple, size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    name,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Text('Store: $store', style: const TextStyle(fontSize: 11, color: AppConstants.textMuted), overflow: TextOverflow.ellipsis),
                ],
              ),
            ),
            Text(
              '₹$price',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.purple),
            ),
          ],
        ),
      ),
    );
  }

  // Resale Item Result Card
  Widget _buildResaleTile(Map<String, dynamic> item) {
    final title = item['title'] ?? 'Used Item';
    final price = (item['price'] ?? 0).toDouble();
    final condition = item['condition'] ?? 'Good';
    final location = item['location'] ?? 'Chodavaram';

    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ResaleDetailScreen(item: item)),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: const Color(0xFF059669).withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.handshake_outlined, color: Color(0xFF059669), size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF3C7),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          condition,
                          style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: Color(0xFFB45309)),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(location, style: const TextStyle(fontSize: 11, color: AppConstants.textMuted), overflow: TextOverflow.ellipsis),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text(
              '₹${price.toInt()}',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: Color(0xFF059669)),
            ),
          ],
        ),
      ),
    );
  }

  // Institute / School / College Result Tile
  Widget _buildInstituteTile(Map<String, dynamic> inst) {
    final name = inst['name'] ?? 'Institute';
    final teluguName = inst['teluguName'] ?? '';
    final subCategory = inst['subCategory'] ?? 'College';
    final address = inst['address'] ?? '';
    final images = (inst['images'] as List?) ?? [];
    final imgUrl = images.isNotEmpty ? images.first.toString() : '';

    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => InstituteDetailScreen(instituteId: inst['id'] ?? '', initialData: inst)),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: imgUrl.isNotEmpty
                  ? Image.network(
                      imgUrl,
                      width: 52,
                      height: 52,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        width: 52,
                        height: 52,
                        color: const Color(0xFFEFF6FF),
                        child: const Icon(Icons.school, color: Color(0xFF2563EB), size: 24),
                      ),
                    )
                  : Container(
                      width: 52,
                      height: 52,
                      color: const Color(0xFFEFF6FF),
                      child: const Icon(Icons.school, color: Color(0xFF2563EB), size: 24),
                    ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                  ),
                  if (teluguName.isNotEmpty) ...[
                    const SizedBox(height: 1),
                    Text(
                      teluguName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 10.5, color: Color(0xFF64748B)),
                    ),
                  ],
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEFF6FF),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          subCategory,
                          style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.bold, color: Color(0xFF2563EB)),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(address, style: const TextStyle(fontSize: 10.5, color: AppConstants.textMuted), overflow: TextOverflow.ellipsis),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: Color(0xFF94A3B8), size: 20),
          ],
        ),
      ),
    );
  }

  // Job Result Tile
  Widget _buildJobTile(Map<String, dynamic> job) {
    final title = job['title'] ?? 'Job Vacancy';
    final employer = job['employerName'] ?? 'Employer';
    final salary = job['salaryDisplay'] ?? 'Salary Negotiable';
    final location = job['location'] ?? 'Chodavaram';
    final jobType = job['jobType'] ?? 'Full-Time';

    return InkWell(
      onTap: () {
        _saveRecentSearch(_searchController.text);
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => JobDetailScreen(jobId: job['id'] ?? '', initialData: job)),
        );
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: const Color(0xFFF0FDFA),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFCCFBF1)),
              ),
              child: const Icon(Icons.business_center, color: Color(0xFF0D9488), size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.secondary),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    employer,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF0D9488)),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEFF6FF),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          jobType,
                          style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.bold, color: Color(0xFF1D4ED8)),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(location, style: const TextStyle(fontSize: 10.5, color: AppConstants.textMuted), overflow: TextOverflow.ellipsis),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text(
              salary.split(' /')[0],
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFF047857)),
            ),
          ],
        ),
      ),
    );
  }

  // Fallback view when no results match
  Widget _buildNoResultsView() {
    final q = _searchController.text.trim();
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 70,
              height: 70,
              decoration: BoxDecoration(
                color: const Color(0xFFFFF4EF),
                shape: BoxShape.circle,
                border: Border.all(color: const Color(0xFFFFD3C2)),
              ),
              child: const Icon(Icons.search_off, size: 36, color: AppConstants.primary),
            ),
            const SizedBox(height: 16),
            Text(
              'No direct match for "$q"',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppConstants.secondary),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 6),
            const Text(
              'Don\'t worry! You can raise a Quick Service Request and our nearby verified technicians will contact you directly.',
              style: TextStyle(fontSize: 12, color: AppConstants.textMuted),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 22),
            ElevatedButton.icon(
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => QuickRequestScreen(
                      initialProblemDescription: q,
                    ),
                  ),
                );
              },
              icon: const Icon(Icons.bolt, size: 18),
              label: const Text('Raise Quick Service Request'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppConstants.primary,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

