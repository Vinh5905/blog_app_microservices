"""Create GitOps release values from verified CI manifests."""

import argparse
import json
import re
from pathlib import Path

REPOSITORY = "Vinh5905/blog_app_microservices"

SERVICES = (
    "userauthservice",
    "postservice",
    "commentservice",
    "api-gateway-server",
    "blog-client",
)

MIGRATIONS = SERVICES[:3]


def read_candidate(path, kind, source_sha, modules, prefix=""):
    candidate = json.loads(Path(path).read_text(encoding="utf-8"))

    expected = {
        "kind": kind,
        "schema_version": 1,
        "repository": REPOSITORY,
        "source_sha": source_sha,
    }

    for key, value in expected.items():
        if candidate.get(key) != value:
            raise ValueError(f"{path}: unexpected {key}")

    images = candidate.get("images")

    if not isinstance(images, dict) or set(images) != set(modules):
        raise ValueError(f"{path}: missing or unexpected images")

    refs = {}

    for module in modules:
        entry = images[module]

        if not isinstance(entry, dict) or entry.get("platform") != "linux/amd64":
            raise ValueError(f"{module}: expected linux/amd64")

        image = entry.get("image", "")
        repository = f"ghcr.io/{REPOSITORY.lower()}/{prefix}{module}"

        if not isinstance(image, str) or not re.fullmatch(
            re.escape(repository) + r"@sha256:[0-9a-f]{64}", image
        ):
            raise ValueError(f"{module}: invalid registry image digest")

        if kind == "ci-release-candidate":
            for flag in (
                "signature_verified",
                "sbom_verified",
                "provenance_verified",
            ):
                if entry.get(flag) is not True:
                    raise ValueError(f"{module}: {flag} did not pass")

        refs[module] = image

    return candidate, refs


def render_values(app_manifest, migration_manifest, source_sha, run_id):
    if not re.fullmatch(r"[0-9a-f]{40}", source_sha):
        raise ValueError("Invalid source commit SHA")

    if not re.fullmatch(r"[1-9][0-9]*", run_id):
        raise ValueError("Invalid CI run ID")

    app, services = read_candidate(
        app_manifest,
        "ci-release-candidate",
        source_sha,
        SERVICES,
    )

    _, migrations = read_candidate(
        migration_manifest,
        "ci-migration-candidate",
        source_sha,
        MIGRATIONS,
        prefix="migration-",
    )

    expected_identity = (
        f"https://github.com/{REPOSITORY}"
        "/.github/workflows/backend-ci.yml@refs/heads/main"
    )

    if (
        app.get("identity") != expected_identity
        or app.get("issuer") != "https://token.actions.githubusercontent.com"
    ):
        raise ValueError("Unexpected signing workflow identity")

    expected_run = (
        re.escape(f"https://github.com/{REPOSITORY}/actions/runs/{run_id}")
        + r"/attempts/[1-9][0-9]*"
    )

    if not re.fullmatch(expected_run, app.get("run_url", "")):
        raise ValueError("Application manifest belongs to another CI run")

    if app.get("gitleaks", {}).get("status") != "pass":
        raise ValueError("Gitleaks gate did not pass")

    lines = [
        f"# Backend CI run {run_id}, source {source_sha}.",
        "migration:",
        "  enabled: true",
        "  images:",
    ]

    for module, image in migrations.items():
        lines.append(f"    {module}: {json.dumps(image)}")

    lines.extend(["", "services:"])

    for module, image in services.items():
        lines.extend([
            f"  {module}:",
            f"    image: {json.dumps(image)}",
        ])

    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--app-manifest", type=Path, required=True)
    parser.add_argument("--migration-manifest", type=Path, required=True)
    parser.add_argument("--source-sha", required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    rendered = render_values(
        args.app_manifest,
        args.migration_manifest,
        args.source_sha,
        args.run_id,
    )

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(rendered, encoding="utf-8")

    print(f"Generated {args.output}: 5 application images, 3 migration images")


if __name__ == "__main__":
    main()