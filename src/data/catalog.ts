import productsData from '../data/products.json';
import rubricsData from '../data/rubrics.json';
import scenariosData from '../data/scenarios.json';
import diagnosticsData from '../data/diagnostics.json';
import serviceStandardsData from '../data/serviceStandards.json';
import type {
  DiagnosticQuestion,
  PackageInfo,
  PersonaMood,
  PersonaSituation,
  ProductItem,
  RankId,
  RankMeta,
  RankRubric,
  Scenario,
} from '../types';

export const PRODUCTS: ProductItem[] = productsData.products as ProductItem[];
export const PACKAGES: PackageInfo[] = productsData.packages as PackageInfo[];
export const PROMOTIONS = productsData.promotions as {
  id: string;
  title: string;
  summary: string;
  serviceTip: string;
}[];

export const RANKS: RankMeta[] = rubricsData.ranks as RankMeta[];
export const RUBRICS: Record<RankId, RankRubric> = rubricsData.rubrics as Record<RankId, RankRubric>;

export const BASE_SCENARIOS: Scenario[] = scenariosData.scenarios as Scenario[];
export const PERSONA_MOODS: PersonaMood[] = scenariosData.personas.moods as PersonaMood[];
export const PERSONA_SITUATIONS: PersonaSituation[] = scenariosData.personas
  .situations as PersonaSituation[];

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] =
  diagnosticsData.questions as DiagnosticQuestion[];

export const SERVICE_STANDARDS = serviceStandardsData;

export function getRankMeta(rankId: RankId): RankMeta {
  return RANKS.find((r) => r.id === rankId) ?? RANKS[0];
}

export function getProductsByIds(ids: string[]): ProductItem[] {
  if (!ids.length) return PRODUCTS;
  const set = new Set(ids);
  return PRODUCTS.filter((p) => set.has(p.id));
}

