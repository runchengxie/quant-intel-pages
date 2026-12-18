"""Permanent full bases reconcile response loss without replacing assets."""

import hashlib

import pytest

from scripts.publication import base as content_base


def test_existing_base_is_verified_without_write(tmp_path, monkeypatch):
    payload = tmp_path / "content.zip"
    payload.write_bytes(b"original")
    digest = hashlib.sha256(payload.read_bytes()).hexdigest()
    metadata = {"id": 42, "name": "content.zip", "state": "uploaded", "size": 8}
    monkeypatch.setattr(content_base, "api", lambda *args, **kwargs: pytest.fail("unexpected write"))
    monkeypatch.setattr(content_base, "verify_asset", lambda asset, path: None)
    assert (
        content_base.ensure_asset({"id": 1, "assets": [metadata]}, payload, digest, tmp_path / "journal")
        == "42"
    )


@pytest.mark.parametrize("state", ["starter", "uploading"])
def test_uploading_asset_is_hold(tmp_path, state):
    path = tmp_path / "content.zip"
    path.write_bytes(b"original")
    with pytest.raises(ValueError, match="incomplete"):
        content_base.ensure_asset(
            {"id": 1, "assets": [{"id": 42, "name": path.name, "state": state}]},
            path,
            "a" * 64,
            tmp_path / "journal",
        )


def test_lost_upload_response_reconciles_once(tmp_path, monkeypatch):
    path = tmp_path / "content.zip"
    path.write_bytes(b"original")
    calls = []

    def api(method, endpoint, **kwargs):
        calls.append(method)
        if method == "POST":
            raise content_base.ResponseUncertain("response lost")
        return {"id": 1, "assets": [{"id": 42, "name": path.name, "state": "uploaded"}]}

    monkeypatch.setattr(content_base, "api", api)
    monkeypatch.setattr(content_base, "verify_asset", lambda *args: None)
    assert content_base.ensure_asset({"id": 1, "assets": []}, path, "a" * 64, tmp_path / "journal") == "42"
    assert calls == ["POST", "GET"]
    assert "intent" in (tmp_path / "journal").read_text()


def test_absent_after_response_loss_never_rewrites(tmp_path, monkeypatch):
    path = tmp_path / "content.zip"
    path.write_bytes(b"original")
    calls = []

    def api(method, endpoint, **kwargs):
        calls.append(method)
        if method == "POST":
            raise content_base.ResponseUncertain("response lost")
        return {"id": 1, "assets": []}

    monkeypatch.setattr(content_base, "api", api)
    monkeypatch.setattr(content_base.time, "sleep", lambda _: None)
    with pytest.raises(ValueError, match="uncertain"):
        content_base.ensure_asset({"id": 1, "assets": []}, path, "a" * 64, tmp_path / "journal")
    assert calls.count("POST") == 1
    assert calls.count("GET") == 3


def test_prior_uncertain_attempt_never_creates_missing_asset(tmp_path, monkeypatch):
    path = tmp_path / "content.zip"
    path.write_bytes(b"original")
    monkeypatch.setattr(content_base, "api", lambda *args, **kwargs: pytest.fail("must not write"))
    with pytest.raises(ValueError, match="prior candidate write uncertain"):
        content_base.ensure_asset(
            {"id": 1, "assets": []}, path, "a" * 64, tmp_path / "journal", allow_create=False
        )


def test_prior_uncertain_attempt_never_creates_release(tmp_path, monkeypatch):
    monkeypatch.setattr(content_base, "api", lambda *args, **kwargs: None)
    with pytest.raises(ValueError, match="prior candidate write uncertain"):
        content_base.ensure_release("a" * 64, "b" * 40, tmp_path / "journal", allow_create=False)


def test_permanent_public_bytes_are_rechecked(tmp_path, monkeypatch):
    path = tmp_path / "content.zip"
    path.write_bytes(b"original")
    seen = []
    monkeypatch.setenv("GH_TOKEN", "secret")

    def download(asset_id, digest, output, **kwargs):
        seen.append((asset_id, digest, kwargs["token"]))

    monkeypatch.setattr(content_base.assets, "download_asset", download)
    content_base.verify_asset({"id": 42, "state": "uploaded"}, path)
    assert seen == [("42", hashlib.sha256(b"original").hexdigest(), "secret")]
    with pytest.raises(ValueError, match="incomplete"):
        content_base.verify_asset({"id": 42, "state": "starter"}, path)


