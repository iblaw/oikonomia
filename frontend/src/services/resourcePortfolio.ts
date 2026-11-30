import portfolioSnapshotRaw from '@/data/resourcePortfolioSnapshot.json'
import type { WhoRegion } from '@/types/healthcap'

export interface ResourcePortfolioSnapshot {
  metadata: {
    data_status: 'synthetic'
    latest_performance_period: string
    latest_workforce_survey_year: number
    aggregation: string
    source_files: string[]
  }
  global: ResourcePortfolioScope
  regions: Record<WhoRegion, ResourcePortfolioScope>
}

export interface ResourcePortfolioScope {
  country_count: number
  manpower: {
    doctors_per_1000: number | null
    nurses_per_1000: number | null
    vacancy_rate_pct: number | null
    burnout_index: number | null
    international_recruit_pct: number | null
  }
  money: {
    health_spend_per_capita_usd: number | null
  }
  demand: {
    cardiovascular_prevalence_pct: number | null
    diabetes_prevalence_pct: number | null
    cancer_incidence_per_100k: number | null
    respiratory_illness_pct: number | null
  }
  recovery: {
    ed_4hr_pct: number | null
    elective_wait_weeks: number | null
    readmission_30d_pct: number | null
    excess_mortality_per_100k: number | null
  }
  context: {
    income_group_counts: Record<string, number>
    healthcare_model_counts: Record<string, number>
  }
}

export const RESOURCE_PORTFOLIO_SNAPSHOT =
  portfolioSnapshotRaw as ResourcePortfolioSnapshot

export function getResourcePortfolio(region: WhoRegion | 'ALL'): ResourcePortfolioScope {
  return region === 'ALL'
    ? RESOURCE_PORTFOLIO_SNAPSHOT.global
    : RESOURCE_PORTFOLIO_SNAPSHOT.regions[region]
}
