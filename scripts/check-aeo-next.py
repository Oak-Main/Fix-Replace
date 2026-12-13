"""Check the committed public files against matching pre-rendered Next.js pages."""

import argparse
from pathlib import Path

from aeo_build_linter import load_config, render, verify_or_write


path = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--write", action="store_true")
args = parser.parse_args()

try:
    config, facts = load_config(path / "aeo.config.json")
    build = (path / ".next/server/app").resolve(strict=True)
    outputs = render(config, facts, build)
    verify_or_write(outputs, (path / "public").resolve(), args.write)
except (OSError, ValueError) as error:
    parser.exit(1, f"AEO build gate: {error}\n")

print(f"Verified {len(outputs)} public AEO files for {config['origin']}")
