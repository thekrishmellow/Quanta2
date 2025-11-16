import { motion } from 'framer-motion';
import AppShell from '@/components/AppShell';
import { LineChart, Network, Share2, Zap, Compass, BarChart3 } from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 },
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

export default function Graph() {
  return (
    <AppShell>
      <motion.div
        className="space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.section variants={itemVariants}>
          <h1 className="text-5xl font-bold tracking-tight text-[#1D1D1F] mb-4 flex items-center gap-3">
            <LineChart className="w-10 h-10 text-[#007AFF]" />
            Knowledge Graph
          </h1>
          <p className="text-lg text-slate-500">Visualize connections between your documents and ideas</p>
        </motion.section>

        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-lg transition-shadow">
            <Network className="w-6 h-6 text-[#007AFF] mb-3" />
            <h3 className="font-semibold text-[#1D1D1F] mb-1">4,239</h3>
            <p className="text-sm text-slate-500">Nodes</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-lg transition-shadow">
            <Share2 className="w-6 h-6 text-[#007AFF] mb-3" />
            <h3 className="font-semibold text-[#1D1D1F] mb-1">12,847</h3>
            <p className="text-sm text-slate-500">Connections</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-lg transition-shadow">
            <Zap className="w-6 h-6 text-[#007AFF] mb-3" />
            <h3 className="font-semibold text-[#1D1D1F] mb-1">92%</h3>
            <p className="text-sm text-slate-500">Density</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-lg transition-shadow">
            <LineChart className="w-6 h-6 text-[#007AFF] mb-3" />
            <h3 className="font-semibold text-[#1D1D1F] mb-1">8</h3>
            <p className="text-sm text-slate-500">Communities</p>
          </div>
        </motion.div>

        <motion.div variants={itemVariants}>
          <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
            <div className="flex items-center justify-center h-96 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl border-2 border-dashed border-blue-200">
              <div className="text-center">
                <Compass className="w-16 h-16 text-blue-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-[#1D1D1F] mb-2">Graph Visualization</h3>
                <p className="text-slate-500 mb-4">Interactive knowledge graph will be displayed here</p>
                <div className="flex items-center justify-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-sm text-slate-600">Documents</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <span className="text-sm text-slate-600">Concepts</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-slate-600">Connections</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
            <h3 className="text-xl font-semibold text-[#1D1D1F] mb-4">Top Nodes</h3>
            <ul className="space-y-3">
              {['Quantum Computing', 'Machine Learning', 'Neural Networks', 'Data Science', 'AI Ethics'].map((node, i) => (
                <motion.li 
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-transparent rounded-lg hover:bg-blue-50/70 transition-colors cursor-pointer"
                >
                  <span className="font-medium text-[#1D1D1F]">{node}</span>
                  <span className="text-sm text-slate-500">{Math.floor(Math.random() * 200) + 50} connections</span>
                </motion.li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
            <h3 className="text-xl font-semibold text-[#1D1D1F] mb-4">Graph Settings</h3>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded" />
                <span className="text-[#1D1D1F] font-medium">Show labels</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded" />
                <span className="text-[#1D1D1F] font-medium">Enable physics</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="rounded" />
                <span className="text-[#1D1D1F] font-medium">Show clusters</span>
              </label>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AppShell>
  );
}
