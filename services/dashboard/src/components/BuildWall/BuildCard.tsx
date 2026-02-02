/**
 * Build Card Component
 */

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { StatusBadge } from './StatusBadge';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import type { Build } from '../../types';

interface BuildCardProps {
    build: Build;
    onClick: (build: Build) => void;
}

export function BuildCard({ build, onClick }: BuildCardProps) {
    const formatDuration = (seconds: number | null) => {
        if (!seconds) return 'N/A';
        if (seconds < 60) return `${seconds}s`;
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}m ${remainingSeconds}s`;
    };

    const hasWarnings = build.vulnerabilities_count > 0;

    return (
        <div
            onClick={() => onClick(build)}
            className="glass rounded-lg p-4 cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-xl hover:border-primary-500/50 animate-fade-in"
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div>
                    <h3 className="text-sm font-semibold text-primary-300 truncate">
                        {build.repository_name}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">#{build.build_number}</p>
                </div>
                <StatusBadge status={build.status} conclusion={build.conclusion} />
            </div>

            {/* Commit Info */}
            <div className="mb-3">
                <p className="text-xs text-gray-300 truncate font-mono">
                    {build.commit_sha.substring(0, 7)}
                </p>
                <p className="text-xs text-gray-400 truncate mt-1">
                    {build.commit_message || 'No commit message'}
                </p>
            </div>

            {/* Meta Info */}
            <div className="flex items-center justify-between text-xs text-gray-400">
                <div className="flex items-center gap-3">
                    <span className="truncate">👤 {build.commit_author || 'Unknown'}</span>
                    {build.duration_seconds && (
                        <span>⏱️ {formatDuration(build.duration_seconds)}</span>
                    )}
                </div>
                {build.branch && (
                    <span className="bg-slate-700 px-2 py-0.5 rounded text-xs truncate max-w-[100px]">
                        {build.branch}
                    </span>
                )}
            </div>

            {/* Time */}
            <div className="mt-3 text-xs text-gray-500">
                {build.created_at && formatDistanceToNow(new Date(build.created_at), { addSuffix: true })}
            </div>

            {/* Warnings */}
            {hasWarnings && (
                <div className="mt-3 flex items-center gap-2">
                    {build.vulnerabilities_count > 0 && (
                        <div className="flex items-center gap-1 bg-danger-900/30 text-danger-300 px-2 py-1 rounded text-xs">
                            <ShieldAlert size={12} />
                            <span>{build.vulnerabilities_count} vuln</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
