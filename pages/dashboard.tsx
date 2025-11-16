import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import DashboardBentoGrid from '../components/DashboardBentoGrid';
import KnowledgeGraph from '../components/KnowledgeGraph';
import { LayoutDashboard, TrendingUp, BarChart3, HardDrive, FileText, Database, Clock, Zap } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalFiles: 0,
    totalTables: 0,
    totalSize: 0,
    recentUploads: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  async function fetchDashboardStats() {
    try {
      // Fetch file statistics
      const filesResponse = await fetch('/api/files/list');
      const filesData = await filesResponse.json();
      
      // Fetch table statistics  
      const tablesResponse = await fetch('/api/data/tables');
      const tablesData = await tablesResponse.json();

      if (filesData.success && tablesData.success) {
        const totalSize = filesData.files.reduce((sum: number, file: any) => sum + (file.size || 0), 0);
        const recentUploads = filesData.files.filter((file: any) => {
          const uploadDate = new Date(file.uploaded_at);
          const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
          return uploadDate > oneDayAgo;
        }).length;

        setStats({
          totalFiles: filesData.files.length,
          totalTables: tablesData.tables.length,
          totalSize,
          recentUploads
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold text-[#1D1D1F] mb-2 flex items-center gap-3">
              <LayoutDashboard className="text-blue-600" size={36} />
              Dashboard
            </h1>
            <p className="text-slate-600">
              Overview of your file processing and data analysis
            </p>
          </div>
          
          <button
            onClick={fetchDashboardStats}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all transform hover:scale-105"
          >
            <TrendingUp className="w-5 h-5" />
            Refresh Stats
          </button>
        </motion.div>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
            <p className="mt-4 text-slate-600">Loading dashboard...</p>
          </div>
        ) : (
          <>
            {/* Quick Stats Cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-3xl p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <FileText className="w-10 h-10 opacity-80" />
                  <span className="text-blue-100 text-sm font-medium">Total Files</span>
                </div>
                <h3 className="text-3xl font-bold mb-1">{stats.totalFiles}</h3>
                <p className="text-blue-100 text-sm">Processed documents</p>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-3xl p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <Database className="w-10 h-10 opacity-80" />
                  <span className="text-green-100 text-sm font-medium">Data Tables</span>
                </div>
                <h3 className="text-3xl font-bold mb-1">{stats.totalTables}</h3>
                <p className="text-green-100 text-sm">Extracted datasets</p>
              </div>

              <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-3xl p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <HardDrive className="w-10 h-10 opacity-80" />
                  <span className="text-purple-100 text-sm font-medium">Storage Used</span>
                </div>
                <h3 className="text-2xl font-bold mb-1">{formatBytes(stats.totalSize)}</h3>
                <p className="text-purple-100 text-sm">Total file size</p>
              </div>

              <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-3xl p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <Clock className="w-10 h-10 opacity-80" />
                  <span className="text-orange-100 text-sm font-medium">Recent</span>
                </div>
                <h3 className="text-3xl font-bold mb-1">{stats.recentUploads}</h3>
                <p className="text-orange-100 text-sm">Last 24 hours</p>
              </div>
            </motion.div>

            {/* Main Dashboard Content */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              {/* Dashboard Grid - 2/3 width */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="xl:col-span-2"
              >
                <div className="bg-white rounded-3xl shadow-lg border border-gray-200/50 p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <BarChart3 className="text-blue-600" size={24} />
                    <h2 className="text-2xl font-bold text-[#1D1D1F]">Analytics Overview</h2>
                  </div>
                  <DashboardBentoGrid />
                </div>
              </motion.div>

              {/* Knowledge Graph - 1/3 width */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="xl:col-span-1"
              >
                <div className="bg-white rounded-3xl shadow-lg border border-gray-200/50 p-6 h-full">
                  <div className="flex items-center gap-3 mb-6">
                    <Zap className="text-purple-600" size={24} />
                    <h2 className="text-2xl font-bold text-[#1D1D1F]">Knowledge Graph</h2>
                  </div>
                  <div className="h-96">
                    <KnowledgeGraph />
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Action Cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-3xl p-6 border border-slate-200">
                <FileText className="w-12 h-12 text-slate-600 mb-4" />
                <h3 className="text-xl font-bold text-slate-800 mb-2">Upload Files</h3>
                <p className="text-slate-600 mb-4">Drop documents to automatically extract and analyze data</p>
                <a
                  href="/"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors"
                >
                  Go to Upload
                </a>
              </div>

              <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-3xl p-6 border border-slate-200">
                <Database className="w-12 h-12 text-slate-600 mb-4" />
                <h3 className="text-xl font-bold text-slate-800 mb-2">Browse Data</h3>
                <p className="text-slate-600 mb-4">Explore extracted tables and datasets from your files</p>
                <a
                  href="/data"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors"
                >
                  View Data
                </a>
              </div>

              <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-3xl p-6 border border-slate-200">
                <BarChart3 className="w-12 h-12 text-slate-600 mb-4" />
                <h3 className="text-xl font-bold text-slate-800 mb-2">Analyze JSON</h3>
                <p className="text-slate-600 mb-4">Create database schemas from JSON data structures</p>
                <a
                  href="/json-editor"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-colors"
                >
                  JSON Analyzer
                </a>
              </div>
            </motion.div>
          </>
        )}
      </div>
    </AppShell>
  );
}
