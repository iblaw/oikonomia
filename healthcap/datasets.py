"""Dataset registry shared by the app and the API.

The bundled dataset is "default" (./data -> ./outputs). Each upload gets its own
folder under ./workspace/<id>/ with data/, outputs/ and meta.json, so several
datasets can sit side by side and be compared.
"""
import io
import json
import re
import shutil
import time
import uuid
import zipfile
from pathlib import Path

from .data import DATA, ROOT, FILES, validate
from .pipeline import run

WORKSPACE = ROOT / "workspace"
DEFAULT_META = {"id": "default", "name": "Hackathon 2026 health dataset", "synthetic": True,
                "label": "Synthetic data: simulated for the 10Alytics 2026 hackathon, not real performance."}


def paths(dataset_id="default"):
    if dataset_id in (None, "", "default"):
        return DATA, ROOT / "outputs"
    if not re.fullmatch(r"[a-z0-9-]{4,40}", dataset_id):
        raise KeyError(dataset_id)
    base = WORKSPACE / dataset_id
    if not (base / "outputs" / "summary.json").exists():
        raise KeyError(dataset_id)
    return base / "data", base / "outputs"


def meta(dataset_id="default"):
    if dataset_id in (None, "", "default"):
        return DEFAULT_META
    p = WORKSPACE / dataset_id / "meta.json"
    if not p.exists():
        raise KeyError(dataset_id)
    return json.loads(p.read_text())


def list_datasets():
    out = [DEFAULT_META]
    if WORKSPACE.exists():
        for d in sorted(WORKSPACE.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            if (d / "meta.json").exists() and (d / "outputs" / "summary.json").exists():
                out.append(json.loads((d / "meta.json").read_text()))
    return out


def _canonical(name):
    """Match an uploaded file name to a schema file ('my_workforce.csv' -> 'workforce.csv')."""
    n = Path(name).name.lower()
    for f in sorted(FILES.values(), key=len, reverse=True):
        if n == f or n.endswith("-" + f) or n.endswith("_" + f) or n.endswith(f):
            return f
    if "performance" in n:
        return FILES["perf"]
    return None


def create(files, name="Uploaded dataset", synthetic=False, log=print):
    """files: {filename: bytes}; a single .zip is unpacked. Returns (meta, summary) or raises ValueError."""
    if len(files) == 1 and next(iter(files)).lower().endswith(".zip"):
        z = zipfile.ZipFile(io.BytesIO(next(iter(files.values()))))
        files = {Path(n).name: z.read(n) for n in z.namelist() if n.lower().endswith(".csv")}
    did = time.strftime("%Y%m%d") + "-" + uuid.uuid4().hex[:8]
    base = WORKSPACE / did
    (base / "data").mkdir(parents=True)
    try:
        for fname, content in files.items():
            target = _canonical(fname)
            if target:
                (base / "data" / target).write_bytes(content)
        errors, warnings = validate(base / "data")
        if errors:
            raise ValueError(errors)
        summary = run(base / "data", base / "outputs", log=log)
    except Exception:
        shutil.rmtree(base, ignore_errors=True)
        raise
    label = ("Synthetic data: " if synthetic else "Source: ") + f"{name}, uploaded {time.strftime('%d %b %Y')}."
    m = {"id": did, "name": name, "synthetic": bool(synthetic), "label": label,
         "created": time.strftime("%Y-%m-%dT%H:%M:%S"), "warnings": warnings}
    (base / "meta.json").write_text(json.dumps(m, indent=2))
    return m, summary


def delete(dataset_id):
    if dataset_id in (None, "", "default"):
        raise ValueError("The bundled dataset cannot be deleted")
    paths(dataset_id)
    shutil.rmtree(WORKSPACE / dataset_id)
