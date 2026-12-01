#!/usr/bin/env python3
"""Classify CI inputs and validate gates after intentionally skipped jobs."""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys

# Root documentation only. Application assets still require CI.
DOC_PREFIXES = ("docs/", "images/")

DOC_FILES = {
    "README.md",
    "AGENTS.md",
    "blog-client/README.md",
    ".github/dependabot.yml",
}

SHA = re.compile(r"[0-9a-fA-F]{40}")


def needs_ci(paths):
    return paths is None or any(
        path not in DOC_FILES and not path.startswith(DOC_PREFIXES)
        for path in paths
    )


def changed_paths(event_name, event, head):
    if event_name == "workflow_dispatch":
        return None

    if event_name == "push":
        base = event.get("before")
    elif event_name == "pull_request":
        base = event.get("pull_request", {}).get("base", {}).get("sha")
    else:
        return None

    if not isinstance(head, str) or not SHA.fullmatch(head):
        raise ValueError("GITHUB_SHA must be a complete commit SHA")

    if not isinstance(base, str) or not SHA.fullmatch(base) or base == "0" * 40:
        return None

    exists = subprocess.run(
        ["git", "cat-file", "-e", base + "^{commit}"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=False,
    )

    if exists.returncode:
        return None

    result = subprocess.run(
        ["git", "diff", "--name-only", "--no-renames", "-z", base, head, "--"],
        capture_output=True,
        check=True,
    )

    return [os.fsdecode(p) for p in result.stdout.split(b"\0") if p]


def release_is_current(comparison):
    """Allow newer documentation commits without accepting newer application code."""
    if comparison.get("status") == "identical":
        return True

    files = comparison.get("files")

    # GitHub compare returns at most 300 files.
    # Do not accept a potentially incomplete comparison.
    if (
        comparison.get("status") != "ahead"
        or not isinstance(files, list)
        or len(files) >= 300
    ):
        return False

    paths = []

    for file in files:
        if not isinstance(file.get("filename"), str) or not file["filename"]:
            return False

        paths.append(file["filename"])

        if file.get("status") == "renamed":
            previous = file.get("previous_filename")

            if not isinstance(previous, str) or not previous:
                return False

            paths.append(previous)

    return not needs_ci(paths)


def validate_gate(changes_result, required, upstream=None):
    if changes_result != "success" or required not in {"true", "false"}:
        raise ValueError("Change detection failed or returned an invalid result")

    if upstream is not None:
        expected = "success" if required == "true" else "skipped"

        if upstream != expected:
            raise ValueError(
                f"Expected upstream={expected}, received {upstream!r}"
            )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["detect", "gate", "candidate"])
    parser.add_argument("--detection-only", action="store_true")
    args = parser.parse_args()

    if args.command == "gate":
        validate_gate(
            os.environ.get("CHANGES_RESULT"),
            os.environ.get("CI_REQUIRED"),
            None
            if args.detection_only
            else os.environ.get("UPSTREAM_RESULT", ""),
        )

        if os.environ["CI_REQUIRED"] == "true":
            print("CI inputs require verification")
        else:
            print(
                "Documentation-only change: "
                "heavy verification intentionally skipped"
            )

        return

    if args.command == "candidate":
        head = os.environ["GITHUB_SHA"]

        if not SHA.fullmatch(head):
            raise ValueError("GITHUB_SHA must be a complete commit SHA")

        repository = os.environ["GITHUB_REPOSITORY"]

        comparison = json.loads(
            subprocess.run(
                ["gh", "api", f"repos/{repository}/compare/{head}...main"],
                capture_output=True,
                text=True,
                check=True,
            ).stdout
        )

        current = str(release_is_current(comparison)).lower()

        with open(
            os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8"
        ) as output:
            output.write(f"current={current}\n")

        print(f"Release still matches the current main CI inputs: {current}")
        return

    event = json.loads(
        Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8")
    )

    paths = changed_paths(
        os.environ["GITHUB_EVENT_NAME"],
        event,
        os.environ["GITHUB_SHA"],
    )

    required = str(needs_ci(paths)).lower()

    with open(
        os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8"
    ) as output:
        output.write(f"required={required}\n")

    reason = (
        "manual run or unavailable comparison"
        if paths is None
        else f"{len(paths)} changed paths"
    )

    summary = f"Heavy CI required: {required} ({reason})"
    print(summary)

    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(
            os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8"
        ) as output:
            output.write(summary + "\n")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        print(f"CI change policy error: {exc}", file=sys.stderr)
        sys.exit(1)