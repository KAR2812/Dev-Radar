"""
Flaky Test Detection Algorithm
Production-grade statistical analysis for identifying intermittent test failures
"""

import logging
from datetime import timedelta
from django.utils import timezone
from django.db.models import Count, Q, F
from django.conf import settings
from api.models import TestResult, FlakyTest, Repository, Job, Build
import statistics

logger = logging.getLogger(__name__)


class FlakyTestDetector:
    """
    Detects flaky tests using multiple heuristics:
    1. Failure rate analysis
    2. Intermittent failure pattern detection
    3. Error message consistency analysis
    4. Time-based failure correlation
    """

    def __init__(self, repository):
        self.repository = repository
        self.threshold = settings.FLAKY_TEST_THRESHOLD
        self.min_runs = settings.FLAKY_TEST_MIN_RUNS

    def analyze_repository(self, days=30):
        """
        Analyze all tests in a repository for flakiness
        """
        logger.info(f"Analyzing repository {self.repository.full_name} for flaky tests")

        cutoff_date = timezone.now() - timedelta(days=days)

        # Get all unique tests in the repository
        test_results = TestResult.objects.filter(
            job__build__repository=self.repository,
            created_at__gte=cutoff_date
        )

        # Group by test name
        tests_grouped = test_results.values('test_name', 'test_suite').annotate(
            total_runs=Count('id'),
            failed_runs=Count('id', filter=Q(status__in=['failed', 'error'])),
            passed_runs=Count('id', filter=Q(status='passed'))
        )

        flaky_tests_found = []

        for test_group in tests_grouped:
            if test_group['total_runs'] < self.min_runs:
                continue  # Not enough data

            test_name = test_group['test_name']
            test_suite = test_group['test_suite']
            total_runs = test_group['total_runs']
            failed_runs = test_group['failed_runs']
            passed_runs = test_group['passed_runs']

            # Calculate basic failure rate
            failure_rate = failed_runs / total_runs if total_runs > 0 else 0

            # Skip tests that never fail or always fail
            if failure_rate == 0 or failure_rate == 1:
                continue

            # Check if failure rate is in the flaky range (e.g., 10%-90%)
            if failure_rate < 0.1 or failure_rate > 0.9:
                if not self._has_intermittent_pattern(test_name, test_suite, cutoff_date):
                    continue

            # Perform detailed analysis
            flakiness_score = self._calculate_flakiness_score(
                test_name, test_suite, cutoff_date, failure_rate
            )

            if flakiness_score > 0.5:  # Threshold for being classified as flaky
                flaky_test, created = FlakyTest.objects.update_or_create(
                    repository=self.repository,
                    test_name=test_name,
                    test_suite=test_suite,
                    defaults={
                        'total_runs': total_runs,
                        'total_failures': failed_runs,
                        'total_passes': passed_runs,
                        'failure_rate': failure_rate,
                        'flakiness_score': flakiness_score,
                        'is_active': True,
                        'last_seen': timezone.now(),
                        'common_error': self._get_common_error(test_name, test_suite, cutoff_date),
                        'analysis_data': {
                            'detection_date': timezone.now().isoformat(),
                            'analysis_period_days': days,
                            'intermittent_pattern': self._has_intermittent_pattern(test_name, test_suite, cutoff_date),
                        }
                    }
                )

                if created:
                    flaky_test.first_seen = timezone.now()
                    flaky_test.save()

                # Update last failure
                last_failure = test_results.filter(
                    test_name=test_name,
                    test_suite=test_suite,
                    status__in=['failed', 'error']
                ).order_by('-created_at').first()

                if last_failure:
                    flaky_test.last_failure = last_failure.created_at
                    flaky_test.save()

                flaky_tests_found.append(flaky_test)
                logger.info(
                    f"Flaky test detected: {test_suite}.{test_name} "
                    f"(failure rate: {failure_rate:.1%}, score: {flakiness_score:.2f})"
                )

        logger.info(f"Found {len(flaky_tests_found)} flaky tests in {self.repository.full_name}")
        return flaky_tests_found

    def _calculate_flakiness_score(self, test_name, test_suite, cutoff_date, base_failure_rate):
        """
        Calculate a flakiness score based on multiple factors:
        - Failure rate (30%)
        - Intermittent pattern strength (40%)
        - Error consistency (20%)
        - Time-based correlation (10%)
        
        Returns a score between 0 and 1
        """
        scores = []

        # Factor 1: Failure rate (prefer tests that fail sometimes, not always)
        # Tests that fail 20-80% of the time get highest score
        if 0.2 <= base_failure_rate <= 0.8:
            failure_rate_score = 1.0
        elif 0.1 <= base_failure_rate < 0.2 or 0.8 < base_failure_rate <= 0.9:
            failure_rate_score = 0.7
        else:
            failure_rate_score = base_failure_rate

        scores.append(('failure_rate', failure_rate_score, 0.3))

        # Factor 2: Intermittent pattern
        intermittent_score = 1.0 if self._has_intermittent_pattern(test_name, test_suite, cutoff_date) else 0.0
        scores.append(('intermittent', intermittent_score, 0.4))

        # Factor 3: Error consistency
        consistency_score = self._calculate_error_consistency(test_name, test_suite, cutoff_date)
        scores.append(('consistency', consistency_score, 0.2))

        # Factor 4: Time-based correlation
        time_correlation = self._calculate_time_correlation(test_name, test_suite, cutoff_date)
        scores.append(('time_correlation', time_correlation, 0.1))

        # Calculate weighted average
        total_score = sum(score * weight for _, score, weight in scores)

        return total_score

    def _has_intermittent_pattern(self, test_name, test_suite, cutoff_date):
        """
        Check if test shows intermittent failure pattern (pass -> fail -> pass)
        """
        recent_results = TestResult.objects.filter(
            job__build__repository=self.repository,
            test_name=test_name,
            test_suite=test_suite,
            created_at__gte=cutoff_date
        ).order_by('created_at').values_list('status', flat=True)

        if len(recent_results) < 3:
            return False

        # Look for pass -> fail -> pass patterns
        transitions = 0
        for i in range(len(recent_results) - 2):
            if (recent_results[i] == 'passed' and 
                recent_results[i + 1] in ['failed', 'error'] and 
                recent_results[i + 2] == 'passed'):
                transitions += 1

        # If we see multiple transitions, it's likely flaky
        return transitions >= 2

    def _calculate_error_consistency(self, test_name, test_suite, cutoff_date):
        """
        Calculate how consistent the error messages are
        Low consistency (different errors) = higher flakiness
        High consistency (same error) = might be a real bug
        """
        failed_results = TestResult.objects.filter(
            job__build__repository=self.repository,
            test_name=test_name,
            test_suite=test_suite,
            created_at__gte=cutoff_date,
            status__in=['failed', 'error']
        ).values_list('error_message', flat=True)

        if len(failed_results) < 2:
            return 0.5  # Not enough data

        # Count unique error messages
        unique_errors = len(set(filter(None, failed_results)))
        total_errors = len(failed_results)

        if total_errors == 0:
            return 0.5

        # More unique errors = less consistent = more likely flaky
        inconsistency_ratio = unique_errors / total_errors

        return inconsistency_ratio

    def _calculate_time_correlation(self, test_name, test_suite, cutoff_date):
        """
        Check if failures correlate with time of day or specific builds
        Random distribution suggests flakiness
        """
        failed_results = TestResult.objects.filter(
            job__build__repository=self.repository,
            test_name=test_name,
            test_suite=test_suite,
            created_at__gte=cutoff_date,
            status__in=['failed', 'error']
        ).values_list('created_at__hour', flat=True)

        if len(failed_results) < 5:
            return 0.5

        # Calculate standard deviation of failure times
        try:
            std_dev = statistics.stdev(failed_results)
            # Higher std dev = more random = more likely flaky
            # Normalize to 0-1 range (assuming 0-24 hour range)
            normalized_score = min(std_dev / 12, 1.0)
            return normalized_score
        except statistics.StatisticsError:
            return 0.5

    def _get_common_error(self, test_name, test_suite, cutoff_date):
        """Get the most common error message for this test"""
        failed_results = TestResult.objects.filter(
            job__build__repository=self.repository,
            test_name=test_name,
            test_suite=test_suite,
            created_at__gte=cutoff_date,
            status__in=['failed', 'error']
        ).exclude(error_message='')

        if not failed_results.exists():
            return ''

        # Get most frequent error message
        error_counts = {}
        for result in failed_results:
            msg = result.error_message[:500]  # Truncate
            error_counts[msg] = error_counts.get(msg, 0) + 1

        if not error_counts:
            return ''

        most_common = max(error_counts.items(), key=lambda x: x[1])
        return most_common[0]


def detect_flaky_tests_for_repository(repository_id, days=30):
    """
    Celery task wrapper for flaky test detection
    """
    try:
        repository = Repository.objects.get(id=repository_id)
        detector = FlakyTestDetector(repository)
        flaky_tests = detector.analyze_repository(days=days)
        
        return {
            'repository': repository.full_name,
            'flaky_tests_found': len(flaky_tests),
            'test_names': [f"{ft.test_suite}.{ft.test_name}" for ft in flaky_tests]
        }
    except Repository.DoesNotExist:
        logger.error(f"Repository {repository_id} not found")
        return {'error': 'Repository not found'}
    except Exception as e:
        logger.error(f"Error detecting flaky tests: {str(e)}", exc_info=True)
        return {'error': str(e)}