def test_release_create_response_loss_is_read_reconciled(tmp_path, monkeypatch):
    calls = []
    release = {"id": 1, "assets": []}

    def api(method, endpoint, **kwargs):
        calls.append(method)
        if method == "POST":
            raise content_base.ResponseUncertain("lost")
        return None if len(calls) == 1 else release

    monkeypatch.setattr(content_base, "api", api)
    assert content_base.ensure_release("a" * 64, "b" * 40, tmp_path / "journal") == (release, True)
    assert calls == ["GET", "POST", "GET"]


def test_duplicate_assets_hold():
    with pytest.raises(ValueError, match="duplicate"):
        content_base.matching_asset(
            {"assets": [{"name": "content.zip"}, {"name": "content.zip"}]}, "content.zip"
        )


def test_api_credentials_stay_on_fixed_endpoint(monkeypatch):
    import io
    import json

    calls = []

    class Opener:
        def open(self, request, timeout):
            calls.append(request)
            return io.BytesIO(json.dumps({"id": 1}).encode())

    monkeypatch.setenv("GH_TOKEN", "secret")
    monkeypatch.setattr(content_base, "build_opener", lambda *args: Opener())
    assert content_base.api("GET", "/repos/runchengxie/quant-intel-pages/releases/1") == {"id": 1}
    assert calls[0].get_header("Authorization") == "Bearer secret"
    with pytest.raises(ValueError, match="fixed"):
        content_base.api("GET", "/repos/other/repo/releases/1")


def test_authenticated_endpoint_cannot_escape_release_scope():
    for endpoint in [
        "/repos/runchengxie/quant-intel-pages/releases-evil",
        "/repos/runchengxie/quant-intel-pages/releases/../actions",
        "/repos/runchengxie/quant-intel-pages/releases/1?unexpected=1",
    ]:
        with pytest.raises(ValueError, match="fixed"):
            content_base.api("GET", endpoint)


def test_existing_partial_release_never_authorizes_missing_asset_write(tmp_path, monkeypatch):
    import json

    bundle = tmp_path / "content.zip"
    bundle.write_bytes(b"original")
    digest = hashlib.sha256(bundle.read_bytes()).hexdigest()
    receipt = tmp_path / "content-receipt.json"
    receipt.write_text(json.dumps({"archive_sha256": digest}))
    monkeypatch.setattr(
        content_base, "ensure_release", lambda *args, **kwargs: ({"id": 1, "assets": []}, False)
    )
    monkeypatch.setattr(
        content_base, "api", lambda *args, **kwargs: pytest.fail("must not retry missing write")
    )
    with pytest.raises(ValueError, match="prior candidate write uncertain"):
        content_base.persist(bundle, receipt, "b" * 40, tmp_path / "journal")


def test_permission_failure_does_not_reconcile_with_more_requests(tmp_path, monkeypatch):
    path = tmp_path / "content.zip"
    path.write_bytes(b"original")
    calls = []

    def denied(method, *args, **kwargs):
        calls.append(method)
        raise ValueError("release API failed: HTTP 403")

    monkeypatch.setattr(content_base, "api", denied)
    with pytest.raises(ValueError, match="HTTP 403"):
        content_base.ensure_asset({"id": 1, "assets": []}, path, "a" * 64, tmp_path / "journal")
    assert calls == ["POST"]


def test_release_name_conflict_does_not_claim_creation_ownership(tmp_path, monkeypatch):
    calls = []
    release = {"id": 1, "assets": []}

    def api(method, *args, **kwargs):
        calls.append(method)
        if method == "POST":
            raise content_base.NameConflict("existing name")
        return None if len(calls) == 1 else release

    monkeypatch.setattr(content_base, "api", api)
    assert content_base.ensure_release("a" * 64, "b" * 40, tmp_path / "journal") == (release, False)


def test_journal_has_stable_version_and_no_token(tmp_path, monkeypatch):
    import json

    monkeypatch.setenv("GH_TOKEN", "never-record-this")
    path = tmp_path / "journal"
    content_base.journal(path, "asset-intent", "a" * 64 + "/content.zip")
    value = json.loads(path.read_text())
    assert value["schema_version"] == "market_intel_pages.base_persistence_attempt.v1"
    assert "never-record-this" not in path.read_text()
