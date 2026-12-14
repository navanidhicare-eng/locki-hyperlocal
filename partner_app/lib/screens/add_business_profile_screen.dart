import 'dart:convert';
import '../utils/js_interop.dart' as js_helper;
import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../core/anakapalli_locations.dart';
import '../services/partner_api_service.dart';

class AddBusinessProfileScreen extends StatefulWidget {
  final VoidCallback? onBusinessCreated;

  const AddBusinessProfileScreen({Key? key, this.onBusinessCreated}) : super(key: key);

  @override
  State<AddBusinessProfileScreen> createState() => _AddBusinessProfileScreenState();
}

class _AddBusinessProfileScreenState extends State<AddBusinessProfileScreen> {
  final PartnerApiService _api = PartnerApiService();
  final _formKey = GlobalKey<FormState>();

  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _landmarkController = TextEditingController();
  final TextEditingController _customVillageController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _descriptionController = TextEditingController();
  final TextEditingController _timingsController = TextEditingController(text: '9:00 AM - 9:00 PM');

  // Up to 4 photos for the business/service
  final List<String> _photos = ['', '', '', ''];
  int _uploadingPhotoIndex = -1;

  bool _loadingInitialData = true;
  bool _submitting = false;

  // Categories & Sub-tiers State
  List<dynamic> _categories = [];
  Map<String, dynamic>? _selectedCategory;
  Map<String, dynamic>? _selectedSubCategory;
  Map<String, dynamic>? _selectedChildCategory;

  // Locations State
  Map<String, Map<String, List<String>>> _locMap = Map.from(kDefaultAddressHierarchy);
  List<String> _districts = [];
  String _selectedDistrict = 'Anakapalli';
  List<String> _mandals = [];
  String _selectedMandal = 'Chodavaram';
  List<String> _villages = [];
  String _selectedVillage = 'Chodavaram Town';

  @override
  void initState() {
    super.initState();
    _phoneController.text = _api.profile?['phone'] ?? '9010737882';
    _loadInitialData();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _landmarkController.dispose();
    _customVillageController.dispose();
    _phoneController.dispose();
    _descriptionController.dispose();
    _timingsController.dispose();
    super.dispose();
  }

  void _pickPhoto(int index) {
    setState(() => _uploadingPhotoIndex = index);
    try {
      js_helper.pickAndCompressImage('gallery', (resultStr) {
        try {
          final res = jsonDecode(resultStr.toString());
          if (res['success'] == true && res['dataUrl'] != null) {
            if (mounted) {
              setState(() {
                _photos[index] = res['dataUrl'].toString();
                _uploadingPhotoIndex = -1;
              });
            }
          } else {
            if (mounted) setState(() => _uploadingPhotoIndex = -1);
          }
        } catch (_) {
          if (mounted) setState(() => _uploadingPhotoIndex = -1);
        }
      });
    } catch (_) {
      if (mounted) setState(() => _uploadingPhotoIndex = -1);
    }
  }

