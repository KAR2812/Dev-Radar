"""
Django Admin Configuration
"""

from django.contrib import admin
from .models import (
    Organization, Repository, Build, Job, TestResult,
    FlakyTest, Vulnerability, AuditReport
)


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'created_at']
    search_fields = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Repository)
class RepositoryAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'provider', 'organization', 'is_active', 'created_at']
    list_filter = ['provider', 'is_active', 'organization']
    search_fields = ['name', 'full_name']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Build)
class BuildAdmin(admin.ModelAdmin):
    list_display = ['repository', 'build_number', 'status', 'conclusion', 'branch', 'created_at']
    list_filter = ['status', 'conclusion', 'repository']
    search_fields = ['build_number', 'commit_sha', 'commit_message']
    readonly_fields = ['created_at', 'updated_at', 'duration_seconds']
    date_hierarchy = 'created_at'


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ['build', 'name', 'status', 'conclusion', 'stage', 'created_at']
    list_filter = ['status', 'conclusion']
    search_fields = ['name', 'stage']
    readonly_fields = ['created_at', 'updated_at', 'duration_seconds']


@admin.register(TestResult)
class TestResultAdmin(admin.ModelAdmin):
    list_display = ['test_suite', 'test_name', 'status', 'job', 'created_at']
    list_filter = ['status', 'test_suite']
    search_fields = ['test_name', 'test_suite']
    readonly_fields = ['created_at']


@admin.register(FlakyTest)
class FlakyTestAdmin(admin.ModelAdmin):
    list_display = ['test_name', 'repository', 'failure_rate', 'flakiness_score', 'is_active', 'last_failure']
    list_filter = ['is_active', 'repository']
    search_fields = ['test_name', 'test_suite']
    readonly_fields = ['first_seen', 'last_seen', 'last_failure']
    
    def failure_rate(self, obj):
        return f"{obj.failure_rate:.1%}"
    failure_rate.short_description = 'Failure Rate'


@admin.register(Vulnerability)
class VulnerabilityAdmin(admin.ModelAdmin):
    list_display = ['title', 'severity', 'scanner', 'build', 'is_resolved', 'created_at']
    list_filter = ['severity', 'scanner', 'is_resolved']
    search_fields = ['title', 'description', 'cve_id']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(AuditReport)
class AuditReportAdmin(admin.ModelAdmin):
    list_display = ['title', 'report_type', 'reliability_score', 'generated_at']
    list_filter = ['report_type']
    search_fields = ['title', 'summary']
    readonly_fields = ['generated_at']
    date_hierarchy = 'generated_at'
