"""Read-only adapter for the installed owner's bounded incremental contract."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path

if __package__:
    from . import content_asset as assets
    from . import publication_request as request
else:
    import content_asset as assets
    import publication_request as request


def check_base(parent: str, sha256: str) -> None:
    current = request.live_marker()
    if current is None or current["publication_id"] != parent or current["archive_sha256"] != sha256:
        raise ValueError("incremental base differs from admitted publication parent")


def materialize(
    asset_id: str, sha256: str, base_id: str, base_sha256: str, parent: str, producer: str, output: Path
) -> str:
    check_base(parent, base_sha256)
    token = os.environ.get("CONTENT_METADATA_TOKEN", "")
    assets.download_asset(base_id, base_sha256, output / "base.zip", token=token)
    assets.download_asset(
        asset_id, sha256, output / "transfer.zip", token=token, max_bytes=assets.MAX_TRANSFER_BYTES
    )
    bundle, receipt = output / "content.zip", output / "content-receipt.json"
    subprocess.run(
        [
            "market-materialize-site-transfer",
            "--base",
            str(output / "base.zip"),
            "--base-sha256",
            base_sha256,
            "--transfer",
            str(output / "transfer.zip"),
            "--transfer-sha256",
            sha256,
            "--expected-producer-revision",
            producer,
            "--output",
            str(bundle),
            "--receipt",
            str(receipt),
        ],
        check=True,
    )
    target = json.loads(receipt.read_bytes())["archive_sha256"]
    if hashlib.sha256(bundle.read_bytes()).hexdigest() != target:
        raise ValueError("materialized target differs from original receipt")
    return target


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("asset-id", "sha256", "base-id", "base-sha256", "parent", "producer"):
        parser.add_argument("--" + name, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    digest = materialize(
        args.asset_id, args.sha256, args.base_id, args.base_sha256, args.parent, args.producer, args.output
    )
    with Path(os.environ["GITHUB_OUTPUT"]).open("a") as stream:
        stream.write(f"sha256={digest}\n")


if __name__ == "__main__":
    main()
