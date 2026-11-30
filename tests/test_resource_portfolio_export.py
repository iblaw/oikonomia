import unittest
from pathlib import Path

from scripts.export_resource_portfolio import build_resource_snapshot


class ResourcePortfolioExportTests(unittest.TestCase):
    def test_builds_scoped_portfolios_from_synthetic_source_data(self):
        root = Path(__file__).resolve().parents[1]
        snapshot = build_resource_snapshot(root / "data")

        self.assertEqual(snapshot["metadata"]["data_status"], "synthetic")
        self.assertEqual(snapshot["metadata"]["latest_performance_period"], "2024 Q4")
        self.assertEqual(snapshot["global"]["country_count"], 32)
        self.assertEqual(snapshot["regions"]["Europe"]["country_count"], 14)
        self.assertEqual(
            snapshot["global"]["context"]["healthcare_model_counts"]["Beveridge"], 12
        )
        self.assertIsNotNone(snapshot["global"]["manpower"]["vacancy_rate_pct"])
        self.assertIsNotNone(snapshot["regions"]["Africa"]["demand"]["diabetes_prevalence_pct"])


if __name__ == "__main__":
    unittest.main()
