"""Persist exact original full bases in fixed-repository public Releases."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, build_opener

if __package__:
    from . import content_asset as assets
else:
    import content_asset as assets


class ResponseUncertain(ValueError):
    """Only ambiguous writes or name conflicts authorize read reconciliation."""


class NameConflict(ResponseUncertain):
    """An existing server name never proves this run created the release."""


def api(method: str, endpoint: str, *, data: bytes | None = None, upload: bool = False):
    host = "https://uploads.github.com" if upload else "https://api.github.com"
    suffix = r"(?:/[1-9][0-9]{0,19})?"
    if upload:
        suffix = r"/[1-9][0-9]{0,19}/assets\?name=(?:content\.zip|content-receipt\.json)"
    elif method == "GET":
        suffix = r"/(?:[1-9][0-9]{0,19}|tags/content-base-[a-f0-9]{64})"
    if not re.fullmatch(re.escape(f"/repos/{assets.REPOSITORY}/releases") + suffix, endpoint):
        raise ValueError("fixed release API required")
    headers = {
        "Authorization": "Bearer " + os.environ["GH_TOKEN"],
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/octet-stream" if upload else "application/json",
    }
    request = Request(host + endpoint, data=data, headers=headers, method=method)
    try:
        with build_opener(assets.NoRedirect()).open(request, timeout=120) as stream:
            raw = stream.read(1048577)
    except HTTPError as error:
        if method == "GET" and error.code == 404:
            return None
        if error.code in {409, 422}:
            raise NameConflict(f"release name conflict: HTTP {error.code}") from None
        if error.code >= 500:
            raise ResponseUncertain(f"release API response uncertain: HTTP {error.code}") from None
        raise ValueError(f"release API hold: HTTP {error.code}; no automatic retry") from None
    except OSError:
        raise ResponseUncertain("release API response uncertain") from None
    if len(raw) > 1048576:
        raise ValueError("release API response too large")
    return json.loads(raw)


def journal(path: Path, operation: str, identity: str) -> None:
    with path.open("a") as stream:
        stream.write(
            json.dumps(
                {
                    "schema_version": "market_intel_pages.base_persistence_attempt.v1",
                    "operation": operation,
                    "identity": identity,
                }
            )
            + "\n"
        )
        stream.flush()
        os.fsync(stream.fileno())


def observe(endpoint: str, select):
    for delay in (0, 5, 15):
        if delay:
            time.sleep(delay)
        found = select(api("GET", endpoint))
        if found is not None:
            return found
    raise ValueError("release write uncertain; reconcile before another write")


def ensure_release(digest: str, revision: str, log: Path, *, allow_create: bool = True):
    tag = "content-base-" + digest
    endpoint = f"/repos/{assets.REPOSITORY}/releases/tags/{tag}"
    release = api("GET", endpoint)
    if release is not None:
        return release, False
    if not allow_create:
        raise ValueError("prior candidate write uncertain; permanent release absent")
    journal(log, "release-intent", tag)
    created_here = True
    try:
        api(
            "POST",
            f"/repos/{assets.REPOSITORY}/releases",
            data=json.dumps(
                {
                    "tag_name": tag,
                    "target_commitish": revision,
                    "name": tag,
                    "body": "Permanent original complete publication base. Do not delete while referenced.",
                    "draft": False,
                    "prerelease": True,
                }
            ).encode(),
        )
    except NameConflict:
        created_here = False
    except ResponseUncertain:
        pass
    return observe(endpoint, lambda value: value), created_here


def verify_asset(asset: dict, path: Path) -> None:
    if asset.get("state") != "uploaded":
        raise ValueError("permanent base asset incomplete")
    with tempfile.TemporaryDirectory() as directory:
        assets.download_asset(
            str(asset["id"]),
            hashlib.sha256(path.read_bytes()).hexdigest(),
            Path(directory) / path.name,
            token=os.environ.get("GH_TOKEN", ""),
        )


def matching_asset(release: dict, name: str):
    values = [item for item in release["assets"] if item["name"] == name]
    if len(values) > 1:
        raise ValueError("duplicate permanent base asset")
    return values[0] if values else None


def ensure_asset(release: dict, path: Path, digest: str, log: Path, *, allow_create: bool = True) -> str:
    asset = matching_asset(release, path.name)
    if asset is None:
        if not allow_create:
            raise ValueError("prior candidate write uncertain; permanent asset absent")
        journal(log, "asset-intent", digest + "/" + path.name)
        endpoint = f"/repos/{assets.REPOSITORY}/releases/{release['id']}"
        try:
            api("POST", endpoint + "/assets?name=" + path.name, data=path.read_bytes(), upload=True)
        except ResponseUncertain:
            pass
        asset = observe(endpoint, lambda value: matching_asset(value, path.name) if value else None)
    if asset.get("state") != "uploaded":
        raise ValueError("permanent base asset incomplete")
    verify_asset(asset, path)
    journal(log, "asset-verified", digest + "/" + path.name)
    return str(asset["id"])


def persist(
    bundle: Path, receipt: Path, revision: str, log: Path, *, allow_create: bool = True
) -> tuple[str, str]:
    if not re.fullmatch("[a-f0-9]{40}", revision):
        raise ValueError("invalid trusted revision")
    digest = hashlib.sha256(bundle.read_bytes()).hexdigest()
    if json.loads(receipt.read_bytes())["archive_sha256"] != digest:
        raise ValueError("original full base differs from receipt")
    if bundle.name != "content.zip" or receipt.name != "content-receipt.json":
        raise ValueError("fixed base asset names required")
    release, created_here = ensure_release(digest, revision, log, allow_create=allow_create)
    allow_create = allow_create and created_here
    asset_id = ensure_asset(release, bundle, digest, log, allow_create=allow_create)
    ensure_asset(release, receipt, digest, log, allow_create=allow_create)
    return asset_id, digest


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", required=True, type=Path)
    args = parser.parse_args()
    root = args.directory
    asset_id, digest = persist(
        root / "content.zip",
        root / "content-receipt.json",
        os.environ["GITHUB_SHA"],
        root / "persistence-journal.jsonl",
        allow_create=os.environ.get("ALLOW_CREATE") == "true",
    )
    with Path(os.environ["GITHUB_OUTPUT"]).open("a") as stream:
        stream.write(f"asset_id={asset_id}\nsha256={digest}\n")


if __name__ == "__main__":
    main()
