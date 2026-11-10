import 'package:flutter/material.dart';
import '../services/api_service.dart';

class PostJobScreen extends StatefulWidget {
  const PostJobScreen({Key? key}) : super(key: key);

  @override
  State<PostJobScreen> createState() => _PostJobScreenState();
}

class _PostJobScreenState extends State<PostJobScreen> {
  final ApiService _api = ApiService();
  final _formKey = GlobalKey<FormState>();

  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _teluguTitleController = TextEditingController();
  final TextEditingController _employerController = TextEditingController();
  final TextEditingController _salaryMinController = TextEditingController();
  final TextEditingController _salaryMaxController = TextEditingController();
  final TextEditingController _qualificationController = TextEditingController();
  final TextEditingController _experienceController = TextEditingController();
  final TextEditingController _timingsController = TextEditingController();
  final TextEditingController _openingsController = TextEditingController(text: '1');
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _whatsappController = TextEditingController();
  final TextEditingController _locationController = TextEditingController();
  final TextEditingController _descriptionController = TextEditingController();

  String _selectedSubCategory = 'Shop & Retail Sales';
  String _selectedJobType = 'Full-Time';
  String _selectedSalaryType = 'monthly';
  String _selectedGender = 'Any';
  bool _isSubmitting = false;

  final List<String> _subCategories = [
    'Shop & Retail Sales',
    'Drivers & Delivery Staff',
    'Office, DTP & Accounts',
    'Technicians & Workshop Helpers',
    'Hotel, Tea & Restaurant Staff',
    'General Helpers & Labour',
  ];

  final List<String> _jobTypes = [
    'Full-Time',
    'Part-Time',
    'Daily Wage',
  ];

  final List<String> _genders = [
    'Any',
    'Male',
    'Female',
  ];

  @override
  void initState() {
    super.initState();
    final user = _api.currentUser;
    if (user != null) {
      if (user['name'] != null) _employerController.text = user['name'].toString();
      if (user['phone'] != null) {
        _phoneController.text = user['phone'].toString();
        _whatsappController.text = user['phone'].toString();
      }
    }
    _locationController.text = '${ApiService.selectedLocationTitle}, ${ApiService.selectedLocationSubtitle}';
    _timingsController.text = '9:00 AM - 8:00 PM';
    _qualificationController.text = '10th Pass or Fail (Freshers Welcome)';
    _experienceController.text = 'Freshers or 1 Year Experience';
  }

  @override
  void dispose() {
    _titleController.dispose();
    _teluguTitleController.dispose();
    _employerController.dispose();
    _salaryMinController.dispose();
    _salaryMaxController.dispose();
    _qualificationController.dispose();
    _experienceController.dispose();
    _timingsController.dispose();
    _openingsController.dispose();
    _phoneController.dispose();
    _whatsappController.dispose();
    _locationController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _submitJob() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSubmitting = true);

    final minSal = double.tryParse(_salaryMinController.text.trim()) ?? 0;
    final maxSal = double.tryParse(_salaryMaxController.text.trim()) ?? 0;

    String salaryDisplay = '';
    if (_selectedSalaryType == 'daily') {
      salaryDisplay = maxSal > minSal
          ? '₹${minSal.toInt()} - ₹${maxSal.toInt()} / day'
          : (minSal > 0 ? '₹${minSal.toInt()} / day' : 'Daily Wage Negotiable');
    } else {
      salaryDisplay = maxSal > minSal
          ? '₹${minSal.toInt()} - ₹${maxSal.toInt()} / month'
          : (minSal > 0 ? '₹${minSal.toInt()} / month' : 'Salary Negotiable');
    }

    final payload = {
      'title': _titleController.text.trim(),
      'teluguTitle': _teluguTitleController.text.trim(),
      'subCategory': _selectedSubCategory,
      'employerName': _employerController.text.trim(),
      'employerType': 'shop',
      'jobType': _selectedJobType,
      'salaryType': _selectedSalaryType,
      'salaryMin': minSal,
      'salaryMax': maxSal,
      'salaryDisplay': salaryDisplay,
      'location': _locationController.text.trim(),
      'mandal': ApiService.selectedLocationTitle,
      'district': 'Anakapalli',
      'qualification': _qualificationController.text.trim(),
      'experience': _experienceController.text.trim(),
      'workTimings': _timingsController.text.trim(),
      'openingsCount': int.tryParse(_openingsController.text.trim()) ?? 1,
      'genderPreference': _selectedGender,
      'contactPhone': _phoneController.text.trim(),
      'contactWhatsapp': _whatsappController.text.trim().isNotEmpty ? _whatsappController.text.trim() : _phoneController.text.trim(),
      'description': _descriptionController.text.trim().isNotEmpty
          ? _descriptionController.text.trim()
          : 'Please contact directly for interview and joining details.',
      'userId': _api.currentUser?['id'] ?? 'user_${DateTime.now().millisecondsSinceEpoch}',
    };

