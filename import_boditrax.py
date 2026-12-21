#!/usr/bin/env python3
"""Import a Boditrax account CSV export into boditrax.json.

Usage: python3 import_boditrax.py <BoditraxAccount_*.csv> [boditrax.json]

Merges scans by date and time: new scans are added, scans already in the file
are updated with the CSV values. Scans stay most recent first, and
latest_scan_date, scan_count, source and exported_at are refreshed.
"""
import csv
import json
import re
import sys
from pathlib import Path

SKIP = {"Gender"}  # already in profile


def snake(name):
    return re.sub(r"(?<=[a-z0-9])(?=[A-Z])", "_", name).lower()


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
            if re.fullmatch(r"\d+", key) or key in SKIP:
                continue  # unnamed metric codes
            try:
                num = float(val)
            except ValueError:
                continue
            key = "basal_metabolic_rate_kj" if key == "BasalMetabolicRatekJ" else snake(key)
            scans.setdefault(t.replace(" ", "T"), {})[key] = int(num) if num.is_integer() else num
    for m in scans.values():
        if "basal_metabolic_rate_kj" in m:
            m["basal_metabolic_rate_kcal"] = round(m["basal_metabolic_rate_kj"] / 4.184)
    return scans


def export_date(csv_path):
    # BoditraxAccount_YYYYMMDD_HHMMSS.csv; the year may be Buddhist Era (e.g. 2569)
    m = re.search(r"_(\d{4})(\d{2})(\d{2})_\d{6}", Path(csv_path).name)
    if not m:
        return None
    y = int(m.group(1))
    return f"{y - 543 if y > 2400 else y:04d}-{m.group(2)}-{m.group(3)}"


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    csv_path = sys.argv[1]
    out = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).with_name("boditrax.json"))
    data = json.loads(out.read_text(encoding="utf-8"))

    # existing scans keyed by minute (the newer export has no seconds)
    by_minute = {s["datetime"][:16]: s for s in data["scans"]}
    added = updated = 0
    for minute, metrics in read_scans(csv_path).items():
        old = by_minute.get(minute)
        if old is None:
            by_minute[minute] = {"date": minute[:10], "datetime": minute + ":00", "metrics": dict(sorted(metrics.items()))}
            added += 1
        else:
            merged = dict(sorted({**old["metrics"], **metrics}.items()))
            if merged != old["metrics"]:
                old["metrics"] = merged
                updated += 1

    scans = sorted(by_minute.values(), key=lambda s: s["datetime"], reverse=True)
    data["source"] = f"Boditrax account export ({re.sub(r'^[0-9a-f]{8}-', '', Path(csv_path).name)})"
    data["exported_at"] = export_date(csv_path) or data.get("exported_at")
    data["latest_scan_date"] = scans[0]["date"]
    data["scan_count"] = len(scans)
    data["scans"] = scans
    out.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(scans)} scans in {out.name} ({added} added, {updated} updated), latest {scans[0]['date']}")


if __name__ == "__main__":
    main()
