"""Incremental materialization binds one admitted complete base and owner output."""

import hashlib
from pathlib import Path

import pytest

from scripts.publication import transfer as content_transfer


def test_base_must_match_admitted_parent(monkeypatch):
    monkeypatch.setattr(
        content_transfer.request,
        "live_marker",
        lambda: {
            "publication_id": "parent",
            "archive_sha256": "a" * 64,
        },
    )
    content_transfer.check_base("parent", "a" * 64)
    for parent, digest in [("other", "a" * 64), ("parent", "b" * 64)]:
        with pytest.raises(ValueError, match="base"):
            content_transfer.check_base(parent, digest)


def test_missing_parent_holds(monkeypatch):
    monkeypatch.setattr(content_transfer.request, "live_marker", lambda: None)
    with pytest.raises(ValueError, match="base"):
        content_transfer.check_base("__bootstrap__", "a" * 64)


def test_materialize_uses_installed_cli_and_binds_original_target(tmp_path, monkeypatch):
    calls = []
    downloads = []
    target = b"original canonical archive"
    digest = hashlib.sha256(target).hexdigest()
    monkeypatch.setattr(content_transfer, "check_base", lambda *args: None)

    def download(*args, **kwargs):
        downloads.append((args[0], kwargs))
        Path(args[2]).write_bytes(b"input")

    monkeypatch.setattr(content_transfer.assets, "download_asset", download)

    def run(command, **kwargs):
        calls.append(command)
        if command[0] == "market-materialize-site-transfer":
            Path(command[command.index("--output") + 1]).write_bytes(target)
            Path(command[command.index("--receipt") + 1]).write_text('{"archive_sha256":"' + digest + '"}\n')

    monkeypatch.setattr(content_transfer.subprocess, "run", run)
    assert content_transfer.materialize("1", "b" * 64, "2", "a" * 64, "parent", "c" * 40, tmp_path) == digest
    assert downloads[0][0] == "2"
    assert "max_bytes" not in downloads[0][1]
    assert downloads[1][1]["max_bytes"] == 70 * 1024 * 1024
    assert calls[0][0] == "market-materialize-site-transfer"
    assert "--base-sha256" in calls[0]
    assert (tmp_path / "content.zip").read_bytes() == target


def test_reconstructed_target_digest_mismatch(tmp_path, monkeypatch):
    monkeypatch.setattr(content_transfer, "check_base", lambda *args: None)
    monkeypatch.setattr(content_transfer.assets, "download_asset", lambda *args, **_kwargs: None)

    def run(command, **kwargs):
        (tmp_path / "content.zip").write_bytes(b"bad")
        (tmp_path / "content-receipt.json").write_text('{"archive_sha256":"' + "f" * 64 + '"}')

    monkeypatch.setattr(content_transfer.subprocess, "run", run)
    with pytest.raises(ValueError, match="target"):
        content_transfer.materialize("1", "b" * 64, "2", "a" * 64, "parent", "c" * 40, tmp_path)
