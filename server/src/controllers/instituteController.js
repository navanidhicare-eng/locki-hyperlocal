const db = require('../data/db');
const { createNotificationInternal } = require('./notificationController');

function ensureInstituteCollection() {
  if (!Array.isArray(db.data.institutes) || db.data.institutes.length === 0) {
    db.data.institutes = [
      {
        id: 'inst_chaitanya_chodavaram',
        name: 'Sri Chaitanya Junior College',
        teluguName: 'శ్రీ చైతన్య జూనియర్ కళాశాల',
        category: 'cat_education',
        subCategory: 'Junior & Degree Colleges',
        type: 'college',
        badge: 'TOP RANKER',
        affiliation: 'Board of Intermediate Education, AP (BIEAP)',
        medium: 'English Medium',
        establishedYear: '2012',
        address: 'Station Road, Near RTC Complex, Chodavaram, AP 531036',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        location: { latitude: 17.8286, longitude: 82.9377 },
        contactPhone: '9010737882',
        whatsappPhone: '9010737882',
        email: 'admissions.chodavaram@srichaitanya.net',
        principalName: 'P. V. Ramana Rao, M.Sc, M.Ed',
        rating: 4.8,
        reviewCount: 94,
        verified: true,
        partnerId: 'prov_demo_partner',
        images: [
          'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=80'
        ],
        about: 'Sri Chaitanya Junior College Chodavaram provides premier coaching for IIT-JEE, NEET, and EAMCET along with standard intermediate education. With dedicated study hours, experienced faculty, and high state ranks.',
        courses: [
          'Intermediate MPC (IIT-JEE & EAMCET Focus)',
          'Intermediate BiPC (NEET & Medical Orientation)',
          'Intermediate MEC (Economics & Commerce)',
          'Intermediate CEC (Civil Services Foundation)'
        ],
        facilities: [
          '🚌 College Bus Transport to all Mandals',
          '🏢 AC Digital Classrooms & Projectors',
          '🔬 Physics, Chemistry & Biology Labs',
          '📚 Extensive Library & Study Material',
          '🛡️ 24/7 CCTV & Campus Security'
        ],
        busRoutes: [
          'Chodavaram Town & Station Road',
          'Govada & Sugar Factory',
          'Vaddadi & Gowripatnam',
          'Rolugunta & Madugula',
          'Anakapalli Bypass',
          'Ravikamatham'
        ],
        createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 'inst_gdc_chodavaram',
        name: 'Government Degree College, Chodavaram',
        teluguName: 'ప్రభుత్వ డిగ్రీ కళాశాల, చోడవరం',
        category: 'cat_education',
        subCategory: 'Junior & Degree Colleges',
        type: 'college',
        badge: 'GOVT NAAC B',
        affiliation: 'Affiliated to Andhra University, Visakhapatnam',
        medium: 'English & Telugu Medium',
        establishedYear: '1981',
        address: 'College Road, Near Government Hospital, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        location: { latitude: 17.8315, longitude: 82.9342 },
        contactPhone: '9848012345',
        whatsappPhone: '9848012345',
        email: 'gdcchodavaram@gmail.com',
        principalName: 'Dr. K. Srinivasa Rao, Ph.D',
        rating: 4.5,
        reviewCount: 68,
        verified: true,
        partnerId: '',
        images: [
          'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&auto=format&fit=crop&q=80'
        ],
        about: 'Government Degree College Chodavaram is an accredited institution providing affordable higher education to rural and town students with full scholarship support, NSS, sports and career guidance.',
        courses: [
          'B.Sc (Maths, Physics, Computer Science)',
          'B.Sc (Chemistry, Botany, Zoology - CBZ)',
          'B.Com (Computer Applications & E-Commerce)',
          'B.A (History, Economics, Politics - HEP)',
          'BBA (Bachelor of Business Administration)'
        ],
        facilities: [
          '🎓 Full Jagananna Vidya Deevena & Scholarships',
          '🏢 5-Acre Spacious Lush Green Campus',
          '💻 APSSDC Skill Hub & Computer Centre',
          '⚽ Cricket & Volleyball Sports Ground',
          '📖 District Central Branch Library Access'
        ],
        busRoutes: [
          'Connected by all RTC Town and Palle Velugu Buses'
        ],
        createdAt: new Date(Date.now() - 3600000 * 72).toISOString()
      },
      {
        id: 'inst_bhashyam_chodavaram',
        name: 'Bhashyam Blooms High School',
        teluguName: 'భాష్యం బ్లూమ్స్ హైస్కూల్',
        category: 'cat_education',
        subCategory: 'Schools (State & CBSE)',
        type: 'school',
        badge: '100% RESULTS',
        affiliation: 'Recognized by Govt. of Andhra Pradesh (SSC / State Board)',
        medium: 'English Medium',
        establishedYear: '2015',
        address: 'Bypass Road, Opp. Reliance Petrol Pump, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        location: { latitude: 17.8241, longitude: 82.9311 },
        contactPhone: '9010737882',
        whatsappPhone: '9010737882',
        email: 'chodavaram@bhashyam.in',
        principalName: 'M. S. Sarma, M.A, B.Ed',
        rating: 4.7,
        reviewCount: 112,
        verified: true,
        partnerId: 'prov_demo_partner',
        images: [
          'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80'
        ],
        about: 'Bhashyam Blooms Chodavaram offers quality foundational education with innovative STEM learning, smart class animations, Olympiad coaching, and safe transportation for every student.',
        courses: [
          'Pre-Primary: Nursery, LKG, UKG (Activity-based)',
          'Primary: 1st to 5th Class (Concept Foundation)',
          'Middle & High School: 6th to 10th Class (SSC IIT Foundation)'
        ],
        facilities: [
          '🚌 GPS-tracked School Buses with Female Attendant',
          '🖥️ Smart Class Digiboards in every classroom',
          '🔬 Child-friendly Science & Robotics Lab',
          '🥋 Karate, Yoga, Dance & Music Activities',
          '💧 RO Mineral Water & Clean Hygienic Washrooms'
        ],
        busRoutes: [
          'Chodavaram Town Door-to-Door',
          'Vaddadi, Gowripatnam, Govada',
          'Ravikamatham & K.J. Puram Villages',
          'Dandigopala Puram & Buchayyeta'
        ],
        createdAt: new Date(Date.now() - 3600000 * 96).toISOString()
      },
      {
        id: 'inst_sanketika_poly',
        name: 'Sanketika Polytechnic & ITI Institute',
        teluguName: 'సాంకేతిక పాలిటెక్నిక్ & ఐటీఐ కాలేజ్',
        category: 'cat_education',
        subCategory: 'Technical & Professional',
        type: 'technical',
        badge: '100% PLACEMENTS',
        affiliation: 'SBTET Andhra Pradesh & AICTE Approved',
        medium: 'English Medium',
        establishedYear: '2008',
        address: 'Anakapalli - Chodavaram Highway, Near Toll Plaza',
        mandal: 'Anakapalli',
        district: 'Anakapalli',
        location: { latitude: 17.7012, longitude: 82.9984 },
        contactPhone: '9885544332',
        whatsappPhone: '9885544332',
        email: 'admissions@sanketikapoly.edu.in',
        principalName: 'Er. N. Murali Krishna, M.Tech',
        rating: 4.6,
        reviewCount: 82,
        verified: true,
        partnerId: '',
        images: [
          'https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80'
        ],
        about: 'Premier technical diploma institute with state-of-the-art machinery, mechanical workshops, CAD/CAM computer labs, and guaranteed placements in steel, manufacturing and IT industries.',
        courses: [
          'Diploma in Mechanical Engineering (DME - 3 Years)',
          'Diploma in Electrical & Electronics (DEEE - 3 Years)',
          'Diploma in Computer Engineering (DCME - 3 Years)',
          'Diploma in Civil Engineering (DCE - 3 Years)',
          'ITI Electrician & Fitter Trades (2 Years)'
        ],
        facilities: [
          '🏭 Full Industrial Lathe & Welding Workshops',
          '🤝 Campus Placements in Visakhapatnam Pharma & Steel',
          '🚌 Dedicated Buses from Chodavaram & Anakapalli',
          '🏢 Boys & Girls On-Campus Hostels',
          '📜 SBTET Exam Center'
        ],
        busRoutes: [
          'Anakapalli Town & Railway Station',
          'Chodavaram, Govada, Vaddadi',
          'Munagapaka & Kasimkota',
          'Yellamanchili & Parawada SEZ'
        ],
        createdAt: new Date(Date.now() - 3600000 * 120).toISOString()
      },
      {
        id: 'inst_srimedha_coaching',
        name: 'Sri Medha Tuitions & Computer Academy',
        teluguName: 'శ్రీ మేధ ట్యూషన్స్ & కంప్యూటర్ అకాడమీ',
        category: 'cat_education',
        subCategory: 'Coaching & Computer Institutes',
        type: 'coaching',
        badge: 'POPULAR',
        affiliation: 'Govt. Registered Skill Centre',
        medium: 'English & Telugu',
        establishedYear: '2018',
        address: 'Opp. State Bank of India, Main Road, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        location: { latitude: 17.8290, longitude: 82.9365 },
        contactPhone: '9440123456',
        whatsappPhone: '9440123456',
        email: 'srimedha.chodavaram@gmail.com',
        principalName: 'B. Jagadeesh Kumar, M.Sc (Maths)',
        rating: 4.9,
        reviewCount: 140,
        verified: true,
        partnerId: 'prov_demo_partner',
        images: [
          'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&auto=format&fit=crop&q=80'
        ],
        about: 'Sri Medha is the leading tuition and skill coaching center in Chodavaram. Special batches for 10th class Maths & Science, Intermediate MPC tuitions, plus certified DTP, Tally and Spoken English courses.',
        courses: [
          '10th Class All Subjects Daily Tuitions & Test Series',
          'Intermediate 1st & 2nd Year Maths 1A/1B & Physics',
          'DTP, PGDCA & MS Office Certified Computer Course',
          'Tally Prime with GST for Commerce Students',
          'Spoken English & Personality Development Batches'
        ],
        facilities: [
          '❄️ Air-Cooled Modern Classrooms',
          '💻 1-to-1 Practical Computer Workstations',
          '📝 Comprehensive Printed Study Materials',
          '📈 Weekly Grand Tests & SMS Reports to Parents',
          '⏰ Morning 6 AM to Evening 8:30 PM Flexible Batches'
        ],
        busRoutes: [
          'Centrally Located in Chodavaram (Walkable from RTC Bus Stand)'
        ],
        createdAt: new Date(Date.now() - 3600000 * 144).toISOString()
      }
    ];
    db.save();
  }

  // Ensure institute_inquiries collection
  if (!Array.isArray(db.data.institute_inquiries) || db.data.institute_inquiries.length === 0) {
    db.data.institute_inquiries = [
      {
        id: 'inq_101',
        instituteId: 'inst_chaitanya_chodavaram',
        instituteName: 'Sri Chaitanya Junior College',
        partnerId: 'prov_demo_partner',
        studentName: 'K. Sai Tarun',
        parentName: 'K. Satyanarayana',
        phone: '9848123456',
        desiredCourse: 'Intermediate MPC (IIT-JEE)',
        currentClass: '10th Class Completed',
        village: 'Vaddadi',
        message: 'Looking for college bus facility and fee structure for Day Scholar.',
        status: 'new',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
      },
      {
        id: 'inq_102',
        instituteId: 'inst_bhashyam_chodavaram',
        instituteName: 'Bhashyam Blooms High School',
        partnerId: 'prov_demo_partner',
        studentName: 'P. Ananya',
        parentName: 'P. Prasad',
        phone: '9010737882',
        desiredCourse: '6th Class Admission',
        currentClass: '5th Class',
        village: 'Chodavaram Town',
        message: 'Need info regarding admission test date and books syllabus.',
        status: 'contacted',
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
      }
    ];
    db.save();
  }

  // Ensure cat_education in categories
  if (Array.isArray(db.data.categories)) {
    const existingIdx = db.data.categories.findIndex(c => c.id === 'cat_education');
    const educationCategory = {
      id: 'cat_education',
      name: 'Colleges & Schools',
      icon: 'graduation-cap',
      color: '#2563EB',
      description: 'Schools, Junior & Degree Colleges, Polytechnic, ITI & Coaching Centers',
      servicesCount: 24,
      active: true,
      businessType: 'education',
      subCategories: [
        {
          id: 'sub_edu_colleges',
          name: 'Junior & Degree Colleges',
          description: 'Intermediate MPC/BiPC, B.Sc, B.Com, Degree & PG Colleges',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_edu_schools',
          name: 'Schools (State & CBSE)',
          description: 'Play Schools, Primary & High Schools (Nursery to 10th Class)',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_edu_technical',
          name: 'Technical & Professional',
          description: 'Engineering (B.Tech), Polytechnic Diploma, ITI & Nursing',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_edu_coaching',
          name: 'Coaching & Computer Institutes',
          description: 'School Tuitions, Spoken English, DTP/Tally & Competitive Exams',
          hasChildCategories: false,
          childCategories: []
        }
      ],
      iconUrl: 'http://localhost:5000/uploads/categories/education_cap.png'
    };

    if (existingIdx >= 0) {
      db.data.categories[existingIdx] = { ...db.data.categories[existingIdx], ...educationCategory };
    } else {
      db.data.categories.push(educationCategory);
    }
    db.save();
  }
}

