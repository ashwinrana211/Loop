"""
Provider-neutral primitives. Nothing outside providers/ should ever import
a provider SDK directly - the rest of the app only ever sees AIMessage,
AIResponse, and this exception hierarchy.
"""

from dataclasses import dataclass
from enum import Enum


class AIRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"


@dataclass
class AIMessage:
    role: AIRole
    content: str


@dataclass
class AIResponse:
    content: str
    # Which model in the configured chain actually produced this - useful
    # for server-side logging only. Never persisted to the Message table,
    # never returned to the frontend.
    model: str


class AIProviderError(Exception):
    """Base class for every provider-layer failure."""


class AIRetryableProviderError(AIProviderError):
    """Transient failure (rate limit, quota, 5xx, timeout, network) - safe
    to try the next model in the configured chain."""


class AIConfigurationError(AIProviderError):
    """Permanent failure (missing/invalid API key, bad request, unsupported
    provider) - trying another model will not help."""


class AIProvider:
    """Minimal interface: send bounded conversation messages plus a system
    instruction, get back a single text response. No streaming, no tools,
    no agents - V1 only needs this."""

    def complete(self, messages: list[AIMessage], system_instruction: str) -> AIResponse:
        raise NotImplementedError