  Future<void> _loadInitialData() async {
    setState(() => _loadingInitialData = true);

    try {
      // 1. Fetch Categories from Admin
      final cats = await _api.fetchCategories();
      if (cats.isNotEmpty) {
        _categories = cats;
        _selectedCategory = Map<String, dynamic>.from(_categories.first);
        final subs = (_selectedCategory!['subCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
        if (subs.isNotEmpty) {
          _selectedSubCategory = subs.first;
          final children = (_selectedSubCategory!['childCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
          if (children.isNotEmpty) {
            _selectedChildCategory = children.first;
          }
        }
      }

      // 2. Fetch Locations from Admin
      final locs = await _api.fetchLocations();
      if (locs.isNotEmpty) {
        final Map<String, Map<String, List<String>>> dynamicLocs = {};
        for (final dist in locs) {
          final distName = dist['name']?.toString() ?? '';
          if (distName.isEmpty) continue;
          dynamicLocs[distName] = {};
          final mandalList = dist['mandals'] as List<dynamic>? ?? [];
          for (final m in mandalList) {
            final mandalName = m['name']?.toString() ?? '';
            if (mandalName.isEmpty) continue;
            dynamicLocs[distName]![mandalName] = [];
            final villageList = m['villages'] as List<dynamic>? ?? [];
            for (final v in villageList) {
              final vName = v['name']?.toString() ?? '';
              if (vName.isNotEmpty) {
                dynamicLocs[distName]![mandalName]!.add(vName);
              }
            }
          }
        }
        if (dynamicLocs.isNotEmpty) {
          _locMap = dynamicLocs;
        }
      }

      // Initialize location dropdown selections
      _districts = _locMap.keys.toList();
      if (_districts.isNotEmpty) {
        _selectedDistrict = _districts.contains('Anakapalli') ? 'Anakapalli' : _districts.first;
        _mandals = _locMap[_selectedDistrict]?.keys.toList() ?? [];
        if (_mandals.isNotEmpty) {
          _selectedMandal = _mandals.contains('Chodavaram') ? 'Chodavaram' : _mandals.first;
          _villages = List<String>.from(_locMap[_selectedDistrict]?[_selectedMandal] ?? []);
          if (!_villages.contains('Other / Custom Area')) _villages.add('Other / Custom Area');
          _selectedVillage = _villages.contains('Chodavaram Town') ? 'Chodavaram Town' : (_villages.isNotEmpty ? _villages.first : 'Local Area');
        }
      }
    } catch (e) {
      debugPrint('Error loading initial business onboarding data: $e');
    } finally {
      if (mounted) setState(() => _loadingInitialData = false);
    }
  }

  void _onCategoryChanged(String? catId) {
    if (catId == null) return;
    setState(() {
      _selectedCategory = _categories
          .map((c) => Map<String, dynamic>.from(c))
          .firstWhere((c) => c['id']?.toString() == catId, orElse: () => Map<String, dynamic>.from(_categories.first));
      final subs = (_selectedCategory?['subCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
      _selectedSubCategory = subs.isNotEmpty ? subs.first : null;
      final children = (_selectedSubCategory?['childCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
      _selectedChildCategory = children.isNotEmpty ? children.first : null;

    });
  }

  void _onSubCategoryChanged(String? subId) {
    if (subId == null || _selectedCategory == null) return;
    final subs = (_selectedCategory?['subCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
    setState(() {
      _selectedSubCategory = subs.firstWhere((s) => s['id']?.toString() == subId, orElse: () => subs.first);
      final children = (_selectedSubCategory?['childCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
      _selectedChildCategory = children.isNotEmpty ? children.first : null;
    });
  }

  void _onDistrictChanged(String? district) {
    if (district == null) return;
    setState(() {
      _selectedDistrict = district;
      _mandals = _locMap[_selectedDistrict]?.keys.toList() ?? [];
      _selectedMandal = _mandals.isNotEmpty ? _mandals.first : 'Local';
      _villages = List<String>.from(_locMap[_selectedDistrict]?[_selectedMandal] ?? []);
      if (!_villages.contains('Other / Custom Area')) _villages.add('Other / Custom Area');
      _selectedVillage = _villages.isNotEmpty ? _villages.first : 'Local Area';
    });
  }

  void _onMandalChanged(String? mandal) {
    if (mandal == null) return;
    setState(() {
      _selectedMandal = mandal;
      _villages = List<String>.from(_locMap[_selectedDistrict]?[_selectedMandal] ?? []);
      if (!_villages.contains('Other / Custom Area')) _villages.add('Other / Custom Area');
      _selectedVillage = _villages.isNotEmpty ? _villages.first : 'Local Area';
    });
  }

  Future<void> _submitBusinessProfile() async {
    if (!_formKey.currentState!.validate()) return;

    final landmark = _landmarkController.text.trim();
    if (landmark.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter Landmark / Street Address!'),
          backgroundColor: PartnerConstants.accentRose,
        ),
      );
      return;
    }

    setState(() => _submitting = true);

    final finalVillage = _selectedVillage == 'Other / Custom Area'
        ? (_customVillageController.text.trim().isNotEmpty ? _customVillageController.text.trim() : 'Local Area')
        : _selectedVillage;

    final fullAddress = '$landmark, $finalVillage, $_selectedMandal, $_selectedDistrict';

    final catName = _selectedCategory?['name']?.toString() ?? 'General';
    final catId = _selectedCategory?['id']?.toString() ?? 'cat_general';
    final subCatName = _selectedSubCategory?['name']?.toString() ?? '';
    final subCatId = _selectedSubCategory?['id']?.toString() ?? '';
    final childCatName = (_selectedChildCategory?['name'] != null && _selectedChildCategory?['id'] != 'ALL_CHILDREN')
        ? _selectedChildCategory!['name'].toString()
        : '';
    final childCatId = (_selectedChildCategory?['id'] != null && _selectedChildCategory?['id'] != 'ALL_CHILDREN')
        ? _selectedChildCategory!['id'].toString()
        : '';

    final isRental = catId == 'cat_ab5c5cd1' ||
        catName.toLowerCase().contains('rental') ||
        catName.toLowerCase().contains('lease') ||
        subCatName.toLowerCase().contains('rental');
    final isShop = catId == 'cat_shops' ||
        catName.toLowerCase().contains('shop') ||
        catName.toLowerCase().contains('kirana');
    final bType = isRental ? 'rental' : (isShop ? 'shop' : 'service');

    final payload = {
      'businessName': _nameController.text.trim(),
      'name': _nameController.text.trim(),
      'businessType': bType,
      'categoryId': catId,
      'tradeCategory': catId,
      'category': catName,
      'tradeCategoryName': catName,
      'subCategoryId': subCatId,
      'subCategoryName': subCatName,
      'childCategoryId': childCatId,
      'childCategoryName': childCatName,
      'district': _selectedDistrict,
      'mandal': _selectedMandal,
      'village': finalVillage,
      'landmark': landmark,
      'address': fullAddress,
      'shopAddress': fullAddress,
      'phone': _phoneController.text.trim(),
      'description': _descriptionController.text.trim(),
      'about': _descriptionController.text.trim(),
      'timings': _timingsController.text.trim(),
      'shopTimings': _timingsController.text.trim(),
      'images': _photos.where((p) => p.isNotEmpty).toList(),
      'shopPhotoUrl': _photos.firstWhere((p) => p.isNotEmpty, orElse: () => ''),
    };

    final ok = await _api.requestNewBusiness(payload);

    if (mounted) {
      setState(() => _submitting = false);
      if (ok) {
        widget.onBusinessCreated?.call();
        Navigator.pop(context, true);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('🎉 Business profile submitted!'),
            backgroundColor: Color(0xFF059669),
            duration: Duration(seconds: 4),
            behavior: SnackBarBehavior.floating,
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Failed to submit business request. Please try again.'),
            backgroundColor: PartnerConstants.accentRose,
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    }
  }

  InputDecoration _inputDeco({required String label, String? hint, IconData? prefixIcon}) {
    return InputDecoration(
      labelText: label,
      labelStyle: const TextStyle(fontSize: 13, color: Color(0xFF475569), fontWeight: FontWeight.w500),
      hintText: hint,
      hintStyle: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
      prefixIcon: prefixIcon != null ? Icon(prefixIcon, size: 18, color: const Color(0xFF64748B)) : null,
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFFCBD5E1))),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFFCBD5E1))),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: PartnerConstants.primary, width: 1.8)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final subList = (_selectedCategory?['subCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
    final childList = (_selectedSubCategory?['childCategories'] as List?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18, color: PartnerConstants.secondary),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Add Business Profile',
              style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.bold, color: PartnerConstants.secondary),
            ),
            Text(
              'Multi-Business Onboarding with Admin Categories',
              style: TextStyle(fontSize: 11, color: PartnerConstants.textMuted),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(color: const Color(0xFFE2E8F0), height: 1),
        ),
      ),
      body: _loadingInitialData
          ? const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  CircularProgressIndicator(color: PartnerConstants.primary),
                  SizedBox(height: 14),
                  Text('Loading Categories & Locations...', style: TextStyle(color: Color(0xFF64748B), fontSize: 13)),
                ],
              ),
            )
          : SafeArea(
              child: Form(
                key: _formKey,
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 580),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          // Informational Banner
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF7ED),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFFFFEDD5)),
                          ),
                          child: const Row(
                            children: [
                              Icon(Icons.stars_rounded, color: Color(0xFFEA580C), size: 22),
                              SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  'Register a secondary business profile. Once verified by Loki Admin, you can switch between profiles seamlessly from your home screen.',
                                  style: TextStyle(fontSize: 11.5, color: Color(0xFF9A3412), height: 1.3, fontWeight: FontWeight.w500),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),

                        // Section 1: Business Details
                        _buildSectionCard(
                          title: '1. Business Identity & Model',
                          icon: Icons.storefront_rounded,
                          iconColor: const Color(0xFF2563EB),
                          children: [
                            TextFormField(
                              controller: _nameController,
                              decoration: _inputDeco(
                                label: 'Business / Service / Organization Name *',
                                hint: 'e.g. Sony TV Care / Sri Lakshmi Tent House',
                                prefixIcon: Icons.store_rounded,
                              ),
                              validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your business or service name' : null,
                            ),
                            const SizedBox(height: 14),
                            TextFormField(
                              controller: _descriptionController,
                              maxLines: 3,
                              decoration: _inputDeco(
                                label: 'About / Description (సేవలు & వివరాలు)',
                                hint: 'Explain services offered, experience, specialities...',
                                prefixIcon: Icons.description_rounded,
                              ),
                            ),
                            const SizedBox(height: 14),
                            TextFormField(
                              controller: _timingsController,
                              decoration: _inputDeco(
                                label: 'Working Hours / Timings *',
                                hint: 'e.g. 9:00 AM - 9:00 PM',
                                prefixIcon: Icons.access_time_rounded,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),

                        // Section 2: Category & Services (Admin Configured)
                        _buildSectionCard(
                          title: '2. Category & Specialization',
                          icon: Icons.category_rounded,
                          iconColor: const Color(0xFF059669),
                          children: [
                            const Text(
                              'Category hierarchy configured in Admin Dashboard:',
                              style: TextStyle(fontSize: 11.5, color: Color(0xFF64748B)),
                            ),
                            const SizedBox(height: 10),

                            // 1. Primary Category
                            DropdownButtonFormField<String>(
                              value: _selectedCategory?['id']?.toString() ?? (_categories.isNotEmpty ? _categories.first['id']?.toString() : null),
                              isExpanded: true,
                              decoration: _inputDeco(label: 'Primary Category (Admin) *', prefixIcon: Icons.folder_rounded),
                              items: _categories.map((c) {
                                final catMap = Map<String, dynamic>.from(c);
                                final catId = catMap['id']?.toString() ?? '';
                                final catName = catMap['name']?.toString() ?? 'Category';
                                return DropdownMenuItem<String>(
                                  value: catId,
                                  child: Text(catName, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                                );
                              }).toList(),
                              onChanged: _onCategoryChanged,
                            ),

                            // 2. Sub-Category
                            if (subList.isNotEmpty) ...[
                              const SizedBox(height: 14),
                              DropdownButtonFormField<String>(
                                value: _selectedSubCategory?['id']?.toString() ?? (subList.isNotEmpty ? subList.first['id']?.toString() : null),
                                isExpanded: true,
                                decoration: _inputDeco(label: 'Sub-Category (Admin) *', prefixIcon: Icons.folder_open_rounded),
                                items: subList.map((s) {
                                  final subId = s['id']?.toString() ?? '';
                                  final subName = s['name']?.toString() ?? 'Sub-Category';
                                  return DropdownMenuItem<String>(
                                    value: subId,
                                    child: Text(subName, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13)),
                                  );
                                }).toList(),
                                onChanged: _onSubCategoryChanged,
                              ),
                            ],

                            // 3. Child Category
                            if (childList.isNotEmpty) ...[
                              const SizedBox(height: 14),
                              DropdownButtonFormField<String>(
                                value: _selectedChildCategory?['id']?.toString() ?? (childList.isNotEmpty ? childList.first['id']?.toString() : null),
                                isExpanded: true,
                                decoration: _inputDeco(label: 'Child-Category / Specific Service', prefixIcon: Icons.checklist_rounded),
                                items: [
                                  const DropdownMenuItem<String>(
                                    value: 'ALL_CHILDREN',
                                    child: Text('All Services under this Sub-Category', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: PartnerConstants.primary)),
                                  ),
                                  ...childList.map((ch) {
                                    final chId = ch['id']?.toString() ?? '';
                                    final chName = ch['name']?.toString() ?? 'Service';
                                    return DropdownMenuItem<String>(
                                      value: chId,
                                      child: Text(chName, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
                                    );
                                  }),
                                ],
                                onChanged: (chId) {
                                  setState(() {
                                    if (chId == 'ALL_CHILDREN') {
                                      _selectedChildCategory = {'id': 'all', 'name': 'All Services'};
                                    } else {
                                      _selectedChildCategory = childList.firstWhere((c) => c['id']?.toString() == chId, orElse: () => childList.first);
                                    }
                                  });
                                },
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 16),

                        // Section 3: Business Location (Admin Location Hierarchy)
                        _buildSectionCard(
                          title: '3. Business Location',
                          icon: Icons.location_on_rounded,
                          iconColor: const Color(0xFFEA580C),
                          children: [
                            const Text(
                              'Select your business or shop location:',
                              style: TextStyle(fontSize: 11.5, color: Color(0xFF64748B)),
                            ),
                            const SizedBox(height: 10),

                            // District & Mandal in a Row
                            Row(
                              children: [
                                Expanded(
                                  child: DropdownButtonFormField<String>(
                                    value: _districts.contains(_selectedDistrict) ? _selectedDistrict : (_districts.isNotEmpty ? _districts.first : null),
                                    isExpanded: true,
                                    decoration: _inputDeco(label: 'District *'),
                                    items: _districts.map((d) => DropdownMenuItem(value: d, child: Text(d, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)))).toList(),
                                    onChanged: _onDistrictChanged,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: DropdownButtonFormField<String>(
                                    value: _mandals.contains(_selectedMandal) ? _selectedMandal : (_mandals.isNotEmpty ? _mandals.first : null),
                                    isExpanded: true,
                                    decoration: _inputDeco(label: 'Mandal *'),
                                    items: _mandals.map((m) => DropdownMenuItem(value: m, child: Text(m, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)))).toList(),
                                    onChanged: _onMandalChanged,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 14),

                            // Village / Ward
                            DropdownButtonFormField<String>(
                              value: _villages.contains(_selectedVillage) ? _selectedVillage : (_villages.isNotEmpty ? _villages.first : null),
                              isExpanded: true,
                              decoration: _inputDeco(label: 'Village / Ward / Area *', prefixIcon: Icons.holiday_village_rounded),
                              items: _villages.map((v) => DropdownMenuItem(value: v, child: Text(v, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)))).toList(),
                              onChanged: (v) {
                                if (v != null) setState(() => _selectedVillage = v);
                              },
                            ),

                            // Other Village Custom Field
                            if (_selectedVillage == 'Other / Custom Area') ...[
                              const SizedBox(height: 10),
                              TextFormField(
                                controller: _customVillageController,
                                decoration: _inputDeco(label: 'Enter Area / Colony Name *', hint: 'e.g. RTC Colony, Bypass Road'),
                              ),
                            ],
                            const SizedBox(height: 14),

                            // Landmark & Street Address
                            TextFormField(
                              controller: _landmarkController,
                              decoration: _inputDeco(
                                label: 'Landmark & Street Address *',
                                hint: 'e.g. Near Rythu Bazaar, Beside SBI Bank, Shop No. 4',
                                prefixIcon: Icons.pin_drop_rounded,
                              ),
                              validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter landmark or street address' : null,
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),

                        // Section 4: Contact Information
                        _buildSectionCard(
                          title: '4. Contact Details',
                          icon: Icons.contact_phone_rounded,
                          iconColor: const Color(0xFF0F766E),
                          children: [
                            TextFormField(
                              controller: _phoneController,
                              keyboardType: TextInputType.phone,
                              decoration: _inputDeco(
                                label: 'Contact Mobile Number *',
                                hint: '10-Digit Mobile Number',
                                prefixIcon: Icons.phone_rounded,
                              ),
                              validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter contact phone number' : null,
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),

                        // Section 5: Upload Photos (Up to 4 Photos)
                        _buildSectionCard(
                          title: '5. Upload Photos (Up to 4 Photos)',
                          icon: Icons.add_photo_alternate_rounded,
                          iconColor: const Color(0xFF7C3AED),
                          children: [
                            const Text(
                              'Add shop, campus, workplace, or service photos to display on the Customer App:',
                              style: TextStyle(fontSize: 11.5, color: Color(0xFF64748B)),
                            ),
                            const SizedBox(height: 14),
                            GridView.builder(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: 2,
                                crossAxisSpacing: 12,
                                mainAxisSpacing: 12,
                                childAspectRatio: 1.3,
                              ),
                              itemCount: 4,
                              itemBuilder: (context, idx) {
                                final photo = _photos[idx];
                                final isUploading = _uploadingPhotoIndex == idx;

                                if (photo.isNotEmpty) {
                                  return Stack(
                                    fit: StackFit.expand,
                                    children: [
                                      ClipRRect(
                                        borderRadius: BorderRadius.circular(12),
                                        child: photo.startsWith('data:image')
                                            ? Image.memory(
                                                base64Decode(photo.contains(',') ? photo.split(',').last : photo),
                                                fit: BoxFit.cover,
                                              )
                                            : Image.network(photo, fit: BoxFit.cover),
                                      ),
                                      Positioned(
                                        top: 6,
                                        right: 6,
                                        child: InkWell(
                                          onTap: () => setState(() => _photos[idx] = ''),
                                          child: Container(
                                            padding: const EdgeInsets.all(4),
                                            decoration: const BoxDecoration(
                                              color: Colors.black54,
                                              shape: BoxShape.circle,
                                            ),
                                            child: const Icon(Icons.close_rounded, size: 16, color: Colors.white),
                                          ),
                                        ),
                                      ),
                                      Positioned(
                                        bottom: 6,
                                        left: 6,
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                          decoration: BoxDecoration(
                                            color: Colors.black54,
                                            borderRadius: BorderRadius.circular(4),
                                          ),
                                          child: Text('Photo ${idx + 1}', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                                        ),
                                      ),
                                    ],
                                  );
                                }

                                return InkWell(
                                  onTap: isUploading ? null : () => _pickPhoto(idx),
                                  borderRadius: BorderRadius.circular(12),
                                  child: Container(
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFF8FAFC),
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(color: const Color(0xFFCBD5E1), style: BorderStyle.solid),
                                    ),
                                    child: Center(
                                      child: isUploading
                                          ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2, color: PartnerConstants.primary))
                                          : Column(
                                              mainAxisAlignment: MainAxisAlignment.center,
                                              children: [
                                                const Icon(Icons.add_a_photo_rounded, size: 26, color: Color(0xFF94A3B8)),
                                                const SizedBox(height: 6),
                                                Text('+ Photo ${idx + 1}', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: Color(0xFF64748B))),
                                              ],
                                            ),
                                    ),
                                  ),
                                );
                              },
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
      bottomNavigationBar: Container(
        height: 72,
        decoration: BoxDecoration(
          color: Colors.white,
          border: const Border(top: BorderSide(color: Color(0xFFE2E8F0))),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.06),
              blurRadius: 8,
              offset: const Offset(0, -2),
            ),
          ],
        ),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: SafeArea(
          top: false,
          child: Align(
            alignment: Alignment.center,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 580),
              child: SizedBox(
                width: double.infinity,
                height: 48,
                child: ElevatedButton.icon(
                  onPressed: _submitting ? null : _submitBusinessProfile,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: PartnerConstants.primary,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    elevation: 1,
                  ),
                  icon: _submitting
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : const Icon(Icons.check_circle_rounded, size: 20),
                  label: Text(
                    _submitting ? 'Submitting for Approval...' : 'Submit Profile for Admin Approval',
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSectionCard({
    required String title,
    required IconData icon,
    required Color iconColor,
    required List<Widget> children,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 6, offset: const Offset(0, 2)),
        ],
      ),
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(color: iconColor.withOpacity(0.12), borderRadius: BorderRadius.circular(8)),
                child: Icon(icon, size: 18, color: iconColor),
              ),
              const SizedBox(width: 10),
              Text(
                title,
                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: PartnerConstants.secondary),
              ),
            ],
          ),
          const SizedBox(height: 14),
          ...children,
        ],
      ),
    );
  }
}

