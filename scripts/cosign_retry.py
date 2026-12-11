#!/usr/bin/env python3
"""Retry transient Cosign service failures; keep verification failures fatal."""

import re
import subprocess
import sys
import time

DELAYS = (5, 15)
TIMEOUT_SECONDS = 180
PERMANENT_ERRORS = (
    "invalid signature",
    "no matching signatures",
    "no matching attestations",
    "certificate identity",
    "oidc issuer",
    "certificate signed by unknown authority",
    "unauthorized",
    "forbidden",
    "permission denied",
    "unsupported",
)


def retryable(stderr):
    text = stderr.lower()
    if any(message in text for message in PERMANENT_ERRORS):
        return False
    if "fetching ambient oidc credentials" in text and (
        "invalid character" in text or "unexpected end of json input" in text
    ):
        return True
    return bool(
        re.search(r"\b(?:status(?: code)?|http)\s*[:=]?\s*(?:429|500|502|503|504)\b", text)
        or any(message in text for message in (
            "context deadline exceeded",
            "tls handshake timeout",
            "connection reset by peer",
            "temporary failure in name resolution",
            "i/o timeout",
        ))
    )


def run_cosign(*args):
    if not args:
        raise ValueError("Cosign arguments are required")

    for attempt in range(len(DELAYS) + 1):
        try:
            result = subprocess.run(
                ("cosign", *args),
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=TIMEOUT_SECONDS,
            )
        except subprocess.TimeoutExpired:
            if attempt == len(DELAYS):
                raise
        else:
            if result.stderr:
                sys.stderr.write(result.stderr)
            if result.returncode == 0:
                return result.stdout.strip()
            if attempt == len(DELAYS) or not retryable(result.stderr or ""):
                raise subprocess.CalledProcessError(
                    result.returncode, result.args,
                    output=result.stdout, stderr=result.stderr,
                )

        delay = DELAYS[attempt]
        print(
            f"Cosign {args[0]} transient failure; retry "
            f"{attempt + 2}/{len(DELAYS) + 1} in {delay}s",
            file=sys.stderr,
        )
        time.sleep(delay)


def main():
    if len(sys.argv) == 1:
        print("Usage: python3 scripts/cosign_retry.py COSIGN_ARGUMENTS...", file=sys.stderr)
        return 2
    try:
        output = run_cosign(*sys.argv[1:])
    except subprocess.CalledProcessError as error:
        return error.returncode
    except subprocess.TimeoutExpired:
        print("Cosign operation timed out after all attempts", file=sys.stderr)
        return 124
    if output:
        print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
