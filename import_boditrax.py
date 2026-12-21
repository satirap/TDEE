#!/usr/bin/env python3
"""Import Boditrax account CSV export scans into scans.json.

Usage: python3 import_boditrax.py <BoditraxAccount_*.csv> [scans.json]

Merges by scan time: new scans are added, existing scans are updated with the
values in the CSV. Only named measurements are kept (plus code 140 = BMR kcal).
Personal details and login history in the export are ignored.
"""
import csv
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

BKK = timezone(timedelta(hours=7))


def read_scans(csv_path):
    scans = {}
    in_scans = False
    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        for row in csv.reader(f):
            if not row or not row[0].strip():
                if in_scans and scans:
                    break
                continue
            if row[0] == "ScanTimeUtc":
                in_scans = True
                continue
            if not in_scans or len(row) != 3:
                continue
            t, key, val = (c.strip() for c in row)
            if re.fullmatch(r"\d+", key):
                if key != "140":
                    continue
                key = "BasalMetabolicRateKcal"
            try:
                num = float(val)
            except ValueError:
                continue
            scans.setdefault(t, {})[key] = int(num) if num.is_integer() else num
    return scans


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    csv_path = sys.argv[1]
    out = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).with_name("scans.json"))

    existing = json.loads(out.read_text(encoding="utf-8"))["scans"] if out.exists() else []
    by_time = {s["scan_time_utc"]: s for s in existing}

    added = updated = 0
    for t, measurements in read_scans(csv_path).items():
        dt = datetime.strptime(t, "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)
        key = dt.strftime("%Y-%m-%dT%H:%MZ")
        scan = {
            "scan_time_utc": key,
            "scan_time_local": dt.astimezone(BKK).strftime("%Y-%m-%dT%H:%M+07:00"),
            "source": "Boditrax",
            "measurements": measurements,
        }
        if key not in by_time:
            added += 1
        elif by_time[key] != scan:
            updated += 1
        by_time[key] = scan

    scans = [by_time[k] for k in sorted(by_time)]
    out.write_text(json.dumps({"scans": scans}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(scans)} scans in {out.name} ({added} added, {updated} updated)")


if __name__ == "__main__":
    main()
