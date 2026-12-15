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

## iOS widget (`ios-widget/`)

A Home and Lock Screen widget for the Claude app on iPhone (iOS 26.4+) that tracks today's calories and protein.
Daily goals (`GOAL_KCAL`, `GOAL_PROTEIN`) and quick-add foods (`FOODS`, taken from `foods.json`) are constants at the top of `widget.js`.
