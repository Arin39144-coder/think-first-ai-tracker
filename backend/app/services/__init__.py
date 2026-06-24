# backend/app/services/__init__.py
"""
Package des services
"""
from .dependency_score import DependencyScoreCalculator
from .advice_generator import AdviceGenerator
from .stats_service import StatsService

__all__ = [
    'DependencyScoreCalculator',
    'AdviceGenerator',
    'StatsService'
]