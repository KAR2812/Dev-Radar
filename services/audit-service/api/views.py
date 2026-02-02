"""
DRF Views for DevRadar API
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters
from django.utils import timezone
import logging

from .models import (
    Organization, Repository, Build, Job, TestResult,
    FlakyTest, Vulnerability, AuditReport
)
from .serializers import (
    OrganizationSerializer, RepositorySerializer, BuildSerializer,
    JobSerializer, TestResultSerializer, FlakyTestSerializer,
    VulnerabilitySerializer, AuditReportSerializer, EventIngestionSerializer
)
from .permissions import IsAdminOrReadOnly, IsAuthenticatedOrWebhook
from analyzer.tasks import ingest_event_task, analyze_build_task, detect_flaky_tests_task

logger = logging.getLogger(__name__)


class OrganizationViewSet(viewsets.ModelViewSet):
    """Organization CRUD operations"""
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'slug']
    ordering_fields = ['name', 'created_at']


class RepositoryViewSet(viewsets.ModelViewSet):
    """Repository CRUD operations"""
    queryset = Repository.objects.select_related('organization').all()
    serializer_class = RepositorySerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['provider', 'organization', 'is_active']
    search_fields = ['name', 'full_name']
    ordering_fields = ['name', 'created_at']

    @action(detail=True, methods=['post'])
    def analyze(self, request, pk=None):
        """Trigger flaky test analysis for repository"""
        repository = self.get_object()
        days = int(request.data.get('days', 30))
        
        # Trigger Celery task
        task = detect_flaky_tests_task.delay(repository.id, days)
        
        return Response({
            'message': f'Analysis started for {repository.full_name}',
            'task_id': task.id,
            'repository_id': repository.id
        })


class BuildViewSet(viewsets.ModelViewSet):
    """Build CRUD operations"""
    queryset = Build.objects.select_related('repository').all()
    serializer_class = BuildSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['repository', 'status', 'conclusion', 'branch']
    search_fields = ['name', 'commit_sha', 'commit_message']
    ordering_fields = ['build_number', 'created_at', 'started_at']
    ordering = ['-created_at']

    @action(detail=True, methods=['get'])
    def jobs(self, request, pk=None):
        """Get all jobs for a build"""
        build = self.get_object()
        jobs = build.jobs.all()
        serializer = JobSerializer(jobs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def vulnerabilities(self, request, pk=None):
        """Get all vulnerabilities for a build"""
        build = self.get_object()
        vulnerabilities = build.vulnerabilities.all()
        serializer = VulnerabilitySerializer(vulnerabilities, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def analyze(self, request, pk=None):
        """Trigger analysis for a completed build"""
        build = self.get_object()
        
        if build.status != 'completed':
            return Response(
                {'error': 'Build must be completed to analyze'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Trigger Celery task
        task = analyze_build_task.delay(build.id)
        
        return Response({
            'message': f'Analysis started for build #{build.build_number}',
            'task_id': task.id,
            'build_id': build.id
        })


class JobViewSet(viewsets.ModelViewSet):
    """Job CRUD operations"""
    queryset = Job.objects.select_related('build', 'build__repository').all()
    serializer_class = JobSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['build', 'status', 'conclusion']
    search_fields = ['name', 'stage']
    ordering_fields = ['created_at', 'started_at']

    @action(detail=True, methods=['get'])
    def tests(self, request, pk=None):
        """Get all test results for a job"""
        job = self.get_object()
        tests = job.test_results.all()
        serializer = TestResultSerializer(tests, many=True)
        return Response(serializer.data)


class TestResultViewSet(viewsets.ModelViewSet):
    """Test result CRUD operations"""
    queryset = TestResult.objects.select_related('job', 'job__build').all()
    serializer_class = TestResultSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['job', 'status', 'test_suite']
    search_fields = ['test_name', 'test_suite']
    ordering_fields = ['created_at', 'duration_seconds']


class FlakyTestViewSet(viewsets.ReadOnlyModelViewSet):
    """Flaky test read-only operations"""
    queryset = FlakyTest.objects.select_related('repository').filter(is_active=True)
    serializer_class = FlakyTestSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['repository', 'is_active']
    search_fields = ['test_name', 'test_suite']
    ordering_fields = ['flakiness_score', 'failure_rate', 'last_failure']
    ordering = ['-flakiness_score']

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        """Mark flaky test as resolved"""
        flaky_test = self.get_object()
        flaky_test.is_active = False
        flaky_test.save()
        
        return Response({
            'message': f'Flaky test {flaky_test.test_name} marked as resolved',
            'is_active': flaky_test.is_active
        })


class VulnerabilityViewSet(viewsets.ModelViewSet):
    """Vulnerability CRUD operations"""
    queryset = Vulnerability.objects.select_related('build', 'build__repository').all()
    serializer_class = VulnerabilitySerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['build', 'scanner', 'severity', 'is_resolved']
    search_fields = ['title', 'description', 'cve_id']
    ordering_fields = ['severity', 'created_at']
    ordering = ['-severity', '-created_at']

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        """Mark vulnerability as resolved"""
        vulnerability = self.get_object()
        vulnerability.is_resolved = True
        vulnerability.resolved_at = timezone.now()
        vulnerability.save()
        
        return Response({
            'message': f'Vulnerability marked as resolved',
            'is_resolved': vulnerability.is_resolved,
            'resolved_at': vulnerability.resolved_at
        })


class AuditReportViewSet(viewsets.ReadOnlyModelViewSet):
    """Audit report read-only operations"""
    queryset = AuditReport.objects.all()
    serializer_class = AuditReportSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['report_type', 'organization', 'repository']
    ordering_fields = ['generated_at', 'reliability_score']
    ordering = ['-generated_at']


class EventIngestionViewSet(viewsets.ViewSet):
    """Event ingestion from Node.js service"""
    permission_classes = [IsAuthenticatedOrWebhook]

    @action(detail=False, methods=['post'])
    def ingest(self, request):
        """
        Receive and process events from Node.js service
        """
        serializer = EventIngestionSerializer(data=request.data)
        
        if not serializer.is_valid():
            logger.error(f'Invalid event data: {serializer.errors}')
            return Response(
                {'error': 'Invalid event data', 'details': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        event_data = serializer.validated_data
        
        # Trigger async processing
        try:
            task = ingest_event_task.delay(event_data)
            logger.info(f'Event ingestion task started: {task.id}')
            
            return Response({
                'message': 'Event received and queued for processing',
                'task_id': task.id,
                'event_type': event_data['eventType']
            }, status=status.HTTP_202_ACCEPTED)
            
        except Exception as e:
            logger.error(f'Failed to queue event: {str(e)}', exc_info=True)
            return Response(
                {'error': 'Failed to process event'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def health(self, request):
        """Health check endpoint"""
        return Response({
            'status': 'healthy',
            'service': 'DevRadar Audit Service',
            'timestamp': timezone.now().isoformat()
        })
