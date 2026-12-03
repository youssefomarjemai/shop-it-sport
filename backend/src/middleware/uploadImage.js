const multer = require('multer');

const uploadImage = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 45 * 1024 * 1024,
        files: 2,
        fields: 6,
        parts: 8,
    },

    fileFilter: (req, file, callback) => {
        const validImage =
            file.fieldname === 'imageFile' &&
            /\.(jpe?g|png|webp)$/i.test(file.originalname) &&
            ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);

        const validModel =
            file.fieldname === 'model3D' &&
            file.originalname.toLowerCase().endsWith('.glb') &&
            ['model/gltf-binary', 'application/octet-stream'].includes(
                file.mimetype
            );

        if (!validImage && !validModel) {
            const error = new Error(
                file.fieldname === 'imageFile'
                    ? 'Format invalide : utilisez JPG, JPEG, PNG ou WEBP.'
                    : 'Format invalide : veuillez sélectionner un fichier GLB.'
            );
            error.status = 400;
            return callback(error);
        }

        callback(null, true);
    },
}).fields([
    { name: 'model3D', maxCount: 1 },
    { name: 'imageFile', maxCount: 1 },
]);

module.exports = uploadImage;
