/**
 * GitHub Event Adapter
 * Normalizes GitHub webhook events to unified DevRadar format
 */

import logger from '../utils/logger.js';

/**
 * Normalize GitHub event to DevRadar format
 */
export function normalizeGitHubEvent(eventType, payload) {
    try {
        // Map GitHub event types to our unified format
        switch (eventType) {
            case 'push':
                return normalizePushEvent(payload);

            case 'workflow_run':
                return normalizeWorkflowRun(payload);

            case 'workflow_job':
                return normalizeWorkflowJob(payload);

            case 'check_run':
                return normalizeCheckRun(payload);

            default:
                logger.warn(`Unhandled GitHub event type: ${eventType}`);
                return null;
        }
    } catch (error) {
        logger.error('Error normalizing GitHub event:', error);
        throw error;
    }
}

/**
 * Normalize push event
 */
function normalizePushEvent(payload) {
    return {
        provider: 'github',
        eventType: 'push',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.repository.id,
            name: payload.repository.name,
            fullName: payload.repository.full_name,
            url: payload.repository.html_url,
            owner: payload.repository.owner.login,
        },
        commit: {
            sha: payload.after,
            message: payload.head_commit?.message || '',
            author: payload.head_commit?.author?.name || '',
            url: payload.head_commit?.url || '',
        },
        ref: payload.ref,
        branch: payload.ref.replace('refs/heads/', ''),
    };
}

/**
 * Normalize workflow run event
 */
function normalizeWorkflowRun(payload) {
    const workflowRun = payload.workflow_run;

    return {
        provider: 'github',
        eventType: 'build',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.repository.id,
            name: payload.repository.name,
            fullName: payload.repository.full_name,
            url: payload.repository.html_url,
            owner: payload.repository.owner.login,
        },
        build: {
            id: workflowRun.id,
            number: workflowRun.run_number,
            name: workflowRun.name,
            status: mapGitHubStatus(workflowRun.status),
            conclusion: mapGitHubConclusion(workflowRun.conclusion),
            url: workflowRun.html_url,
            startedAt: workflowRun.run_started_at,
            createdAt: workflowRun.created_at,
            updatedAt: workflowRun.updated_at,
            headBranch: workflowRun.head_branch,
            headSha: workflowRun.head_sha,
            event: workflowRun.event,
        },
        commit: {
            sha: workflowRun.head_sha,
            message: workflowRun.head_commit?.message || '',
            author: workflowRun.head_commit?.author?.name || '',
        },
        actor: {
            username: workflowRun.actor?.login || '',
            avatarUrl: workflowRun.actor?.avatar_url || '',
        },
    };
}

/**
 * Normalize workflow job event
 */
function normalizeWorkflowJob(payload) {
    const job = payload.workflow_job;

    return {
        provider: 'github',
        eventType: 'job',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.repository.id,
            name: payload.repository.name,
            fullName: payload.repository.full_name,
            url: payload.repository.html_url,
            owner: payload.repository.owner.login,
        },
        job: {
            id: job.id,
            runId: job.run_id,
            name: job.name,
            status: mapGitHubStatus(job.status),
            conclusion: mapGitHubConclusion(job.conclusion),
            url: job.html_url,
            startedAt: job.started_at,
            completedAt: job.completed_at,
            steps: job.steps?.map(step => ({
                name: step.name,
                status: mapGitHubStatus(step.status),
                conclusion: mapGitHubConclusion(step.conclusion),
                number: step.number,
                startedAt: step.started_at,
                completedAt: step.completed_at,
            })) || [],
            labels: job.labels || [],
            runnerName: job.runner_name || '',
            runnerGroupName: job.runner_group_name || '',
        },
    };
}

/**
 * Normalize check run event
 */
function normalizeCheckRun(payload) {
    const checkRun = payload.check_run;

    return {
        provider: 'github',
        eventType: 'check',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.repository.id,
            name: payload.repository.name,
            fullName: payload.repository.full_name,
            url: payload.repository.html_url,
            owner: payload.repository.owner.login,
        },
        check: {
            id: checkRun.id,
            name: checkRun.name,
            status: mapGitHubStatus(checkRun.status),
            conclusion: mapGitHubConclusion(checkRun.conclusion),
            url: checkRun.html_url,
            startedAt: checkRun.started_at,
            completedAt: checkRun.completed_at,
            headSha: checkRun.head_sha,
        },
    };
}

/**
 * Map GitHub status to unified status
 */
function mapGitHubStatus(status) {
    const statusMap = {
        'queued': 'queued',
        'in_progress': 'running',
        'completed': 'completed',
        'waiting': 'queued',
        'requested': 'queued',
        'pending': 'queued',
    };

    return statusMap[status] || status;
}

/**
 * Map GitHub conclusion to unified conclusion
 */
function mapGitHubConclusion(conclusion) {
    if (!conclusion) return null;

    const conclusionMap = {
        'success': 'success',
        'failure': 'failed',
        'cancelled': 'cancelled',
        'skipped': 'skipped',
        'timed_out': 'failed',
        'action_required': 'failed',
        'neutral': 'success',
        'stale': 'cancelled',
    };

    return conclusionMap[conclusion] || conclusion;
}

export default {
    normalizeGitHubEvent,
};
