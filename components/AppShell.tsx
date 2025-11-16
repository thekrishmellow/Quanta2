'use client';
import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LineChart, Settings, FolderOpen, Home, Menu, X, Database, FileJson } from 'lucide-react';

const navItems = [
	{ icon: <Home />, label: 'Home', href: '/' },
	{ icon: <FolderOpen />, label: 'Files', href: '/files' },
	{ icon: <Database />, label: 'Data', href: '/data' },
	{ icon: <FileJson />, label: 'JSON Editor', href: '/json-editor' },
	{ icon: <LineChart />, label: 'Graph', href: '/graph' },
	{ icon: <Settings />, label: 'Settings', href: '/settings' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
	const [expanded, setExpanded] = useState(false);
	const router = useRouter();
	const pathname = usePathname();

	// Determine active index based on current route
	const getActiveIndex = () => {
		const routePath = pathname || '/';
		const index = navItems.findIndex(item => item.href === routePath);
		return index >= 0 ? index : 0;
	};

	const [active, setActive] = useState(getActiveIndex());

	const handleNavClick = (index: number, href: string) => {
		setActive(index);
		router.push(href);
	};
	return (
		<div className="min-h-screen flex bg-gradient-to-br from-[#F5F5F7] to-[#F0F0F2] font-sans">
			<motion.aside
				animate={{ width: expanded ? 256 : 80 }}
				transition={{ type: 'spring', stiffness: 400, damping: 30 }}
				className="relative z-40 h-screen flex flex-col items-center py-6 px-2 bg-gradient-to-b from-white/80 to-white/60 backdrop-blur-xl border-r border-white/40 shadow-lg"
				onMouseEnter={() => setExpanded(true)}
				onMouseLeave={() => setExpanded(false)}
				style={{ width: expanded ? 256 : 80 }}
			>
				<div className="flex flex-col gap-3 w-full mt-4">
					{navItems.map((item, idx) => (
						<motion.button
							key={item.label}
							onClick={() => handleNavClick(idx, item.href)}
							whileHover={{ scale: 1.08 }}
							whileTap={{ scale: 0.95 }}
							transition={{ type: 'spring', stiffness: 400, damping: 30 }}
							className={`flex items-center gap-4 w-full px-4 py-3 rounded-2xl transition-all duration-200 ${
								active === idx
									? 'bg-gradient-to-r from-[#007AFF] to-[#0051D5] text-white shadow-lg'
									: 'bg-transparent text-[#1D1D1F] hover:bg-white/50'
							}`}
						>
							<span
								className={`w-6 h-6 flex-shrink-0 ${
									active === idx ? 'text-white' : 'text-[#007AFF]'
								}`}
							>
								{item.icon}
							</span>
							{expanded && (
								<motion.span
									initial={{ opacity: 0, x: -10 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ delay: 0.1 }}
									className="text-base font-semibold tracking-tight whitespace-nowrap"
								>
									{item.label}
								</motion.span>
							)}
						</motion.button>
					))}
				</div>
			</motion.aside>
			<main className="flex-1 p-8 overflow-auto">{children}</main>
		</div>
	);
}