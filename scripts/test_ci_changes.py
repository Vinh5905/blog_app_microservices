"""Regression tests for CI change detection and gate handling."""

from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import ci_changes


class ChangePolicyTest(unittest.TestCase):
    def test_documentation_only(self):
        for path in [
            "README.md",
            "AGENTS.md",
            "blog-client/README.md",
            ".github/dependabot.yml",
            "docs/CHANGELOG.md",
            "docs/screenshots/demo.png",
            "images/new diagram.png",
        ]:
            with self.subTest(path=path):
                self.assertFalse(ci_changes.needs_ci([path]))

    def test_build_test_security_and_unknown_inputs(self):
        for path in [
            "blog-client/src/images/welcomepic.png",
            "blog-client/public/logo.png",
            "blog-client/src/index.jsx",
            "blog-client/package-lock.json",
            "blog-client/Dockerfile",
            "postservice/src/test/resources/example.png",
            "postservice/src/main/resources/banner.png",
            "postservice/pom.xml",
            "postservice/.dockerignore",
            "migrations/Dockerfile",
            "docker/mysql/init/01.sql",
            "compose.yaml",
            ".env.example",
            ".gitattributes",
            ".gitignore",
            "scripts/verify.sh",
            "scripts/ci_changes.py",
            "security/trivy/exceptions.json",
            ".github/maven-ci-settings.xml",
            ".github/workflows/backend-ci.yml",
            "new-folder/new-file.txt",
            "images-not-docs/file.png",
        ]:
            with self.subTest(path=path):
                self.assertTrue(ci_changes.needs_ci([path]))

    def test_mixed_changes_and_missing_history(self):
        self.assertTrue(
            ci_changes.needs_ci(["docs/demo.md", "postservice/pom.xml"])
        )
        self.assertTrue(ci_changes.needs_ci(None))
        self.assertFalse(ci_changes.needs_ci([]))

    def test_manual_run_does_not_skip(self):
        self.assertIsNone(
            ci_changes.changed_paths("workflow_dispatch", {}, "a" * 40)
        )

    def test_invalid_head_fails(self):
        with self.assertRaises(ValueError):
            ci_changes.changed_paths(
                "push", {"before": "a" * 40}, "bad"
            )

    def test_git_range_spaces_deletion_and_rename(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)

            def git(*args):
                return subprocess.run(
                    ["git", *args],
                    cwd=root,
                    check=True,
                    text=True,
                    capture_output=True,
                ).stdout.strip()

            git("init", "--quiet")
            git("config", "user.name", "CI fixture")
            git("config", "user.email", "ci-fixture@example.invalid")

            (root / "app.txt").write_text("runtime", encoding="utf-8")
            git("add", ".")
            git("commit", "--quiet", "-m", "initial")
            base = git("rev-parse", "HEAD")

            (root / "docs").mkdir()
            (root / "docs" / "a b.md").write_text(
                "docs", encoding="utf-8"
            )
            git("add", ".")
            git("commit", "--quiet", "-m", "docs")
            docs_head = git("rev-parse", "HEAD")

            real_run = subprocess.run

            def in_repo(*args, **kwargs):
                return real_run(*args, cwd=root, **kwargs)

            with patch(
                "ci_changes.subprocess.run", side_effect=in_repo
            ):
                paths = ci_changes.changed_paths(
                    "push", {"before": base}, docs_head
                )
                self.assertEqual(paths, ["docs/a b.md"])
                self.assertFalse(ci_changes.needs_ci(paths))

                pr = {"pull_request": {"base": {"sha": base}}}
                self.assertEqual(
                    ci_changes.changed_paths(
                        "pull_request", pr, docs_head
                    ),
                    paths,
                )

            (root / "app.txt").rename(
                root / "docs" / "old-app.txt"
            )
            git("add", "-A")
            git("commit", "--quiet", "-m", "move runtime file")
            head = git("rev-parse", "HEAD")

            with patch(
                "ci_changes.subprocess.run", side_effect=in_repo
            ):
                paths = ci_changes.changed_paths(
                    "push", {"before": base}, head
                )
                self.assertIn("app.txt", paths)
                self.assertIn("docs/a b.md", paths)
                self.assertIn("docs/old-app.txt", paths)
                self.assertTrue(ci_changes.needs_ci(paths))

                self.assertIsNone(
                    ci_changes.changed_paths(
                        "push", {"before": "f" * 40}, head
                    )
                )
                self.assertIsNone(
                    ci_changes.changed_paths(
                        "push", {"before": "0" * 40}, head
                    )
                )


class ReleaseFreshnessTest(unittest.TestCase):
    def test_same_commit_or_newer_documentation_is_allowed(self):
        self.assertTrue(
            ci_changes.release_is_current({"status": "identical"})
        )
        self.assertTrue(
            ci_changes.release_is_current({
                "status": "ahead",
                "files": [
                    {
                        "filename": "docs/demo.md",
                        "status": "modified",
                    },
                    {
                        "filename": "images/demo.png",
                        "status": "added",
                    },
                ],
            })
        )

    def test_newer_runtime_or_renamed_runtime_is_not_allowed(self):
        for file in [
            {
                "filename": "blog-client/public/logo.png",
                "status": "modified",
            },
            {
                "filename": "docs/old-code.txt",
                "previous_filename": "postservice/pom.xml",
                "status": "renamed",
            },
            {
                "filename": "docs/a.md",
                "status": "renamed",
            },
        ]:
            with self.subTest(file=file):
                self.assertFalse(
                    ci_changes.release_is_current({
                        "status": "ahead",
                        "files": [file],
                    })
                )

    def test_diverged_missing_or_truncated_comparison_is_rejected(self):
        for value in [
            {"status": "behind", "files": []},
            {"status": "diverged", "files": []},
            {"status": "ahead"},
            {
                "status": "ahead",
                "files": [{"filename": "docs/a.md"}] * 300,
            },
        ]:
            with self.subTest(status=value.get("status")):
                self.assertFalse(
                    ci_changes.release_is_current(value)
                )


class GatePolicyTest(unittest.TestCase):
    def test_success_and_intentional_skip(self):
        ci_changes.validate_gate("success", "true", "success")
        ci_changes.validate_gate("success", "false", "skipped")
        ci_changes.validate_gate("success", "true")
        ci_changes.validate_gate("success", "false")

    def test_failed_or_unknown_detection_fails_closed(self):
        for result, required in [
            ("failure", "false"),
            ("cancelled", "false"),
            ("skipped", "false"),
            (None, None),
            ("success", ""),
            ("success", "False"),
        ]:
            with self.subTest(result=result, required=required):
                with self.assertRaises(ValueError):
                    ci_changes.validate_gate(
                        result, required, "skipped"
                    )

    def test_upstream_failures_are_not_accepted(self):
        for required in ["true", "false"]:
            for result in ["failure", "cancelled", ""]:
                with self.subTest(
                    required=required, result=result
                ):
                    with self.assertRaises(ValueError):
                        ci_changes.validate_gate(
                            "success", required, result
                        )

        with self.assertRaises(ValueError):
            ci_changes.validate_gate(
                "success", "true", "skipped"
            )

        with self.assertRaises(ValueError):
            ci_changes.validate_gate(
                "success", "false", "success"
            )


if __name__ == "__main__":
    unittest.main()