/**
 * Status Badge Component
 */

import React from 'react';
import type { Build } from '../../types';

interface StatusBadgeProps {
    status: Build['status'];
    conclusion: Build['conclusion'];
}

export function StatusBadge({ status, conclusion }: StatusBadgeProps) {
    const getStatusColor = () => {
        if (status !== 'completed') {
            if (status === 'queued') return 'bg-warning-500';
            if (status === 'running') return 'bg-primary-500 animate-pulse';
            return 'bg-gray-500';
        }

        switch (conclusion) {
            case 'success':
                return 'bg-success-500';
            case 'failed':
                return 'bg-danger-500';
            case 'cancelled':
                return 'bg-gray-500';
            case 'skipped':
                return 'bg-gray-600';
            default:
                return 'bg-gray-500';
        }
    };

    const getStatusIcon = () => {
        if (status !== 'completed') {
            if (status === 'queued') return '⏳';
            if (status === 'running') return '▶️';
        }

        switch (conclusion) {
            case 'success':
                return '✓';
            case 'failed':
                return '✗';
            case 'cancelled':
                return '⊘';
            case 'skipped':
                return '⤳';
            default:
                return '◯';
        }
    };

    const getStatusText = () => {
        if (status !== 'completed') {
            return status.charAt(0).toUpperCase() + status.slice(1);
        }
        return conclusion?.charAt(0).toUpperCase() + (conclusion?.slice(1) || '');
    };

    return (
        <div
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white ${getStatusColor()}`}
        >
            <span className="mr-2">{getStatusIcon()}</span>
            {getStatusText()}
        </div>
    );
}
