const db = require('../data/db');

exports.smartSearch = (req, res) => {
  try {
    const rawQ = req.query.q || req.query.query || '';
    const q = rawQ.toLowerCase().trim();

    const categories = db.data.categories || [];
    const services = db.data.services || [];
    const rentals = db.data.rentals || [];
    const products = db.data.products || [];
    const resaleItems = db.data.resaleItems || [];
    const institutes = db.data.institutes || [];
    const jobs = db.data.jobs || [];

    // If query is empty, return popular / trending recommendations
    if (!q) {
      const trendingKeywords = [
        'Plumber',
        'Electrician',
        'AC Service',
        'Second-Hand Bikes',
        'Used Mobiles',
        'House Rental',
        'Tent House',
        'Junior Colleges',
        'Schools',
        'Water Tank Cleaning'
      ];

      const popularServices = services.slice(0, 6);
      const featuredCategories = categories.filter(c => c.active !== false).slice(0, 6);

      return res.json({
        success: true,
        query: '',
        trendingKeywords,
        services: popularServices,
        categories: featuredCategories,
        subCategories: [],
        rentals: rentals.slice(0, 4),
        products: products.slice(0, 4),
        resaleItems: resaleItems.slice(0, 4),
        totalCount: popularServices.length + featuredCategories.length
      });
    }

    // Split query into terms for smart multi-word matching
    const tokens = q.split(/\s+/).filter(Boolean);

    const matchesTokens = (text) => {
      if (!text) return false;
      const lower = text.toLowerCase();
      // Returns true if all tokens match anywhere or full phrase matches
      return tokens.every(token => lower.includes(token));
    };

    // 1. Search Services
    const matchedServices = services.filter(s =>
      matchesTokens(s.name) ||
      matchesTokens(s.description) ||
      matchesTokens(s.categoryName)
    ).slice(0, 15);

    // 2. Search Categories
    const matchedCategories = categories.filter(c =>
      c.active !== false && (
        matchesTokens(c.name) ||
        matchesTokens(c.description)
      )
    ).slice(0, 6);

    // 3. Search SubCategories & Child Categories (Deep search inside categories)
    const matchedSubCategories = [];
    for (const cat of categories) {
      if (!cat.subCategories || !Array.isArray(cat.subCategories)) continue;
      for (const sub of cat.subCategories) {
        let isMatch = matchesTokens(sub.name) || matchesTokens(sub.description);
        let matchedChild = null;

        if (!isMatch && Array.isArray(sub.childCategories)) {
          matchedChild = sub.childCategories.find(ch =>
            matchesTokens(ch.name) || matchesTokens(ch.description)
          );
          if (matchedChild) isMatch = true;
        }

        if (isMatch) {
          matchedSubCategories.push({
            id: sub.id,
            name: sub.name,
            description: sub.description || '',
            categoryId: cat.id,
            categoryName: cat.name,
            categoryColor: cat.color || '#DE4915',
            childCategory: matchedChild ? { id: matchedChild.id, name: matchedChild.name } : null
          });
        }
      }
    }

    // 4. Search Rentals / Marketplace
    const matchedRentals = rentals.filter(r =>
      matchesTokens(r.title) ||
      matchesTokens(r.description) ||
      matchesTokens(r.category) ||
      matchesTokens(r.subCategory) ||
      matchesTokens(r.location)
    ).slice(0, 10);

    // 5. Search Products / Local Stores
    const matchedProducts = products.filter(p =>
      matchesTokens(p.name) ||
      matchesTokens(p.description) ||
      matchesTokens(p.category) ||
      matchesTokens(p.storeName)
    ).slice(0, 10);

    // 6. Search Resale / Buy & Sell Items
    const matchedResale = resaleItems.filter(item =>
      matchesTokens(item.title) ||
      matchesTokens(item.description) ||
      matchesTokens(item.subCategory) ||
      matchesTokens(item.location)
    ).slice(0, 10);

    // 7. Search Colleges, Schools & Institutes
    const matchedInstitutes = institutes.filter(inst =>
      matchesTokens(inst.name) ||
      matchesTokens(inst.teluguName) ||
      matchesTokens(inst.subCategory) ||
      matchesTokens(inst.affiliation) ||
      matchesTokens(inst.address) ||
      matchesTokens(inst.mandal) ||
      (inst.courses || []).some(c => matchesTokens(c))
    ).slice(0, 10);

    // 8. Search Local Jobs & Vacancies
    const matchedJobs = jobs.filter(j =>
      (j.status || 'active').toLowerCase() === 'active' && (
        matchesTokens(j.title) ||
        matchesTokens(j.teluguTitle) ||
        matchesTokens(j.subCategory) ||
        matchesTokens(j.employerName) ||
        matchesTokens(j.location) ||
        matchesTokens(j.mandal) ||
        matchesTokens(j.qualification) ||
        matchesTokens(j.description)
      )
    ).slice(0, 10);

    // Build intelligent suggestions
    const suggestionsSet = new Set();
    matchedServices.forEach(s => suggestionsSet.add(s.name));
    matchedSubCategories.forEach(sub => suggestionsSet.add(sub.name));
    matchedCategories.forEach(c => suggestionsSet.add(c.name));
    matchedRentals.forEach(r => suggestionsSet.add(r.title));
    matchedResale.forEach(item => suggestionsSet.add(item.title));
    matchedInstitutes.forEach(inst => suggestionsSet.add(inst.name));
    matchedJobs.forEach(j => suggestionsSet.add(j.title));

    const suggestions = Array.from(suggestionsSet).slice(0, 6);

    const totalCount =
      matchedServices.length +
      matchedCategories.length +
      matchedSubCategories.length +
      matchedRentals.length +
      matchedProducts.length +
      matchedResale.length +
      matchedInstitutes.length +
      matchedJobs.length;

    return res.json({
      success: true,
      query: q,
      totalCount,
      suggestions,
      services: matchedServices,
      categories: matchedCategories,
      subCategories: matchedSubCategories.slice(0, 10),
      rentals: matchedRentals,
      products: matchedProducts,
      resaleItems: matchedResale,
      institutes: matchedInstitutes,
      jobs: matchedJobs
    });
  } catch (err) {
    console.error('[SmartSearch] Error executing search:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to perform smart search',
      error: err.message
    });
  }
};

