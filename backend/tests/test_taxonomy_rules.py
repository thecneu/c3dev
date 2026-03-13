from __future__ import annotations

import unittest

from app.repositories.shared import _normalize_theme_name, _validate_taxonomy_combination


class TaxonomyRulesTests(unittest.TestCase):
    def test_normalize_theme_name_lowers_and_trims_whitespace(self) -> None:
        self.assertEqual(_normalize_theme_name("  Data Center  "), "data center")
        self.assertEqual(_normalize_theme_name("Drones/Defense"), "drones/defense")

    def test_cash_ticker_rejects_taxonomy_labels(self) -> None:
        with self.assertRaises(ValueError):
            _validate_taxonomy_combination(
                is_cash=True,
                asset_type=None,
                strategy_bucket="core",
                theme_name=None,
                group_name=None,
            )

    def test_unclassified_requires_all_taxonomy_fields_empty(self) -> None:
        with self.assertRaises(ValueError):
            _validate_taxonomy_combination(
                is_cash=False,
                asset_type=None,
                strategy_bucket="growth",
                theme_name=None,
                group_name=None,
            )

    def test_core_etf_requires_broad_or_tech_theme(self) -> None:
        with self.assertRaises(ValueError):
            _validate_taxonomy_combination(
                is_cash=False,
                asset_type="etf",
                strategy_bucket="core",
                theme_name=None,
                group_name=None,
            )

        with self.assertRaises(ValueError):
            _validate_taxonomy_combination(
                is_cash=False,
                asset_type="etf",
                strategy_bucket="core",
                theme_name="semis",
                group_name=None,
            )

        _validate_taxonomy_combination(
            is_cash=False,
            asset_type="etf",
            strategy_bucket="core",
            theme_name="broad",
            group_name=None,
        )

    def test_growth_allows_empty_or_custom_theme(self) -> None:
        _validate_taxonomy_combination(
            is_cash=False,
            asset_type="stock",
            strategy_bucket="growth",
            theme_name=None,
            group_name=None,
        )
        _validate_taxonomy_combination(
            is_cash=False,
            asset_type="etf",
            strategy_bucket="growth",
            theme_name="crypto",
            group_name=None,
        )


if __name__ == "__main__":
    unittest.main()
