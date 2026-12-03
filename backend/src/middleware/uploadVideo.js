
const multer = require('multer');

const uploadVideo = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 45 * 1024 * 1024, // 45 Mio
        files: 1,
    },

    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            'video/mp4',
            'video/webm',
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error('Format vidéo accepté : MP4 ou WebM.')
            );
        }

        callback(null, true);
    },
});

module.exports = uploadVideo;
