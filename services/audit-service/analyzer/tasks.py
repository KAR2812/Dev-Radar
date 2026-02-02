"""
Celery Tasks for DevRadar Analyzer
"""

from celery import shared_task
from django.utils import timezone
from datetime import timedelta
import logging

from api.models import Organization, Repository, Build, Job, TestResult, FlakyTest, Vulnerability
from .flaky_detector import FlakyTestDetector, detect_flaky_tests_for_repository
from .security_scanner import SecurityScanner
from .reliability_scorer import ReliabilityScorer

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def ingest_event_task(self, event_data):
    """
    Process incoming event from Node.js service
    """
    try:
        logger.info(f"Processing event: {event_data.get('eventType')}")
        
        # Extract repository info
        repo_data = event_data.get('repository', {})
        provider = event_data.get('provider')
        
        # Get or create organization (based on repository owner)
        org_name = repo_data.get('owner', 'Unknown')
        organization, _ = Organization.objects.get_or_create(
            name=org_name,
            defaults={'slug': org_name.lower().replace(' ', '-')}
        )
        
        # Get or create repository
        repository, _ = Repository.objects.get_or_create(
            provider=provider,
            provider_id=repo_data.get('id'),
            defaults={
                'organization': organization,
                'name': repo_data.get('name'),
                'full_name': repo_data.get('fullName'),
                'url': repo_data.get('url'),
            }
        )
        
        # Process based on event type
        event_type = event_data.get('eventType')
        
        if event_type == 'build':
            _process_build_event(event_data, repository)
        elif event_type == 'job':
            _process_job_event(event_data, repository)
        
        logger.info(f"Event processed successfully: {event_type}")
        return {'status': 'success', 'event_type': event_type}
        
    except Exception as e:
        logger.error(f"Failed to process event: {str(e)}", exc_info=True)
        raise self.retry(exc=e, countdown=60)


def _process_build_event(event_data, repository):
    """Process build event"""
    build_data = event_data.get('build', {})
    commit_data = event_data.get('commit', {})
    actor_data = event_data.get('actor', {})
    
    # Parse timestamps
    started_at = build_data.get('startedAt')
    completed_at = build_data.get('finishedAt') or build_data.get('updatedAt')
    
    # Get or update build
    build, created = Build.objects.update_or_create(
        repository=repository,
        build_id=build_data.get('id'),
        defaults={
            'build_number': build_data.get('number'),
            'name': build_data.get('name'),
            'status': build_data.get('status'),
            'conclusion': build_data.get('conclusion'),
            'url': build_data.get('url'),
            'commit_sha': commit_data.get('sha', '')[:40],
            'commit_message': commit_data.get('message', ''),
            'commit_author': commit_data.get('author', ''),
            'branch': build_data.get('headBranch', ''),
            'actor_username': actor_data.get('username', ''),
            'started_at': started_at,
            'completed_at': completed_at,
            'raw_data': event_data,
        }
    )
    
    # Calculate duration
    if build.started_at and build.completed_at:
        build.calculate_duration()
        build.save()
    
    # If build is completed, trigger analysis
    if build.status == 'completed' and build.conclusion:
        analyze_build_task.delay(build.id)
    
    return build


def _process_job_event(event_data, repository):
    """Process job event"""
    job_data = event_data.get('job', {})
    
    # Find the build
    try:
        build = Build.objects.get(
            repository=repository,
            build_id=job_data.get('runId')
        )
    except Build.DoesNotExist:
        logger.warning(f"Build not found for job {job_data.get('id')}")
        return None
    
    # Get or update job
    job, created = Job.objects.update_or_create(
        build=build,
        job_id=job_data.get('id'),
        defaults={
            'name': job_data.get('name'),
            'status': job_data.get('status'),
            'conclusion': job_data.get('conclusion'),
            'url': job_data.get('url', ''),
            'stage': job_data.get('stage', ''),
            'started_at': job_data.get('startedAt'),
            'completed_at': job_data.get('finishedAt') or job_data.get('completedAt'),
            'raw_data': event_data,
        }
    )
    
    return job


@shared_task(bind=True, max_retries=3)
def analyze_build_task(self, build_id):
    """
    Analyze a completed build
    """
    try:
        build = Build.objects.get(id=build_id)
        logger.info(f"Analyzing build #{build.build_number} for {build.repository.full_name}")
        
        # Run security scan
        scan_security_task.delay(build_id)
        
        # Calculate reliability score
        calculate_reliability_task.delay(build.repository.id)
        
        logger.info(f"Build analysis completed: {build_id}")
        return {'status': 'success', 'build_id': build_id}
        
    except Build.DoesNotExist:
        logger.error(f"Build {build_id} not found")
        return {'status': 'error', 'message': 'Build not found'}
    except Exception as e:
        logger.error(f"Failed to analyze build: {str(e)}", exc_info=True)
        raise self.retry(exc=e, countdown=120)


@shared_task(bind=True, max_retries=3)
def detect_flaky_tests_task(self, repository_id, days=30):
    """
    Detect flaky tests in a repository
    """
    try:
        result = detect_flaky_tests_for_repository(repository_id, days)
        logger.info(f"Flaky test detection completed: {result}")
        return result
    except Exception as e:
        logger.error(f"Failed to detect flaky tests: {str(e)}", exc_info=True)
        raise self.retry(exc=e, countdown=180)


@shared_task(bind=True, max_retries=3)
def scan_security_task(self, build_id):
    """
    Run security scans on a build
    """
    try:
        build = Build.objects.get(id=build_id)
        logger.info(f"Running security scan for build #{build.build_number}")
        
        scanner = SecurityScanner(build)
        vulnerabilities = scanner.scan()
        
        logger.info(f"Security scan completed: {len(vulnerabilities)} vulnerabilities found")
        return {
            'status': 'success',
            'build_id': build_id,
            'vulnerabilities_found': len(vulnerabilities)
        }
        
    except Build.DoesNotExist:
        logger.error(f"Build {build_id} not found")
        return {'status': 'error', 'message': 'Build not found'}
    except Exception as e:
        logger.error(f"Failed to scan security: {str(e)}", exc_info=True)
        raise self.retry(exc=e, countdown=180)


@shared_task(bind=True, max_retries=3)
def calculate_reliability_task(self, repository_id):
    """
    Calculate reliability score for a repository
    """
    try:
        repository = Repository.objects.get(id=repository_id)
        logger.info(f"Calculating reliability for {repository.full_name}")
        
        scorer = ReliabilityScorer(repository)
        score = scorer.calculate_score()
        
        logger.info(f"Reliability score: {score:.2f}")
        return {
            'status': 'success',
            'repository_id': repository_id,
            'reliability_score': score
        }
        
    except Repository.DoesNotExist:
        logger.error(f"Repository {repository_id} not found")
        return {'status': 'error', 'message': 'Repository not found'}
    except Exception as e:
        logger.error(f"Failed to calculate reliability: {str(e)}", exc_info=True)
        raise self.retry(exc=e, countdown=120)


@shared_task
def periodic_flaky_detection():
    """
    Periodic task to detect flaky tests across all active repositories
    """
    logger.info("Starting periodic flaky test detection")
    
    active_repos = Repository.objects.filter(is_active=True)
    
    for repo in active_repos:
        detect_flaky_tests_task.delay(repo.id, days=14)
    
    logger.info(f"Triggered flaky detection for {active_repos.count()} repositories")
    return {'repositories_processed': active_repos.count()}
