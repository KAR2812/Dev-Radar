/**
 * Build Wall Component - Main Grid View
 */

import React, { useState, useEffect } from 'react';
import { BuildCard } from './BuildCard';
import { useBuilds } from '../../hooks/useBuilds';
import { useWebSocket } from '../../hooks/useWebSocket';
import type { Build, Filters } from '../../types';

interface BuildWallProps {
    filters: Filters;
    onBuildClick: (build: Build) => void;
}

export function BuildWall({ filters, onBuildClick }: BuildWallProps) {
    const { data, isLoading, error, refetch } = useBuilds(filters);
    const { isConnected, lastEvent } = useWebSocket();
    const [builds, setBuilds] = useState<Build[]>([]);

    // Initialize builds from API
    useEffect(() => {
        if (data?.results) {
            setBuilds(data.results);
        }
    }, [data]);

    // Update builds with WebSocket events
    useEffect(() => {
        if (lastEvent) {
            setBuilds((prevBuilds) => {
                // Check if build already exists
                const existingIndex = prevBuilds.findIndex(
                    (b) => b.build_id === lastEvent.build_id
                );

                if (existingIndex >= 0) {
                    // Update existing build
                    const updated = [...prevBuilds];
                    updated[existingIndex] = lastEvent;
                    return updated;
                } else {
                    // Add new build to the beginning
                    return [lastEvent, ...prevBuilds];
                }
            });
        }
    }, [lastEvent]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-danger-400">
                    <p className="text-lg font-semibold">Error loading builds</p>
                    <p className="text-sm mt-2">{(error as Error).message}</p>
                    <button
                        onClick={() => refetch()}
                        className="mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (!builds || builds.length === 0) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-400 text-center">
                    <p className="text-lg">No builds found</p>
                    <p className="text-sm mt-2">Waiting for CI/CD events...</p>
                </div>
            </div>
        );
    }

    return (
        <div>
            {/* Connection Status */}
            <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div
                        className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success-500 animate-pulse' : 'bg-gray-500'
                            }`}
                    />
                    <span className="text-sm text-gray-400">
                        {isConnected ? 'Live' : 'Disconnected'}
                    </span>
                </div>
                <div className="text-sm text-gray-400">
                    {builds.length} build{builds.length !== 1 ? 's' : ''}
                </div>
            </div>

            {/* Build Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {builds.map((build) => (
                    <BuildCard key={build.id} build={build} onClick={onBuildClick} />
                ))}
            </div>
        </div>
    );
}
