"""Run the full pipeline on the bundled data (or any folder in the same schema).

Usage:  python train.py                       (./data  -> ./outputs)
        python train.py path/to/data path/to/outputs
"""
import json
import sys

from healthcap.data import DATA, ROOT
from healthcap.pipeline import run


def main(data_dir=DATA, out_dir=ROOT / "outputs"):
    return run(data_dir, out_dir)


if __name__ == "__main__":
    args = sys.argv[1:]
    summary = main(*args) if args else main()
    print(json.dumps({k: v for k, v in summary.items() if k != "periods"}, indent=2))
