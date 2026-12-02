const express = require('express');

const {
    getSports,
    createSport,
    updateSport,
    deleteSport,
} = require('../controllers/sportController');

const { requireAuth, requireAdmin } = require('../middleware/auth');
const uploadVideo = require('../middleware/uploadVideo');

const router = express.Router();

// Consultation publique
router.get('/', getSports);

// Administration uniquement
router.post(
    '/',
    requireAuth,
    requireAdmin,
    uploadVideo.single('video'),
    createSport
);

router.put(
    '/:id',
    requireAuth,
    requireAdmin,
    uploadVideo.single('video'),
    updateSport
);

router.delete(
    '/:id',
    requireAuth,
    requireAdmin,
    deleteSport
);

module.exports = router;