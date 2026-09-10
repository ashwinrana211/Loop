"""
Google Gemini provider. This is the ONLY file in the application allowed to
import the google-genai SDK - app/ai/service.py and everything above it only
ever deal with AIMessage/AIResponse/AIProviderError from base.py.

Model IDs and their order come entirely from settings.ai_model_chain_list -
never hardcode a model name outside configuration. The fallback chain
(trying each configured model in order) lives here, not in the service
layer, since it's a Google-specific concern - a different provider might
not have a notion of a "model chain" at all.
"""

import logging

from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.ai.providers.base import (
    AIConfigurationError,
    AIMessage,
    AIProvider,
    AIResponse,
    AIRetryableProviderError,
    AIRole,
)
from app.core.config import settings

logger = logging.getLogger(__name__)

# Statuses worth trying the next model for. Everything else (400 bad
# request, 401/403 auth, 404 unknown model) is a configuration/request
# problem that another model won't fix.
_RETRYABLE_STATUS_CODES = {408, 429, 500, 502, 503, 504}

_ROLE_MAP = {AIRole.USER: "user", AIRole.ASSISTANT: "model"}

# Gemini SDK requests hang without an explicit timeout; keep this short and
# rely on the model fallback chain rather than per-model retries, so a
# single request's worst case is bounded and predictable.
_REQUEST_TIMEOUT_MS = 30_000


class GoogleProvider(AIProvider):
    def __init__(self) -> None:
        if not settings.google_api_key:
            raise AIConfigurationError("GOOGLE_API_KEY is not configured")

        model_chain = settings.ai_model_chain_list
        if not model_chain:
            raise AIConfigurationError("AI_MODEL_CHAIN is not configured")

        self._model_chain = model_chain
        self._client = genai.Client(
            api_key=settings.google_api_key,
            http_options=types.HttpOptions(timeout=_REQUEST_TIMEOUT_MS),
        )

    def complete(self, messages: list[AIMessage], system_instruction: str) -> AIResponse:
        contents = [
            types.Content(role=_ROLE_MAP[message.role], parts=[types.Part.from_text(text=message.content)])
            for message in messages
        ]
        config = types.GenerateContentConfig(system_instruction=system_instruction)

        last_error: Exception | None = None

        for model in self._model_chain:
            try:
                response = self._client.models.generate_content(model=model, contents=contents, config=config)
            except APIError as error:
                if error.code in _RETRYABLE_STATUS_CODES:
                    logger.warning("AI model %s failed retryably (%s): %s", model, error.code, error.message)
                    last_error = error
                    continue
                logger.error("AI model %s failed non-retryably (%s): %s", model, error.code, error.message)
                raise AIConfigurationError(f"Gemini request rejected ({error.code}): {error.message}") from error
            except Exception as error:  # network errors, timeouts, etc. from the underlying HTTP client
                logger.warning("AI model %s failed with a network/transport error: %s", model, error)
                last_error = error
                continue

            text = (response.text or "").strip()
            if not text:
                logger.warning("AI model %s returned an empty response", model)
                last_error = AIRetryableProviderError(f"{model} returned an empty response")
                continue

            return AIResponse(content=text, model=model)

        raise AIRetryableProviderError(
            f"All configured models failed. Last error: {last_error}"
        ) from last_error
