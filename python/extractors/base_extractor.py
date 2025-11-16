from abc import ABC, abstractmethod
from typing import Dict, Any

class DocumentExtractor(ABC):
    """Abstract base for all document extractors."""

    @abstractmethod
    def extract(self, file_path: str) -> Dict[str, Any]:
        """Return dict with at minimum { 'text': str, 'metadata': dict }"""
        raise NotImplementedError