// 1. Get all institutes with filtering
exports.getInstitutes = (req, res) => {
  try {
    ensureInstituteCollection();
    let items = db.data.institutes || [];

    const { subCategory, type, mandal, search, partnerId } = req.query;

    if (partnerId) {
      items = items.filter(i => i.partnerId === partnerId);
    }

    if (subCategory && subCategory !== 'All') {
      items = items.filter(i => (i.subCategory || '').toLowerCase() === subCategory.toLowerCase());
    }

    if (type && type !== 'all') {
      items = items.filter(i => (i.type || '').toLowerCase() === type.toLowerCase());
    }

    if (mandal && mandal !== 'All') {
      items = items.filter(i => (i.mandal || '').toLowerCase() === mandal.toLowerCase());
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(i =>
        (i.name || '').toLowerCase().includes(q) ||
        (i.teluguName || '').toLowerCase().includes(q) ||
        (i.subCategory || '').toLowerCase().includes(q) ||
        (i.affiliation || '').toLowerCase().includes(q) ||
        (i.address || '').toLowerCase().includes(q) ||
        (i.mandal || '').toLowerCase().includes(q) ||
        (i.courses || []).some(c => c.toLowerCase().includes(q)) ||
        (i.busRoutes || []).some(b => b.toLowerCase().includes(q))
      );
    }

    res.json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (err) {
    console.error('[getInstitutes Error]', err);
    res.status(500).json({ success: false, message: 'Server error retrieving institutes' });
  }
};

// 2. Get single institute by ID
exports.getInstituteById = (req, res) => {
  try {
    ensureInstituteCollection();
    const inst = (db.data.institutes || []).find(i => i.id === req.params.id);
    if (!inst) {
      return res.status(404).json({ success: false, message: 'Institute not found' });
    }

    res.json({ success: true, data: inst });
  } catch (err) {
    console.error('[getInstituteById Error]', err);
    res.status(500).json({ success: false, message: 'Server error retrieving institute' });
  }
};

// 3. Create institute
exports.createInstitute = (req, res) => {
  try {
    ensureInstituteCollection();

    const newInst = {
      id: `inst_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: req.body.name || 'New Institute',
      teluguName: req.body.teluguName || req.body.name,
      category: 'cat_education',
      subCategory: req.body.subCategory || 'Junior & Degree Colleges',
      type: req.body.type || 'college',
      badge: req.body.badge || 'VERIFIED',
      affiliation: req.body.affiliation || '',
      medium: req.body.medium || 'English Medium',
      establishedYear: req.body.establishedYear || new Date().getFullYear().toString(),
      address: req.body.address || '',
      mandal: req.body.mandal || 'Chodavaram',
      district: req.body.district || 'Anakapalli',
      location: req.body.location || { latitude: 17.8286, longitude: 82.9377 },
      contactPhone: req.body.contactPhone || req.body.phone || '9010737882',
      whatsappPhone: req.body.whatsappPhone || req.body.phone || '9010737882',
      email: req.body.email || '',
      principalName: req.body.principalName || '',
      rating: 4.8,
      reviewCount: 1,
      verified: true,
      partnerId: req.body.partnerId || '',
      images: Array.isArray(req.body.images) && req.body.images.length > 0 ? req.body.images : [
        'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80'
      ],
      about: req.body.about || 'Welcome to our institution.',
      courses: Array.isArray(req.body.courses) ? req.body.courses : (req.body.courses ? [req.body.courses] : []),
      facilities: Array.isArray(req.body.facilities) ? req.body.facilities : [
        '🚌 College / School Bus Facility',
        '🏢 Digital Classrooms',
        '🔬 Laboratories',
        '📚 Library & Study Hall'
      ],
      busRoutes: Array.isArray(req.body.busRoutes) ? req.body.busRoutes : ['Chodavaram Town', 'Vaddadi', 'Govada'],
      createdAt: new Date().toISOString()
    };

    db.data.institutes.unshift(newInst);
    db.save();

    res.status(201).json({ success: true, message: 'Institute registered successfully', data: newInst });
  } catch (err) {
    console.error('[createInstitute Error]', err);
    res.status(500).json({ success: false, message: 'Failed to create institute' });
  }
};

// 4. Update institute
exports.updateInstitute = (req, res) => {
  try {
    ensureInstituteCollection();
    const idx = (db.data.institutes || []).findIndex(i => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Institute not found' });
    }

    db.data.institutes[idx] = {
      ...db.data.institutes[idx],
      ...req.body,
      updatedAt: new Date().toISOString()
    };

    db.save();
    res.json({ success: true, message: 'Institute updated successfully', data: db.data.institutes[idx] });
  } catch (err) {
    console.error('[updateInstitute Error]', err);
    res.status(500).json({ success: false, message: 'Failed to update institute' });
  }
};

// 5. Delete institute
exports.deleteInstitute = (req, res) => {
  try {
    ensureInstituteCollection();
    const idx = (db.data.institutes || []).findIndex(i => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Institute not found' });
    }

    const removed = db.data.institutes.splice(idx, 1)[0];
    db.save();
    res.json({ success: true, message: 'Institute deleted successfully', data: removed });
  } catch (err) {
    console.error('[deleteInstitute Error]', err);
    res.status(500).json({ success: false, message: 'Failed to delete institute' });
  }
};

// 6. Submit student admission enquiry
exports.submitInquiry = (req, res) => {
  try {
    ensureInstituteCollection();

    const inst = (db.data.institutes || []).find(i => i.id === req.params.id);

    const newInquiry = {
      id: `inq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      instituteId: req.params.id,
      instituteName: inst ? inst.name : (req.body.instituteName || 'Institute'),
      partnerId: inst ? (inst.partnerId || '') : '',
      studentName: req.body.studentName || 'Student',
      parentName: req.body.parentName || '',
      phone: req.body.phone || '',
      desiredCourse: req.body.desiredCourse || '',
      currentClass: req.body.currentClass || '',
      village: req.body.village || '',
      message: req.body.message || '',
      status: 'new', // 'new' | 'contacted' | 'admitted' | 'closed'
      createdAt: new Date().toISOString()
    };

    db.data.institute_inquiries.unshift(newInquiry);
    db.save();

    // Create In-App notification for partner
    if (newInquiry.partnerId) {
      try {
        createNotificationInternal({
          title: '🎓 New Admission Enquiry!',
          message: `${newInquiry.studentName} from ${newInquiry.village || 'nearby'} applied for ${newInquiry.desiredCourse} at ${newInquiry.instituteName}`,
          type: 'admission_enquiry',
          targetRole: 'provider',
          recipientId: newInquiry.partnerId,
          data: { inquiryId: newInquiry.id, instituteId: newInquiry.instituteId }
        });
      } catch (ne) {
        // ignore notification error
      }
    }

    // Emit realtime socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('NEW_INSTITUTE_INQUIRY', newInquiry);
    }

    res.status(201).json({
      success: true,
      message: 'Admission enquiry submitted successfully! The institute will contact you shortly.',
      data: newInquiry
    });
  } catch (err) {
    console.error('[submitInquiry Error]', err);
    res.status(500).json({ success: false, message: 'Failed to submit admission enquiry' });
  }
};

