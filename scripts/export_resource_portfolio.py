"""Export scoped resource-portfolio measures from the bundled CSV dataset."""

import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = ROOT / "data"
DEFAULT_OUTPUT = ROOT / "frontend" / "src" / "data" / "resourcePortfolioSnapshot.json"

REGION_LABELS = {
    "European Region": "Europe",
    "Region of the Americas": "Americas",
    "African Region": "Africa",
    "Western Pacific Region": "Western Pacific",
    "South-East Asia Region": "South-East Asia",
    "Eastern Mediterranean Region": "Eastern Mediterranean",
}

MANPOWER_FIELDS = {
    "doctors_per_1000": 2,
    "nurses_per_1000": 2,
    "vacancy_rate_pct": 1,
    "burnout_index": 1,
    "international_recruit_pct": 1,
}

MONEY_FIELDS = {"health_spend_per_capita_usd": 0}

DEMAND_FIELDS = {
    "cardiovascular_prevalence_pct": 2,
    "diabetes_prevalence_pct": 2,
    "cancer_incidence_per_100k": 1,
    "respiratory_illness_pct": 2,
}

RECOVERY_FIELDS = {
    "ed_4hr_pct": 1,
    "elective_wait_weeks": 1,
    "readmission_30d_pct": 1,
    "excess_mortality_per_100k": 1,
}


def read_csv(data_dir: Path, filename: str) -> list[dict[str, str]]:
    with (data_dir / filename).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def number(value: str | None) -> float | None:
    if value is None or value.strip() == "":
        return None
    return float(value)


def weighted_mean(rows: list[dict], field: str) -> float | None:
    available = [
        (row[field], row["population_thousands"])
        for row in rows
        if row.get(field) is not None and row["population_thousands"] > 0
    ]
    denominator = sum(weight for _, weight in available)
    if denominator == 0:
        return None
    return sum(value * weight for value, weight in available) / denominator


def round_metrics(values: dict[str, float | None], definitions: dict[str, int]) -> dict:
    return {
        field: round(value, definitions[field]) if value is not None else None
        for field, value in values.items()
    }


def build_resource_snapshot(data_dir: Path = DEFAULT_DATA_DIR) -> dict:
    countries = read_csv(data_dir, "country.csv")
    dates = read_csv(data_dir, "date.csv")
    systems = read_csv(data_dir, "health_system.csv")
    performance = read_csv(data_dir, "fact_health_performance.csv")
    workforce = read_csv(data_dir, "workforce.csv")

    latest_date = max(int(row["date_id"]) for row in dates)
    latest_quarter = next(row["year_quarter"] for row in dates if int(row["date_id"]) == latest_date)
    latest_survey_year = max(int(row["survey_year"]) for row in workforce)

    system_by_id = {
        int(row["system_id"]): {
            "country_id": int(row["country_id"]),
            "population_thousands": int(row["population_thousands"]),
        }
        for row in systems
    }
    country_by_id = {int(row["country_id"]): row for row in countries}

    def attach_system(row: dict[str, str]) -> dict:
        system = system_by_id[int(row["system_id"])]
        return {
            **{field: number(value) for field, value in row.items() if field not in {"system_id", "country_id", "date_id", "survey_year"}},
            "country_id": system["country_id"],
            "population_thousands": system["population_thousands"],
        }

    performance_by_country: dict[int, list[dict]] = defaultdict(list)
    for row in performance:
        if int(row["date_id"]) == latest_date:
            attached = attach_system(row)
            performance_by_country[attached["country_id"]].append(attached)

    workforce_by_country: dict[int, list[dict]] = defaultdict(list)
    for row in workforce:
        if int(row["survey_year"]) == latest_survey_year:
            attached = attach_system(row)
            workforce_by_country[attached["country_id"]].append(attached)

    country_values: dict[int, dict] = {}
    for country_id, country in country_by_id.items():
        perf_rows = performance_by_country.get(country_id, [])
        workforce_rows = workforce_by_country.get(country_id, [])
        country_values[country_id] = {
            "performance": {
                field: weighted_mean(perf_rows, field)
                for field in MONEY_FIELDS | DEMAND_FIELDS | RECOVERY_FIELDS
            },
            "workforce": {
                field: weighted_mean(workforce_rows, field)
                for field in MANPOWER_FIELDS
            },
        }

    country_ids_by_scope: dict[str, list[int]] = {
        "Global": list(country_by_id),
        **{
            label: [
                country_id
                for country_id, country in country_by_id.items()
                if REGION_LABELS.get(country["who_region"], country["who_region"]) == label
            ]
            for label in REGION_LABELS.values()
        },
    }

    def aggregate(scope_country_ids: list[int]) -> dict:
        selected_countries = [country_by_id[country_id] for country_id in scope_country_ids]
        result = {
            "country_count": len(scope_country_ids),
            "manpower": {},
            "money": {},
            "demand": {},
            "recovery": {},
            "context": {
                "income_group_counts": dict(sorted(Counter(
                    country["income_group"] for country in selected_countries
                ).items())),
                "healthcare_model_counts": dict(sorted(Counter(
                    country["healthcare_model"] for country in selected_countries
                ).items())),
            },
        }

        for portfolio, group, fields in (
            ("manpower", "workforce", MANPOWER_FIELDS),
            ("money", "performance", MONEY_FIELDS),
            ("demand", "performance", DEMAND_FIELDS),
            ("recovery", "performance", RECOVERY_FIELDS),
        ):
            averaged = {}
            for field in fields:
                values = [
                    country_values[country_id][group][field]
                    for country_id in scope_country_ids
                    if country_values[country_id][group][field] is not None
                ]
                averaged[field] = sum(values) / len(values) if values else None
            result[portfolio] = round_metrics(averaged, fields)

        return result

    return {
        "metadata": {
            "data_status": "synthetic",
            "latest_performance_period": latest_quarter,
            "latest_workforce_survey_year": latest_survey_year,
            "aggregation": "Population-weighted mean within each country, then simple mean across countries.",
            "source_files": [
                "country.csv",
                "date.csv",
                "health_system.csv",
                "fact_health_performance.csv",
                "workforce.csv",
            ],
        },
        "global": aggregate(country_ids_by_scope["Global"]),
        "regions": {
            region: aggregate(country_ids)
            for region, country_ids in country_ids_by_scope.items()
            if region != "Global"
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    snapshot = build_resource_snapshot(args.data_dir)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")
    print(
        f"Exported resource portfolio data for {snapshot['global']['country_count']} countries "
        f"through {snapshot['metadata']['latest_performance_period']} to {args.output}"
    )


if __name__ == "__main__":
    main()
