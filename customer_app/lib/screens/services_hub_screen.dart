import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../models/category_model.dart';
import '../services/api_service.dart';
import 'category_detail_screen.dart';
import 'quick_request_screen.dart';

class ServicesHubScreen extends StatefulWidget {
  final List<ServiceCategory>? initialCategories;

  const ServicesHubScreen({Key? key, this.initialCategories}) : super(key: key);

  @override
  State<ServicesHubScreen> createState() => _ServicesHubScreenState();
}

class _ServicesHubScreenState extends State<ServicesHubScreen> {
  final ApiService _api = ApiService();
  final TextEditingController _searchController = TextEditingController();

  List<ServiceCategory> _allCategories = [];
  List<ServiceCategory> _serviceCategories = [];
  List<ServiceCategory> _filteredCategories = [];
  bool _loading = false;
  String _selectedFilter = 'All';

  final List<String> _filters = [
    'All',
    'Repairs & Wiring',
    'Media & Events',
    'Vehicle & Cleaning',
  ];

  @override
  void initState() {
    super.initState();
    if (widget.initialCategories != null && widget.initialCategories!.isNotEmpty) {
      _allCategories = widget.initialCategories!;
      _filterServiceCategories();
    } else {
      _loadCategories();
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _loadCategories() async {
    setState(() => _loading = true);
    final cats = await _api.fetchCategories();
    if (mounted) {
      setState(() {
        _allCategories = cats;
        _loading = false;
      });
      _filterServiceCategories();
    }
  }

  void _filterServiceCategories() {
    // Only technician and expert service categories
    final services = _allCategories.where((c) {
      if (c.businessType == 'shop' ||
          c.businessType == 'rental' ||
          c.businessType == 'buy_sell' ||
          c.businessType == 'education' ||
          c.businessType == 'jobs') {
        return false;
      }
      return true;
    }).toList();

    setState(() {
      _serviceCategories = services;
      _applyFilters();
    });
  }

  void _applyFilters() {
    final query = _searchController.text.trim().toLowerCase();

    List<ServiceCategory> result = _serviceCategories.where((cat) {
      final matchesQuery = query.isEmpty ||
          cat.name.toLowerCase().contains(query) ||
          cat.description.toLowerCase().contains(query);

      if (!matchesQuery) return false;

      if (_selectedFilter == 'All') return true;

      final nameLower = cat.name.toLowerCase();
      if (_selectedFilter == 'Repairs & Wiring') {
        return nameLower.contains('plumb') ||
            nameLower.contains('electr') ||
            nameLower.contains('appliance') ||
            nameLower.contains('cable');
      } else if (_selectedFilter == 'Media & Events') {
        return nameLower.contains('photo') ||
            nameLower.contains('video') ||
            nameLower.contains('camera');
      } else if (_selectedFilter == 'Vehicle & Cleaning') {
        return nameLower.contains('mechanic') ||
            nameLower.contains('clean') ||
            nameLower.contains('deliver');
      }
      return true;
    }).toList();

    setState(() {
      _filteredCategories = result;
    });
  }

  Widget _getServiceIcon(ServiceCategory cat) {
    final nameLower = cat.name.toLowerCase();
    if (nameLower.contains('photo') || nameLower.contains('camera')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF8B5CF6).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.camera_alt_rounded, color: Color(0xFF8B5CF6), size: 30),
      );
    } else if (nameLower.contains('plumb')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF2563EB).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.plumbing_rounded, color: Color(0xFF2563EB), size: 30),
      );
    } else if (nameLower.contains('electr')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFFF59E0B).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.bolt_rounded, color: Color(0xFFF59E0B), size: 30),
      );
    } else if (nameLower.contains('mechanic')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFFDC2626).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.build_rounded, color: Color(0xFFDC2626), size: 30),
      );
    } else if (nameLower.contains('clean')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF06B6D4).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.cleaning_services_rounded, color: Color(0xFF06B6D4), size: 30),
      );
    } else if (nameLower.contains('appliance')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF475569).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.tv_rounded, color: Color(0xFF475569), size: 30),
      );
    } else if (nameLower.contains('cable')) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF0284C7).withOpacity(0.12),
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Icon(Icons.router_rounded, color: Color(0xFF0284C7), size: 30),
      );
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppConstants.primary.withOpacity(0.12),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Icon(cat.getIconData(), color: AppConstants.primary, size: 30),
    );
  }

  String _getCategoryTeluguSubtitle(ServiceCategory cat) {
    final nameLower = cat.name.toLowerCase();
    if (nameLower.contains('photo') || nameLower.contains('camera')) {
      return 'ఫోటో స్టూడియో, వెడ్డింగ్ షూట్స్, డ్రోన్ 4K & ఆల్బమ్స్';
    } else if (nameLower.contains('plumb')) {
      return 'టాప్ రిపేర్లు, పైపు లీకేజీలు & మోటార్ ఫిట్టింగ్స్';
    } else if (nameLower.contains('electr')) {
      return 'షార్ట్ సర్క్యూట్, స్విచ్ బోర్డ్, ఫ్యాన్లు & ఇన్వర్టర్';
    } else if (nameLower.contains('mechanic')) {
      return 'బైక్ & కార్ రిపేర్, పంచర్లు, బ్రేక్‌డౌన్ అసిస్టెన్స్';
    } else if (nameLower.contains('clean')) {
      return 'హోమ్ డీప్ క్లీనింగ్, వాటర్ ట్యాంక్ & పెస్ట్ కంట్రోల్';
    } else if (nameLower.contains('appliance')) {
      return 'ఏసీ సర్వీస్, రిఫ్రిజిరేటర్, వాషింగ్ మెషీన్ & టీవీ';
    } else if (nameLower.contains('cable')) {
      return 'వైఫై ఇంటర్నెట్, డిష్ టీవీ సెటప్ & రూటర్ ఫిట్టింగ్';
    }
    return cat.description.isNotEmpty ? cat.description : 'ధృవీకరించబడిన నిపుణులు అందుబాటులో ఉన్నారు';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: const [
            Text(
              'Home & Expert Services',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
            ),
            Text(
              'ఆన్-డిమాండ్ నిపుణులు & టెక్నీషియన్లు',
              style: TextStyle(fontSize: 11, color: Colors.white70),
            ),
          ],
        ),
        backgroundColor: AppConstants.primary,
        elevation: 0,
        actions: [
          IconButton(
            tooltip: 'Quick Emergency Request',
            icon: const Icon(Icons.flash_on_rounded, color: Colors.amberAccent),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const QuickRequestScreen()),
              );
            },
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () async => _loadCategories(),
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Emergency / 30-min Quick Dispatch Banner
                    InkWell(
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const QuickRequestScreen()),
                        );
                      },
                      borderRadius: BorderRadius.circular(16),
                      child: Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFFEA580C), Color(0xFFC2410C)],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFFEA580C).withOpacity(0.3),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                color: Colors.white.withOpacity(0.2),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.offline_bolt_rounded, color: Colors.white, size: 28),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: const [
                                  Text(
                                    '⚡ Emergency Service in 30 Mins?',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                  SizedBox(height: 3),
                                  Text(
                                    'Select problem & alert nearest available experts instantly',
                                    style: TextStyle(color: Colors.white70, fontSize: 11),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: const Text(
                                'Alert ➔',
                                style: TextStyle(
                                  color: Color(0xFFEA580C),
                                  fontWeight: FontWeight.bold,
                                  fontSize: 11.5,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                    const SizedBox(height: 18),

                    // Search input
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.03),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: TextField(
                        controller: _searchController,
                        onChanged: (_) => _applyFilters(),
                        decoration: InputDecoration(
                          hintText: 'Search plumber, studio, electrician, mechanic...',
                          hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
                          icon: const Icon(Icons.search, color: Color(0xFF64748B), size: 22),
                          border: InputBorder.none,
                          suffixIcon: _searchController.text.isNotEmpty
                              ? IconButton(
                                  icon: const Icon(Icons.clear, size: 18),
                                  onPressed: () {
                                    _searchController.clear();
                                    _applyFilters();
                                  },
                                )
                              : null,
                        ),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Filter chips
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: _filters.map((filter) {
                          final isSelected = _selectedFilter == filter;
                          return Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: FilterChip(
                              label: Text(
                                filter,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                                  color: isSelected ? Colors.white : const Color(0xFF475569),
                                ),
                              ),
                              selected: isSelected,
                              backgroundColor: Colors.white,
                              selectedColor: AppConstants.primary,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(20),
                                side: BorderSide(
                                  color: isSelected ? AppConstants.primary : const Color(0xFFE2E8F0),
                                ),
                              ),
                              onSelected: (_) {
                                setState(() {
                                  _selectedFilter = filter;
                                });
                                _applyFilters();
                              },
                            ),
                          );
                        }).toList(),
                      ),
                    ),

                    const SizedBox(height: 18),

                    // Section Heading
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Available Services (${_filteredCategories.length})',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF1E293B),
                          ),
                        ),
                        const Text(
                          'Verified Experts',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF059669),
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 12),

                    if (_filteredCategories.isEmpty)
                      Center(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Column(
                            children: const [
                              Icon(Icons.search_off_rounded, size: 48, color: Color(0xFF94A3B8)),
                              SizedBox(height: 12),
                              Text(
                                'No services found matching your search',
                                style: TextStyle(color: Color(0xFF64748B), fontSize: 14),
                              ),
                            ],
                          ),
                        ),
                      )
                    else
                      ListView.separated(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: _filteredCategories.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 12),
                        itemBuilder: (ctx, idx) {
                          final cat = _filteredCategories[idx];
                          return InkWell(
                            onTap: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => CategoryDetailScreen(category: cat),
                                ),
                              );
                            },
                            borderRadius: BorderRadius.circular(16),
                            child: Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.03),
                                    blurRadius: 8,
                                    offset: const Offset(0, 2),
                                  ),
                                ],
                              ),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  _getServiceIcon(cat),
                                  const SizedBox(width: 14),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                cat.name,
                                                style: const TextStyle(
                                                  fontSize: 15,
                                                  fontWeight: FontWeight.bold,
                                                  color: Color(0xFF0F172A),
                                                ),
                                              ),
                                            ),
                                            if (cat.servicesCount > 0)
                                              Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                                decoration: BoxDecoration(
                                                  color: const Color(0xFFEFF6FF),
                                                  borderRadius: BorderRadius.circular(12),
                                                  border: Border.all(color: const Color(0xFFDBEAFE)),
                                                ),
                                                child: Text(
                                                  '${cat.servicesCount} Tasks',
                                                  style: const TextStyle(
                                                    fontSize: 10.5,
                                                    fontWeight: FontWeight.w700,
                                                    color: Color(0xFF2563EB),
                                                  ),
                                                ),
                                              ),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          _getCategoryTeluguSubtitle(cat),
                                          style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xFF64748B),
                                            height: 1.3,
                                          ),
                                        ),
                                        const SizedBox(height: 10),
                                        Row(
                                          children: [
                                            const Icon(Icons.verified, color: Color(0xFF10B981), size: 14),
                                            const SizedBox(width: 4),
                                            const Text(
                                              'Verified Partners',
                                              style: TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w600,
                                                color: Color(0xFF059669),
                                              ),
                                            ),
                                            const Spacer(),
                                            const Text(
                                              'Book Now',
                                              style: TextStyle(
                                                fontSize: 12,
                                                fontWeight: FontWeight.bold,
                                                color: AppConstants.primary,
                                              ),
                                            ),
                                            const SizedBox(width: 2),
                                            const Icon(
                                              Icons.chevron_right_rounded,
                                              size: 16,
                                              color: AppConstants.primary,
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                  ],
                ),
              ),
            ),
    );
  }
}

