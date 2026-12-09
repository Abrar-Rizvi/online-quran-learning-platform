from io import BytesIO
from urllib.parse import urlsplit
from uuid import uuid4

from cloudinary import uploader
from fastapi import HTTPException
from PIL import Image

from .config import settings

MAX_COVER_BYTES = 5 * 1024 * 1024
MAX_DECODED_PIXELS = 40_000_000
IMAGE_FORMATS = ("JPEG", "PNG", "WEBP")


def require_cloudinary_settings() -> tuple[str, str, str]:
    credentials = (
        settings.cloudinary_cloud_name.strip(),
        settings.cloudinary_api_key.get_secret_value().strip(),
        settings.cloudinary_api_secret.get_secret_value().strip(),
    )
    if not all(credentials):
        raise HTTPException(503, "Image uploads are not configured. You can still paste an image link.")
    return credentials


def _validate_image(image: bytes) -> None:
    try:
        with Image.open(BytesIO(image), formats=IMAGE_FORMATS) as decoded:
            frames = getattr(decoded, "n_frames", 1)
            if decoded.width * decoded.height * frames > MAX_DECODED_PIXELS:
                raise HTTPException(422, "The image dimensions or animation are too large. Choose a smaller image.")
            decoded.verify()
        # Decoding every frame also catches truncated image data.
        with Image.open(BytesIO(image), formats=IMAGE_FORMATS) as decoded:
            for index in range(frames):
                decoded.seek(index)
                decoded.load()
    except Image.DecompressionBombError:
        raise HTTPException(422, "The image dimensions are too large. Choose a smaller image.") from None
    except (OSError, SyntaxError, ValueError, EOFError):
        raise HTTPException(415, "Choose a valid JPG, PNG, or WebP image.") from None


def upload_cover_image(image: bytes, credentials: tuple[str, str, str]) -> str:
    _validate_image(image)
    cloud_name, api_key, api_secret = credentials
    try:
        result = uploader.upload(
            image,
            cloud_name=cloud_name,
            api_key=api_key,
            api_secret=api_secret,
            folder="blog-images",
            public_id=uuid4().hex,
            overwrite=False,
            resource_type="image",
            timeout=30,
        )
        url = result.get("secure_url") if isinstance(result, dict) else None
        if isinstance(url, str):
            parsed = urlsplit(url)
            if parsed.scheme == "https" and parsed.hostname and not parsed.username and not parsed.password:
                return url
    except Exception:
        # Provider diagnostics may contain confidential request details.
        raise HTTPException(502, "The image service couldn't upload your file. Try again or paste an image link.") from None
    raise HTTPException(502, "The image service couldn't upload your file. Try again or paste an image link.")
