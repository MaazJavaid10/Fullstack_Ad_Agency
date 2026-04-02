"""Export OpenAPI schema to docs/openapi.yaml (run from repo root or backend)."""
import json
import os
import sys

import yaml

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.main import app


def main() -> None:
    root = os.path.join(os.path.dirname(__file__), "..", "..", "docs")
    os.makedirs(root, exist_ok=True)
    path = os.path.join(root, "openapi.yaml")
    schema = app.openapi()
    with open(path, "w", encoding="utf-8") as f:
        yaml.dump(schema, f, sort_keys=False, allow_unicode=True)
    print("Wrote", path)


if __name__ == "__main__":
    main()
