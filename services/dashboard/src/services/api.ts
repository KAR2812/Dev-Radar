/**
 * API Client for DevRadar Backend
 */

import axios from 'axios';
import type { Build, Job, Repository, FlakyTest, Vulnerability } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor for adding auth token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
        config.headers.Authorization = `Token ${token}`;
    }
    return config;
});

export const apiClient = {
    // Builds
    getBuilds: async (params?: Record<string, any>) => {
        const response = await api.get<{ results: Build[]; count: number }>('/builds/', { params });
        return response.data;
    },

    getBuild: async (id: number) => {
        const response = await api.get<Build>(`/builds/${id}/`);
        return response.data;
    },

    getBuildJobs: async (buildId: number) => {
        const response = await api.get<Job[]>(`/builds/${buildId}/jobs/`);
        return response.data;
    },

    getBuildVulnerabilities: async (buildId: number) => {
        const response = await api.get<Vulnerability[]>(`/builds/${buildId}/vulnerabilities/`);
        return response.data;
    },

    // Jobs
    getJobs: async (params?: Record<string, any>) => {
        const response = await api.get<{ results: Job[]; count: number }>('/jobs/', { params });
        return response.data;
    },

    getJobTests: async (jobId: number) => {
        const response = await api.get(`/jobs/${jobId}/tests/`);
        return response.data;
    },

    // Repositories
    getRepositories: async () => {
        const response = await api.get<{ results: Repository[]; count: number }>('/repositories/');
        return response.data;
    },

    // Flaky Tests
    getFlakyTests: async (params?: Record<string, any>) => {
        const response = await api.get<{ results: FlakyTest[]; count: number }>('/flaky-tests/', { params });
        return response.data;
    },

    // Vulnerabilities
    getVulnerabilities: async (params?: Record<string, any>) => {
        const response = await api.get<{ results: Vulnerability[]; count: number }>('/vulnerabilities/', { params });
        return response.data;
    },

    // Health check
    health: async () => {
        const response = await api.get('/events/health/');
        return response.data;
    },
};

export default apiClient;
