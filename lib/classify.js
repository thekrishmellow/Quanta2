const path = require('path');

// Extension to category mapping
const CATEGORY_MAP = {
  // Documents
  pdf: 'documents',
  doc: 'documents',
  docx: 'documents',
  txt: 'documents',
  rtf: 'documents',
  odt: 'documents',
  
  // Spreadsheets
  xlsx: 'spreadsheets',
  xls: 'spreadsheets',
  csv: 'spreadsheets',
  
  // Images
  jpg: 'images',
  jpeg: 'images',
  png: 'images',
  gif: 'images',
  svg: 'images',
  webp: 'images',
  bmp: 'images',
  
  // Videos
  mp4: 'video',
  mov: 'video',
  avi: 'video',
  mkv: 'video',
  webm: 'video',
  
  // Audio
  mp3: 'audio',
  wav: 'audio',
  flac: 'audio',
  m4a: 'audio',
  
  // Code
  js: 'code',
  ts: 'code',
  jsx: 'code',
  tsx: 'code',
  py: 'code',
  java: 'code',
  cpp: 'code',
  c: 'code',
  go: 'code',
  rs: 'code',
  php: 'code',
  rb: 'code',
  
  // Data
  json: 'json',
  xml: 'data',
  yaml: 'data',
  yml: 'data',
  
  // Archives
  zip: 'archives',
  rar: 'archives',
  '7z': 'archives',
  tar: 'archives',
  gz: 'archives',
};

// Structured file extensions based on Classification Matrix
const STRUCTURED_EXTENSIONS = new Set([
  // Tabular data - organized in rows/columns
  'sql', 'csv', 'xlsx', 'xls', 'tsv',
  // Hierarchical data - strict syntax/hierarchy (Key-Value pairs)
  'json', 'xml', 'yaml', 'yml'
]);

// Unstructured file extensions based on Classification Matrix
const UNSTRUCTURED_EXTENSIONS = new Set([
  // Free-form text documents
  'pdf', 'docx', 'doc', 'txt', 'rtf', 'odt',
  // Binary media data
  'jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp',
  'mp4', 'mov', 'avi', 'mkv', 'webm',
  'mp3', 'wav', 'flac', 'm4a',
  // Presentation/formatting focused
  'html', 'htm', 'md', 'markdown'
]);

// Classification reasoning
const CLASSIFICATION_REASONS = {
  'sql': 'Organized in rows/columns; highly searchable',
  'csv': 'Organized in rows/columns; highly searchable',
  'xlsx': 'Organized in rows/columns; highly searchable',
  'xls': 'Organized in rows/columns; highly searchable',
  'tsv': 'Organized in rows/columns; highly searchable',
  'json': 'Follows a strict syntax/hierarchy (Key-Value pairs)',
  'xml': 'Follows a strict syntax/hierarchy (Key-Value pairs)',
  'yaml': 'Follows a strict syntax/hierarchy (Key-Value pairs)',
  'yml': 'Follows a strict syntax/hierarchy (Key-Value pairs)',
  'pdf': 'Free-form text; difficult to query programmatically',
  'docx': 'Free-form text; difficult to query programmatically',
  'doc': 'Free-form text; difficult to query programmatically',
  'txt': 'Free-form text; difficult to query programmatically',
  'rtf': 'Free-form text; difficult to query programmatically',
  'jpg': 'Binary media data; requires processing to extract meaning',
  'jpeg': 'Binary media data; requires processing to extract meaning',
  'png': 'Binary media data; requires processing to extract meaning',
  'gif': 'Binary media data; requires processing to extract meaning',
  'mp4': 'Binary media data; requires processing to extract meaning',
  'mp3': 'Binary media data; requires processing to extract meaning',
  'html': 'Presentation/formatting focused rather than data storage',
  'htm': 'Presentation/formatting focused rather than data storage',
  'md': 'Presentation/formatting focused rather than data storage',
  'markdown': 'Presentation/formatting focused rather than data storage'
};

// Tag keywords for semantic classification
const TAG_KEYWORDS = {
  invoice: ['invoice', 'bill', 'payment', 'receipt'],
  resume: ['resume', 'cv', 'curriculum'],
  contract: ['contract', 'agreement', 'terms'],
  report: ['report', 'analysis', 'summary'],
  presentation: ['presentation', 'slides', 'deck'],
  tax: ['tax', '1040', 'w2', 'w-2'],
  backup: ['backup', 'bak', 'copy'],
  screenshot: ['screenshot', 'screen', 'capture'],
  client: ['client', 'customer'],
  general: []
};

function classifyFile(filename, checksum) {
  const ext = path.extname(filename).toLowerCase().replace('.', '');
  const basename = path.basename(filename, path.extname(filename)).toLowerCase();
  
  // Determine category
  const category = CATEGORY_MAP[ext] || 'unknown';
  
  // Determine if structured based on Classification Matrix
  const isStructured = STRUCTURED_EXTENSIONS.has(ext);
  
  // Get classification reasoning
  const classificationReason = CLASSIFICATION_REASONS[ext] || 'Unknown file type';
  
  // Extract tags from filename
  const tags = extractTags(basename);
  
  // Determine if previewable
  const previewable = isPreviewable(ext);
  
  // Log classification for transparency
  console.log(`📋 File Classification:`);
  console.log(`   File: ${filename}`);
  console.log(`   Category: ${isStructured ? 'Structured' : 'Unstructured'}`);
  console.log(`   Reason: ${classificationReason}`);
  
  return {
    category,
    tags,
    isStructured,
    previewable,
    extension: ext,
    classificationReason
  };
}

function extractTags(filename) {
  const tags = [];
  
  for (const [tag, keywords] of Object.entries(TAG_KEYWORDS)) {
    if (keywords.length === 0) continue;
    
    for (const keyword of keywords) {
      if (filename.includes(keyword)) {
        tags.push(tag);
        break;
      }
    }
  }
  
  // Default to 'general' if no specific tags found
  if (tags.length === 0) {
    tags.push('general');
  }
  
  return tags;
}

function isPreviewable(ext) {
  const previewableExtensions = new Set([
    'pdf', 'txt', 'md', 'json', 'csv', 'xlsx', 'xls',
    'jpg', 'jpeg', 'png', 'gif', 'svg', 'webp',
    'mp4', 'mov', 'webm', 'mp3', 'wav'
  ]);
  
  return previewableExtensions.has(ext);
}

function generateStoragePath(storageRoot, category, tags, checksum, originalFilename) {
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const checksumPrefix = checksum.substring(0, 8);
  const tag = tags[0] || 'general';
  
  // Sanitize filename
  const safeFilename = originalFilename
    .replace(/[^a-z0-9.\-_ ]/gi, '_')
    .replace(/\s+/g, '_');
  
  const finalFilename = `${date}_${checksumPrefix}_${safeFilename}`;
  
  return path.join(storageRoot, category, tag, finalFilename);
}

module.exports = {
  classifyFile,
  generateStoragePath,
  extractTags,
  isPreviewable
};
