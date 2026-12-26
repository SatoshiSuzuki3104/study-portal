"""Run both AIR checks over the same read-only snapshot."""

import datetime as dt
import json
import tempfile

from air_quality_audit import audit, main
from air_evidence_matrix import matrix


def combined_audit(rows, today, commit):
    """Reuse the last seven days without exporting source rows to Actions."""

    start = today - dt.timedelta(days=6)
    with tempfile.TemporaryFile(mode="w+", encoding="utf-8") as saved:

        def stream():
            for row in rows:
                if start <= dt.date.fromisoformat(row["local_date"]) <= today:
                    saved.write(json.dumps(row) + "\n")
                yield row

        summary = audit(stream(), today)
        saved.seek(0)
        evidence = matrix(json.loads(line) for line in saved)
    evidence.update(start=start.isoformat(), end=today.isoformat(), source_commit=commit)
    summary["seven_day_evidence"] = evidence
    return summary


if __name__ == "__main__":
    main(combined_audit)
