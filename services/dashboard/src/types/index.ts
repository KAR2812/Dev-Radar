/**
 * TypeScript Types for DevRadar Dashboard
 */

export interface Repository {
    id: number;
    name: string;
    full_name: string;
    provider: 'github' | 'gitlab';
    url: string;
    is_active: boolean;
    builds_count: number;
    flaky_tests_count: number;
}

export interface Build {
    id: number;
    repository: number;
    repository_name: string;
    build_id: number;
    build_number: number;
    name: string;
    status: 'queued' | 'running' | 'completed';
    conclusion: 'success' | 'failed' | 'cancelled' | 'skipped' | null;
    url: string;
    commit_sha: string;
    commit_message: string;
    commit_author: string;
    branch: string;
    actor_username: string;
    started_at: string | null;
    completed_at: string | null;
    duration_seconds: number | null;
    jobs_count: number;
    vulnerabilities_count: number;
    created_at: string;
    updated_at: string;
}

export interface Job {
    id: number;
    build: number;
    build_number: number;
    repository_name: string;
    job_id: number;
    name: string;
    status: 'queued' | 'running' | 'completed';
    conclusion: 'success' | 'failed' | 'cancelled' | 'skipped' | null;
    url: string;
    stage: string;
    started_at: string | null;
    completed_at: string | null;
    duration_seconds: number | null;
    test_results_count: number;
    created_at: string;
}

export interface TestResult {
    id: number;
    job: number;
    job_name: string;
    test_name: string;
    test_suite: string;
    status: 'passed' | 'failed' | 'skipped' | 'error';
    duration_seconds: number | null;
    error_message: string;
    stack_trace: string;
    created_at: string;
}

export interface FlakyTest {
    id: number;
    repository: number;
    repository_name: string;
    test_name: string;
    test_suite: string;
    total_runs: number;
    total_failures: number;
    total_passes: number;
    failure_rate: number;
    failure_rate_percent: number;
    flakiness_score: number;
    first_seen: string;
    last_seen: string;
    last_failure: string | null;
    is_active: boolean;
    common_error: string;
}

export interface Vulnerability {
    id: number;
    build: number;
    build_number: number;
    repository_name: string;
    scanner: 'bandit' | 'safety' | 'flake8' | 'custom';
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    title: string;
    description: string;
    file_path: string;
    line_number: number | null;
    cve_id: string;
    cwe_id: string;
    reference_url: string;
    is_resolved: boolean;
    resolved_at: string | null;
    created_at: string;
}

export type FilterStatus = 'queued' | 'running' | 'completed' | 'success' | 'failed' | 'cancelled' | 'all';
export type CloudProvider = 'aws' | 'azure' | 'gcp' | 'all';

export interface Filters {
    repositories: string[];
    status: FilterStatus[];
    cloud: CloudProvider;
    search: string;
}
