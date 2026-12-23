"""Offline regression checks for the one-time river audit rollout probe."""

import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from textwrap import dedent
import unittest


WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/world-river-collect.yml"


class RiverWorkflowTests(unittest.TestCase):
    def test_rollout_probe_preserves_subsequent_pushes_and_schedules(self):
        workflow = WORKFLOW.read_text()
        step = workflow.split("id: production-access\n", 1)[1].split("\n      - ", 1)[0]
        script = dedent(step.split("run: |\n", 1)[1])

        with TemporaryDirectory() as tmp:
            repo = Path(tmp)

            def git(*args):
                return subprocess.check_output(
                    [
                        "git",
                        "-c",
                        "user.name=Fixture",
                        "-c",
                        "user.email=fixture@example.test",
                        *args,
                    ],
                    cwd=repo,
                    text=True,
                ).strip()

            git("init", "--quiet")
            git("commit", "--quiet", "--allow-empty", "-m", "Before rollout")
            before_rollout = git("rev-parse", "HEAD")
            marker = repo / "world_backend/river_history_audit.py"
            marker.parent.mkdir()
            marker.touch()
            git("add", str(marker))
            git("commit", "--quiet", "-m", "River audit rollout")
            after_rollout = git("rev-parse", "HEAD")
            output = repo / "workflow-output"
            for event, before, allowed in (
                ("push", before_rollout, False),
                ("push", after_rollout, True),
                ("push", "", False),
                ("push", "0" * 40, False),
                ("schedule", "", True),
                ("workflow_dispatch", "", True),
            ):
                with self.subTest(event=event, before=before):
                    output.write_text("")
                    subprocess.run(
                        ["bash", "-e", "-c", script],
                        cwd=repo,
                        env={
                            **os.environ,
                            "EVENT": event,
                            "BEFORE": before,
                            "GITHUB_OUTPUT": str(output),
                        },
                        check=True,
                        capture_output=True,
                        text=True,
                    )
                    self.assertEqual(output.read_text(), "allowed=true\n" if allowed else "")

    def test_gate_controls_mode_credentials_and_audit(self):
        workflow = WORKFLOW.read_text()
        self.assertIn("if: github.ref == 'refs/heads/main'", workflow)
        gate = "steps.production-access.outputs.allowed == 'true'"
        for field in ("MODE", "WORLD_SUPABASE_URL", "WORLD_SUPABASE_SECRET"):
            with self.subTest(field=field):
                self.assertIn(field + ": ${{ " + gate + " &&", workflow)
        audit = workflow.split("- name: Audit all 24 saved river metrics", 1)[1]
        self.assertIn("if: ${{ " + gate + " &&", audit)


if __name__ == "__main__":
    unittest.main()
