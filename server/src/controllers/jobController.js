const db = require('../data/db');
const { createNotificationInternal } = require('./notificationController');

function ensureJobCollection() {
  // 1. Ensure cat_jobs in categories
  if (Array.isArray(db.data.categories)) {
    const existingIdx = db.data.categories.findIndex(c => c.id === 'cat_jobs');
    const jobsCategory = {
      id: 'cat_jobs',
      name: 'Local Jobs & Vacancies',
      teluguName: 'స్థానిక ఉద్యోగాలు & పనివాళ్ళు',
      icon: 'briefcase',
      color: '#0D9488',
      description: 'Shop helpers, drivers, delivery boys, computer operators & technicians',
      servicesCount: 16,
      active: true,
      businessType: 'jobs',
      subCategories: [
        {
          id: 'sub_jobs_retail',
          name: 'Shop & Retail Sales',
          description: 'Kirana helpers, medical stores, cloth shops & sales boys/girls',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_jobs_drivers',
          name: 'Drivers & Delivery Staff',
          description: 'Bike delivery boys, car/auto drivers, tractor & van drivers',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_jobs_office',
          name: 'Office, DTP & Accounts',
          description: 'Computer operators, Tally accountants, receptionist & data entry',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_jobs_technicians',
          name: 'Technicians & Workshop Helpers',
          description: 'Electricians, mechanics, AC repair assistants & welding workers',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_jobs_hotel',
          name: 'Hotel, Tea & Restaurant Staff',
          description: 'Cooks, kitchen helpers, waiters & tea masters',
          hasChildCategories: false,
          childCategories: []
        },
        {
          id: 'sub_jobs_general',
          name: 'General Helpers & Labour',
          description: 'Loading workers, warehouse helpers, farm & domestic helpers',
          hasChildCategories: false,
          childCategories: []
        }
      ],
      iconUrl: 'http://localhost:5000/uploads/categories/local_jobs.png'
    };

    if (existingIdx >= 0) {
      db.data.categories[existingIdx] = { ...db.data.categories[existingIdx], ...jobsCategory };
    } else {
      db.data.categories.push(jobsCategory);
    }
  }

  // 2. Ensure jobs collection with realistic seed jobs
  if (!Array.isArray(db.data.jobs) || db.data.jobs.length === 0) {
    db.data.jobs = [
      {
        id: 'job_seed_1',
        title: 'Kirana & Supermarket Sales Boy / Helper',
        teluguTitle: 'కిరాణా షాపు సేల్స్‌బాయ్ / హెల్పర్ కావలెను',
        category: 'cat_jobs',
        subCategory: 'Shop & Retail Sales',
        employerName: 'Sri Venkateswara Super Store',
        employerType: 'shop',
        jobType: 'Full-Time',
        salaryType: 'monthly',
        salaryMin: 9000,
        salaryMax: 12000,
        salaryDisplay: '₹9,000 - ₹12,000 / month',
        location: 'Station Road, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        qualification: '10th Pass or Fail (Basic reading required)',
        experience: 'Freshers or Experienced',
        workTimings: '8:30 AM - 8:30 PM (Lunch break included)',
        openingsCount: 2,
        genderPreference: 'Male',
        contactPhone: '9010737882',
        contactWhatsapp: '9010737882',
        description: 'Urgent requirement for sales boy in grocery supermarket. Duties include arranging products, assisting customers and packing. Free tea and lunch provided.',
        postedBy: 'customer',
        userId: 'cust_seed_1',
        status: 'active',
        viewsCount: 48,
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: 'job_seed_2',
        title: 'Car Driver (Commercial / Travel Agency)',
        teluguTitle: 'ట్రావెల్స్‌కి అనుభవజ్ఞుడైన కార్ డ్రైవర్ కావలెను',
        category: 'cat_jobs',
        subCategory: 'Drivers & Delivery Staff',
        employerName: 'Loki Cabs & Car Travels',
        employerType: 'business',
        jobType: 'Full-Time',
        salaryType: 'monthly',
        salaryMin: 14000,
        salaryMax: 18000,
        salaryDisplay: '₹14,000 - ₹18,000 / month + Bata',
        location: 'RTC Complex Road, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        qualification: 'Valid 4-Wheeler Driving License (Badge preferred)',
        experience: '2+ Years driving experience',
        workTimings: 'Flexible Shifts',
        openingsCount: 1,
        genderPreference: 'Male',
        contactPhone: '9848012345',
        contactWhatsapp: '9848012345',
        description: 'Looking for a reliable driver for local and outstation trips in Swift Dzire and Innova. Clean driving record and punctuality required. Daily batta provided on long trips.',
        postedBy: 'customer',
        userId: 'cust_seed_2',
        status: 'active',
        viewsCount: 65,
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
      },
      {
        id: 'job_seed_3',
        title: 'Computer DTP & Tally Operator',
        teluguTitle: 'కంప్యూటర్ DTP & Tally అకౌంటెంట్ కావలెను',
        category: 'cat_jobs',
        subCategory: 'Office, DTP & Accounts',
        employerName: 'Sree Sai Graphics & Accounting Services',
        employerType: 'office',
        jobType: 'Full-Time',
        salaryType: 'monthly',
        salaryMin: 10000,
        salaryMax: 15000,
        salaryDisplay: '₹10,000 - ₹15,000 / month',
        location: 'Opp. State Bank of India, Main Road, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        qualification: 'Inter / Degree with MS Office & Telugu Typing knowledge',
        experience: 'Freshers or 1 Year Experience',
        workTimings: '9:30 AM - 7:00 PM',
        openingsCount: 1,
        genderPreference: 'Male / Female',
        contactPhone: '9440123456',
        contactWhatsapp: '9440123456',
        description: 'Need computer operator for Telugu/English typing, wedding card designing and basic billing. Pleasant working environment.',
        postedBy: 'customer',
        userId: 'cust_seed_3',
        status: 'active',
        viewsCount: 82,
        createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 'job_seed_4',
        title: 'Bike Mechanic Assistant / Electrician Helper',
        teluguTitle: 'టూ-వీలర్ మెకానిక్ హెల్పర్ / అసిస్టెంట్ కావలెను',
        category: 'cat_jobs',
        subCategory: 'Technicians & Workshop Helpers',
        employerName: 'Auto Care Multi-brand Workshop',
        employerType: 'workshop',
        jobType: 'Full-Time',
        salaryType: 'monthly',
        salaryMin: 8000,
        salaryMax: 11000,
        salaryDisplay: '₹8,000 - ₹11,000 / month',
        location: 'Bypass Road, Chodavaram',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        qualification: 'No formal qualification required (Willingness to learn)',
        experience: 'Freshers welcome (Free training provided)',
        workTimings: '9:00 AM - 8:00 PM',
        openingsCount: 2,
        genderPreference: 'Male',
        contactPhone: '9885544332',
        contactWhatsapp: '9885544332',
        description: 'Great opportunity for young energetic boys who want to learn motorcycle repair, oil change, tyre service and electrical troubleshooting under master mechanics.',
        postedBy: 'customer',
        userId: 'cust_seed_4',
        status: 'active',
        viewsCount: 39,
        createdAt: new Date(Date.now() - 3600000 * 72).toISOString()
      },
      {
        id: 'job_seed_5',
        title: 'Tiffin Center Master & Assistant Cook',
        teluguTitle: 'టిఫిన్ సెంటర్ దోశ మాస్టర్ & హెల్పర్ కావలెను',
        category: 'cat_jobs',
        subCategory: 'Hotel, Tea & Restaurant Staff',
        employerName: 'Sri Balaji Tiffin & Tea Point',
        employerType: 'hotel',
        jobType: 'Daily Wage',
        salaryType: 'daily',
        salaryMin: 500,
        salaryMax: 700,
        salaryDisplay: '₹500 - ₹700 / day (Daily Payment)',
        location: 'Gowripatnam Road, Vaddadi',
        mandal: 'Chodavaram',
        district: 'Anakapalli',
        qualification: 'Experience in making Dosas, Idli and Chutneys',
        experience: '1+ Year experience in tiffin making',
        workTimings: '5:30 AM - 12:30 PM (Morning Half-Day)',
        openingsCount: 1,
        genderPreference: 'Any',
        contactPhone: '9010737882',
        contactWhatsapp: '9010737882',
        description: 'Morning tiffin master needed for fast-paced road-side tiffin center. Daily cash payment, morning food and tea provided.',
        postedBy: 'customer',
        userId: 'cust_seed_5',
        status: 'active',
        viewsCount: 51,
        createdAt: new Date(Date.now() - 3600000 * 96).toISOString()
      }
    ];
  }

  db.save();
}

