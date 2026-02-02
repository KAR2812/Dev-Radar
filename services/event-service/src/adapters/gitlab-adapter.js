/**
 * GitLab Event Adapter
 * Normalizes GitLab webhook events to unified DevRadar format
 */

import logger from '../utils/logger.js';

/**
 * Normalize GitLab event to DevRadar format
 */
export function normalizeGitLabEvent(eventType, payload) {
    try {
        // Map GitLab event types to our unified format
        switch (eventType) {
            case 'Push Hook':
                return normalizePushHook(payload);

            case 'Pipeline Hook':
                return normalizePipelineHook(payload);

            case 'Job Hook':
                return normalizeJobHook(payload);

            case 'Merge Request Hook':
                return normalizeMergeRequestHook(payload);

            default:
                logger.warn(`Unhandled GitLab event type: ${eventType}`);
                return null;
        }
    } catch (error) {
        logger.error('Error normalizing GitLab event:', error);
        throw error;
    }
}

/**
 * Normalize push hook
 */
function normalizePushHook(payload) {
    return {
        provider: 'gitlab',
        eventType: 'push',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.project.id,
            name: payload.project.name,
            fullName: payload.project.path_with_namespace,
            url: payload.project.web_url,
            owner: payload.project.namespace,
        },
        commit: {
            sha: payload.after,
            message: payload.commits?.[0]?.message || '',
            author: payload.user_name || '',
            url: payload.commits?.[0]?.url || '',
        },
        ref: payload.ref,
        branch: payload.ref.replace('refs/heads/', ''),
        totalCommits: payload.total_commits_count || 0,
    };
}

/**
 * Normalize pipeline hook
 */
function normalizePipelineHook(payload) {
    const pipeline = payload.object_attributes;

    return {
        provider: 'gitlab',
        eventType: 'build',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.project.id,
            name: payload.project.name,
            fullName: payload.project.path_with_namespace,
            url: payload.project.web_url,
            owner: payload.project.namespace,
        },
        build: {
            id: pipeline.id,
            number: pipeline.iid,
            name: `Pipeline #${pipeline.iid}`,
            status: mapGitLabStatus(pipeline.status),
            conclusion: mapGitLabStatus(pipeline.status),
            url: payload.project.web_url + `/-/pipelines/${pipeline.id}`,
            startedAt: pipeline.created_at,
            createdAt: pipeline.created_at,
            updatedAt: pipeline.finished_at || pipeline.created_at,
            finishedAt: pipeline.finished_at,
            duration: pipeline.duration,
            headBranch: pipeline.ref,
            headSha: pipeline.sha,
            source: pipeline.source,
        },
        commit: {
            sha: payload.commit?.id || pipeline.sha,
            message: payload.commit?.message || '',
            author: payload.commit?.author?.name || payload.user?.name || '',
        },
        actor: {
            username: payload.user?.username || '',
            avatarUrl: payload.user?.avatar_url || '',
        },
        stages: pipeline.stages || [],
    };
}

/**
 * Normalize job hook
 */
function normalizeJobHook(payload) {
    const build = payload.build_id ? payload : payload.build || {};

    return {
        provider: 'gitlab',
        eventType: 'job',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.project_id || payload.repository?.id,
            name: payload.project_name || payload.repository?.name,
            fullName: payload.repository?.homepage || '',
            url: payload.repository?.homepage || '',
            owner: payload.repository?.namespace || '',
        },
        job: {
            id: build.id || payload.build_id,
            runId: payload.pipeline_id,
            name: build.name || payload.build_name,
            status: mapGitLabStatus(build.status || payload.build_status),
            conclusion: mapGitLabStatus(build.status || payload.build_status),
            stage: build.stage || payload.build_stage,
            startedAt: build.started_at || payload.build_started_at,
            finishedAt: build.finished_at || payload.build_finished_at,
            duration: build.duration || payload.build_duration,
            runner: {
                id: payload.runner?.id,
                description: payload.runner?.description,
                isShared: payload.runner?.is_shared,
            },
        },
        commit: {
            sha: payload.commit?.sha || payload.sha,
            message: payload.commit?.message || '',
            author: payload.commit?.author_name || payload.user?.name || '',
        },
    };
}

/**
 * Normalize merge request hook
 */
function normalizeMergeRequestHook(payload) {
    const mr = payload.object_attributes;

    return {
        provider: 'gitlab',
        eventType: 'merge_request',
        timestamp: new Date().toISOString(),
        repository: {
            id: payload.project.id,
            name: payload.project.name,
            fullName: payload.project.path_with_namespace,
            url: payload.project.web_url,
            owner: payload.project.namespace,
        },
        mergeRequest: {
            id: mr.id,
            iid: mr.iid,
            title: mr.title,
            description: mr.description,
            state: mr.state,
            status: mr.merge_status,
            sourceBranch: mr.source_branch,
            targetBranch: mr.target_branch,
            url: mr.url,
            createdAt: mr.created_at,
            updatedAt: mr.updated_at,
            author: payload.user?.username || '',
        },
    };
}

/**
 * Map GitLab status to unified status
 */
function mapGitLabStatus(status) {
    const statusMap = {
        'created': 'queued',
        'pending': 'queued',
        'waiting_for_resource': 'queued',
        'preparing': 'queued',
        'running': 'running',
        'success': 'success',
        'failed': 'failed',
        'canceled': 'cancelled',
        'skipped': 'skipped',
        'manual': 'queued',
        'scheduled': 'queued',
    };

    return statusMap[status] || status;
}

export default {
    normalizeGitLabEvent,
};
