"""Vercel Blob REST storage client for public JSON snapshots.

Write access uses ``BLOB_READ_WRITE_TOKEN`` exclusively on the backend.
Public readers fetch the returned ``*.public.blob.vercel-storage.com`` CDN URLs directly.
"""

from __future__ import annotations

import json
import re
import time
from dataclasses import dataclass
from typing import Any, Protocol

import httpx

VERCEL_BLOB_API_BASE_URL = "https://blob.vercel-storage.com"
VERCEL_BLOB_API_VERSION = "7"

_BLOB_TOKEN_RE = re.compile(r"vercel_blob_rw_[A-Za-z0-9_-]+", re.IGNORECASE)


class BlobStorageError(RuntimeError):
    """Sanitized storage error safe to log without leaking credentials."""


def sanitize_blob_error(exc: BaseException, token: str | None = None) -> str:
    message = str(exc).strip() or exc.__class__.__name__
    if token:
        message = message.replace(token, "[REDACTED]")
    message = _BLOB_TOKEN_RE.sub("[REDACTED_BLOB_TOKEN]", message)
    if len(message) > 300:
        message = message[:297] + "..."
    return message


@dataclass(frozen=True)
class StoredBlob:
    url: str
    pathname: str
    uploaded_at: str | None = None
    cache_control_max_age: int | None = None


class BlobStore(Protocol):
    def put_json(
        self,
        pathname: str,
        payload: bytes,
        *,
        cache_control_max_age: int,
        allow_overwrite: bool = True,
    ) -> StoredBlob: ...

    def get_json(self, pathname: str) -> dict[str, Any] | None: ...

    def list_blobs(self, prefix: str) -> list[StoredBlob]: ...

    def delete_blobs(self, urls: list[str]) -> None: ...


class VercelBlobStore:
    """HTTP client talking directly to Vercel Blob's REST API via httpx."""

    def __init__(
        self,
        *,
        token: str,
        api_base_url: str = VERCEL_BLOB_API_BASE_URL,
        timeout_seconds: float = 20.0,
        http_client: httpx.Client | None = None,
    ) -> None:
        cleaned = token.strip()
        if not cleaned:
            raise BlobStorageError("Vercel Blob token must be non-empty")
        self._token = cleaned
        self._api_base_url = api_base_url.rstrip("/")
        self._timeout = timeout_seconds
        self._client = http_client

    def _auth_headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._token}",
            "x-api-version": VERCEL_BLOB_API_VERSION,
        }

    def _request(self, method: str, url: str, **kwargs: Any) -> httpx.Response:
        try:
            if self._client is not None:
                return self._client.request(method, url, timeout=self._timeout, **kwargs)
            with httpx.Client(timeout=self._timeout) as client:
                return client.request(method, url, **kwargs)
        except Exception as exc:
            raise BlobStorageError(sanitize_blob_error(exc, self._token)) from exc

    def put_json(
        self,
        pathname: str,
        payload: bytes,
        *,
        cache_control_max_age: int,
        allow_overwrite: bool = True,
    ) -> StoredBlob:
        clean_path = pathname.lstrip("/")
        url = f"{self._api_base_url}/{clean_path}"
        headers = {
            **self._auth_headers(),
            "content-type": "application/json; charset=utf-8",
            "x-content-type": "application/json",
            "x-add-random-suffix": "0",
            "x-allow-overwrite": "1" if allow_overwrite else "0",
            "x-cache-control-max-age": str(max(0, int(cache_control_max_age))),
        }
        response = self._request("PUT", url, headers=headers, content=payload)
        if response.status_code >= 400:
            detail = sanitize_blob_error(RuntimeError(response.text), self._token)
            raise BlobStorageError(
                f"Vercel Blob PUT failed ({response.status_code}): {detail}"
            )
        data = response.json()
        return StoredBlob(
            url=str(data["url"]),
            pathname=str(data.get("pathname") or clean_path),
            uploaded_at=str(data["uploadedAt"]) if data.get("uploadedAt") else None,
            cache_control_max_age=cache_control_max_age,
        )

    def list_blobs(self, prefix: str) -> list[StoredBlob]:
        clean_prefix = prefix.lstrip("/")
        response = self._request(
            "GET",
            self._api_base_url,
            headers=self._auth_headers(),
            params={"prefix": clean_prefix, "limit": "100"},
        )
        if response.status_code >= 400:
            detail = sanitize_blob_error(RuntimeError(response.text), self._token)
            raise BlobStorageError(
                f"Vercel Blob LIST failed ({response.status_code}): {detail}"
            )
        payload = response.json()
        items = payload.get("blobs") or []
        return [
            StoredBlob(
                url=str(item["url"]),
                pathname=str(item.get("pathname") or ""),
                uploaded_at=str(item["uploadedAt"]) if item.get("uploadedAt") else None,
            )
            for item in items
            if isinstance(item, dict) and item.get("url")
        ]

    def get_json(self, pathname: str) -> dict[str, Any] | None:
        clean_path = pathname.lstrip("/")
        matches = [b for b in self.list_blobs(clean_path) if b.pathname == clean_path]
        if not matches:
            return None
        target_url = matches[0].url
        separator = "&" if "?" in target_url else "?"
        bust_url = f"{target_url}{separator}ts={int(time.time() * 1000)}"
        response = self._request(
            "GET",
            bust_url,
            headers={"Cache-Control": "no-cache", "Pragma": "no-cache"},
        )
        if response.status_code == 404:
            return None
        if response.status_code >= 400:
            detail = sanitize_blob_error(RuntimeError(response.text), self._token)
            raise BlobStorageError(
                f"Vercel Blob GET failed ({response.status_code}): {detail}"
            )
        parsed = response.json()
        return parsed if isinstance(parsed, dict) else None

    def delete_blobs(self, urls: list[str]) -> None:
        if not urls:
            return
        response = self._request(
            "POST",
            f"{self._api_base_url}/delete",
            headers={
                **self._auth_headers(),
                "content-type": "application/json",
            },
            json={"urls": urls},
        )
        if response.status_code >= 400:
            detail = sanitize_blob_error(RuntimeError(response.text), self._token)
            raise BlobStorageError(
                f"Vercel Blob DELETE failed ({response.status_code}): {detail}"
            )