    final result = await _api.postJob(payload);

    if (!mounted) return;
    setState(() => _isSubmitting = false);

    if (result != null && result['success'] == true) {
      showDialog(
        context: context,
        builder: (_) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Row(
            children: [
              Icon(Icons.check_circle, color: Color(0xFF0D9488)),
              SizedBox(width: 8),
              Text('Job Posted Live!'),
            ],
          ),
          content: const Text(
            'మీ ఉద్యోగ ప్రకటన విజయవంతంగా పోస్ట్ చేయబడింది! స్థానిక అభ్యర్థులు నేరుగా మీ మొబైల్‌కు కాల్ లేదా వాట్సాప్ చేయగలరు.',
            style: TextStyle(fontSize: 13, height: 1.4),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(context); // close dialog
                Navigator.pop(context, true); // return to list
              },
              child: const Text('View Jobs', style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0D9488))),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(result?['message'] ?? 'Failed to post job. Please try again.')),
      );
    }
  }

  InputDecoration _inputDeco(String hint, {String? prefixText}) {
    return InputDecoration(
      hintText: hint,
      prefixText: prefixText,
      prefixStyle: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF334155)),
      hintStyle: const TextStyle(fontSize: 12.5, color: Color(0xFF94A3B8)),
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFF0D9488), width: 1.5)),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        title,
        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: Color(0xFF334155)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0.5,
        leading: IconButton(
          icon: const Icon(Icons.close, color: Color(0xFF1E293B)),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Post a Job Vacancy (పనివాళ్ళు కావలెను)',
          style: TextStyle(color: Color(0xFF0F172A), fontSize: 16, fontWeight: FontWeight.bold),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Info Banner
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0FDFA),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFCCFBF1)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.info_outline, color: Color(0xFF0D9488), size: 20),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'మీ షాపు, దుకాణం లేదా వ్యాపారానికి పనివాళ్ళు కావాలంటే ఇక్కడ ఫ్రీగా పోస్ట్ చేయండి. స్థానిక యువత నేరుగా కాల్ చేస్తారు.',
                        style: TextStyle(fontSize: 11.5, color: Color(0xFF0F766E), height: 1.3),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // 1. Job Role Category
              _buildSectionTitle('1. Job Category / విభాగం *'),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: _subCategories.contains(_selectedSubCategory) ? _selectedSubCategory : _subCategories.first,
                    isExpanded: true,
                    items: _subCategories.map((cat) {
                      return DropdownMenuItem<String>(
                        value: cat,
                        child: Text(cat, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedSubCategory = val);
                    },
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // 2. Job Title
              _buildSectionTitle('2. Job Title / ఉద్యోగ పేరు *'),
              TextFormField(
                controller: _titleController,
                decoration: _inputDeco('e.g. Kirana Shop Helper / Delivery Boy Wanted'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter job title' : null,
              ),
              const SizedBox(height: 6),
              TextFormField(
                controller: _teluguTitleController,
                decoration: _inputDeco('e.g. కిరాణా షాపు సేల్స్‌బాయ్ కావలెను (తెలుగులో)'),
              ),
              const SizedBox(height: 16),

              // 3. Employer / Business Name
              _buildSectionTitle('3. Shop / Business / Employer Name *'),
              TextFormField(
                controller: _employerController,
                decoration: _inputDeco('e.g. Sri Balaji Supermarket & Kirana'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter business or shop name' : null,
              ),
              const SizedBox(height: 16),

              // 4. Job Type & Gender Preference
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildSectionTitle('Job Type *'),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: DropdownButtonHideUnderline(
                            child: DropdownButton<String>(
                              value: _jobTypes.contains(_selectedJobType) ? _selectedJobType : _jobTypes.first,
                              isExpanded: true,
                              items: _jobTypes.map((t) => DropdownMenuItem(value: t, child: Text(t, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)))).toList(),
                              onChanged: (v) {
                                if (v != null) setState(() => _selectedJobType = v);
                              },
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildSectionTitle('Gender *'),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: DropdownButtonHideUnderline(
                            child: DropdownButton<String>(
                              value: _genders.contains(_selectedGender) ? _selectedGender : _genders.first,
                              isExpanded: true,
                              items: _genders.map((g) => DropdownMenuItem(value: g, child: Text(g, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)))).toList(),
                              onChanged: (v) {
                                if (v != null) setState(() => _selectedGender = v);
                              },
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // 5. Salary Details
              _buildSectionTitle('5. Salary / Wage Details (జీతం) *'),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _salaryMinController,
                      keyboardType: TextInputType.number,
                      decoration: _inputDeco('Min e.g. 9000', prefixText: '₹ '),
                      validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter salary' : null,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextFormField(
                      controller: _salaryMaxController,
                      keyboardType: TextInputType.number,
                      decoration: _inputDeco('Max e.g. 12000', prefixText: '₹ '),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Radio<String>(
                    value: 'monthly',
                    groupValue: _selectedSalaryType,
                    activeColor: const Color(0xFF0D9488),
                    onChanged: (v) => setState(() => _selectedSalaryType = v!),
                  ),
                  const Text('Monthly (నెలకి)', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(width: 16),
                  Radio<String>(
                    value: 'daily',
                    groupValue: _selectedSalaryType,
                    activeColor: const Color(0xFF0D9488),
                    onChanged: (v) => setState(() => _selectedSalaryType = v!),
                  ),
                  const Text('Daily Wage (రోజుకి)', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                ],
              ),
              const SizedBox(height: 12),

              // 6. Qualifications & Experience
              _buildSectionTitle('6. Qualification & Experience'),
              TextFormField(
                controller: _qualificationController,
                decoration: _inputDeco('e.g. 10th Pass or Fail / Freshers Welcome'),
              ),
              const SizedBox(height: 8),
              TextFormField(
                controller: _experienceController,
                decoration: _inputDeco('e.g. Freshers or 1 Year Experience in Kirana'),
              ),
              const SizedBox(height: 16),

              // 7. Work Timings & Openings
              Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildSectionTitle('Working Timings *'),
                        TextFormField(
                          controller: _timingsController,
                          decoration: _inputDeco('e.g. 9:00 AM - 8:30 PM'),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildSectionTitle('Openings *'),
                        TextFormField(
                          controller: _openingsController,
                          keyboardType: TextInputType.number,
                          decoration: _inputDeco('e.g. 2'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // 8. Location & Address
              _buildSectionTitle('8. Job Work Location *'),
              TextFormField(
                controller: _locationController,
                decoration: _inputDeco('e.g. Station Road, Chodavaram Town'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter location' : null,
              ),
              const SizedBox(height: 16),

              // 9. Contact Phone & WhatsApp
              _buildSectionTitle('9. Contact Phone for Candidates *'),
              TextFormField(
                controller: _phoneController,
                keyboardType: TextInputType.phone,
                decoration: _inputDeco('10-digit mobile number', prefixText: '+91 '),
                validator: (v) => (v == null || v.trim().length < 10) ? 'Enter valid phone number' : null,
              ),
              const SizedBox(height: 8),
              TextFormField(
                controller: _whatsappController,
                keyboardType: TextInputType.phone,
                decoration: _inputDeco('WhatsApp number (Optional)', prefixText: '+91 '),
              ),
              const SizedBox(height: 16),

              // 10. Description
              _buildSectionTitle('10. Work Description / Additional Details'),
              TextFormField(
                controller: _descriptionController,
                maxLines: 3,
                decoration: _inputDeco('e.g. Duties include billing, product packing. Free lunch and tea provided.'),
              ),
              const SizedBox(height: 24),

              // Submit Button
              SizedBox(
                width: double.infinity,
                height: 50,
                child: ElevatedButton(
                  onPressed: _isSubmitting ? null : _submitJob,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0D9488),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: _isSubmitting
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Text(
                          'Publish Job Vacancy (ప్రకటన వేయండి)',
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                        ),
                ),
              ),
              const SizedBox(height: 30),
            ],
          ),
        ),
      ),
    );
  }
}

