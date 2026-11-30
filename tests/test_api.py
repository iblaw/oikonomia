"""Smoke tests for the API. Run: pytest -q"""
import io
import zipfile
from pathlib import Path

from fastapi.testclient import TestClient

from api.main import app
from healthcap import datasets

ROOT = Path(__file__).resolve().parent.parent
c = TestClient(app)


def test_health_and_datasets():
    assert c.get("/health").json() == {"status": "ok"}
    assert c.get("/datasets").json()[0]["id"] == "default"


def test_findings_have_numbers_and_method():
    r = c.get("/findings", params={"focus": "GBR"}).json()
    assert 3 <= len(r["findings"]) <= 5
    assert all(f["headline"] and f["value"] is not None for f in r["findings"])
    assert r["focus"]["iso3"] == "GBR"
    m = c.get("/method").json()
    assert {"measure", "filter", "period", "grouping", "formula"} <= set(m[0])


def test_regions_views():
    for v in ("capacity", "supply", "waste", "environment"):
        rows = c.get("/regions", params={"view": v}).json()
        assert rows and "region" in rows[0]


def test_models():
    assert c.get("/strain", params={"country": "GBR"}).json()[0]["iso3"] == "GBR"
    f = c.get("/forecast", params={"country": "GBR", "target": "ed_4hr_pct"}).json()
    assert len(f["forecast"]) == 4
    assert c.get("/forecast", params={"system_code": "GBR-R01"}).status_code == 200
    rf = c.get("/forecast", params={"region": "africa"}).json()
    assert rf["level"] == "who_region" and len(rf["forecast"]) == 4
    assert all(r["region"] == "Europe" for r in c.get("/strain", params={"region": "Europe"}).json())
    ins = c.get("/insights", params={"region": "Americas"}).json()
    assert len(ins["regional_actions"]) == 1 and ins["regional_actions"][0]["actions"]
    assert "region" in c.get("/efficiency").json()[0]
    s = c.get("/scenario", params={"country": "GBR", "los_cut": 1.0}).json()
    assert s["totals"]["beds_equiv"] > 0
    assert len(c.get("/efficiency").json()) > 0
    assert c.get("/procurement", params={"country": "GBR"}).status_code == 200


def test_bad_requests():
    assert c.get("/findings", params={"dataset": "nope"}).status_code == 404
    assert c.get("/regions", params={"view": "x"}).status_code == 422
    bad = c.post("/datasets", files=[("files", ("country.csv", b"a,b\n1,2\n", "text/csv"))])
    assert bad.status_code == 422


def test_upload_roundtrip():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for f in (ROOT / "data").glob("*.csv"):
            z.write(f, f.name)
    r = c.post("/datasets", files=[("files", ("data.zip", buf.getvalue(), "application/zip"))],
               data={"name": "Test copy", "synthetic": "true"})
    assert r.status_code == 201, r.text
    did = r.json()["dataset"]["id"]
    try:
        assert len(c.get("/findings", params={"dataset": did}).json()["findings"]) == 5
    finally:
        datasets.delete(did)
