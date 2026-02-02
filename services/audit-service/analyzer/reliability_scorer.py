"""
Reliability Scorer
Calculates build reliability scores based on historical data
"""

import logging
from datetime import timedelta
from django.utils import timezone
from django.db.models import Count, Q, Avg
from api.models import Build

logger = logging.getLogger(__name__)


class ReliabilityScorer:
    """
    Calculate reliability score for a repository
    Score is 0-100, with 100 being perfect reliability
    """
    
    def __init__(self, repository):
        self.repository = repository

    def calculate_score(self, days=30):
        """
        Calculate reliability score based on multiple factors:
        - Success rate (50%)
        - Build duration trend (20%)
        - Flaky test count (20%)
        - Vulnerability count (10%)
        """
        cutoff_date = timezone.now() - timedelta(days=days)
        
        # Get recent builds
        builds = Build.objects.filter(
            repository=self.repository,
            status='completed',
            created_at__gte=cutoff_date
        )
        
        if not builds.exists():
            return 0.0
        
        # Factor 1: Success rate (50%)
        success_rate_score = self._calculate_success_rate(builds) * 0.5
        
        # Factor 2: Build duration trend (20%)
        duration_score = self._calculate_duration_score(builds) * 0.2
        
        # Factor 3: Flaky test impact (20%)
        flaky_score = self._calculate_flaky_score() * 0.2
        
        # Factor 4: Vulnerability impact (10%)
        vuln_score = self._calculate_vulnerability_score(builds) * 0.1
        
        # Total score (0-100)
        total_score = (success_rate_score + duration_score + flaky_score + vuln_score) * 100
        
        logger.info(
            f"Reliability score for {self.repository.full_name}: {total_score:.2f} "
            f"(success: {success_rate_score*100:.1f}, "
            f"duration: {duration_score*100:.1f}, "
            f"flaky: {flaky_score*100:.1f}, "
            f"vuln: {vuln_score*100:.1f})"
        )
        
        return round(total_score, 2)

    def _calculate_success_rate(self, builds):
        """Calculate success rate (0-1)"""
        total_builds = builds.count()
        successful_builds = builds.filter(conclusion='success').count()
        
        if total_builds == 0:
            return 0.0
        
        return successful_builds / total_builds

    def _calculate_duration_score(self, builds):
        """
        Calculate score based on build duration trend
        Improving (faster) builds = higher score
        Degrading (slower) builds = lower score
        """
        # Get average duration over time
        builds_with_duration = builds.exclude(duration_seconds__isnull=True).order_by('created_at')
        
        if builds_with_duration.count() < 5:
            return 1.0  # Not enough data
        
        # Split into first half and second half
        total_count = builds_with_duration.count()
        first_half = builds_with_duration[:total_count//2]
        second_half = builds_with_duration[total_count//2:]
        
        first_avg = first_half.aggregate(Avg('duration_seconds'))['duration_seconds__avg'] or 0
        second_avg = second_half.aggregate(Avg('duration_seconds'))['duration_seconds__avg'] or 0
        
        if first_avg == 0:
            return 1.0
        
        # If second half is faster, score is higher
        improvement_ratio = (first_avg - second_avg) / first_avg
        
        # Normalize to 0-1 range
        # -50% (2x slower) = 0.0
        # 0% (same) = 0.5
        # +50% (2x faster) = 1.0
        score = 0.5 + (improvement_ratio * 0.5)
        return max(0.0, min(1.0, score))

    def _calculate_flaky_score(self):
        """
        Calculate score based on flaky tests
        No flaky tests = 1.0
        Many flaky tests = close to 0.0
        """
        flaky_count = self.repository.flaky_tests.filter(is_active=True).count()
        
        # Exponential decay: 0 = 1.0, 1 = 0.9, 5 = 0.6, 10 = 0.4, 20 = 0.2
        score = 1.0 / (1.0 + (flaky_count * 0.1))
        
        return score

    def _calculate_vulnerability_score(self, builds):
        """
        Calculate score based on unresolved vulnerabilities
        No vulnerabilities = 1.0
        Many critical vulnerabilities = close to 0.0
        """
        from api.models import Vulnerability
        
        # Count unresolved vulnerabilities by severity
        vuln_counts = Vulnerability.objects.filter(
            build__in=builds,
            is_resolved=False
        ).values('severity').annotate(count=Count('id'))
        
        # Weighted scoring
        severity_weights = {
            'critical': 5.0,
            'high': 3.0,
            'medium': 1.5,
            'low': 0.5,
            'info': 0.1
        }
        
        weighted_count = 0
        for vuln in vuln_counts:
            weight = severity_weights.get(vuln['severity'], 1.0)
            weighted_count += vuln['count'] * weight
        
        # Exponential decay
        score = 1.0 / (1.0 + (weighted_count * 0.05))
        
        return score