class InMemoryBlobStore:
    """Deterministic in-memory BlobStore double for unit and integration tests."""

    def __init__(
        self,
        *,
        base_public_url: str = "https://test-store.public.blob.vercel-storage.com",
    ) -> None:
        self._base_public_url = base_public_url.rstrip("/")
        self._blobs: dict[str, tuple[bytes, StoredBlob]] = {}
        self.put_calls: list[str] = []
        self.delete_calls: list[list[str]] = []
        self.fail_on_put_Substring: str | None = None

    def put_json(
        self,
        pathname: str,
        payload: bytes,
        *,
        cache_control_max_age: int,
        allow_overwrite: bool = True,
    ) -> StoredBlob:
        clean_path = pathname.lstrip("/")
        if self.fail_on_put_Substring and self.fail_on_put_Substring in clean_path:
            raise BlobStorageError(f"Simulated upload failure for {clean_path}")
        if not allow_overwrite and clean_path in self._blobs:
            raise BlobStorageError(f"Blob already exists: {clean_path}")
        blob = StoredBlob(
            url=f"{self._base_public_url}/{clean_path}",
            pathname=clean_path,
            uploaded_at=str(int(time.time() * 1000)),
            cache_control_max_age=cache_control_max_age,
        )
        self._blobs[clean_path] = (bytes(payload), blob)
        self.put_calls.append(clean_path)
        return blob

    def get_json(self, pathname: str) -> dict[str, Any] | None:
        clean_path = pathname.lstrip("/")
        entry = self._blobs.get(clean_path)
        if entry is None:
            return None
        parsed = json.loads(entry[0].decode("utf-8"))
        return parsed if isinstance(parsed, dict) else None

    def get_raw_bytes(self, pathname: str) -> bytes | None:
        clean_path = pathname.lstrip("/")
        entry = self._blobs.get(clean_path)
        return entry[0] if entry is not None else None

    def list_blobs(self, prefix: str) -> list[StoredBlob]:
        clean_prefix = prefix.lstrip("/")
        return [
            blob
            for path, (_raw, blob) in self._blobs.items()
            if path.startswith(clean_prefix)
        ]

    def delete_blobs(self, urls: list[str]) -> None:
        if not urls:
            return
        self.delete_calls.append(list(urls))
        url_set = set(urls)
        to_delete = [
            path for path, (_raw, blob) in self._blobs.items() if blob.url in url_set
        ]
        for path in to_delete:
            del self._blobs[path]
