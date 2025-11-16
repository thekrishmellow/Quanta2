import fs from 'fs/promises';
import path from 'path';
import { initDatabase } from '../../../lib/database.js';

export default async function handler(req, res) {
  // Disable caching to ensure fresh content every time
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ success: false, error: 'File ID required' });
  }

  try {
    const db = initDatabase();
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(id);

    if (!file) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }

    const filePath = file.managed_path;
    const fileExists = await fs.access(filePath).then(() => true).catch(() => false);

    if (!fileExists) {
      return res.status(404).json({ success: false, error: 'File not found on disk' });
    }

    const ext = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath);

    console.log(`📄 Preview request for: ${fileName} (${ext})`);

    // Image files
    const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.ico', '.tiff', '.tif'];
    if (imageExts.includes(ext)) {
      console.log('✅ Serving as image');
      const fileBuffer = await fs.readFile(filePath);
      const mimeType = getMimeType(ext);
      const base64 = fileBuffer.toString('base64');
      return res.json({ 
        success: true, 
        content: `data:${mimeType};base64,${base64}`,
        type: 'image'
      });
    }
    
    // PDF files
    if (ext === '.pdf') {
      console.log('✅ Serving as PDF');
      const fileBuffer = await fs.readFile(filePath);
      const base64 = fileBuffer.toString('base64');
      return res.json({ 
        success: true, 
        content: `data:application/pdf;base64,${base64}`,
        type: 'pdf'
      });
    }
    
    // Video files
    const videoExts = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv', '.m4v'];
    if (videoExts.includes(ext)) {
      console.log('✅ Serving as video');
      const fileBuffer = await fs.readFile(filePath);
      const mimeType = getMimeType(ext);
      const base64 = fileBuffer.toString('base64');
      return res.json({ 
        success: true, 
        content: `data:${mimeType};base64,${base64}`,
        type: 'video'
      });
    }
    
    // Audio files
    const audioExts = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'];
    if (audioExts.includes(ext)) {
      console.log('✅ Serving as audio');
      const fileBuffer = await fs.readFile(filePath);
      const mimeType = getMimeType(ext);
      const base64 = fileBuffer.toString('base64');
      return res.json({ 
        success: true, 
        content: `data:${mimeType};base64,${base64}`,
        type: 'audio'
      });
    }
    
    // Text/Code files
    const textExts = [
      '.txt', '.text', '.log', '.md', '.markdown',
      '.json', '.xml', '.csv', '.tsv',
      '.js', '.jsx', '.ts', '.tsx', '.mjs',
      '.py', '.pyc', '.java', '.cpp', '.c', '.h', '.hpp',
      '.html', '.htm', '.css', '.scss', '.sass', '.less',
      '.yml', '.yaml', '.toml', '.ini', '.conf', '.config',
      '.sh', '.bash', '.zsh', '.fish',
      '.sql', '.graphql', '.gql',
      '.go', '.rs', '.rb', '.php', '.swift', '.kt', '.scala',
      '.vue', '.svelte', '.astro',
      '.dockerfile', '.env', '.gitignore',
      '.r', '.m', '.mat'
    ];
    if (textExts.includes(ext) || !ext) {
      console.log('✅ Serving as text');
      try {
        const content = await fs.readFile(filePath, 'utf-8');
        return res.json({ 
          success: true, 
          content,
          type: 'text'
        });
      } catch (err) {
        // If UTF-8 fails, try as binary
        console.log('⚠️  UTF-8 failed, trying binary');
        const fileBuffer = await fs.readFile(filePath);
        const base64 = fileBuffer.toString('base64');
        return res.json({ 
          success: true, 
          content: `data:application/octet-stream;base64,${base64}`,
          type: 'binary',
          message: 'File contains binary data'
        });
      }
    }
    
    // Microsoft Office files (show info, not content)
    const officeExts = ['.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt'];
    if (officeExts.includes(ext)) {
      console.log('ℹ️  Office file - showing info only');
      const stats = await fs.stat(filePath);
      return res.json({ 
        success: true, 
        content: null,
        type: 'office',
        message: `This is a Microsoft Office file (${ext}). Download to view in your office application.`,
        fileInfo: {
          size: stats.size,
          created: stats.birthtime,
          modified: stats.mtime
        }
      });
    }
    
    // Archive files (show info, not content)
    const archiveExts = ['.zip', '.rar', '.7z', '.tar', '.gz', '.bz2'];
    if (archiveExts.includes(ext)) {
      console.log('ℹ️  Archive file - showing info only');
      const stats = await fs.stat(filePath);
      return res.json({ 
        success: true, 
        content: null,
        type: 'archive',
        message: `This is an archive file (${ext}). Download to extract contents.`,
        fileInfo: {
          size: stats.size,
          created: stats.birthtime,
          modified: stats.mtime
        }
      });
    }
    
    // For any other file type, try to serve as text first, then binary
    console.log('⚠️  Unknown file type, attempting text preview');
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      // Check if content looks like text (no null bytes in first 1000 chars)
      const preview = content.substring(0, 1000);
      if (preview.indexOf('\0') === -1) {
        console.log('✅ Serving unknown type as text');
        return res.json({ 
          success: true, 
          content,
          type: 'text',
          message: `Unknown file type (${ext}), displaying as text`
        });
      }
    } catch (err) {
      // Ignore and try binary
    }
    
    // Last resort: serve as binary with download suggestion
    console.log('ℹ️  Serving as binary/download only');
    const stats = await fs.stat(filePath);
    return res.json({ 
      success: true, 
      content: null,
      type: 'unsupported',
      message: `Preview not available for ${ext} files. Please download to view.`,
      fileInfo: {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      }
    });

  } catch (error) {
    console.error('Error loading file content:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to load file content',
      details: error.message 
    });
  }
}

function getMimeType(ext) {
  const mimeTypes = {
    // Images
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.tiff': 'image/tiff',
    '.tif': 'image/tiff',
    
    // Documents
    '.pdf': 'application/pdf',
    
    // Videos
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.ogg': 'video/ogg',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
    '.mkv': 'video/x-matroska',
    '.m4v': 'video/x-m4v',
    
    // Audio
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.flac': 'audio/flac',
  };
  return mimeTypes[ext] || 'application/octet-stream';
}
