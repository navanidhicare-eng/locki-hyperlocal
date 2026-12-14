import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_service.dart';

class InstituteDetailScreen extends StatefulWidget {
  final String instituteId;
  final Map<String, dynamic>? initialData;

  const InstituteDetailScreen({
    Key? key,
    required this.instituteId,
    this.initialData,
  }) : super(key: key);

  @override
  State<InstituteDetailScreen> createState() => _InstituteDetailScreenState();
}

class _InstituteDetailScreenState extends State<InstituteDetailScreen> {
  final ApiService _api = ApiService();
  Map<String, dynamic>? _institute;
  bool _isLoading = true;
  int _currentImageIndex = 0;

  @override
  void initState() {
    super.initState();
    if (widget.initialData != null) {
      _institute = widget.initialData;
      _isLoading = false;
    }
    _fetchDetails();
  }

  Future<void> _fetchDetails() async {
    final data = await _api.fetchInstituteById(widget.instituteId);
    if (data != null && mounted) {
      setState(() {
        _institute = data;
        _isLoading = false;
      });
    }
  }

  Future<void> _launchCall(String phone) async {
    final cleanPhone = phone.replaceAll(RegExp(r'[^0-9+]'), '');
    final uri = Uri.parse('tel:$cleanPhone');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    } else {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not call $phone')),
      );
    }
  }

  Future<void> _launchWhatsApp(String phone, String instituteName) async {
    final cleanPhone = phone.replaceAll(RegExp(r'[^0-9]'), '');
    final msg = Uri.encodeComponent('Namaste, I am interested in admission at $instituteName. Please share fee structure and details.');
    final uri = Uri.parse('https://wa.me/91$cleanPhone?text=$msg');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not open WhatsApp for $phone')),
      );
    }
  }

  void _openEnquiryModal() {
    final studentNameCtrl = TextEditingController();
    final parentNameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController(text: _api.currentUser?['phone'] ?? '');
    final courseCtrl = TextEditingController();
    final villageCtrl = TextEditingController(text: '${ApiService.selectedLocationTitle}, ${ApiService.selectedLocationSubtitle}');
    final notesCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();
    bool isSubmitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setModalState) => Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(context).viewInsets.bottom + 24,
          ),
          child: SingleChildScrollView(
            child: Form(
              key: formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: const Color(0xFFCBD5E1),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEFF6FF),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.school, color: Color(0xFF2563EB), size: 22),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Admission / Seat Enquiry',
                              style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                            ),
                            Text(
                              _institute?['name'] ?? 'Institute',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),

                  // Student Name
                  const Text('Student Name *', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: studentNameCtrl,
                    decoration: _inputDeco('e.g. K. Sai Tarun'),
                    validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter student name' : null,
                  ),
                  const SizedBox(height: 14),

                  // Desired Course / Class
                  const Text('Class or Course Seeking *', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: courseCtrl,
                    decoration: _inputDeco('e.g. Inter MPC / 6th Class / B.Sc Computer'),
                    validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter course or class' : null,
                  ),
                  const SizedBox(height: 14),

                  // Parent Phone
                  const Text('Parent / Guardian Contact Phone *', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: _inputDeco('10-digit mobile number', prefixText: '+91 '),
                    validator: (v) => (v == null || v.trim().length < 10) ? 'Enter valid phone number' : null,
                  ),
                  const SizedBox(height: 14),

                  // Village / Area
                  const Text('Town / Village & Mandal *', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: villageCtrl,
                    decoration: _inputDeco('e.g. Vaddadi, Chodavaram Mandal'),
                    validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your village' : null,
                  ),
                  const SizedBox(height: 14),

                  // Message / Questions
                  const Text('Questions or Specific Requirements (Optional)', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: notesCtrl,
                    maxLines: 2,
                    decoration: _inputDeco('e.g. Inquiring about hostel / bus route facility'),
                  ),
                  const SizedBox(height: 20),

                  // Submit Button
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton(
                      onPressed: isSubmitting
                          ? null
                          : () async {
                              if (!formKey.currentState!.validate()) return;
                              setModalState(() => isSubmitting = true);

                              final res = await _api.submitAdmissionInquiry(
                                instituteId: widget.instituteId,
                                studentName: studentNameCtrl.text.trim(),
                                phone: phoneCtrl.text.trim(),
                                parentName: parentNameCtrl.text.trim(),
                                desiredCourse: courseCtrl.text.trim(),
                                village: villageCtrl.text.trim(),
                                message: notesCtrl.text.trim(),
                              );

                              setModalState(() => isSubmitting = false);
                              if (!mounted) return;
                              Navigator.pop(ctx);

                              if (res != null && res['success'] == true) {
                                showDialog(
                                  context: context,
                                  builder: (_) => AlertDialog(
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                                    title: const Row(
                                      children: [
                                        Icon(Icons.check_circle, color: Color(0xFF059669)),
                                        SizedBox(width: 8),
                                        Text('Enquiry Sent!'),
                                      ],
                                    ),
                                    content: const Text(
                                      'Your admission inquiry has been sent successfully. The institution will contact you shortly.',
                                      style: TextStyle(fontSize: 13, height: 1.4),
                                    ),
                                    actions: [
                                      TextButton(
                                        onPressed: () => Navigator.pop(context),
                                        child: const Text('OK', style: TextStyle(fontWeight: FontWeight.bold)),
                                      ),
                                    ],
                                  ),
                                );
                              } else {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Failed to submit enquiry. Please try again.')),
                                );
                              }
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF2563EB),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: isSubmitting
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                            )
                          : const Text(
                              'Submit Admission Enquiry',
                              style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                            ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDeco(String hint, {String? prefixText}) {
    return InputDecoration(
      hintText: hint,
      prefixText: prefixText,
      prefixStyle: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF334155)),
      hintStyle: const TextStyle(fontSize: 12.5, color: Color(0xFF94A3B8)),
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFF2563EB), width: 1.5)),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading && _institute == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator(color: Color(0xFF2563EB))),
      );
    }

    final inst = _institute ?? {};
    final images = (inst['images'] as List?)?.map((e) => e.toString()).toList() ?? [];
    if (images.isEmpty) {
      images.add('https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80');
    }
    final name = inst['name'] ?? 'Institution';
    final teluguName = inst['teluguName'] ?? '';
    final badge = inst['badge'] ?? 'VERIFIED';
    final affiliation = inst['affiliation'] ?? '';
    final medium = inst['medium'] ?? 'English Medium';
    final address = inst['address'] ?? '';
    final phone = inst['contactPhone'] ?? inst['phone'] ?? '9010737882';
    final whatsapp = inst['whatsappPhone'] ?? phone;
    final principalName = inst['principalName'] ?? '';
    final establishedYear = inst['establishedYear'] ?? '';
    final about = inst['about'] ?? 'Quality educational institution dedicated to excellence in teaching and student growth.';
    final courses = (inst['courses'] as List?)?.map((e) => e.toString()).toList() ?? [];
    final facilities = (inst['facilities'] as List?)?.map((e) => e.toString()).toList() ?? [];
    final busRoutes = (inst['busRoutes'] as List?)?.map((e) => e.toString()).toList() ?? [];

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: CustomScrollView(
        slivers: [
          // App Bar with Image Carousel
          SliverAppBar(
            expandedHeight: 250,
            pinned: true,
            backgroundColor: const Color(0xFF2563EB),
            leading: IconButton(
              icon: Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: Colors.black.withOpacity(0.5),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.arrow_back_ios_new, color: Colors.white, size: 16),
              ),
              onPressed: () => Navigator.pop(context),
            ),
            flexibleSpace: FlexibleSpaceBar(
              background: Stack(
                fit: StackFit.expand,
                children: [
                  PageView.builder(
                    itemCount: images.length,
                    onPageChanged: (i) => setState(() => _currentImageIndex = i),
                    itemBuilder: (_, index) {
                      final img = images[index].toString();
                      if (img.startsWith('data:image')) {
                        return Image.memory(
                          base64Decode(img.contains(',') ? img.split(',').last : img),
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            color: const Color(0xFF334155),
                            child: const Center(child: Icon(Icons.school, size: 60, color: Colors.white54)),
                          ),
                        );
                      }
                      return Image.network(
                        img,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Container(
                          color: const Color(0xFF334155),
                          child: const Center(child: Icon(Icons.school, size: 60, color: Colors.white54)),
                        ),
                      );
                    },
                  ),
                  // Dark gradient overlay
                  Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [Colors.black.withOpacity(0.6), Colors.transparent, Colors.black.withOpacity(0.7)],
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                      ),
                    ),
                  ),
                  // Page Indicators
                  if (images.length > 1)
                    Positioned(
                      bottom: 12,
                      right: 16,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.black.withOpacity(0.6),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          '${_currentImageIndex + 1}/${images.length}',
                          style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),

          // Details Body
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Title & Badge
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              name,
                              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: const Color(0xFF2563EB),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          badge,
                          style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Affiliation & Established
                  if (affiliation.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEFF6FF),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFBFDBFE)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.account_balance, color: Color(0xFF2563EB), size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              affiliation,
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF1E3A8A)),
                            ),
                          ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 16),

                  // Quick Info Grid
                  Row(
                    children: [
                      _buildQuickInfoCard(Icons.translate, 'Medium', medium),
                      const SizedBox(width: 10),
                      _buildQuickInfoCard(Icons.calendar_today, 'Est. Year', establishedYear.isNotEmpty ? establishedYear : '2015'),
                      const SizedBox(width: 10),
                      _buildQuickInfoCard(Icons.star, 'Rating', '${inst['rating'] ?? 4.8} / 5'),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // About Section
                  _buildSectionHeader(Icons.info_outline, 'About the Institution'),
                  const SizedBox(height: 8),
                  Text(
                    about,
                    style: const TextStyle(fontSize: 13, height: 1.5, color: Color(0xFF334155)),
                  ),
                  if (principalName.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      'Principal / Head: $principalName',
                      style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: Color(0xFF1E293B)),
                    ),
                  ],
                  const SizedBox(height: 20),

                  // Courses Offered
                  if (courses.isNotEmpty) ...[
                    _buildSectionHeader(Icons.menu_book, 'Courses & Classes Offered'),
                    const SizedBox(height: 10),
                    Column(
                      children: courses.map((c) => Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.check_circle_outline, color: Color(0xFF2563EB), size: 16),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                c,
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF0F172A)),
                              ),
                            ),
                          ],
                        ),
                      )).toList(),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Facilities
                  if (facilities.isNotEmpty) ...[
                    _buildSectionHeader(Icons.apartment, 'Campus Facilities'),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: facilities.map((f) => Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Text(
                          f,
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF334155)),
                        ),
                      )).toList(),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Bus Routes & Transportation
                  if (busRoutes.isNotEmpty) ...[
                    _buildSectionHeader(Icons.directions_bus, 'Transportation & Bus Coverage'),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFFA7F3D0)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Row(
                            children: [
                              Icon(Icons.check_circle, size: 16, color: Color(0xFF059669)),
                              SizedBox(width: 6),
                              Text(
                                'Bus service available to the following towns & villages:',
                                style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF065F46)),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: busRoutes.map((r) => Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: const Color(0xFF6EE7B7)),
                              ),
                              child: Text(
                                r,
                                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF047857)),
                              ),
                            )).toList(),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Location & Address
                  _buildSectionHeader(Icons.pin_drop, 'Campus Address'),
                  const SizedBox(height: 8),
                  Text(
                    address,
                    style: const TextStyle(fontSize: 13, color: Color(0xFF475569)),
                  ),
                  const SizedBox(height: 30),
                ],
              ),
            ),
          ),
        ],
      ),

      // Sticky Bottom Bar with Call, WhatsApp and Admission Enquiry Button
      bottomNavigationBar: Container(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 18),
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.08),
              blurRadius: 10,
              offset: const Offset(0, -4),
            ),
          ],
        ),
        child: Row(
          children: [
            // Call button
            InkWell(
              onTap: () => _launchCall(phone),
              borderRadius: BorderRadius.circular(10),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFBFDBFE)),
                ),
                child: const Icon(Icons.call, color: Color(0xFF2563EB), size: 20),
              ),
            ),
            const SizedBox(width: 8),

            // WhatsApp button
            InkWell(
              onTap: () => _launchWhatsApp(whatsapp, name),
              borderRadius: BorderRadius.circular(10),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: const Icon(Icons.chat_bubble_outline, color: Color(0xFF059669), size: 20),
              ),
            ),
            const SizedBox(width: 10),

            // Admission Enquiry CTA
            Expanded(
              child: SizedBox(
                height: 48,
                child: ElevatedButton.icon(
                  onPressed: _openEnquiryModal,
                  icon: const Icon(Icons.edit_note, size: 20),
                  label: const Text(
                    'Admission Enquiry',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF2563EB),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionHeader(IconData icon, String title) {
    return Row(
      children: [
        Icon(icon, size: 18, color: const Color(0xFF2563EB)),
        const SizedBox(width: 8),
        Text(
          title,
          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
        ),
      ],
    );
  }

  Widget _buildQuickInfoCard(IconData icon, String title, String value) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: [
            Icon(icon, size: 18, color: const Color(0xFF2563EB)),
            const SizedBox(height: 4),
            Text(title, style: const TextStyle(fontSize: 10, color: Color(0xFF64748B))),
            const SizedBox(height: 2),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
            ),
          ],
        ),
      ),
    );
  }
}

