"""Ensure nested CLI implementations remain visible to the structure audit."""

from pathlib import Path

from tools.audit_structure import audit


def test_nested_imports_and_same_named_modules(tmp_path: Path) -> None:
    package = tmp_path / "build"
    package.mkdir()
    (tmp_path / "identity.py").write_text("from build.identity import verify\nverify()\n")
    (package / "__init__.py").touch()
    (package / "identity.py").write_text("from . import marker\n\ndef verify(): pass\n")
    (package / "marker.py").touch()
    (package / "adapter.py").write_text("from .identity import verify\n\ndef run(): verify()\n")

    result = audit(tmp_path)
    assert set(result["modules"]) == {"identity", "build.adapter", "build.identity", "build.marker"}
    assert ("identity", "build.identity") in result["local_import_edges"]
    assert ("build.identity", "build.marker") in result["local_import_edges"]
    assert ("build.adapter.run", "build.identity.verify") in result["direct_call_edges"]
    assert result["non_stdlib_imports"] == []
