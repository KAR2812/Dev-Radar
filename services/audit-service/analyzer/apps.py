"""
Django App Configuration for Analyzer
"""

from django.apps import AppConfig


class AnalyzerConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'analyzer'
    verbose_name = 'DevRadar Analyzer'
