"""
DRF Serializers for DevRadar API
"""

from rest_framework import serializers
from .models import (
    Organization, Repository, Build, Job, TestResult,
    FlakyTest, Vulnerability, AuditReport
)


class OrganizationSerializer(serializers.ModelSerializer):
    """Organization serializer"""
    repositories_count = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = ['id', 'name', 'slug', 'description', 'repositories_count', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']

    def get_repositories_count(self, obj):
        return obj.repositories.count()


class RepositorySerializer(serializers.ModelSerializer):
    """Repository serializer"""
    organization_name = serializers.CharField(source='organization.name', read_only=True)
    builds_count = serializers.SerializerMethodField()
    flaky_tests_count = serializers.SerializerMethodField()

    class Meta:
        model = Repository
        fields = [
            'id', 'organization', 'organization_name', 'provider', 'provider_id',
            'name', 'full_name', 'url', 'default_branch', 'is_active',
            'builds_count', 'flaky_tests_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_builds_count(self, obj):
        return obj.builds.count()

    def get_flaky_tests_count(self, obj):
        return obj.flaky_tests.filter(is_active=True).count()


class BuildSerializer(serializers.ModelSerializer):
    """Build serializer"""
    repository_name = serializers.CharField(source='repository.full_name', read_only=True)
    jobs_count = serializers.SerializerMethodField()
    vulnerabilities_count = serializers.SerializerMethodField()

    class Meta:
        model = Build
        fields = [
            'id', 'repository', 'repository_name', 'build_id', 'build_number',
            'name', 'status', 'conclusion', 'url', 'commit_sha', 'commit_message',
            'commit_author', 'branch', 'actor_username', 'started_at', 'completed_at',
            'duration_seconds', 'jobs_count', 'vulnerabilities_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'duration_seconds']

    def get_jobs_count(self, obj):
        return obj.jobs.count()

    def get_vulnerabilities_count(self, obj):
        return obj.vulnerabilities.filter(is_resolved=False).count()


class JobSerializer(serializers.ModelSerializer):
    """Job serializer"""
    build_number = serializers.IntegerField(source='build.build_number', read_only=True)
    repository_name = serializers.CharField(source='build.repository.full_name', read_only=True)
    test_results_count = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = [
            'id', 'build', 'build_number', 'repository_name', 'job_id', 'name',
            'status', 'conclusion', 'url', 'stage', 'started_at', 'completed_at',
            'duration_seconds', 'test_results_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'duration_seconds']

    def get_test_results_count(self, obj):
        return obj.test_results.count()


class TestResultSerializer(serializers.ModelSerializer):
    """Test result serializer"""
    job_name = serializers.CharField(source='job.name', read_only=True)

    class Meta:
        model = TestResult
        fields = [
            'id', 'job', 'job_name', 'test_name', 'test_suite', 'status',
            'duration_seconds', 'error_message', 'stack_trace', 'created_at'
        ]
        read_only_fields = ['created_at']


class FlakyTestSerializer(serializers.ModelSerializer):
    """Flaky test serializer"""
    repository_name = serializers.CharField(source='repository.full_name', read_only=True)
    failure_rate_percent = serializers.SerializerMethodField()

    class Meta:
        model = FlakyTest
        fields = [
            'id', 'repository', 'repository_name', 'test_name', 'test_suite',
            'total_runs', 'total_failures', 'total_passes', 'failure_rate',
            'failure_rate_percent', 'flakiness_score', 'first_seen', 'last_seen',
            'last_failure', 'is_active', 'common_error', 'analysis_data'
        ]
        read_only_fields = ['first_seen', 'last_seen', 'last_failure']

    def get_failure_rate_percent(self, obj):
        return round(obj.failure_rate * 100, 2)


class VulnerabilitySerializer(serializers.ModelSerializer):
    """Vulnerability serializer"""
    build_number = serializers.IntegerField(source='build.build_number', read_only=True)
    repository_name = serializers.CharField(source='build.repository.full_name', read_only=True)

    class Meta:
        model = Vulnerability
        fields = [
            'id', 'build', 'build_number', 'repository_name', 'scanner', 'severity',
            'title', 'description', 'file_path', 'line_number', 'cve_id', 'cwe_id',
            'reference_url', 'is_resolved', 'resolved_at', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']


class AuditReportSerializer(serializers.ModelSerializer):
    """Audit report serializer"""
    organization_name = serializers.CharField(source='organization.name', read_only=True, allow_null=True)
    repository_name = serializers.CharField(source='repository.full_name', read_only=True, allow_null=True)
    build_number = serializers.IntegerField(source='build.build_number', read_only=True, allow_null=True)

    class Meta:
        model = AuditReport
        fields = [
            'id', 'report_type', 'organization', 'organization_name', 'repository',
            'repository_name', 'build', 'build_number', 'title', 'summary',
            'reliability_score', 'total_builds', 'successful_builds', 'failed_builds',
            'flaky_tests_count', 'vulnerabilities_count', 'report_data',
            'generated_at', 'period_start', 'period_end'
        ]
        read_only_fields = ['generated_at']


# Event ingestion serializer (for receiving events from Node.js)
class EventIngestionSerializer(serializers.Serializer):
    """Serializer for ingesting events from Node.js service"""
    provider = serializers.ChoiceField(choices=['github', 'gitlab'])
    eventType = serializers.CharField()
    timestamp = serializers.DateTimeField()
    repository = serializers.DictField()
    build = serializers.DictField(required=False, allow_null=True)
    job = serializers.DictField(required=False, allow_null=True)
    commit = serializers.DictField(required=False, allow_null=True)
    metadata = serializers.DictField(required=False, allow_null=True)

    def validate_repository(self, value):
        """Validate repository data"""
        required_fields = ['id', 'name', 'fullName', 'url']
        for field in required_fields:
            if field not in value:
                raise serializers.ValidationError(f"Missing required field: {field}")
        return value
