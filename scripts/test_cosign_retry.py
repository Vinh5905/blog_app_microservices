"""Transient signing failures may retry; invalid verification must fail closed."""

import contextlib
import io
import subprocess
import unittest
from unittest.mock import patch

from cosign_retry import main, run_cosign


def result(code=0, stdout='{"verified": true}\n', stderr=""):
    return subprocess.CompletedProcess(("cosign", "verify"), code, stdout, stderr)


class CosignRetryTests(unittest.TestCase):
    def setUp(self):
        self.logs = io.StringIO()
        self.redirect = contextlib.redirect_stderr(self.logs)
        self.redirect.__enter__()
        self.addCleanup(self.redirect.__exit__, None, None, None)

    def test_success_preserves_verification_json(self):
        with patch("cosign_retry.subprocess.run", return_value=result()) as run:
            self.assertEqual(run_cosign("verify", "image@sha256:example"), '{"verified": true}')
        self.assertEqual(run.call_count, 1)

    def test_transient_errors_retry_then_succeed(self):
        messages = (
            "fetching ambient OIDC credentials: invalid character 'u' looking for beginning of value",
            "fetching ambient OIDC credentials: unexpected end of JSON input",
            'Post "https://rekor.sigstore.dev/api/v1/log/entries": status 500: internal error',
            "unexpected status code: 503",
            "HTTP 429",
            "net/http: TLS handshake timeout",
        )
        for message in messages:
            with self.subTest(message=message):
                with patch("cosign_retry.subprocess.run", side_effect=[
                    result(1, stderr=message), result(),
                ]) as run, patch("cosign_retry.time.sleep") as sleep:
                    self.assertEqual(run_cosign("attest", "image"), '{"verified": true}')
                    self.assertEqual(run.call_count, 2)
                    sleep.assert_called_once_with(5)

    def test_permanent_verification_errors_do_not_retry(self):
        for message in (
            "invalid signature",
            "no matching signatures found",
            "certificate identity mismatch",
            "OIDC issuer mismatch",
            "unauthorized",
            "forbidden",
            "certificate signed by unknown authority",
            "unsupported predicate type",
        ):
            with self.subTest(message=message):
                failure = result(1, stdout='{"looks": "valid"}', stderr=message + "; HTTP 500")
                with patch("cosign_retry.subprocess.run", return_value=failure) as run, \
                        patch("cosign_retry.time.sleep") as sleep:
                    with self.assertRaises(subprocess.CalledProcessError):
                        run_cosign("verify", "image")
                    self.assertEqual(run.call_count, 1)
                    sleep.assert_not_called()

    def test_exhausted_transient_failure_is_not_success(self):
        with patch("cosign_retry.subprocess.run", return_value=result(
            1, stdout='{"partial": true}', stderr="status 500",
        )) as run, patch("cosign_retry.time.sleep") as sleep:
            with self.assertRaises(subprocess.CalledProcessError):
                run_cosign("attest", "image")
            self.assertEqual(run.call_count, 3)
            self.assertEqual([c.args[0] for c in sleep.call_args_list], [5, 15])

    def test_timeout_retries_then_succeeds(self):
        with patch("cosign_retry.subprocess.run", side_effect=[
            subprocess.TimeoutExpired("cosign", 180), result(),
        ]) as run, patch("cosign_retry.time.sleep"):
            self.assertEqual(run_cosign("sign", "image"), '{"verified": true}')
            self.assertEqual(run.call_count, 2)

    def test_exhausted_timeout_remains_failure(self):
        with patch("cosign_retry.subprocess.run",
                   side_effect=subprocess.TimeoutExpired("cosign", 180)) as run, \
                patch("cosign_retry.time.sleep"):
            with self.assertRaises(subprocess.TimeoutExpired):
                run_cosign("sign", "image")
            self.assertEqual(run.call_count, 3)

    def test_cli_keeps_stdout_and_failure_exit_status(self):
        with patch("cosign_retry.sys.argv", ["cosign_retry.py", "verify", "image"]):
            output = io.StringIO()
            with contextlib.redirect_stdout(output), patch(
                "cosign_retry.run_cosign", return_value='{"verified": true}'
            ):
                self.assertEqual(main(), 0)
            self.assertEqual(output.getvalue(), '{"verified": true}\n')

            for failure, expected in (
                (subprocess.CalledProcessError(42, "cosign", output="partial"), 42),
                (subprocess.TimeoutExpired("cosign", 180), 124),
            ):
                with self.subTest(expected=expected):
                    output = io.StringIO()
                    with contextlib.redirect_stdout(output), patch(
                        "cosign_retry.run_cosign", side_effect=failure
                    ):
                        self.assertEqual(main(), expected)
                    self.assertEqual(output.getvalue(), "")

        with patch("cosign_retry.sys.argv", ["cosign_retry.py"]):
            self.assertEqual(main(), 2)

    def test_missing_binary_does_not_retry(self):
        with patch("cosign_retry.subprocess.run", side_effect=FileNotFoundError) as run, \
                patch("cosign_retry.time.sleep") as sleep:
            with self.assertRaises(FileNotFoundError):
                run_cosign("verify", "image")
            self.assertEqual(run.call_count, 1)
            sleep.assert_not_called()


if __name__ == "__main__":
    unittest.main()