// 1. Get all jobs with filters
exports.getJobs = (req, res) => {
  try {
    ensureJobCollection();
    let items = db.data.jobs || [];

    const { subCategory, jobType, mandal, search, status, userId } = req.query;

    if (userId) {
      items = items.filter(j => j.userId === userId);
    }

    if (status && status !== 'all') {
      items = items.filter(j => (j.status || 'active').toLowerCase() === status.toLowerCase());
    } else if (!userId) {
      // By default show active jobs only for public browsing
      items = items.filter(j => (j.status || 'active').toLowerCase() === 'active');
    }

    if (subCategory && subCategory !== 'All') {
      items = items.filter(j => (j.subCategory || '').toLowerCase() === subCategory.toLowerCase());
    }

    if (jobType && jobType !== 'all') {
      items = items.filter(j => (j.jobType || '').toLowerCase() === jobType.toLowerCase());
    }

    if (mandal && mandal !== 'All') {
      items = items.filter(j => (j.mandal || '').toLowerCase() === mandal.toLowerCase());
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(j =>
        (j.title || '').toLowerCase().includes(q) ||
        (j.teluguTitle || '').toLowerCase().includes(q) ||
        (j.subCategory || '').toLowerCase().includes(q) ||
        (j.employerName || '').toLowerCase().includes(q) ||
        (j.location || '').toLowerCase().includes(q) ||
        (j.mandal || '').toLowerCase().includes(q) ||
        (j.qualification || '').toLowerCase().includes(q) ||
        (j.description || '').toLowerCase().includes(q)
      );
    }

    res.json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (err) {
    console.error('[getJobs Error]', err);
    res.status(500).json({ success: false, message: 'Server error retrieving jobs' });
  }
};

// 2. Get single job by ID
exports.getJobById = (req, res) => {
  try {
    ensureJobCollection();
    const job = (db.data.jobs || []).find(j => j.id === req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job posting not found' });
    }

    // Increment view count
    job.viewsCount = (job.viewsCount || 0) + 1;
    db.save();

    res.json({ success: true, data: job });
  } catch (err) {
    console.error('[getJobById Error]', err);
    res.status(500).json({ success: false, message: 'Server error retrieving job' });
  }
};

// 3. Create job posting (Employer / Shop Owner)
exports.createJob = (req, res) => {
  try {
    ensureJobCollection();

    const {
      title,
      teluguTitle,
      subCategory,
      employerName,
      employerType,
      jobType,
      salaryType,
      salaryMin,
      salaryMax,
      salaryDisplay,
      location,
      mandal,
      district,
      qualification,
      experience,
      workTimings,
      openingsCount,
      genderPreference,
      contactPhone,
      contactWhatsapp,
      description,
      userId
    } = req.body;

    if (!title || !employerName || !contactPhone) {
      return res.status(400).json({
        success: false,
        message: 'Job title, employer name, and contact phone are required'
      });
    }

    const minSal = Number(salaryMin) || 0;
    const maxSal = Number(salaryMax) || 0;
    const sType = salaryType || 'monthly';
    const computedDisplay = salaryDisplay || (
      maxSal > minSal
        ? `₹${minSal.toLocaleString('en-IN')} - ₹${maxSal.toLocaleString('en-IN')} / ${sType === 'daily' ? 'day' : 'month'}`
        : (minSal > 0 ? `₹${minSal.toLocaleString('en-IN')} / ${sType === 'daily' ? 'day' : 'month'}` : 'Salary Negotiable')
    );

    const newJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title,
      teluguTitle: teluguTitle || title,
      category: 'cat_jobs',
      subCategory: subCategory || 'Shop & Retail Sales',
      employerName,
      employerType: employerType || 'shop',
      jobType: jobType || 'Full-Time',
      salaryType: sType,
      salaryMin: minSal,
      salaryMax: maxSal,
      salaryDisplay: computedDisplay,
      location: location || 'Chodavaram Town',
      mandal: mandal || 'Chodavaram',
      district: district || 'Anakapalli',
      qualification: qualification || 'Any Qualification',
      experience: experience || 'Freshers or Experienced',
      workTimings: workTimings || 'General Shifts',
      openingsCount: Number(openingsCount) || 1,
      genderPreference: genderPreference || 'Any',
      contactPhone,
      contactWhatsapp: contactWhatsapp || contactPhone,
      description: description || 'Please contact directly for interview and joining details.',
      postedBy: 'customer',
      userId: userId || 'cust_anonymous',
      status: 'active',
      viewsCount: 1,
      createdAt: new Date().toISOString()
    };

    db.data.jobs.unshift(newJob);
    db.save();

    // Broadcast realtime event
    const io = req.app.get('io');
    if (io) {
      io.emit('NEW_LOCAL_JOB_POSTED', newJob);
    }

    res.status(201).json({
      success: true,
      message: 'Job vacancy posted successfully! Local candidates can now view and call you.',
      data: newJob
    });
  } catch (err) {
    console.error('[createJob Error]', err);
    res.status(500).json({ success: false, message: 'Failed to post job' });
  }
};

// 4. Update job posting
exports.updateJob = (req, res) => {
  try {
    ensureJobCollection();
    const idx = (db.data.jobs || []).findIndex(j => j.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    db.data.jobs[idx] = {
      ...db.data.jobs[idx],
      ...req.body,
      updatedAt: new Date().toISOString()
    };

    db.save();
    res.json({ success: true, message: 'Job updated successfully', data: db.data.jobs[idx] });
  } catch (err) {
    console.error('[updateJob Error]', err);
    res.status(500).json({ success: false, message: 'Failed to update job' });
  }
};

// 5. Delete job posting
exports.deleteJob = (req, res) => {
  try {
    ensureJobCollection();
    const idx = (db.data.jobs || []).findIndex(j => j.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const removed = db.data.jobs.splice(idx, 1)[0];
    db.save();
    res.json({ success: true, message: 'Job deleted successfully', data: removed });
  } catch (err) {
    console.error('[deleteJob Error]', err);
    res.status(500).json({ success: false, message: 'Failed to delete job' });
  }
};

