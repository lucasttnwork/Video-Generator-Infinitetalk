"""
Process Registry for Agent Self-Protection
==========================================

Tracks the agent's own process ID to prevent self-termination.

This module provides a lightweight registry that tracks the agent's PID
and can verify if a given PID belongs to the agent itself, preventing
accidental self-termination through kill commands.
"""

import os
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


class ProcessRegistry:
    """
    Registry for tracking agent process and preventing self-termination.

    Lightweight implementation focused on self-protection.
    Future enhancements: track spawned processes, directory verification.
    """

    def __init__(self):
        """Initialize registry and capture agent PID."""
        self._agent_pid: int = os.getpid()
        self._project_dir: Optional[Path] = None
        logger.info(f"ProcessRegistry initialized - Agent PID: {self._agent_pid}")

    def initialize(self, project_dir: Path) -> None:
        """
        Initialize registry with project directory.

        Args:
            project_dir: Current project directory
        """
        self._project_dir = project_dir
        logger.info(f"ProcessRegistry project dir set: {project_dir}")

    @property
    def agent_pid(self) -> int:
        """Get agent's PID."""
        return self._agent_pid

    @property
    def project_dir(self) -> Optional[Path]:
        """Get project directory."""
        return self._project_dir

    def is_agent_process(self, pid: int) -> bool:
        """
        Check if a PID is the agent's own process.

        Args:
            pid: Process ID to check

        Returns:
            True if PID matches agent process
        """
        return pid == self._agent_pid


# Global singleton instance
_registry = ProcessRegistry()


def get_process_registry() -> ProcessRegistry:
    """Get the global process registry singleton."""
    return _registry
