"""Insights engine: turns a dataset and its model outputs into board-ready findings.

Everything is computed from the data, so a new dataset in the same schema gets its
own findings, regional tables, method notes and recommendations. Nothing here names
a country or a year except as a default focus (config.FOCUS_ISO3) that falls back
to the most strained country when it is absent.

Aggregation rules (same everywhere):
- a country's value = population-weighted mean of its regions
- a region-group (WHO region) or overall value = simple mean of its countries
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

from .data import load, periods, region_label
from . import config as C, supply

SIMILAR_BAND_WEEKS = 3.0     # countries whose backlog rise is within +-3 weeks of the median
RECOVERED_WEEKS = 0.5        # "back to baseline" = latest-year wait within 0.5 weeks of baseline
READMIT_TARGET_QUANTILE = 0.25


def _r(x, nd=1):
    if x is None or (isinstance(x, float) and np.isnan(x)):
        return None
    return round(float(x), nd)


def _big(t, unit):
    """13_913_000 -> '13.9M <unit>', 20_200 -> '20.2k <unit>'."""
    if abs(t) >= 1e6:
        return f"{t / 1e6:,.1f}M {unit}"
    if abs(t) >= 1e3:
        return f"{t / 1e3:,.1f}k {unit}"
    return f"{t:,.0f} {unit}"


def _pct(a, b):
    return 100 * (a / b - 1) if b else np.nan


def _records(df, nd=2):
    return json.loads(df.round(nd).to_json(orient="records"))


class Insights:
    def __init__(self, data_dir, out_dir, focus_iso3=None, los_cut=C.LOS_CUT_DAYS):
        self.data_dir, self.out_dir = Path(data_dir), Path(out_dir)
        self.country, self.date, self.system, self.perf, self.wf = load(self.data_dir)
        self.P = periods(self.date, self.perf)
        self.cq = pd.read_csv(self.out_dir / "country_quarter.csv")
        self.cy = pd.read_csv(self.out_dir / "country_year_workforce.csv")
        for d in (self.cq, self.cy):
            d["region"] = d.who_region.map(region_label)
        self.strain = pd.read_csv(self.out_dir / "region_strain_latest.csv")
        self.strain["region"] = self.strain.who_region.map(region_label)
        self.eff = pd.read_csv(self.out_dir / "country_efficiency.csv")
        self.proc = pd.read_csv(self.out_dir / "procurement_backtest.csv")
        self.fc = pd.read_csv(self.out_dir / "forecast_next.csv")
        self.metrics = pd.read_csv(self.out_dir / "forecast_backtest_metrics.csv")
        self.summary = json.loads((self.out_dir / "summary.json").read_text())
        self.los_cut = los_cut
        self._set_focus(focus_iso3)

    # ------------------------------------------------------------ focus and comparison group
    def _set_focus(self, focus_iso3):
        isos = set(self.country.iso3)
        cs = self.country_strain()
        default = C.FOCUS_ISO3 if C.FOCUS_ISO3 in isos else cs.iso3.iloc[0]
        self.focus = focus_iso3 if focus_iso3 in isos else default
        row = self.country[self.country.iso3 == self.focus].iloc[0]
        self.focus_name = row.country_name
        eu = self.country[(self.country.is_eu_member.astype(str).str.upper() == "TRUE") & (self.country.iso3 != self.focus)]
        european = row.who_region == "European Region" or str(row.is_eu_member).upper() == "TRUE"
        if len(eu) >= 3 and european:
            self.comp_iso, self.comp_name = list(eu.iso3), "EU members"
        else:
            peers = self.country[(self.country.income_group == row.income_group) & (self.country.iso3 != self.focus)]
            self.comp_iso, self.comp_name = list(peers.iso3), f"other {row.income_group.lower().replace(' income', '-income')} countries"
        self.peer_iso = list(self.country[(self.country.income_group == row.income_group)
                                          & (self.country.iso3 != self.focus)].iso3)
        self.peer_name = f"other {row.income_group.lower().replace(' income', '-income')} countries"

    def country_strain(self):
        s = self.strain
        return s.groupby(["country_name", "iso3", "region"]).apply(
            lambda g: pd.Series({"strain_score": np.average(g.strain_score, weights=g.population_thousands),
                                 "regions": len(g),
                                 "regions_under_strain": int((g.strain_group == "Under strain").sum()),
                                 "main_driver": g.main_driver.mode().iat[0]}),
            include_groups=False).reset_index().sort_values("strain_score", ascending=False)

    # ------------------------------------------------------------ scenario (capacity + environment)
    def scenario(self, los_cut=None, readmit_target=None, occupancy=C.GENERAL_OCCUPANCY,
                 co2=C.CO2_KG_PER_BED_DAY, co2_icu=C.CO2_KG_PER_ICU_BED_DAY, waste=C.WASTE_KG_PER_BED_DAY):
        """Next-year activity per country and the bed-days freed by shorter stays and fewer readmissions."""
        los_cut = self.los_cut if los_cut is None else los_cut
        L = self.P["latest_year"]
        last4 = self.perf[self.perf.date_id > self.P["last_date_id"] - 4]
        beds = last4.groupby("system_id").beds_per_1000.mean()
        icu = self.fc[self.fc.target == "icu_occupancy_pct"].groupby("system_id").forecast.mean()
        pop = self.system.set_index("system_id").population_thousands
        b, gen, icu_bd = supply.bed_days(beds, pop.reindex(beds.index), icu.reindex(beds.index), occupancy=occupancy)
        reg = pd.DataFrame({"beds": b, "gen_bd": gen * 4, "icu_bd": icu_bd * 4}).join(
            self.system.set_index("system_id")[["country_id"]])
        c = reg.groupby("country_id").sum()
        latest = self.cq[self.cq.year == L].groupby("country_id")[["avg_length_of_stay_days", "readmission_30d_pct"]].mean()
        c = c.join(latest).join(self.country.set_index("country_id")[["country_name", "iso3", "who_region", "income_group"]])
        if readmit_target is None:
            readmit_target = float(c.readmission_30d_pct.quantile(READMIT_TARGET_QUANTILE))
        c["bed_days"] = c.gen_bd + c.icu_bd
        c["co2_t"] = (c.gen_bd * co2 + c.icu_bd * co2_icu) / 1000
        c["waste_t"] = c.bed_days * waste / 1000
        c["freed_frac"] = los_cut / c.avg_length_of_stay_days + (c.readmission_30d_pct - readmit_target).clip(lower=0) / 100
        c["bed_days_freed"] = c.bed_days * c.freed_frac
        c["beds_equiv"] = c.bed_days_freed / (365 * occupancy)
        c["co2_avoided_t"] = c.co2_t * c.freed_frac
        c["waste_avoided_t"] = c.waste_t * c.freed_frac
        c["region"] = c.who_region.map(region_label)
        return c.reset_index(), readmit_target

    # ------------------------------------------------------------ regional tables (detailed analysis)
    def regional_tables(self):
        P, cq, cy = self.P, self.cq, self.cy
        B, K, L = P["baseline_year"], P["peak_year"], P["latest_year"]
        yr = cq.groupby(["region", "country_name", "year"])[
            ["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "beds_per_1000"]].mean().reset_index()
        ctry = yr.pivot_table(index=["region", "country_name"], columns="year",
                              values=["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "beds_per_1000"])
        cap = pd.DataFrame({
            "beds_per_1000": ctry[("beds_per_1000", L)],
            f"icu_{B}": ctry[("icu_occupancy_pct", B)], f"icu_{L}": ctry[("icu_occupancy_pct", L)],
            f"ed_4hr_{B}": ctry[("ed_4hr_pct", B)], f"ed_4hr_{L}": ctry[("ed_4hr_pct", L)],
            f"wait_{B}": ctry[("elective_wait_weeks", B)], f"wait_{K}": ctry[("elective_wait_weeks", K)],
            f"wait_{L}": ctry[("elective_wait_weeks", L)]}).reset_index()
        cs = self.country_strain()
        cap = cap.merge(cs[["country_name", "strain_score", "regions", "regions_under_strain"]], on="country_name")
        cap_reg = cap.groupby("region").agg(
            countries=("country_name", "count"), **{c: (c, "mean") for c in cap.columns
                                                  if c not in ("region", "country_name", "regions", "regions_under_strain", "strain_score")},
            strain_score=("strain_score", "mean"), regions=("regions", "sum"),
            regions_under_strain=("regions_under_strain", "sum")).reset_index()
        cap_reg["share_under_strain_pct"] = 100 * cap_reg.regions_under_strain / cap_reg.regions

        # supply availability and procurement, from the procurement backtest + next-year forecast
        pr = self.proc.merge(self.country[["country_id", "country_name", "who_region"]], on="country_id")
        pr["region"] = pr.who_region.map(region_label)
        sc, _ = self.scenario()
        units = C.CONSUMABLE_UNITS_PER_BED_DAY

        def proc_agg(g):
            return pd.Series({
                "health_regions": len(g),
                "available_forecast_pct": 100 * (g.forecast_shortfall <= 0).mean(),
                "available_naive_pct": 100 * (g.naive_shortfall <= 0).mean(),
                "shortfall_forecast_pct_of_use": 100 * g.forecast_shortfall.sum() / g.actual_use.sum(),
                "over_order_naive_pct": 100 * g.naive_excess.sum() / g.actual_use.sum(),
                "over_order_forecast_pct": 100 * g.forecast_excess.sum() / g.actual_use.sum(),
                "units_over_ordered_avoided_m": (g.naive_excess.sum() - g.forecast_excess.sum()) / 1e6})
        sup_ctry = pr.groupby(["region", "country_name"]).apply(proc_agg, include_groups=False).reset_index()
        sup_reg = pr.groupby("region").apply(proc_agg, include_groups=False).reset_index()
        demand = sc.groupby("region").bed_days.sum() * units / 1e6
        sup_reg["consumables_next_year_m"] = sup_reg.region.map(demand)
        sup_ctry["consumables_next_year_m"] = sup_ctry.country_name.map(sc.set_index("country_name").bed_days * units / 1e6)
        eff = self.eff.merge(self.country[["country_name", "who_region"]], on="country_name")
        eff["region"] = eff.who_region.map(region_label)
        eff_reg = eff.groupby("region").agg(dea_efficiency=("dea_efficiency", "mean"),
                                            input_saving_per_person_usd=("spend_saving_per_person_usd", "mean")).reset_index()
        waste_reg = sup_reg.merge(eff_reg, on="region")
        waste_ctry = sup_ctry.merge(eff[["country_name", "dea_efficiency", "spend_saving_per_person_usd"]], on="country_name")

        env_cols = ["bed_days", "co2_t", "waste_t", "bed_days_freed", "beds_equiv", "co2_avoided_t", "waste_avoided_t"]
        env_reg = sc.groupby("region")[env_cols].sum().reset_index()
        env_ctry = sc[["region", "country_name"] + env_cols]
        return {"capacity": (cap_reg, cap), "supply": (sup_reg, sup_ctry),
                "waste": (waste_reg, waste_ctry), "environment": (env_reg, env_ctry)}

    # ------------------------------------------------------------ findings
    def findings(self):
        P, cq, cy = self.P, self.cq, self.cy
        B, K, L = P["baseline_year"], P["peak_year"], P["latest_year"]
        pre, acute = P["pre_phase"], P["acute_phase"]
        F, M = [], []

        # 1. shock in acute care -------------------------------------------------------
        if pre and acute:
            ph = cq.groupby(["country_name", "region", "pandemic_phase"]).icu_occupancy_pct.mean().unstack()
            a, b = ph[pre], ph[acute]
            per_lbl, filt = f"{pre} vs {acute} phase", f"date.pandemic_phase in ('{pre}', '{acute}')"
        else:
            yr = cq.groupby(["country_name", "region", "year"]).icu_occupancy_pct.mean().unstack()
            a, b = yr[B], yr[K]
            per_lbl, filt = f"{B} vs {K}", f"year in ({B}, {K})"
        d = (b - a).rename("change")
        reg = d.groupby(level="region").mean().sort_values()
        q = cq.groupby("year_quarter")[["ed_4hr_pct", "respiratory_illness_pct"]].mean()
        ed_base = cq[cq.year == B].ed_4hr_pct.mean()
        ed_by = cq.groupby(["country_name", "year"]).ed_4hr_pct.mean().unstack()
        back_ed = int((ed_by[L] >= ed_by[B]).sum())
        n = cq.country_name.nunique()
        resp_base = cq[cq.pandemic_phase == pre].respiratory_illness_pct.mean() if pre else cq[cq.year == B].respiratory_illness_pct.mean()
        peak_q = q.respiratory_illness_pct.idxmax()
        back_q = q[(q.index > peak_q) & (q.respiratory_illness_pct <= resp_base)].index
        F.append({
            "id": "shock", "area": "Pandemic shock in acute care", "end_user": "Capacity",
            "headline": f"ICU occupancy rose from {a.mean():.1f}% to {b.mean():.1f}% ({b.mean() - a.mean():+.1f} pts); "
                        f"ED 4-hour performance hit its low of {q.ed_4hr_pct.min():.1f}% in {q.ed_4hr_pct.idxmin()}",
            "value": _r(b.mean() - a.mean()), "unit": "percentage points",
            "detail": [f"ICU change ranged from {d.min():+.1f} pts ({d.idxmin()[0]}) to {d.max():+.1f} pts ({d.idxmax()[0]}).",
                       f"By region, the rise was largest in {reg.index[-1]} ({reg.iloc[-1]:+.1f} pts) and smallest in {reg.index[0]} ({reg.iloc[0]:+.1f} pts).",
                       f"ED 4-hour was {ed_base:.1f}% in {B} and {q.ed_4hr_pct.iloc[-1]:.1f}% in {q.index[-1]}; "
                       f"{back_ed} of {n} countries are back to their {B} level in {L}.",
                       f"Respiratory illness peaked in {peak_q} and "
                       + (f"was back to its pre-shock level ({resp_base:.2f}%) in {back_q[0]}." if len(back_q) else "has not returned to its pre-shock level.")],
            "by_region": {k: _r(v) for k, v in reg.items()}, "by_region_label": "ICU change, during vs before (pts)",
        })
        M += [
            {"finding": "shock", "number": f"ICU {a.mean():.1f}% → {b.mean():.1f}%", "measure": "icu_occupancy_pct",
             "filter": filt, "period": per_lbl, "grouping": "country (pop-weighted regions) → simple mean of countries",
             "formula": "mean(ICU, during) − mean(ICU, before), per country, then averaged"},
            {"finding": "shock", "number": f"ED low {q.ed_4hr_pct.min():.1f}% in {q.ed_4hr_pct.idxmin()}", "measure": "ed_4hr_pct",
             "filter": "all quarters", "period": f"{q.index[0]} – {q.index[-1]}", "grouping": "all-country mean by quarter",
             "formula": "argmin over quarters of mean(ED 4-hour %)"},
            {"finding": "shock", "number": f"Respiratory back in {back_q[0] if len(back_q) else 'n/a'}", "measure": "respiratory_illness_pct",
             "filter": f"quarters after the peak ({peak_q})", "period": "pre-shock mean as the reference",
             "grouping": "all-country mean by quarter", "formula": "first quarter after the peak with value ≤ pre-shock mean"},
        ]

        # 2. elective backlog and recovery ---------------------------------------------
        y = cq.groupby(["country_name", "region", "year"]).elective_wait_weeks.mean().unstack()
        rise = y[K] - y[B]
        med = rise.median()
        similar = int(((rise - med).abs() <= SIMILAR_BAND_WEEKS).sum())
        peak = y[[c for c in y.columns if c > B]].max(axis=1)
        reversed_pct = 100 * (peak - y[L]) / (peak - y[B])
        recovered = y[(y[L] - y[B]).abs() <= RECOVERED_WEEKS].index.get_level_values(0).tolist()
        fy = y.xs(self.focus_name, level=0).iloc[0]
        f_rev = reversed_pct.xs(self.focus_name, level=0).iloc[0]
        comp = cq[cq.iso3.isin(self.comp_iso)].groupby("year").elective_wait_weeks.mean()
        reg_rec = reversed_pct.groupby(level="region").mean().sort_values()
        F.append({
            "id": "backlog", "area": "Elective backlog and recovery", "end_user": "Capacity",
            "headline": f"Elective waits rose from {y[B].mean():.1f} to {y[K].mean():.1f} weeks ({B}→{K}); "
                        f"{len(recovered)} of {n} countries are back to {B} levels, {self.focus_name} has reversed {f_rev:.0f}% of its rise",
            "value": _r(y[K].mean() - y[B].mean()), "unit": "weeks",
            "detail": [f"{similar} of {n} countries rose within ±{SIMILAR_BAND_WEEKS:.0f} weeks of the median rise ({med:.1f} weeks).",
                       "Back within half a week of their " + f"{B} level in {L}: " + (", ".join(recovered) if recovered else "none") + ".",
                       f"{self.focus_name}: {fy[B]:.1f} weeks in {B}, {fy[L]:.1f} in {L} ({fy[L] - fy[B]:+.1f}); "
                       f"{self.comp_name}: {comp[B]:.1f} → {comp[L]:.1f}.",
                       f"Recovery was strongest in {reg_rec.index[-1]} ({reg_rec.iloc[-1]:.0f}% of the rise reversed on average) "
                       f"and weakest in {reg_rec.index[0]} ({reg_rec.iloc[0]:.0f}%)."],
            "by_region": {k: _r(v) for k, v in reg_rec.items()}, "by_region_label": f"Share of backlog rise reversed by {L} (%)",
        })
        M += [
            {"finding": "backlog", "number": f"Waits {y[B].mean():.1f} → {y[K].mean():.1f} weeks", "measure": "elective_wait_weeks",
             "filter": f"year in ({B}, {K})", "period": f"{B} = last pre-shock year; {K} = year with the highest mean wait",
             "grouping": "country (pop-weighted) → simple mean of countries", "formula": "calendar-year mean"},
            {"finding": "backlog", "number": f"{similar} of {n} similar", "measure": "elective_wait_weeks",
             "filter": "all countries", "period": f"{B}→{K}", "grouping": "country",
             "formula": f"|rise − median rise| ≤ {SIMILAR_BAND_WEEKS:.0f} weeks"},
            {"finding": "backlog", "number": f"{len(recovered)} recovered; {self.focus_name} {f_rev:.0f}% reversed",
             "measure": "elective_wait_weeks", "filter": "all countries", "period": f"{B}, peak year, {L}", "grouping": "country",
             "formula": f"recovered: |wait {L} − wait {B}| ≤ {RECOVERED_WEEKS} weeks; reversed % = (peak − {L}) ÷ (peak − {B})"},
        ]

        # 3. spending and workforce ------------------------------------------------------
        sp = cq.groupby(["iso3"]).health_spend_per_capita_usd.mean()
        f_sp, c_sp = sp[self.focus], cq[cq.iso3.isin(self.comp_iso)].health_spend_per_capita_usd.mean()
        vac = cy[cy.survey_year == cy.survey_year.max()]
        f_vac, c_vac = vac[vac.iso3 == self.focus].vacancy_rate_pct.mean(), vac[vac.iso3.isin(self.comp_iso)].vacancy_rate_pct.mean()
        bo = cy.groupby("survey_year").burnout_index.mean()
        bo_peak = int(bo.idxmax())
        last_sy = int(cy.survey_year.max())
        bf = cy[cy.iso3 == self.focus].set_index("survey_year").burnout_index
        bp = cy[cy.iso3.isin(self.peer_iso)].groupby("survey_year").burnout_index.mean()
        r = stats.pearsonr(self.wf.vacancy_rate_pct, self.wf.burnout_index)[0]
        vac_reg = vac.groupby("region").vacancy_rate_pct.mean().sort_values()
        F.append({
            "id": "resources", "area": "Health spending and the workforce", "end_user": "Capacity",
            "headline": f"{self.focus_name} spends {abs(_pct(f_sp, c_sp)):.0f}% {'less' if f_sp < c_sp else 'more'} per person than {self.comp_name} "
                        f"and has {f_vac:.1f}% of posts vacant vs {c_vac:.1f}%; vacancies and burnout rise together (r = {r:.2f})",
            "value": _r(f_vac - c_vac), "unit": "percentage points (vacancy gap)",
            "detail": [f"Spending per person, {P['first_year']}–{L} average: {self.focus_name} ${f_sp:,.0f} vs {self.comp_name} ${c_sp:,.0f}.",
                       f"Staff burnout peaked in {bo_peak} at {bo.max():.1f}.",
                       f"Since {bo_peak}, burnout changed {bf[last_sy] - bf[bo_peak]:+.1f} points in {self.focus_name} "
                       f"vs {bp[last_sy] - bp[bo_peak]:+.1f} in {self.peer_name}." if bo_peak in bf.index and bo_peak != last_sy else
                       f"Burnout in {self.focus_name}: {bf.iloc[-1]:.1f} in {last_sy}.",
                       f"Vacancy rates in {last_sy} were highest in {vac_reg.index[-1]} ({vac_reg.iloc[-1]:.1f}%) and lowest in "
                       f"{vac_reg.index[0]} ({vac_reg.iloc[0]:.1f}%)."],
            "by_region": {k: _r(v) for k, v in vac_reg.items()}, "by_region_label": f"Vacancy rate, {last_sy} (%)",
        })
        M += [
            {"finding": "resources", "number": f"Spend {_pct(f_sp, c_sp):+.0f}% vs {self.comp_name}", "measure": "health_spend_per_capita_usd",
             "filter": f"iso3 = {self.focus} vs {self.comp_name}", "period": f"all quarters {P['first_year']}–{L}",
             "grouping": "country (pop-weighted), then mean of the comparison countries", "formula": "focus ÷ comparison − 1"},
            {"finding": "resources", "number": f"Vacancies {f_vac:.1f}% vs {c_vac:.1f}%", "measure": "vacancy_rate_pct",
             "filter": f"survey_year = {last_sy}", "period": str(last_sy), "grouping": "country (pop-weighted)",
             "formula": "focus − comparison mean"},
            {"finding": "resources", "number": f"r = {r:.2f}", "measure": "vacancy_rate_pct, burnout_index",
             "filter": "every region and survey year", "period": f"{int(cy.survey_year.min())}–{last_sy}",
             "grouping": f"{len(self.wf):,} region-years, ungrouped", "formula": "Pearson correlation; association, not cause"},
        ]

        # 4. disease trends ---------------------------------------------------------------
        first, last = P["first_year"], L
        t = cq.groupby(["region", "year"])[["cardiovascular_prevalence_pct", "diabetes_prevalence_pct"]].mean()
        cvd = (t.cardiovascular_prevalence_pct.unstack()[last] - t.cardiovascular_prevalence_pct.unstack()[first]).sort_values()
        dia = (t.diabetes_prevalence_pct.unstack()[last] - t.diabetes_prevalence_pct.unstack()[first]).sort_values()
        ci = cq.groupby(["income_group", "year"]).cancer_incidence_per_100k.mean().unstack()
        ci_ch = 100 * (ci[last] / ci[first] - 1)
        hi, lo = ci_ch.get("High income"), ci_ch.get("Low income")
        cancer_txt = (f"recorded cancer changed {hi:+.1f}% in high-income and {lo:+.1f}% in low-income countries"
                      if hi is not None and lo is not None else
                      "recorded cancer: " + ", ".join(f"{k} {v:+.1f}%" for k, v in ci_ch.items()))
        F.append({
            "id": "disease", "area": "Long-running disease trends", "end_user": "Capacity",
            "headline": f"Recorded heart disease rose in {(cvd > 0).sum()} of {len(cvd)} regions ({cvd.min():+.2f} to {cvd.max():+.2f} pts, {first}–{last}); {cancer_txt}",
            "value": _r(cvd.mean(), 2), "unit": "percentage points (mean regional change in CVD)",
            "detail": [f"Diabetes changed {dia.min():+.2f} to {dia.max():+.2f} pts by region.",
                       "'Recorded' depends on diagnosis and registries: a falling recorded rate where diagnostic capacity is "
                       "thin more likely means missed cases than less disease.",
                       "Cardiovascular and cancer rates are crude (not age-standardised); diabetes is age-adjusted."],
            "by_region": {k: _r(v, 2) for k, v in cvd.items()}, "by_region_label": f"Recorded heart disease change, {first}–{last} (pts)",
        })
        M.append({"finding": "disease", "number": "CVD, diabetes and cancer change", "measure":
                  "cardiovascular_prevalence_pct, diabetes_prevalence_pct, cancer_incidence_per_100k",
                  "filter": f"year in ({first}, {last})", "period": f"{first} vs {last}",
                  "grouping": "WHO region (CVD, diabetes); World Bank income group (cancer)",
                  "formula": "CVD/diabetes: last − first (pts); cancer: last ÷ first − 1"})

        # 5. supplies, waste and environment ----------------------------------------------
        s = self.summary
        sc, rt = self.scenario()
        tot = sc[["bed_days_freed", "beds_equiv", "co2_avoided_t", "waste_avoided_t"]].sum()
        env_reg = sc.groupby("region").bed_days_freed.sum().sort_values()
        fsc = sc[sc.iso3 == self.focus].iloc[0]
        F.append({
            "id": "supplies", "area": "Supplies, procurement and environmental impact", "end_user": "Procurement · Sustainability",
            "headline": f"Forecast-led ordering cut over-procurement by {s['procurement_excess_cut_pct']:.0f}% "
                        f"({s['naive_excess_pct_of_use']:.1f}% → {s['forecast_excess_pct_of_use']:.1f}% of use); shorter stays and fewer "
                        f"readmissions would free {tot.bed_days_freed / 1e6:,.1f}M bed-days a year (≈{tot.beds_equiv:,.0f} beds)",
            "value": _r(s["procurement_excess_cut_pct"], 0), "unit": "% less over-ordering",
            "detail": [f"Supply availability held: {s['regions_stockout_forecast']} of {s['regions_tested']} health regions ran short under forecast-led "
                       f"ordering, by {s['forecast_shortfall_pct_of_use']:.2f}% of use in total ({s['regions_stockout_naive']} under the rule of thumb).",
                       f"Scenario: length of stay −{self.los_cut} days and 30-day readmissions down to {rt:.1f}% (best quarter of countries).",
                       f"If freed capacity is not refilled: {_big(tot.co2_avoided_t, 'tCO₂e')} and {_big(tot.waste_avoided_t, 't')} of waste avoided a year.",
                       f"Largest gain in {env_reg.index[-1]} ({env_reg.iloc[-1] / 1e6:,.1f}M bed-days); "
                       f"{self.focus_name}: {fsc.bed_days_freed / 1e6:,.2f}M bed-days (≈{fsc.beds_equiv:,.0f} beds)."],
            "by_region": {k: _r(v / 1e6, 2) for k, v in env_reg.items()}, "by_region_label": "Bed-days freed a year (millions)",
        })
        M += [
            {"finding": "supplies", "number": f"Over-ordering {s['naive_excess_pct_of_use']:.1f}% → {s['forecast_excess_pct_of_use']:.1f}%",
             "measure": "consumables = bed-days × units per bed-day", "filter": "all health regions with a full test year",
             "period": f"trained to {L - 1} Q4, tested on {L}", "grouping": "sum over regions",
             "formula": "rule of thumb = last year × 1.10; forecast-led = forecast + z(95%) × forecast error; over-order = max(order − actual, 0)"},
            {"finding": "supplies", "number": f"{tot.bed_days_freed / 1e6:,.1f}M bed-days freed", "measure":
             "beds_per_1000, population, ICU forecast, avg_length_of_stay_days, readmission_30d_pct",
             "filter": "all countries", "period": f"next 4 quarters (activity); {L} (stay and readmission)", "grouping": "country, then sum",
             "formula": "bed-days × (LOS cut ÷ LOS + max(readmission − target, 0) ÷ 100); beds = freed ÷ (365 × occupancy)"},
            {"finding": "supplies", "number": f"{_big(tot.co2_avoided_t, 'tCO₂e')} avoided", "measure": "freed bed-days",
             "filter": "if capacity is not refilled", "period": "per year", "grouping": "sum of countries",
             "formula": f"{C.CO2_KG_PER_BED_DAY} kg per general bed-day, {C.CO2_KG_PER_ICU_BED_DAY} kg per ICU bed-day, {C.WASTE_KG_PER_BED_DAY} kg waste per bed-day"},
        ]
        self._rt = rt
        return F, M

    # ------------------------------------------------------------ recommendation, actions, caveats
    def recommendations(self, F):
        s = self.summary
        cs = self.country_strain()
        f = cs[cs.iso3 == self.focus].iloc[0]
        driver = {"vacancy_rate_pct": "staff vacancies", "burnout_index": "staff burnout",
                  "elective_wait_weeks": "elective waits", "icu_occupancy_pct": "ICU occupancy",
                  "ed_4hr_pct": "emergency department performance"}.get(f.main_driver, f.main_driver)
        rank = int((cs.strain_score > f.strain_score).sum()) + 1
        sc, rt = self.scenario()
        fsc = sc[sc.iso3 == self.focus].iloc[0]
        staff_first = f.main_driver in ("vacancy_rate_pct", "burnout_index")
        headline = (f"{'Stabilise the workforce first' if staff_first else 'Target ' + driver + ' first'} in {self.focus_name} "
                    f"(strain rank {rank} of {len(cs)}, main driver: {driver}); in parallel, order supplies to forecast "
                    f"(−{s['procurement_excess_cut_pct']:.0f}% over-ordering) and free about {fsc.beds_equiv:,.0f} beds through shorter stays "
                    f"and fewer readmissions before building new capacity.")
        top = cs.head(3)
        actions = [
            {"who": "Capacity", "action": f"Act first where strain is highest: {', '.join(top.country_name)}.",
             "evidence": f"Strain scores {', '.join(f'{v:.0f}' for v in top.strain_score)} of 100; "
                         f"{int(cs.regions_under_strain.sum())} of {int(cs.regions.sum())} health regions are under strain.",
             "caveat": "The score is relative to all regions in the latest year, not an absolute safety standard."},
            {"who": "Capacity", "action": f"In {self.focus_name}, address {driver} before adding beds.",
             "evidence": F[2]["headline"] + ".",
             "caveat": "Vacancies and burnout are associated, not proven to cause each other or the backlog; pilot and measure."},
            {"who": "Procurement", "action": "Replace 'last year + 10%' with forecast-led ordering and a 95% service-level buffer.",
             "evidence": f"Backtest on {self.P['latest_year']}: over-ordering {s['naive_excess_pct_of_use']:.1f}% → "
                         f"{s['forecast_excess_pct_of_use']:.1f}% of use; {s['regions_stockout_forecast']} of {s['regions_tested']} regions short "
                         f"by {s['forecast_shortfall_pct_of_use']:.2f}% of use.",
             "caveat": "Supply use is modelled from bed-days; validate against real stock and expiry records before rollout."},
            {"who": "Capacity · Sustainability", "action": f"Free capacity through flow: −{self.los_cut} day stays and readmissions to {rt:.1f}%.",
             "evidence": F[4]["detail"][2] + " " + F[4]["detail"][3],
             "caveat": "Holds first admissions fixed; carbon and waste savings apply only if freed capacity is not refilled."},
            {"who": "Sustainability", "action": "Benchmark high-input systems against their efficiency peers.",
             "evidence": "Lowest efficiency scores: " + ", ".join(
                 f"{r.country_name} {r.dea_efficiency:.2f}" for r in self.eff.nsmallest(3, "dea_efficiency").itertuples()) + ".",
             "caveat": "DEA scores depend on the inputs and outputs chosen; compare within income groups."},
        ]
        caveats = [
            "Synthetic data: figures describe the scenario, not real-world performance.",
            "Supplies, procurement, waste and carbon are modelled from bed activity with stated, editable factors; the data holds no supply records.",
            "Correlations do not show cause.",
            "Crude disease and mortality rates are not age-standardised; diabetes is age-adjusted.",
            "Regions with one country (e.g. South-East Asia, Eastern Mediterranean here) are single-country averages.",
            "Resourcing (spend, beds, staff) did not predict elective waits when whole countries were held out; recovery looks country-specific.",
        ]
        return headline, actions, caveats

    # ------------------------------------------------------------ one recommendation per WHO region
    def regional_actions(self):
        P = self.P
        B, L = P["baseline_year"], P["latest_year"]
        DRV = {"vacancy_rate_pct": "staff vacancies", "burnout_index": "staff burnout",
               "elective_wait_weeks": "elective waits", "icu_occupancy_pct": "ICU occupancy",
               "ed_4hr_pct": "ED 4-hour performance"}
        st_ = self.strain
        cs = self.country_strain()
        y = self.cq.groupby(["region", "country_name", "year"]).elective_wait_weeks.mean().unstack()
        peak = y[[c for c in y.columns if c > B]].max(axis=1)
        rev = (100 * (peak - y[L]) / (peak - y[B])).groupby(level="region").mean()
        recovered = ((y[L] - y[B]).abs() <= RECOVERED_WEEKS).groupby(level="region").sum()
        pr = self.proc.merge(self.country[["country_id", "who_region"]], on="country_id")
        pr["region"] = pr.who_region.map(region_label)
        sc, rt = self.scenario()
        eff = self.eff.merge(self.country[["country_name", "who_region"]], on="country_name")
        eff["region"] = eff.who_region.map(region_label)
        out = []
        for reg, g in st_.groupby("region"):
            strained = g[g.strain_group == "Under strain"]
            share = 100 * len(strained) / len(g)
            drv = DRV.get((strained if len(strained) else g).main_driver.mode().iat[0], "strain")
            c_reg = cs[cs.region == reg]
            top = c_reg.iloc[0]
            p = pr[pr.region == reg]
            naive = 100 * p.naive_excess.sum() / p.actual_use.sum()
            fcst = 100 * p.forecast_excess.sum() / p.actual_use.sum()
            avail = 100 * (p.forecast_shortfall <= 0).mean()
            s_r = sc[sc.region == reg]
            e_r = eff[eff.region == reg]
            worst = e_r.loc[e_r.dea_efficiency.idxmin()]
            n_c = int(c_reg.shape[0])
            if share >= 25:
                priority = f"Relieve capacity strain first: {share:.0f}% of health regions are under strain, driven mainly by {drv}; start with {top.country_name} (score {top.strain_score:.0f})."
            elif rev.get(reg, 100) < 70:
                priority = f"Clear the elective backlog: only {rev[reg]:.0f}% of the post-shock rise in waits has been reversed on average."
            else:
                priority = f"Hold the recovery and cut waste: {share:.0f}% of health regions are under strain and {rev.get(reg, 0):.0f}% of the backlog rise has been reversed."
            actions = [
                priority,
                f"Order consumables to forecast: over-ordering {naive:.1f}% → {fcst:.1f}% of use, with {avail:.0f}% of health regions fully supplied in the {L} backtest.",
                f"Free capacity through flow: −{self.los_cut} day stays and readmissions to {rt:.1f}% frees ≈{s_r.beds_equiv.sum():,.0f} beds' worth a year "
                f"({_big(s_r.co2_avoided_t.sum(), 'tCO₂e')} avoidable).",
            ]
            if worst.dea_efficiency < 0.999:
                actions.append(f"Benchmark {worst.country_name} (efficiency {worst.dea_efficiency:.2f}) against its peers: {worst.peers}.")
            caveat = ("Single-country region: these figures are one country's, not a regional pattern." if n_c == 1 else
                      f"Only {n_c} countries: treat regional averages with care." if n_c < 4 else
                      "Regional figures are simple means of countries; check country rows before acting.")
            out.append({"region": reg, "countries": n_c, "health_regions": int(len(g)),
                        "share_under_strain_pct": _r(share), "main_driver": drv, "most_strained_country": top.country_name,
                        "backlog_reversed_pct": _r(rev.get(reg)), "countries_recovered": int(recovered.get(reg, 0)),
                        "over_order_naive_pct": _r(naive), "over_order_forecast_pct": _r(fcst),
                        "beds_freed": _r(s_r.beds_equiv.sum(), 0), "co2_avoided_t": _r(s_r.co2_avoided_t.sum(), 0),
                        "least_efficient": worst.country_name, "least_efficient_score": _r(worst.dea_efficiency, 2),
                        "actions": actions, "caveat": caveat})
        order = {r: i for i, r in enumerate(["Europe", "Americas", "Africa", "Western Pacific", "South-East Asia", "Eastern Mediterranean"])}
        return sorted(out, key=lambda d: order.get(d["region"], 99))

    # ------------------------------------------------------------ everything
    def build(self):
        F, M = self.findings()
        headline, actions, caveats = self.recommendations(F)
        T = self.regional_tables()
        return {
            "dataset": {"countries": int(self.country.shape[0]), "health_regions": int(self.system.shape[0]),
                        "quarters": int(self.date.shape[0]), "period": f"{self.date.year_quarter.iloc[0]} – {self.P['latest_label']}",
                        "periods": self.P},
            "focus": {"iso3": self.focus, "name": self.focus_name, "comparison": self.comp_name},
            "findings": F, "recommendation": headline, "actions": actions, "caveats": caveats, "method": M,
            "regional_actions": self.regional_actions(),
            "regional": {k: {"by_region": _records(v[0]), "by_country": _records(v[1])} for k, v in T.items()},
        }


def build(data_dir, out_dir, focus_iso3=None, los_cut=None):
    kw = {} if los_cut is None else {"los_cut": los_cut}
    return Insights(data_dir, out_dir, focus_iso3, **kw).build()
