import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AppShell from '@/components/AppShell';
import { FolderOpen, FileText, Image, Video, Code, Database, Archive, Search, Download, Eye, Filter, Clock, TrendingUp, Trash2, X, RefreshCw } from 'lucide-react';

const categoryIcons: any = {
  documents: FileText,
  images: Image,
  video: Video,
  code: Code,
  spreadsheets: Database,
  archives: Archive,
  json: Database,
};

interface FileItem {
  id: number;
  original_path: string;
  managed_path: string;
  checksum: string;
  size: number;
  category: string;
  tags: string[];
  is_structured: boolean;
  is_reference: boolean;
  previewable: boolean;
  moved_at: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 20 },
  },
};

export default function FileBrowser() {
  const [files, setFiles] = useState([]);
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [structuredFilter, setStructuredFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' or 'name' or 'size'
  const [categories, setCategories] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<FileItem | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [duplicateGroups, setDuplicateGroups] = useState<any[]>([]);
  const [contentType, setContentType] = useState<string | null>(null);

  useEffect(() => {
    fetchFiles();
    const interval = setInterval(fetchFiles, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterFiles();
  }, [files, searchQuery, categoryFilter, structuredFilter, sortBy]);

  async function fetchFiles() {
    try {
      const response = await fetch('/api/files/list');
      const data = await response.json();
      
      if (data.success) {
        const filesWithParsedTags = data.files.map((f: any) => ({
          ...f,
          tags: typeof f.tags === 'string' ? JSON.parse(f.tags) : f.tags,
          isStructured: f.is_structured === 1,
          isReference: f.is_reference === 1,
        }));
        
        setFiles(filesWithParsedTags);
        
        // Extract unique categories
        const uniqueCategories = Array.from(new Set(filesWithParsedTags.map((f: any) => f.category))) as string[];
        setCategories(uniqueCategories);
        
        // Find duplicates (files with same checksum)
        findDuplicates(filesWithParsedTags);
      }
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch files:', error);
      setLoading(false);
    }
  }

  function findDuplicates(fileList: any[]) {
    const checksumMap = new Map();
    
    // Group files by checksum
    fileList.forEach(file => {
      if (!checksumMap.has(file.checksum)) {
        checksumMap.set(file.checksum, []);
      }
      checksumMap.get(file.checksum).push(file);
    });
    
    // Filter only groups with multiple files (duplicates)
    const duplicates = Array.from(checksumMap.values())
      .filter(group => group.length > 1)
      .map(group => ({
        checksum: group[0].checksum,
        count: group.length,
        files: group,
        totalSize: group.reduce((sum: number, f: any) => sum + f.size, 0),
        savedSpace: group[0].size * (group.length - 1) // Space saved by deduplication
      }));
    
    setDuplicateGroups(duplicates);
  }

  // Debug effect for content state changes
  useEffect(() => {
    if (fileContent) {
      console.log('🎨 Content state changed! Type:', contentType, 'Length:', fileContent.length);
    }
  }, [fileContent, contentType]);

  function filterFiles() {
    let filtered = files;

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter((f: any) =>
        f.original_path.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (f.tags && f.tags.some((tag: string) => tag.toLowerCase().includes(searchQuery.toLowerCase())))
      );
    }

    // Category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((f: any) => f.category === categoryFilter);
    }

    // Structured filter
    if (structuredFilter !== 'all') {
      const isStructured = structuredFilter === 'structured';
      filtered = filtered.filter((f: any) => f.isStructured === isStructured);
    }

    // Sorting
    if (sortBy === 'recent') {
      filtered.sort((a: any, b: any) => 
        new Date(b.moved_at).getTime() - new Date(a.moved_at).getTime()
      );
    } else if (sortBy === 'name') {
      filtered.sort((a: any, b: any) =>
        a.original_path.localeCompare(b.original_path)
      );
    } else if (sortBy === 'size') {
      filtered.sort((a: any, b: any) => b.size - a.size);
    }

    setFilteredFiles(filtered);
  }

  function formatBytes(bytes: number) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  async function openFile(file: any) {
    // Open file in OS file manager
    try {
      const response = await fetch('/api/files/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId: file.id })
      });
      
      if (response.ok) {
        console.log('Opening file:', file.managed_path);
      }
    } catch (error) {
      console.error('Failed to open file:', error);
      // Fallback: show path to user
      alert(`File location: ${file.managed_path}`);
    }
  }

  async function downloadFile(file: any) {
    try {
      console.log('📥 Downloading:', file.original_path);
      
      // Create a temporary link and trigger download
      const link = document.createElement('a');
      link.href = `/api/files/download?id=${file.id}`;
      link.download = file.original_path.split('/').pop() || 'download';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      console.log('✅ Download started:', file.original_path);
    } catch (error) {
      console.error('Failed to download file:', error);
      alert('Failed to download file. Please try again.');
    }
  }

  function previewFileAction(file: any) {
    setPreviewFile(file);
    setShowPreview(true);
    setFileContent(null);
    setContentType(null);
    setIsLoadingContent(false);
    console.log('👁️ Previewing:', file.original_path);
    // Automatically load content when preview opens
    setTimeout(() => {
      loadFileContent(file);
    }, 100);
  }

  const loadFileContent = async (file: FileItem) => {
    console.log('🔄 Starting content load for:', file.original_path);
    setIsLoadingContent(true);
    try {
      const response = await fetch(`/api/files/content?id=${file.id}`);
      console.log('📡 Response status:', response.status, response.statusText);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📦 Response data:', { 
          success: data.success, 
          type: data.type, 
          hasContent: !!data.content,
          contentLength: data.content?.length 
        });
        
        if (data.success) {
          // Handle different response types
          if (data.type === 'unsupported' || data.type === 'office' || data.type === 'archive') {
            // Show message for unsupported types
            alert(data.message || 'Preview not available. Please download the file to view it.');
            console.log('ℹ️  Unsupported type:', data.type, data.message);
          } else if (data.content) {
            // Show content for supported types
            console.log('✅ Setting fileContent state with', data.content.length, 'chars');
            console.log('✅ Setting contentType state to:', data.type);
            setFileContent(data.content);
            setContentType(data.type);
            console.log('✅ Content loaded:', file.original_path, 'Type:', data.type);
            console.log('📄 Content length:', data.content.length, 'characters');
            if (data.message) {
              console.log('ℹ️ ', data.message);
            }
          } else {
            console.warn('⚠️ No content in response');
            alert('Preview not available for this file type. Please download to view.');
          }
        } else {
          console.error('Failed to load content:', data.error);
          alert(data.message || data.error || 'Failed to load file content');
        }
      } else {
        const errorData = await response.json();
        console.error('Failed to load content:', errorData);
        alert(errorData.message || errorData.error || 'Failed to load file content');
      }
    } catch (error) {
      console.error('Error loading file content:', error);
      alert('Error loading file content. Please try again.');
    } finally {
      console.log('🏁 Finished loading, isLoadingContent:', false);
      setIsLoadingContent(false);
    }
  };

  const openFileContent = () => {
    if (previewFile) {
      loadFileContent(previewFile);
    }
  };

  async function deleteFile(file: any) {
    try {
      console.log('🗑️  Deleting:', file.original_path);
      
      const response = await fetch(`/api/files/delete?id=${file.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        console.log('✅ File deleted:', file.original_path);
        // Remove from UI
        setFiles(prev => prev.filter((f: any) => f.id !== file.id));
        setDeleteConfirm(null);
        
        // Refresh file list
        fetchFiles();
      } else {
        console.error('Delete failed:', data);
        alert('Failed to delete file: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to delete file:', error);
      alert('Failed to delete file. Please try again.');
    }
  }

  async function reparseFile(file: any) {
    try {
      console.log('🔄 Reparsing file:', file.original_path);
      
      const response = await fetch('/api/files/reparse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fileId: file.id })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        console.log('✅ File reparsed:', data);
        
        if (data.parsed && data.parsed.createdTables && data.parsed.createdTables.length > 0) {
          alert(`Success! Created ${data.parsed.createdTables.length} table(s):\n${data.parsed.createdTables.map((t: any) => `• ${t.tableName} (${t.rowCount} rows)`).join('\n')}\n\nGo to the Data page to view!`);
        } else {
          alert(data.message || 'No structured data found in this file.');
        }
      } else {
        console.error('Reparse failed:', data);
        alert('Failed to reparse file: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to reparse file:', error);
      alert('Failed to reparse file. Please try again.');
    }
  }

  return (
    <AppShell>
      <motion.div
        className="space-y-8 max-w-7xl mx-auto"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.section variants={itemVariants}>
          <h1 className="text-5xl font-bold tracking-tight text-[#1D1D1F] mb-4 flex items-center gap-3">
            <FolderOpen className="w-10 h-10 text-[#007AFF]" />
            File Browser
          </h1>
          <p className="text-lg text-slate-500">Browse and retrieve your indexed files</p>
        </motion.section>

        {/* Filters */}
        <motion.div variants={itemVariants} className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20"
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[#007AFF] appearance-none bg-white text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <select
              value={structuredFilter}
              onChange={(e) => setStructuredFilter(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[#007AFF] appearance-none bg-white text-sm"
            >
              <option value="all">All Types</option>
              <option value="structured">Structured</option>
              <option value="unstructured">Unstructured</option>
            </select>
          </div>

          {/* Sorting Options */}
          <div className="flex gap-2 mt-4 flex-wrap items-center">
            <button
              onClick={() => setSortBy('recent')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                sortBy === 'recent'
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-gray-100 text-slate-700 hover:bg-gray-200'
              }`}
            >
              <Clock className="w-4 h-4" />
              Recently Updated
            </button>
            <button
              onClick={() => setSortBy('name')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                sortBy === 'name'
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-gray-100 text-slate-700 hover:bg-gray-200'
              }`}
            >
              Name
            </button>
            <button
              onClick={() => setSortBy('size')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                sortBy === 'size'
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-gray-100 text-slate-700 hover:bg-gray-200'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Largest
            </button>
            
            {/* View Duplicates Button */}
            <button
              onClick={() => setShowDuplicates(true)}
              className="ml-auto px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 shadow-md"
            >
              <Database className="w-4 h-4" />
              View Duplicates
              {duplicateGroups.length > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-white/20 rounded-full text-xs">
                  {duplicateGroups.length}
                </span>
              )}
            </button>
          </div>
        </motion.div>

        {/* Results Count */}
        <motion.div variants={itemVariants} className="flex items-center justify-between">
          <p className="text-slate-500">
            Showing <span className="font-semibold text-[#007AFF]">{filteredFiles.length}</span> of {files.length} files
            {sortBy === 'recent' && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">Sorted by date</span>}
          </p>
          <button
            onClick={fetchFiles}
            className="px-4 py-2 text-[#007AFF] font-semibold hover:bg-blue-50 rounded-lg transition-colors"
          >
            Refresh
          </button>
        </motion.div>

        {/* Files List */}
        <motion.div variants={itemVariants} className="space-y-3">
          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-[#007AFF] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-500">Loading files...</p>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center">
              <FolderOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-[#1D1D1F] mb-2">No files found</h3>
              <p className="text-slate-500">Upload some files to get started!</p>
            </div>
          ) : (
            filteredFiles.map((file: any, idx) => {
              const Icon = categoryIcons[file.category] || FileText;
              return (
                <motion.div
                  key={file.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02 }}
                  className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg transition-all group"
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-6 h-6 text-[#007AFF]" />
                    </div>

                    {/* File Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg text-[#1D1D1F] truncate mb-1">
                        {file.original_path.split('/').pop()}
                      </h3>
                      <div className="flex flex-wrap gap-2 mb-2">
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg">
                          {file.category}
                        </span>
                        {file.tags && file.tags.map((tag: string) => (
                          <span key={tag} className="px-2 py-1 bg-blue-50 text-[#007AFF] text-xs font-medium rounded-lg">
                            {tag}
                          </span>
                        ))}
                        {file.isStructured && (
                          <span className="px-2 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-lg">
                            Structured
                          </span>
                        )}
                        {file.isReference && (
                          <span className="px-2 py-1 bg-orange-50 text-orange-700 text-xs font-medium rounded-lg">
                            Deduplicated
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500">
                        {formatBytes(file.size)} • {formatDate(file.moved_at)} • SHA256: {file.checksum_prefix}...
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => previewFileAction(file)}
                        className="p-2 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 transition-colors"
                        title="Preview file"
                      >
                        <Eye className="w-5 h-5" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => downloadFile(file)}
                        className="p-2 rounded-lg bg-blue-50 text-[#007AFF] hover:bg-blue-100 transition-colors"
                        title="Download file"
                      >
                        <Download className="w-5 h-5" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => reparseFile(file)}
                        className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                        title="Parse for structured data"
                      >
                        <RefreshCw className="w-5 h-5" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setDeleteConfirm(file)}
                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                        title="Delete file"
                      >
                        <Trash2 className="w-5 h-5" />
                      </motion.button>
                    </div>
                  </div>

                  {/* Full Path (collapsed) */}
                  <details className="mt-3">
                    <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-600">
                      Show full path
                    </summary>
                    <p className="text-xs text-slate-500 mt-2 font-mono bg-gray-50 p-2 rounded">
                      {file.managed_path}
                    </p>
                  </details>
                </motion.div>
              );
            })
          )}
        </motion.div>
      </motion.div>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && previewFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-purple-50 to-blue-50">
                <div>
                  <h2 className="text-2xl font-bold text-[#1D1D1F]">File Preview</h2>
                  <p className="text-slate-500 mt-1">{previewFile.original_path.split('/').pop()}</p>
                </div>
                <button
                  onClick={() => setShowPreview(false)}
                  className="p-2 rounded-full hover:bg-white/50 transition-colors"
                >
                  <X className="w-6 h-6 text-slate-600" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 overflow-auto max-h-[calc(90vh-200px)]">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Category</p>
                    <p className="font-semibold text-[#1D1D1F]">{previewFile.category}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Size</p>
                    <p className="font-semibold text-[#1D1D1F]">{formatBytes(previewFile.size)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Type</p>
                    <p className="font-semibold text-[#1D1D1F]">
                      {previewFile.is_structured ? 'Structured' : 'Unstructured'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Uploaded</p>
                    <p className="font-semibold text-[#1D1D1F]">{formatDate(previewFile.moved_at)}</p>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-slate-500 mb-1">Tags</p>
                  <div className="flex flex-wrap gap-2">
                    {previewFile.tags && previewFile.tags.map((tag: string) => (
                      <span key={tag} className="px-3 py-1 bg-blue-100 text-[#007AFF] text-sm font-medium rounded-lg">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-slate-500 mb-1">SHA256 Checksum</p>
                  <p className="font-mono text-sm text-slate-700 bg-gray-50 p-3 rounded-lg break-all">
                    {previewFile.checksum}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500 mb-1">Storage Path</p>
                  <p className="font-mono text-sm text-slate-700 bg-gray-50 p-3 rounded-lg break-all">
                    {previewFile.managed_path}
                  </p>
                </div>

                {/* Loading State */}
                {isLoadingContent && !fileContent && (
                  <div className="mt-6">
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-12 text-center border border-purple-200">
                      <div className="flex flex-col items-center gap-4">
                        <div className="relative w-16 h-16">
                          <motion.div
                            className="absolute inset-0 rounded-full border-4 border-purple-200"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                          />
                          <motion.div
                            className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 border-r-blue-500"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          />
                        </div>
                        <div>
                          <p className="text-lg font-semibold text-[#1D1D1F] mb-1">Loading Preview...</p>
                          <p className="text-sm text-slate-600">Getting file content ready for you</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* File Content Preview */}
                {fileContent && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-slate-500">File Content</p>
                      <button
                        onClick={() => setFileContent(null)}
                        className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
                      >
                        Hide Content
                      </button>
                    </div>
                    <div className="bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
                      {/* Image Preview */}
                      {contentType === 'image' && (
                        <div className="bg-white p-4">
                          <img 
                            src={fileContent} 
                            alt={previewFile.original_path}
                            className="w-full h-auto max-h-[500px] object-contain mx-auto"
                          />
                        </div>
                      )}
                      
                      {/* PDF Preview */}
                      {contentType === 'pdf' && (
                        <div className="bg-white">
                          <object
                            data={fileContent}
                            type="application/pdf"
                            className="w-full h-[700px]"
                            style={{ minHeight: '700px' }}
                          >
                            <iframe
                              src={`${fileContent}#view=FitH&toolbar=1`}
                              className="w-full h-[700px] border-0"
                              title="PDF Preview"
                              style={{ minHeight: '700px' }}
                            />
                          </object>
                          <div className="p-3 bg-gradient-to-r from-blue-50 to-purple-50 text-center border-t">
                            <p className="text-sm text-slate-700 font-medium">
                              📄 PDF Document • Scroll to view all pages • Use toolbar to zoom
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {/* Text/Code Preview */}
                      {contentType === 'text' && (
                        <div className="bg-slate-900">
                          <div className="p-3 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
                            <span className="text-xs text-slate-400 font-mono">
                              {previewFile.original_path.split('/').pop()}
                            </span>
                            <span className="text-xs text-slate-400">
                              {fileContent.split('\n').length} lines
                            </span>
                          </div>
                          <pre className="p-4 text-sm font-mono overflow-auto max-h-[500px] text-slate-100 whitespace-pre">
                            {fileContent}
                          </pre>
                        </div>
                      )}
                      
                      {/* Video Preview */}
                      {contentType === 'video' && (
                        <div className="bg-black">
                          <video 
                            src={fileContent} 
                            controls 
                            className="w-full max-h-[500px] mx-auto"
                            style={{ display: 'block' }}
                          >
                            Your browser does not support video playback.
                          </video>
                        </div>
                      )}
                      
                      {/* Audio Preview */}
                      {contentType === 'audio' && (
                        <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-8">
                          <div className="text-center mb-6">
                            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center">
                              <Database className="w-10 h-10 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-[#1D1D1F] mb-1">Audio File</h3>
                            <p className="text-sm text-slate-600">{previewFile.original_path.split('/').pop()}</p>
                          </div>
                          <audio 
                            src={fileContent} 
                            controls 
                            className="w-full max-w-md mx-auto shadow-lg rounded-lg"
                            style={{ display: 'block' }}
                          >
                            Your browser does not support audio playback.
                          </audio>
                        </div>
                      )}
                      
                      {/* Fallback for unknown content types */}
                      {!contentType && fileContent && (
                        <div className="bg-white p-8 text-center">
                          <Database className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                          <p className="text-slate-600">
                            Content loaded but display type is unclear. 
                            <br />
                            Try downloading the file instead.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {isLoadingContent && (
                  <div className="mt-6 flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#007AFF]"></div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-gray-200 flex gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => downloadFile(previewFile)}
                  className="flex-1 py-3 bg-[#007AFF] text-white rounded-xl font-semibold hover:bg-[#0056b3] transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Download File
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={openFileContent}
                  className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:from-purple-600 hover:to-blue-600 transition-colors flex items-center justify-center gap-2"
                >
                  <Eye className="w-5 h-5" />
                  {fileContent ? 'Refresh Content' : 'Open & View Content'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="bg-white rounded-3xl max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold text-[#1D1D1F] mb-2">Delete File?</h2>
                <p className="text-slate-600">
                  Are you sure you want to delete this file? This action cannot be undone.
                </p>
              </div>

              {/* Content */}
              <div className="p-6">
                <div className="bg-gray-50 p-4 rounded-xl mb-4">
                  <p className="text-sm text-slate-500 mb-1">File:</p>
                  <p className="font-semibold text-[#1D1D1F] break-all">
                    {deleteConfirm.original_path.split('/').pop()}
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="text-sm text-slate-500 mb-1">Size:</p>
                  <p className="font-semibold text-[#1D1D1F]">
                    {formatBytes(deleteConfirm.size)}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-gray-200 flex gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 bg-gray-100 text-slate-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => deleteFile(deleteConfirm)}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Duplicates Modal */}
      <AnimatePresence>
        {showDuplicates && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowDuplicates(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="bg-white rounded-3xl max-w-5xl w-full max-h-[85vh] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-[#1D1D1F] flex items-center gap-3">
                      <Database className="w-8 h-8 text-purple-600" />
                      Duplicate Files
                    </h2>
                    <p className="text-slate-500 mt-1">
                      Files with identical SHA256 checksums
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDuplicates(false)}
                    className="p-2 rounded-full hover:bg-white/50 transition-colors"
                  >
                    <X className="w-6 h-6 text-slate-600" />
                  </button>
                </div>
                
                {/* Summary */}
                {duplicateGroups.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    <div className="bg-white rounded-xl p-3">
                      <p className="text-sm text-slate-500">Duplicate Groups</p>
                      <p className="text-2xl font-bold text-purple-600">{duplicateGroups.length}</p>
                    </div>
                    <div className="bg-white rounded-xl p-3">
                      <p className="text-sm text-slate-500">Total Duplicates</p>
                      <p className="text-2xl font-bold text-pink-600">
                        {duplicateGroups.reduce((sum, group) => sum + group.count, 0)}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-3">
                      <p className="text-sm text-slate-500">Space Saved</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatBytes(duplicateGroups.reduce((sum, group) => sum + group.savedSpace, 0))}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-6 overflow-auto max-h-[calc(85vh-250px)]">
                {duplicateGroups.length === 0 ? (
                  <div className="text-center py-12">
                    <Database className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-slate-700 mb-2">
                      No Duplicates Found
                    </h3>
                    <p className="text-slate-500">
                      All your files are unique! Great job keeping things clean! 🎉
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {duplicateGroups.map((group, idx) => (
                      <motion.div
                        key={group.checksum}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="border border-gray-200 rounded-2xl overflow-hidden"
                      >
                        {/* Group Header */}
                        <div className="bg-gradient-to-r from-purple-100 to-pink-100 p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-[#1D1D1F] mb-2 flex items-center gap-2">
                                <span className="px-3 py-1 bg-purple-500 text-white rounded-lg text-sm">
                                  {group.count} copies
                                </span>
                                {group.files[0].original_path.split('/').pop()}
                              </h3>
                              <div className="flex gap-4 text-sm">
                                <span className="text-slate-600">
                                  Size: <strong>{formatBytes(group.files[0].size)}</strong>
                                </span>
                                <span className="text-green-600">
                                  Space saved: <strong>{formatBytes(group.savedSpace)}</strong>
                                </span>
                              </div>
                            </div>
                          </div>
                          <details className="mt-3">
                            <summary className="cursor-pointer text-sm text-slate-500 hover:text-slate-700">
                              Show SHA256 checksum
                            </summary>
                            <p className="mt-2 font-mono text-xs text-slate-600 bg-white p-2 rounded break-all">
                              {group.checksum}
                            </p>
                          </details>
                        </div>

                        {/* Files List */}
                        <div className="divide-y divide-gray-200">
                          {group.files.map((file: any, fileIdx: number) => {
                            const Icon = categoryIcons[file.category] || FileText;
                            return (
                              <div
                                key={file.id}
                                className="p-4 hover:bg-gray-50 transition-colors flex items-center gap-4"
                              >
                                <div className={`p-3 rounded-xl ${
                                  fileIdx === 0 ? 'bg-blue-100' : 'bg-gray-100'
                                }`}>
                                  <Icon className={`w-6 h-6 ${
                                    fileIdx === 0 ? 'text-[#007AFF]' : 'text-slate-500'
                                  }`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="font-medium text-[#1D1D1F] truncate">
                                      {file.original_path.split('/').pop()}
                                    </p>
                                    {fileIdx === 0 && (
                                      <span className="px-2 py-0.5 bg-blue-100 text-[#007AFF] text-xs font-semibold rounded">
                                        Original
                                      </span>
                                    )}
                                    {file.is_reference && (
                                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded">
                                        Reference
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm text-slate-500 truncate">
                                    {file.managed_path}
                                  </p>
                                  <div className="flex gap-2 mt-1">
                                    {file.tags && file.tags.map((tag: string) => (
                                      <span
                                        key={tag}
                                        className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded"
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => {
                                      setShowDuplicates(false);
                                      previewFileAction(file);
                                    }}
                                    className="p-2 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 transition-colors"
                                    title="Preview"
                                  >
                                    <Eye className="w-5 h-5" />
                                  </motion.button>
                                  <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => downloadFile(file)}
                                    className="p-2 rounded-lg bg-blue-50 text-[#007AFF] hover:bg-blue-100 transition-colors"
                                    title="Download"
                                  >
                                    <Download className="w-5 h-5" />
                                  </motion.button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
