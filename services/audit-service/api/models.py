"""
Database Models for DevRadar Audit Service
"""

from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import json


class Organization(models.Model):
    """Organization/Company/Team model"""
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class Repository(models.Model):
    """Git Repository model"""
    PROVIDER_CHOICES = [
        ('github', 'GitHub'),
        ('gitlab', 'GitLab'),
    ]

    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='repositories')
    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    provider_id = models.BigIntegerField()
    name = models.CharField(max_length=255)
    full_name = models.CharField(max_length=512)  # org/repo
    url = models.URLField()
    default_branch = models.CharField(max_length=255, default='main')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['full_name']
       unique_together = ['provider', 'provider_id']
        indexes = [
            models.Index(fields=['provider', 'provider_id']),
            models.Index(fields=['full_name']),
        ]

    def __str__(self):
        return self.full_name


class Build(models.Model):
    """CI/CD Build/Pipeline model"""
    STATUS_CHOICES = [
        ('queued', 'Queued'),
        ('running', 'Running'),
        ('completed', 'Completed'),
    ]

    CONCLUSION_CHOICES = [
        ('success', 'Success'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
        ('skipped', 'Skipped'),
    ]

    repository = models.ForeignKey(Repository, on_delete=models.CASCADE, related_name='builds')
    build_id = models.BigIntegerField()  # Provider's build ID
    build_number = models.IntegerField()
    name = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    conclusion = models.CharField(max_length=20, choices=CONCLUSION_CHOICES, null=True, blank=True)
    url = models.URLField()
    
    # Commit info
    commit_sha = models.CharField(max_length=40)
    commit_message = models.TextField(blank=True)
    commit_author = models.CharField(max_length=255, blank=True)
    branch = models.CharField(max_length=255)
    
    # Actor
    actor_username = models.CharField(max_length=255, blank=True)
    
    # Timestamps
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Metrics
    duration_seconds = models.IntegerField(null=True, blank=True)
    
    # Raw event data
    raw_data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ['repository', 'build_id']
        indexes = [
            models.Index(fields=['repository', 'build_number']),
            models.Index(fields=['status']),
            models.Index(fields=['conclusion']),
            models.Index(fields=['commit_sha']),
            models.Index(fields=['-created_at']),
        ]

    def __str__(self):
        return f"{self.repository.full_name} #{self.build_number}"

    def calculate_duration(self):
        """Calculate build duration in seconds"""
        if self.started_at and self.completed_at:
            delta = self.completed_at - self.started_at
            self.duration_seconds = int(delta.total_seconds())
            return self.duration_seconds
        return None


class Job(models.Model):
    """Individual Job in a Build"""
    STATUS_CHOICES = Build.STATUS_CHOICES
    CONCLUSION_CHOICES = Build.CONCLUSION_CHOICES

    build = models.ForeignKey(Build, on_delete=models.CASCADE, related_name='jobs')
    job_id = models.BigIntegerField()
    name = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    conclusion = models.CharField(max_length=20, choices=CONCLUSION_CHOICES, null=True, blank=True)
    url = models.URLField()
    
    # Stage/Step info
    stage = models.CharField(max_length=255, blank=True)
    
    # Timestamps
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Metrics
    duration_seconds = models.IntegerField(null=True, blank=True)
    
    # Raw data
    raw_data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['build', 'name']
        unique_together = ['build', 'job_id']
        indexes = [
            models.Index(fields=['build', 'name']),
            models.Index(fields=['status']),
        ]

    def __str__(self):
        return f"{self.build} - {self.name}"


class TestResult(models.Model):
    """Test Execution Result"""
    STATUS_CHOICES = [
        ('passed', 'Passed'),
        ('failed', 'Failed'),
        ('skipped', 'Skipped'),
        ('error', 'Error'),
    ]

    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='test_results')
    test_name = models.CharField(max_length=512)
    test_suite = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    duration_seconds = models.FloatField(null=True, blank=True)
    error_message = models.TextField(blank=True)
    stack_trace = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['job', 'test_suite', 'test_name']
        indexes = [
            models.Index(fields=['test_name']),
            models.Index(fields=['status']),
            models.Index(fields=['job']),
        ]

    def __str__(self):
        return f"{self.test_suite}.{self.test_name} - {self.status}"


