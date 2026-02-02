/**
 * Main App Component
 */

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BuildWall } from './components/BuildWall/BuildWall';
import { Activity, Radio } from 'lucide-react';
import type { Build, Filters } from './types';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 1,
        },
    },
});

function App() {
    const [filters, setFilters] = useState<Filters>({
        repositories: [],
        status: [],
        cloud: 'all',
        search: '',
    });

    const [selectedBuild, setSelectedBuild] = useState<Build | null>(null);

    const handleBuildClick = (build: Build) => {
        setSelectedBuild(build);
        // In a full implementation, this would open a modal or navigate to detail page
        console.log('Build clicked:', build);
    };

    return (
        <QueryClientProvider client={queryClient}>
            <div className="min-h-screen bg-slate-900">
                {/* Header */}
                <header className="glass border-b border-slate-700">
                    <div className="max-w-screen-2xl mx-auto px-6 py-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                                    <Activity className="text-white" size={24} />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-white">DevRadar</h1>
                                    <p className="text-xs text-gray-400">Real-Time CI/CD Monitoring</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <button className="glass px-4 py-2 rounded-lg hover:bg-slate-700 transition-colors flex items-center gap-2">
                                    <Radio size={16} />
                                    <span className="text-sm">Live</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="max-w-screen-2xl mx-auto px-6 py-6">
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold text-white mb-2">Build Wall</h2>
                        <p className="text-sm text-gray-400">
                            Real-time CI/CD pipeline monitoring across GitHub and GitLab
                        </p>
                    </div>

                    <BuildWall filters={filters} onBuildClick={handleBuildClick} />
                </main>

                {/* Footer */}
                <footer className="glass border-t border-slate-700 mt-12">
                    <div className="max-w-screen-2xl mx-auto px-6 py-4">
                        <p className="text-center text-sm text-gray-400">
                            DevRadar - Production-Quality CI/CD Monitoring Suite
                        </p>
                    </div>
                </footer>
            </div>
        </QueryClientProvider>
    );
}

export default App;
