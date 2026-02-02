"""
URL Configuration for API app
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'organizations', views.OrganizationViewSet, basename='organization')
router.register(r'repositories', views.RepositoryViewSet, basename='repository')
router.register(r'builds', views.BuildViewSet, basename='build')
router.register(r'jobs', views.JobViewSet, basename='job')
router.register(r'tests', views.TestResultViewSet, basename='test')
router.register(r'flaky-tests', views.FlakyTestViewSet, basename='flaky-test')
router.register(r'vulnerabilities', views.VulnerabilityViewSet, basename='vulnerability')
router.register(r'reports', views.AuditReportViewSet, basename='report')
router.register(r'events', views.EventIngestionViewSet, basename='event')

urlpatterns = [
    path('', include(router.urls)),
]
