import { motion } from 'framer-motion';
import AppShell from '@/components/AppShell';
import { Settings as SettingsIcon, Bell, Lock, Moon, Database, Users } from 'lucide-react';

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

export default function Settings() {
  return (
    <AppShell>
      <motion.div
        className="space-y-8 max-w-4xl"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.section variants={itemVariants}>
          <h1 className="text-5xl font-bold tracking-tight text-[#1D1D1F] mb-4 flex items-center gap-3">
            <SettingsIcon className="w-10 h-10 text-[#007AFF]" />
            Settings
          </h1>
          <p className="text-lg text-slate-500">Manage your Quantum preferences and account</p>
        </motion.section>

        {/* Account Settings */}
        <motion.div variants={itemVariants} className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">Account</h2>
          <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-6 border-b border-gray-100">
                <div>
                  <h3 className="text-lg font-semibold text-[#1D1D1F]">Email</h3>
                  <p className="text-slate-500">user@example.com</p>
                </div>
                <motion.button whileHover={{ scale: 1.05 }} className="px-4 py-2 text-[#007AFF] font-semibold hover:bg-blue-50 rounded-lg transition-colors">Edit</motion.button>
              </div>

              <div className="flex items-center justify-between pb-6 border-b border-gray-100">
                <div>
                  <h3 className="text-lg font-semibold text-[#1D1D1F]">Password</h3>
                  <p className="text-slate-500">Last changed 3 months ago</p>
                </div>
                <motion.button whileHover={{ scale: 1.05 }} className="px-4 py-2 text-[#007AFF] font-semibold hover:bg-blue-50 rounded-lg transition-colors">Change</motion.button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-[#1D1D1F]">Two-Factor Auth</h3>
                  <p className="text-slate-500">Not enabled</p>
                </div>
                <motion.button whileHover={{ scale: 1.05 }} className="px-4 py-2 text-[#007AFF] font-semibold hover:bg-blue-50 rounded-lg transition-colors">Enable</motion.button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Preferences */}
        <motion.div variants={itemVariants} className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">Preferences</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div whileHover={{ y: -2 }} className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <Bell className="w-6 h-6 text-[#007AFF]" />
                <h3 className="text-lg font-semibold text-[#1D1D1F]">Notifications</h3>
              </div>
              <p className="text-slate-500 text-sm mb-4">Receive updates about your knowledge base</p>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded" />
                <span className="text-[#1D1D1F]">Email notifications</span>
              </label>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <Moon className="w-6 h-6 text-[#007AFF]" />
                <h3 className="text-lg font-semibold text-[#1D1D1F]">Theme</h3>
              </div>
              <p className="text-slate-500 text-sm mb-4">Choose your interface theme</p>
              <select className="w-full px-4 py-2 rounded-lg border border-gray-200 bg-white text-[#1D1D1F] focus:outline-none focus:border-[#007AFF]">
                <option>Light</option>
                <option>Dark</option>
                <option>System</option>
              </select>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <Lock className="w-6 h-6 text-[#007AFF]" />
                <h3 className="text-lg font-semibold text-[#1D1D1F]">Privacy</h3>
              </div>
              <p className="text-slate-500 text-sm mb-4">Control your data and privacy</p>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded" />
                <span className="text-[#1D1D1F]">Private profile</span>
              </label>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <Database className="w-6 h-6 text-[#007AFF]" />
                <h3 className="text-lg font-semibold text-[#1D1D1F]">Storage</h3>
              </div>
              <p className="text-slate-500 text-sm mb-4">Manage your storage plan</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div className="bg-[#007AFF] h-2 rounded-full" style={{ width: '65%' }} />
              </div>
              <p className="text-xs text-slate-500">6.5 GB of 10 GB used</p>
            </motion.div>
          </div>
        </motion.div>

        {/* Team & Sharing */}
        <motion.div variants={itemVariants} className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">Team & Sharing</h2>
          <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-[#1D1D1F] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#007AFF]" />
                  Team Members
                </h3>
              </div>
              <motion.button whileHover={{ scale: 1.05 }} className="px-4 py-2 bg-[#007AFF] text-white font-semibold rounded-lg">Add Member</motion.button>
            </div>
            <div className="space-y-3">
              {['john@company.com (Admin)', 'jane@company.com (Editor)', 'bob@company.com (Viewer)'].map((member, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <span className="text-[#1D1D1F] font-medium">{member}</span>
                  <motion.button whileHover={{ scale: 1.05 }} className="text-slate-500 hover:text-red-500 font-semibold transition-colors">Remove</motion.button>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Danger Zone */}
        <motion.div variants={itemVariants} className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-red-600">Danger Zone</h2>
          <div className="bg-red-50 rounded-3xl border border-red-200 p-8">
            <div className="space-y-4">
              <motion.button whileHover={{ scale: 1.02 }} className="w-full px-6 py-3 bg-white border border-red-300 text-red-600 font-semibold rounded-2xl hover:bg-red-50 transition-colors">
                Export Data
              </motion.button>
              <motion.button whileHover={{ scale: 1.02 }} className="w-full px-6 py-3 bg-white border border-red-300 text-red-600 font-semibold rounded-2xl hover:bg-red-50 transition-colors">
                Delete Account
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AppShell>
  );
}
