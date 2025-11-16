import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/router';
import AppShell from '@/components/AppShell';
import SmartDropzone from '@/components/SmartDropzone';

import { ArrowRight, Zap, Shield, Database, Layers, FolderOpen, Upload as UploadIcon, Download } from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 20 },
  },
};

export default function Home() {
  const [stats, setStats] = useState({
    totalFiles: 0,
    totalSize: 0,
    structuredPercent: 0,
    categories: {}
  });
  const [recentFiles, setRecentFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/files/list');
        const data = await response.json();
        
        if (data.success) {
          setStats(data.statistics);
          setRecentFiles(data.files.slice(0, 5));
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
        // Set empty data if API fails
        setStats({
          totalFiles: 0,
          totalSize: 0,
          structuredPercent: 0,
          categories: {}
        });
        setRecentFiles([]);
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <AppShell>
      <motion.div 
        className="space-y-16"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section */}
        <motion.section className="text-center mb-8 pt-8" variants={itemVariants}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, type: 'spring' }}
            className="mb-6"
          >
            <div className="inline-block px-4 py-2 bg-blue-100 text-[#007AFF] rounded-full text-sm font-semibold mb-4">
              🏠 Welcome to Quantum LocalSort
            </div>
            <h1 className="text-6xl md:text-7xl font-bold tracking-tighter bg-gradient-to-r from-[#007AFF] via-[#1D1D1F] to-[#007AFF] bg-clip-text text-transparent mb-4">
              Quantum LocalSort
            </h1>
            <div className="h-1 w-24 mx-auto bg-gradient-to-r from-[#007AFF] to-transparent rounded-full mb-6" />
          </motion.div>
          
          <motion.p 
            className="text-xl md:text-2xl text-slate-600 max-w-3xl mx-auto leading-relaxed"
            variants={itemVariants}
          >
            A cognitive storage engine with intelligent deduplication, classification, and organization.
            <span className="block font-semibold text-[#007AFF] mt-2">Offline-first. Secure. Lightning fast.</span>
          </motion.p>
        </motion.section>

        {/* LocalSort Features Grid */}
        <motion.section variants={itemVariants}>
          <h2 className="text-3xl font-bold tracking-tight text-[#1D1D1F] mb-6 text-center">LocalSort Engine</h2>
          <p className="text-center text-slate-500 mb-8 max-w-2xl mx-auto">
            Every file is processed through our secure, offline-first pipeline
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 max-w-6xl mx-auto mb-8">
            <motion.div 
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-blue-50 to-white rounded-3xl border border-gray-200 p-6 shadow-sm"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg text-[#1D1D1F] mb-2">SHA256 Hashing</h3>
              <p className="text-sm text-slate-500">Streaming checksums for file integrity and deduplication</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-green-50 to-white rounded-3xl border border-gray-200 p-6 shadow-sm"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mb-4">
                <Layers className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg text-[#1D1D1F] mb-2">Deduplication</h3>
              <p className="text-sm text-slate-500">Hardlinks save storage automatically - no duplicate files</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-purple-50 to-white rounded-3xl border border-gray-200 p-6 shadow-sm"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-4">
                <Database className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg text-[#1D1D1F] mb-2">SQLite Index</h3>
              <p className="text-sm text-slate-500">Local-only metadata database with instant search</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-orange-50 to-white rounded-3xl border border-gray-200 p-6 shadow-sm"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg text-[#1D1D1F] mb-2">Atomic Moves</h3>
              <p className="text-sm text-slate-500">Safe operations with rollback and verification</p>
            </motion.div>
          </div>
        </motion.section>

        {/* Live Stats */}
        <motion.section variants={itemVariants}>
          <h2 className="text-3xl font-bold tracking-tight text-[#1D1D1F] mb-6 text-center">Live Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-8">
            <motion.div 
              whileHover={{ y: -4 }}
              className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm text-center"
            >
              <h3 className="text-4xl font-bold text-[#007AFF] mb-2">
                {loading ? '...' : stats.totalFiles.toLocaleString()}
              </h3>
              <p className="text-slate-500">Files Indexed</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -4 }}
              className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm text-center"
            >
              <h3 className="text-4xl font-bold text-green-600 mb-2">
                {loading ? '...' : formatBytes(stats.totalSize)}
              </h3>
              <p className="text-slate-500">Total Storage</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -4 }}
              className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm text-center"
            >
              <h3 className="text-4xl font-bold text-purple-600 mb-2">
                {loading ? '...' : `${stats.structuredPercent}%`}
              </h3>
              <p className="text-slate-500">Structured Data</p>
            </motion.div>
          </div>
        </motion.section>

        {/* Upload & Process Section - PROMINENT */}
        <motion.section variants={itemVariants}>
          <div className="text-center mb-8">
            <h2 className="text-4xl font-bold tracking-tight text-[#1D1D1F] mb-3 flex items-center justify-center gap-3">
              <UploadIcon className="w-10 h-10 text-[#007AFF]" />
              Upload & Process Files
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Drop files to instantly hash with SHA256, auto-classify by type, detect duplicates, and index in SQLite
            </p>
          </div>
          {/* The Dropzone */}
          { <SmartDropzone /> }

          <div className="text-center mt-6">
            <p className="text-sm text-slate-400">
              Files are organized: category → tag → date_checksum_filename
            </p>
          </div>

          {/* Storage Info */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="max-w-2xl mx-auto mt-8 bg-blue-50 rounded-2xl border border-blue-200 p-6 text-center"
          >
            <p className="text-sm text-slate-600 mb-2">
              <span className="font-semibold">📁 Storage Location:</span> ~/LocalSortStorage
            </p>
            <p className="text-xs text-slate-500">
              Your files are automatically organized into categorized folders based on file type, tags, and upload date.
            </p>
            <div className="mt-4 p-3 bg-white rounded-lg text-left text-xs font-mono text-slate-600 border border-blue-100">
              <div>📂 LocalSortStorage/</div>
              <div className="ml-4">📂 documents/ → invoices, reports, contracts</div>
              <div className="ml-4">📂 images/ → photos, screenshots</div>
              <div className="ml-4">📂 spreadsheets/ → CSV, Excel files</div>
              <div className="ml-4">📂 code/ → Python, JavaScript, etc.</div>
              <div className="ml-4">📂 .localsort/ → index.sqlite (metadata database)</div>
            </div>
          </motion.div>
        </motion.section>

        {/* Upload & Retrieve Quick Action Cards */}
        <motion.section variants={itemVariants}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Upload Card */}
            <motion.div 
              whileHover={{ y: -6, scale: 1.02 }}
              className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl p-8 shadow-xl cursor-pointer text-white relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="relative">
                <UploadIcon className="w-12 h-12 mb-4" />
                <h3 className="text-2xl font-bold mb-2">Upload Files</h3>
                <p className="text-blue-100 mb-4">
                  Drop files above or click to browse. Each file is:
                </p>
                <ul className="space-y-2 text-sm text-blue-100">
                  <li>✓ SHA256 hashed for integrity</li>
                  <li>✓ Auto-classified by type</li>
                  <li>✓ Deduplicated to save space</li>
                  <li>✓ Indexed in SQLite database</li>
                </ul>
                <div className="mt-6 inline-block px-4 py-2 bg-white/20 rounded-full text-sm font-semibold">
                  {stats.totalFiles} files indexed
                </div>
              </div>
            </motion.div>

            {/* Retrieve Card */}
            <motion.div 
              whileHover={{ y: -6, scale: 1.02 }}
              onClick={() => router.push('/files')}
              className="bg-gradient-to-br from-green-500 to-green-600 rounded-3xl p-8 shadow-xl cursor-pointer text-white relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="relative">
                <FolderOpen className="w-12 h-12 mb-4" />
                <h3 className="text-2xl font-bold mb-2">Browse & Retrieve</h3>
                <p className="text-green-100 mb-4">
                  Access all your indexed files with powerful tools:
                </p>
                <ul className="space-y-2 text-sm text-green-100">
                  <li>✓ Search by name, category, or tag</li>
                  <li>✓ Filter by type (structured/unstructured)</li>
                  <li>✓ View file details & checksums</li>
                  <li>✓ Open files directly from browser</li>
                </ul>
                <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full text-sm font-semibold">
                  Open File Browser
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          </div>
        </motion.section>

        {/* Recent Files */}
        {recentFiles.length > 0 && (
          <motion.section variants={itemVariants}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold tracking-tight text-[#1D1D1F]">Recent Files</h2>
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={() => router.push('/files')}
                className="px-4 py-2 bg-[#007AFF] text-white font-semibold rounded-xl hover:shadow-lg transition-all flex items-center gap-2"
              >
                View All Files
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
            <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
              <div className="space-y-3">
                {recentFiles.map((file: any, idx) => (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => router.push('/files')}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-transparent rounded-lg hover:bg-blue-50/70 transition-colors cursor-pointer group"
                  >
                    <div className="flex-1">
                      <p className="font-semibold text-[#1D1D1F] group-hover:text-[#007AFF] transition-colors">
                        {file.original_path.split('/').pop()}
                      </p>
                      <p className="text-sm text-slate-500">
                        {file.category} • {Array.isArray(file.tags) ? file.tags.join(', ') : 'general'} • {formatBytes(file.size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        file.is_structured ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {file.is_structured ? 'Structured' : 'Unstructured'}
                      </span>
                      {file.is_reference && (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                          Deduplicated
                        </span>
                      )}
                      <Download className="w-4 h-4 text-slate-400 group-hover:text-[#007AFF] transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t border-gray-100 text-center">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  onClick={() => router.push('/files')}
                  className="inline-flex items-center gap-2 text-[#007AFF] font-semibold hover:underline"
                >
                  Browse all {stats.totalFiles} files in File Browser
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}

        {/* Empty State - No Files Yet */}
        {recentFiles.length === 0 && !loading && (
          <motion.section variants={itemVariants}>
            <div className="max-w-2xl mx-auto bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl border border-gray-200 p-12 text-center">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                <UploadIcon className="w-8 h-8 text-[#007AFF]" />
              </div>
              <h3 className="text-2xl font-bold text-[#1D1D1F] mb-3">Ready to Start</h3>
              <p className="text-slate-600 mb-6">
                Upload your first file to see LocalSort in action!<br/>
                SHA256 hashing, deduplication, and smart classification await.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="px-6 py-3 bg-[#007AFF] text-white font-semibold rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <UploadIcon className="w-5 h-5" />
                  Upload Files
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => router.push('/files')}
                  className="px-6 py-3 bg-white text-[#007AFF] font-semibold rounded-xl border-2 border-[#007AFF] hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <FolderOpen className="w-5 h-5" />
                  Open File Browser
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}

        {/* Welcome Section */}
        <motion.section 
          className="text-center py-12"
          variants={itemVariants}
        >
          <h2 className="text-3xl font-bold tracking-tight text-[#1D1D1F] mb-4">Welcome to Your File Processing Hub</h2>
          <p className="text-slate-600 text-lg max-w-2xl mx-auto">
            Upload, analyze, and manage your documents with intelligent data extraction and organization.
          </p>
        </motion.section>
      </motion.div>

      {/* Time Travel Control Bar */}

    </AppShell>
  );
}
