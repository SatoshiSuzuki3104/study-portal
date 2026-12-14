"""Local incident evidence store; no production database connection."""

import re
import sqlite3

from world_recovery_history_metrics import timestamp

IDENTIFIER = re.compile(r"[A-Za-z0-9_.:-]{1,128}")
CAUSES = {
    "transport_error",
    "http_rate_limit",
    "http_access",
    "http_server",
    "http_not_found",
    "provider_dates_unavailable",
    "license_hold",
    "invalid_numeric",
    "unknown",
}


def identifier(value):
    if not isinstance(value, str) or not IDENTIFIER.fullmatch(value):
        raise ValueError("invalid identifier")
    return value


def initialize(db):
    db.execute(
        """CREATE TABLE IF NOT EXISTS recovery_incidents (
            incident_id TEXT PRIMARY KEY,
            source_id TEXT NOT NULL,
            cause TEXT NOT NULL,
            detected_at TEXT NOT NULL,
            verified_at TEXT,
            evidence_id TEXT,
            CHECK ((verified_at IS NULL) = (evidence_id IS NULL))
        )"""
    )


def record_detection(db, incident_id, source_id, cause, detected_at):
    key = identifier(incident_id)
    source = identifier(source_id)
    if cause not in CAUSES:
        raise ValueError("unsupported cause")
    detected = timestamp(detected_at).isoformat()
    values = (key, source, cause, detected)
    with db:
        db.execute(
            """INSERT INTO recovery_incidents (incident_id, source_id, cause, detected_at)
            VALUES (?, ?, ?, ?) ON CONFLICT(incident_id) DO NOTHING""",
            values,
        )
        row = db.execute(
            """SELECT incident_id, source_id, cause, detected_at
            FROM recovery_incidents WHERE incident_id = ?""",
            (key,),
        ).fetchone()
        if tuple(row) != values:
            raise ValueError("incident identity conflict")


def record_verification(db, incident_id, verified_at, evidence_id):
    key = identifier(incident_id)
    evidence = identifier(evidence_id)
    verified = timestamp(verified_at)
    with db:
        row = db.execute(
            """SELECT detected_at, verified_at, evidence_id
            FROM recovery_incidents WHERE incident_id = ?""",
            (key,),
        ).fetchone()
        if row is None or verified < timestamp(row[0]):
            raise ValueError("invalid verification")
        if row[1] is not None:
            if timestamp(row[1]) != verified or row[2] != evidence:
                raise ValueError("verification conflict")
            return
        db.execute(
            """UPDATE recovery_incidents SET verified_at = ?, evidence_id = ?
            WHERE incident_id = ? AND verified_at IS NULL""",
            (verified.isoformat(), evidence, key),
        )
        current = db.execute(
            "SELECT verified_at, evidence_id FROM recovery_incidents WHERE incident_id = ?",
            (key,),
        ).fetchone()
        if timestamp(current[0]) != verified or current[1] != evidence:
            raise ValueError("concurrent verification conflict")


def read_incidents(db):
    rows = db.execute(
        """SELECT incident_id, source_id, cause, detected_at, verified_at, evidence_id
        FROM recovery_incidents ORDER BY incident_id"""
    )
    keys = ("incident_id", "source_id", "cause", "detected_at", "verified_at", "evidence_id")
    result = []
    for row in rows:
        item = dict(zip(keys, row))
        if item["verified_at"] is not None:
            item["verification"] = "saved_value_verified"
        result.append(item)
    return result


def open_store(path):
    db = sqlite3.connect(path)
    initialize(db)
    return db
