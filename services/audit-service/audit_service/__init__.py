"""
Django App Initialization
"""

default_app_config = 'audit_service.apps.AuditServiceConfig'

# Import Celery app for Django autodiscovery
from .celery import app as celery_app

__all__ = ('celery_app',)
