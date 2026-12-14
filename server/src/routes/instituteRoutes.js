const express = require('express');
const router = express.Router();
const instituteController = require('../controllers/instituteController');

// Inquiries (specific routes before :id)
router.get('/inquiries/all', instituteController.getAllInquiries);
router.get('/inquiries/partner/:partnerId', instituteController.getInquiriesByPartner);
router.put('/inquiries/:inquiryId/status', instituteController.updateInquiryStatus);

// Business-Institute Integration
router.post('/upsert-by-business', instituteController.upsertInstituteByBusiness);
router.get('/by-business/:businessId', instituteController.getInstituteByBusiness);

// Institutes CRUD
router.get('/', instituteController.getInstitutes);
router.get('/:id', instituteController.getInstituteById);
router.post('/', instituteController.createInstitute);
router.put('/:id', instituteController.updateInstitute);
router.delete('/:id', instituteController.deleteInstitute);

// Submit Inquiry for Institute
router.post('/:id/inquiries', instituteController.submitInquiry);

module.exports = router;

