"""
DRF Permissions for DevRadar API
"""

from rest_framework import permissions


class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Admin users have full access, others have read-only access
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return request.user and request.user.is_staff


class IsAdminUser(permissions.BasePermission):
    """
    Only admin users can access
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_staff


class IsAuthenticatedOrWebhook(permissions.BasePermission):
    """
    Allow authenticated users or webhook ingestion (no auth for webhook endpoint)
    """
    def has_permission(self, request, view):
        # Allow webhook ingestion without authentication
        if view.action == 'ingest':
            return True
        return request.user and request.user.is_authenticated
