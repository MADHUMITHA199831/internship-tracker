const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_ROOT = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');

const FOLDERS = {
  photo: 'photos',
  resume: 'resumes',
  offer_letter: 'offer_letters',
  completion_certificate: 'certificates',
  weekly_report: 'reports',
  final_report: 'reports'
};

// Ensure all upload folders exist
Object.values(FOLDERS).forEach((folder) => {
  const dir = path.join(UPLOAD_ROOT, folder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const ALLOWED_MIME = {
  photo: ['image/png', 'image/jpeg', 'image/jpg'],
  resume: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  offer_letter: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg'],
  completion_certificate: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg'],
  weekly_report: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  final_report: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
};

function buildUploader(docType) {
  const folder = FOLDERS[docType] || 'misc';

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(UPLOAD_ROOT, folder));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = path.extname(file.originalname);
      cb(null, `${docType}-${uniqueSuffix}${ext}`);
    }
  });

  const fileFilter = (req, file, cb) => {
    const allowed = ALLOWED_MIME[docType] || [];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type for ${docType}. Allowed: PDF, DOCX, PNG, JPG`), false);
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024 }
  });
}

module.exports = { buildUploader, UPLOAD_ROOT, FOLDERS };
