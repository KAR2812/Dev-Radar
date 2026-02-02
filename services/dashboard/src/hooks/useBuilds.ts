/**
 * React Query Hooks for Data Fetching
 */

import { useQuery, useQueries } from '@tanstack/react-query';
import { apiClient } from '../services/api';
import type { Build, Repository, FlakyTest, Vulnerability, Filters } from '../types';

export function useBuilds(filters: Partial<Filters> = {}) {
    return useQuery({
        queryKey: ['builds', filters],
        queryFn: () => apiClient.getBuilds(filters),
        refetchInterval: 10000, // Refetch every 10 seconds
        staleTime: 5000,
    });
}

export function useBuild(id: number) {
    return useQuery({
        queryKey: ['build', id],
        queryFn: () => apiClient.getBuild(id),
        enabled: !!id,
    });
}

export function useBuildJobs(buildId: number) {
    return useQuery({
        queryKey: ['build-jobs', buildId],
        queryFn: () => apiClient.getBuildJobs(buildId),
        enabled: !!buildId,
    });
}

export function useRepositories() {
    return useQuery({
        queryKey: ['repositories'],
        queryFn: () => apiClient.getRepositories(),
        staleTime: 60000, // Cache for 1 minute
    });
}

export function useFlakyTests(filters: Partial<Filters> = {}) {
    return useQuery({
        queryKey: ['flaky-tests', filters],
        queryFn: () => apiClient.getFlakyTests(filters),
        staleTime: 30000,
    });
}

export function useVulnerabilities(filters: Partial<Filters> = {}) {
    return useQuery({
        queryKey: ['vulnerabilities', filters],
        queryFn: () => apiClient.getVulnerabilities(filters),
        staleTime: 30000,
    });
}
