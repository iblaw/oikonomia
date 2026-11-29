"""Data Envelopment Analysis (DEA): resource efficiency of each country.

Input-oriented, variable returns to scale (BCC). For each country it finds
the smallest share (theta) of its inputs that a weighted mix of peer
countries uses to deliver at least the same outputs. theta = 1 means the
country is on the efficient frontier; theta = 0.8 means peers deliver the
same results with 20% less of every input.

Inputs:  health spend per person, doctors, nurses and beds per 1,000
Outputs: ED 4-hour %, 100 / elective wait (weeks), 100 - readmission %
"""
import numpy as np
import pandas as pd
from scipy.optimize import linprog

INPUTS = ["health_spend_per_capita_usd", "doctors_per_1000", "nurses_per_1000", "beds_per_1000"]


def outputs(df):
    return np.column_stack([df.ed_4hr_pct, 100 / df.elective_wait_weeks, 100 - df.readmission_30d_pct])


def dea_bcc(X, Y):
    n = X.shape[0]
    theta, peers = np.zeros(n), []
    for o in range(n):
        c = np.r_[1, np.zeros(n)]
        A = [np.r_[-X[o, i], X[:, i]] for i in range(X.shape[1])]
        b = [0] * X.shape[1]
        A += [np.r_[0, -Y[:, r]] for r in range(Y.shape[1])]
        b += list(-Y[o])
        res = linprog(c, A_ub=A, b_ub=b, A_eq=[np.r_[0, np.ones(n)]], b_eq=[1],
                      bounds=[(0, None)] * (n + 1), method="highs")
        theta[o] = res.x[0]
        peers.append(np.where(res.x[1:] > 1e-6)[0])
    return theta, peers


def efficiency(cq, cy, years=(2023, 2024)):
    p = cq[cq.year.isin(years)].groupby(["country_name", "iso3", "income_group"])[
        ["health_spend_per_capita_usd", "beds_per_1000", "ed_4hr_pct", "elective_wait_weeks",
         "readmission_30d_pct", "avg_length_of_stay_days"]].mean()
    w = cy[cy.survey_year.isin(years)].groupby(["country_name", "iso3", "income_group"])[
        ["doctors_per_1000", "nurses_per_1000"]].mean()
    d = p.join(w).reset_index()
    theta, peers = dea_bcc(d[INPUTS].values, outputs(d))
    d["dea_efficiency"] = theta
    d["peers"] = [", ".join(d.country_name.iloc[p]) for p in peers]
    d["spend_saving_per_person_usd"] = (1 - theta) * d.health_spend_per_capita_usd
    return d
