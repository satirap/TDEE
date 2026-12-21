# TDEE

Food database for TDEE (Total Daily Energy Expenditure) tracking.

## `foods.json`

A list of food items with per-serving nutrition facts. Each entry:

| Field | Description |
|-------|-------------|
| `id` | Unique slug |
| `name` | Name (Thai) |
| `name_en` | Name (English) |
| `serving` | Serving size (`amount`, `unit`, `ml`) |
| `nutrition` | `calories_kcal`, `protein_g`, `fat_g`, `saturated_fat_g`, `carbs_g`, `fiber_g`, `sugar_g` |
| `notes` | Extra notes |

## `scans.json`

Body-composition scans (Boditrax), newest last. Each entry:

| Field | Description |
|-------|-------------|
| `scan_time_utc` | Scan time (UTC) |
| `scan_time_local` | Scan time (Asia/Bangkok, UTC+7) |
| `source` | Device / export source |
| `measurements` | Named measurements from the export, e.g. `BodyWeight` (kg), `FatPercentage` (%), `MuscleMass` (kg), `VisceralFatRating`, `BasalMetabolicRatekJ`, `BasalMetabolicRateKcal`, `MetabolicAge`, segmental fat/muscle (kg), phase angles (°) |
