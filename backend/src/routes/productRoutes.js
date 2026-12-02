
const express = require('express');

const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} = require('../controllers/productController');

const { requireAuth, requireAdmin } = require('../middleware/auth');
const uploadModel = require('../middleware/uploadModel');

const router = express.Router();

// Routes publiques
router.get('/', getProducts);
router.get('/:id', getProductById);

// Routes administrateur uniquement
router.post(
    '/',
    requireAuth,
    requireAdmin,
    uploadModel.single('model3D'),
    createProduct
);

router.put(
    '/:id',
    requireAuth,
    requireAdmin,
    uploadModel.single('model3D'),
    updateProduct
);

router.delete('/:id', requireAuth, requireAdmin, deleteProduct);

module.exports = router;