class FlakyTest(models.Model):
    """Detected Flaky Test"""
    repository = models.ForeignKey(Repository, on_delete=models.CASCADE, related_name='flaky_tests')
    test_name = models.CharField(max_length=512)
    test_suite = models.CharField(max_length=255, blank=True)
    
    # Statistics
    total_runs = models.IntegerField(default=0)
    total_failures = models.IntegerField(default=0)
    total_passes = models.IntegerField(default=0)
    failure_rate = models.FloatField(default=0.0)  # 0.0 to 1.0
    flakiness_score = models.FloatField(default=0.0)  # Custom score
    
    # Timestamps
    first_seen = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)
    last_failure = models.DateTimeField(null=True, blank=True)
    
    # Status
    is_active = models.BooleanField(default=True)
    
    # Additional data
    common_error = models.TextField(blank=True)
    analysis_data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-flakiness_score', '-failure_rate']
        unique_together = ['repository', 'test_name', 'test_suite']
        indexes = [
            models.Index(fields=['repository', '-flakiness_score']),
            models.Index(fields=['-failure_rate']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        return f"{self.test_suite}.{self.test_name} ({self.failure_rate:.1%})"

    def update_statistics(self):
        """Recalculate statistics from test results"""
        # This would query all test results for this test
        # Calculate failure rate, flakiness score, etc.
        if self.total_runs > 0:
            self.failure_rate = self.total_failures / self.total_runs
        self.save()


class Vulnerability(models.Model):
    """Security Vulnerability"""
    SEVERITY_CHOICES = [
        ('critical', 'Critical'),
        ('high', 'High'),
        ('medium', 'Medium'),
        ('low', 'Low'),
        ('info', 'Info'),
    ]

    SCANNER_CHOICES = [
        ('bandit', 'Bandit'),
        ('safety', 'Safety'),
        ('flake8', 'Flake8'),
        ('custom', 'Custom'),
    ]

    build = models.ForeignKey(Build, on_delete=models.CASCADE, related_name='vulnerabilities')
    scanner = models.CharField(max_length=50, choices=SCANNER_CHOICES)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES)
    
    # Vulnerability details
    title = models.CharField(max_length=512)
    description = models.TextField()
    file_path = models.CharField(max_length=512, blank=True)
    line_number = models.IntegerField(null=True, blank=True)
    
    # Reference
    cve_id = models.CharField(max_length=50, blank=True)
    cwe_id = models.CharField(max_length=50, blank=True)
    reference_url = models.URLField(blank=True)
    
    # Status
    is_resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Raw scan data
    raw_data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-severity', '-created_at']
        indexes = [
            models.Index(fields=['build', 'severity']),
            models.Index(fields=['scanner']),
            models.Index(fields=['is_resolved']),
        ]

    def __str__(self):
        return f"[{self.severity.upper()}] {self.title}"


class AuditReport(models.Model):
    """Generated Audit Report"""
    REPORT_TYPE_CHOICES = [
        ('build', 'Build Report'),
        ('repository', 'Repository Report'),
        ('organization', 'Organization Report'),
    ]

    report_type = models.CharField(max_length=20, choices=REPORT_TYPE_CHOICES)
    
    # Relations (one will be set based on type)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, null=True, blank=True, related_name='audit_reports')
    repository = models.ForeignKey(Repository, on_delete=models.CASCADE, null=True, blank=True, related_name='audit_reports')
    build = models.ForeignKey(Build, on_delete=models.CASCADE, null=True, blank=True, related_name='audit_reports')
    
    # Report data
    title = models.CharField(max_length=255)
    summary = models.TextField()
    reliability_score = models.FloatField(default=0.0)  # 0-100
    
    # Metrics
    total_builds = models.IntegerField(default=0)
    successful_builds = models.IntegerField(default=0)
    failed_builds = models.IntegerField(default=0)
    flaky_tests_count = models.IntegerField(default=0)
    vulnerabilities_count = models.IntegerField(default=0)
    
    # Report content
    report_data = models.JSONField(default=dict)
    
    # Timestamps
    generated_at = models.DateTimeField(auto_now_add=True)
    period_start = models.DateTimeField(null=True, blank=True)
    period_end = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-generated_at']
        indexes = [
            models.Index(fields=['report_type', '-generated_at']),
        ]

    def __str__(self):
        return f"{self.title} ({self.generated_at.date()})"
