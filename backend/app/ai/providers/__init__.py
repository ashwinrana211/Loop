from app.ai.providers.base import AIConfigurationError, AIProvider
from app.ai.providers.google import GoogleProvider
from app.core.config import settings

_PROVIDERS: dict[str, type[AIProvider]] = {
    "google": GoogleProvider,
}


def get_provider() -> AIProvider:
    """Resolves the configured provider by name. The service layer calls
    this and never imports a provider implementation directly."""
    provider_cls = _PROVIDERS.get(settings.ai_provider)
    if provider_cls is None:
        raise AIConfigurationError(f"Unsupported AI_PROVIDER: {settings.ai_provider!r}")
    return provider_cls()