// 7. Get inquiries for a partner
exports.getInquiriesByPartner = (req, res) => {
  try {
    ensureInstituteCollection();
    const { partnerId } = req.params;
    let inqs = db.data.institute_inquiries || [];

    // Filter by partnerId, or by institutes belonging to this partner
    const myInstituteIds = (db.data.institutes || [])
      .filter(i => i.partnerId === partnerId)
      .map(i => i.id);

    inqs = inqs.filter(q => q.partnerId === partnerId || myInstituteIds.includes(q.instituteId));

    res.json({ success: true, count: inqs.length, data: inqs });
  } catch (err) {
    console.error('[getInquiriesByPartner Error]', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve partner inquiries' });
  }
};

// 8. Update inquiry status
exports.updateInquiryStatus = (req, res) => {
  try {
    ensureInstituteCollection();
    const idx = (db.data.institute_inquiries || []).findIndex(q => q.id === req.params.inquiryId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    const { status, note } = req.body;
    if (status) db.data.institute_inquiries[idx].status = status;
    if (note) db.data.institute_inquiries[idx].note = note;
    db.data.institute_inquiries[idx].updatedAt = new Date().toISOString();

    db.save();
    res.json({ success: true, message: 'Inquiry status updated', data: db.data.institute_inquiries[idx] });
  } catch (err) {
    console.error('[updateInquiryStatus Error]', err);
    res.status(500).json({ success: false, message: 'Failed to update inquiry status' });
  }
};

// 9. Get all inquiries (Admin)
exports.getAllInquiries = (req, res) => {
  try {
    ensureInstituteCollection();
    res.json({
      success: true,
      count: (db.data.institute_inquiries || []).length,
      data: db.data.institute_inquiries || []
    });
  } catch (err) {
    console.error('[getAllInquiries Error]', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve all inquiries' });
  }
};

// 10. Upsert institute by business profile
exports.upsertInstituteByBusiness = (req, res) => {
  try {
    ensureInstituteCollection();
    const {
      businessId,
      partnerId,
      name,
      subCategory,
      affiliation,
      medium,
      address,
      mandal,
      district,
      contactPhone,
      whatsappPhone,
      email,
      about,
      courses,
      facilities,
      busRoutes,
      images
    } = req.body;

    if (!businessId && !partnerId) {
      return res.status(400).json({ success: false, message: 'businessId or partnerId required' });
    }

    let existingIdx = (db.data.institutes || []).findIndex(i =>
      (businessId && (i.businessId === businessId || i.id === businessId || i.id === `inst_${businessId}`)) ||
      (partnerId && i.partnerId === partnerId && (!i.businessId || i.businessId === businessId)) ||
      (name && i.name.toLowerCase() === name.toLowerCase())
    );

    if (existingIdx !== -1) {
      // Update existing institute
      const current = db.data.institutes[existingIdx];
      db.data.institutes[existingIdx] = {
        ...current,
        businessId: businessId || current.businessId,
        partnerId: partnerId || current.partnerId,
        name: name || current.name,
        subCategory: subCategory || current.subCategory || 'Junior & Degree Colleges',
        affiliation: affiliation !== undefined ? affiliation : (current.affiliation || 'Board of Intermediate Education / University'),
        medium: medium !== undefined ? medium : (current.medium || 'English Medium'),
        address: address !== undefined ? address : (current.address || 'Chodavaram, Anakapalli'),
        mandal: mandal || current.mandal || 'Chodavaram',
        district: district || current.district || 'Anakapalli',
        contactPhone: contactPhone || current.contactPhone || '9010737882',
        whatsappPhone: whatsappPhone || current.whatsappPhone || contactPhone || '9010737882',
        email: email !== undefined ? email : current.email,
        about: about !== undefined ? about : current.about,
        courses: Array.isArray(courses) ? courses : current.courses,
        facilities: Array.isArray(facilities) ? facilities : current.facilities,
        busRoutes: Array.isArray(busRoutes) ? busRoutes : current.busRoutes,
        images: Array.isArray(images) && images.length > 0 ? images : current.images,
        updatedAt: new Date().toISOString()
      };

      // Also ensure business status in provider is approved
      (db.data.providers || []).forEach(p => {
        if (Array.isArray(p.businesses)) {
          p.businesses.forEach(b => {
            if (b.id === businessId) {
              b.status = 'approved';
              if (name) b.name = name;
              if (name) b.businessName = name;
              if (images && images.length > 0) b.shopPhotoUrl = images[0];
            }
          });
        }
      });

      db.save();
      return res.json({ success: true, message: 'Institute updated successfully', data: db.data.institutes[existingIdx] });
    }

    // Create brand new institute
    const newInst = {
      id: `inst_${businessId || Date.now()}`,
      businessId: businessId || '',
      partnerId: partnerId || '',
      name: name || 'New Institute',
      category: 'cat_education',
      subCategory: subCategory || 'Junior & Degree Colleges',
      type: 'college',
      badge: 'TOP ACCREDITED',
      affiliation: affiliation || 'Board of Intermediate Education, AP',
      medium: medium || 'English Medium',
      establishedYear: new Date().getFullYear().toString(),
      address: address || 'Chodavaram, Anakapalli',
      mandal: mandal || 'Chodavaram',
      district: district || 'Anakapalli',
      location: { latitude: 17.8286, longitude: 82.9377 },
      contactPhone: contactPhone || '9010737882',
      whatsappPhone: whatsappPhone || contactPhone || '9010737882',
      email: email || '',
      rating: 4.9,
      reviewCount: 30,
      verified: true,
      images: Array.isArray(images) && images.length > 0 ? images : [
        'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80'
      ],
      about: about || 'Premier educational institution providing standard quality education, experienced faculty, and complete student care.',
      courses: Array.isArray(courses) && courses.length > 0 ? courses : [
        'Intermediate MPC (IIT-JEE & EAMCET)',
        'Intermediate BiPC (NEET Orientation)',
        'Degree B.Sc & B.Com'
      ],
      facilities: Array.isArray(facilities) && facilities.length > 0 ? facilities : [
        '🚌 College Bus Transport to all Mandals',
        '🏢 AC Digital Classrooms',
        '🔬 Physics, Chemistry & Biology Labs',
        '📚 Extensive Library & Study Hall'
      ],
      busRoutes: Array.isArray(busRoutes) && busRoutes.length > 0 ? busRoutes : [
        'Chodavaram Town & Station Road',
        'Vaddadi, Gowripatnam',
        'Govada, Sugar Factory'
      ],
      createdAt: new Date().toISOString()
    };

    db.data.institutes.unshift(newInst);

    // Auto-approve this business in provider's profile
    (db.data.providers || []).forEach(p => {
      if (Array.isArray(p.businesses)) {
        p.businesses.forEach(b => {
          if (b.id === businessId) {
            b.status = 'approved';
            if (name) b.name = name;
            if (name) b.businessName = name;
            if (images && images.length > 0) b.shopPhotoUrl = images[0];
          }
        });
      }
    });

    db.save();
    return res.status(201).json({ success: true, message: 'Institute registered and published to Customer App', data: newInst });
  } catch (err) {
    console.error('[upsertInstituteByBusiness Error]', err);
    res.status(500).json({ success: false, message: 'Failed to save institute' });
  }
};

// 11. Get institute for active business
exports.getInstituteByBusiness = (req, res) => {
  try {
    ensureInstituteCollection();
    const { businessId } = req.params;
    let inst = (db.data.institutes || []).find(i =>
      i.businessId === businessId ||
      i.id === businessId ||
      i.id === `inst_${businessId}` ||
      (i.partnerId && i.partnerId === businessId)
    );

    if (!inst) {
      // Check if business has a matching name in providers
      let bizName = '';
      (db.data.providers || []).forEach(p => {
        if (Array.isArray(p.businesses)) {
          p.businesses.forEach(b => {
            if (b.id === businessId) bizName = (b.businessName || b.name || '').toLowerCase();
          });
        }
      });
      if (bizName) {
        inst = (db.data.institutes || []).find(i => (i.name || '').toLowerCase().includes(bizName) || bizName.includes((i.name || '').toLowerCase()));
      }
    }

    res.json({ success: true, data: inst || null });
  } catch (err) {
    console.error('[getInstituteByBusiness Error]', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve institute' });
  }
};
