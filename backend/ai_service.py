import logging
import os

import httpx
from dotenv import load_dotenv
from pathlib import Path


# Environment configuration
ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_PATH)


# AI configuration
OLLAMA_BASE_URL = os.getenv(
    "OLLAMA_BASE_URL",
    "http://127.0.0.1:11434"
).rstrip("/")

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "qwen3:1.7b"
)

OLLAMA_TIMEOUT = 120.0


# Logging
logger = logging.getLogger(__name__)


# Custom AI service exception
class AIServiceError(Exception):
    pass


# Check Ollama server and model availability
def check_ai_status():
    status = {
        "serverConnected": False,
        "modelAvailable": False,
        "model": OLLAMA_MODEL,
        "ready": False,
        "error": None
    }

    try:
        with httpx.Client(timeout=3.0) as client:
            response = client.get(
                f"{OLLAMA_BASE_URL}/api/tags"
            )

            response.raise_for_status()
            data = response.json()

        status["serverConnected"] = True

        installed_models = [
            model.get("name") or model.get("model")
            for model in data.get("models", [])
        ]

        status["modelAvailable"] = (
            OLLAMA_MODEL in installed_models
        )

        status["ready"] = (
            status["serverConnected"]
            and status["modelAvailable"]
        )

        if not status["modelAvailable"]:
            status["error"] = (
                f"Required model {OLLAMA_MODEL} "
                "is not installed."
            )

    except httpx.TimeoutException:
        status["error"] = "Ollama connection timed out."

    except httpx.ConnectError:
        status["error"] = "Unable to connect to Ollama."

    except httpx.HTTPError as error:
        status["error"] = "Ollama HTTP request failed."
        logger.warning("Ollama HTTP error: %s", error)

    except (ValueError, TypeError, AttributeError):
        status["error"] = "Invalid response from Ollama."

    return status


# Generate an AI response
def generate_ai_response(
    prompt: str,
    response_format: str | dict = "json",
    max_tokens: int = 512
):
    if not isinstance(prompt, str) or not prompt.strip():
        raise AIServiceError("AI prompt cannot be empty.")

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "think": False,
        "format": response_format,
        "keep_alive": "5m",
        "options": {
            "temperature": 0,
            "num_predict": max_tokens
        }
    }

    try:
        with httpx.Client(
            timeout=httpx.Timeout(
                OLLAMA_TIMEOUT,
                connect=3.0
            )
        ) as client:

            response = client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json=payload
            )

            response.raise_for_status()
            data = response.json()

        generated_text = data.get("response", "")

        if not isinstance(generated_text, str):
            raise AIServiceError(
                "AI returned an invalid response type."
            )

        if not generated_text.strip():
            raise AIServiceError(
                "AI returned an empty response."
            )

        if data.get("done_reason") == "length":
            raise AIServiceError(
                "AI response exceeded the token limit."
            )

        return {
            "response": generated_text.strip(),
            "model": data.get("model", OLLAMA_MODEL),
            "durationSeconds": round(
                data.get("total_duration", 0)
                / 1_000_000_000,
                2
            ),
            "generatedTokens": data.get("eval_count", 0)
        }

    except httpx.TimeoutException as error:
        raise AIServiceError(
            "AI processing timed out."
        ) from error

    except httpx.ConnectError as error:
        raise AIServiceError(
            "Unable to connect to Ollama."
        ) from error

    except httpx.HTTPStatusError as error:
        raise AIServiceError(
            f"Ollama returned HTTP status "
            f"{error.response.status_code}."
        ) from error

    except httpx.HTTPError as error:
        raise AIServiceError(
            "Communication with Ollama failed."
        ) from error

    except (ValueError, TypeError, AttributeError) as error:
        raise AIServiceError(
            "Invalid response received from Ollama."
        ) from error


# Standalone connection test
if __name__ == "__main__":
    import json

    print("=" * 50)
    print("ResumeRank AI Service")
    print("=" * 50)

    status = check_ai_status()

    print(json.dumps(status, indent=4))

    if status["ready"]:
        print("\nAI service is ready!")

        try:
            result = generate_ai_response(
                prompt=(
                    'Return a JSON object with one field '
                    'called "message" containing the value '
                    '"AI connection successful".'
                ),
                max_tokens=128
            )

            print("\nAI response:")
            print(result["response"])

            print(
                "\nModel:",
                result["model"]
            )

            print(
                "Duration:",
                result["durationSeconds"],
                "seconds"
            )

            print(
                "Generated tokens:",
                result["generatedTokens"]
            )

        except AIServiceError as error:
            print("\nAI test failed:", error)

    else:
        print("\nAI service is not ready.")