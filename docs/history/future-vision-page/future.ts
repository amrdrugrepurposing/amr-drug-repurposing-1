/**
 * The long-term vision as typed data, so the page cannot describe a planned
 * capability as a built one. Every item carries a status from
 * `FEATURE_STATUSES`; only items that exist in this build are `implemented`.
 * No item carries a date, a figure, a benchmark or a partner name.
 *
 * Pure: relative imports only. Pinned by `tests/interpretation.test.mjs`.
 */

import type { FeatureStatus } from "./evidence";

export interface FutureItem {
  title: string;
  body: string;
  status: FeatureStatus;
}

export interface RoadmapStage {
  id: string;
  title: string;
  summary: string;
  status: FeatureStatus;
}

/** Research prototype → … → institutional platform. Order, not dates. */
export const ROADMAP: RoadmapStage[] = [
  { id: "prototype", title: "Research prototype", summary: "Four models, CPU docking, one database.", status: "implemented" },
  { id: "website", title: "Scientific intelligence website", summary: "Scores shown beside evidence and limits. Dossier complete; search, SEO and admin views open.", status: "in-development" },
  { id: "studio", title: "Standalone software", summary: "A desktop researcher workspace.", status: "planned" },
  { id: "cloud", title: "Connected cloud ecosystem", summary: "Hosted services and governed compute. Hosting unverified.", status: "planned" },
  { id: "institutional", title: "Institutional research platform", summary: "Shared workspaces, access control, audit trails.", status: "research-concept" },
  { id: "validated", title: "Broader validated research", summary: "More diseases, only after independent review.", status: "requires-validation" },
];

/** Working names for proposed product divisions. None exists yet. */
export const ECOSYSTEM: FutureItem[] = [
  { title: "AMR Web", body: "This website.", status: "implemented" },
  { title: "AMR Intelligence", body: "Explainable scores and model governance.", status: "in-development" },
  { title: "AMR Evidence", body: "Medical, clinical and lab records, governed.", status: "in-development" },
  { title: "AMR Studio", body: "Standalone research software.", status: "planned" },
  { title: "AMR Compute", body: "Governed docking and model capacity.", status: "planned" },
  { title: "AMR Cloud", body: "Secure cloud services.", status: "planned" },
  { title: "AMR Enterprise", body: "Institutional access and administration.", status: "research-concept" },
  { title: "AMR Developer", body: "APIs, SDKs and integrations.", status: "research-concept" },
];

export const STUDIO_CAPABILITIES: FutureItem[] = [
  { title: "Researcher workspace", body: "Evidence and model inspection in one place.", status: "planned" },
  { title: "Molecular visualisation", body: "Interactive views of existing assets.", status: "planned" },
  { title: "Research projects and local data", body: "Projects and local data.", status: "planned" },
  { title: "Reports and export", body: "Reports with evidence labels attached.", status: "planned" },
  { title: "Offline access and updates", body: "Offline use and automatic updates.", status: "planned" },
  { title: "Windows, macOS and Linux", body: "Native on all three: the aspiration.", status: "research-concept" },
];

export const ENTERPRISE_CAPABILITIES: FutureItem[] = [
  { title: "Institutional workspaces", body: "Multi-user work and sharing.", status: "research-concept" },
  { title: "Role-based access and administration", body: "Organisation-level control.", status: "research-concept" },
  { title: "Audit trails and reproducibility", body: "Who did what, repeatable.", status: "research-concept" },
  { title: "Secure data exchange and reporting", body: "Controlled sharing.", status: "research-concept" },
];

export const DEVELOPER_CAPABILITIES: FutureItem[] = [
  { title: "Documented APIs and SDKs", body: "Stable, versioned interfaces.", status: "research-concept" },
  { title: "Standard data formats", body: "Import, export, versioned contracts.", status: "research-concept" },
  { title: "Institutional integrations", body: "Links to institutional systems.", status: "research-concept" },
];

export const RESEARCH_DIRECTIONS: FutureItem[] = [
  { title: "Graph-based representations", body: "A research direction, not a result.", status: "requires-validation" },
  { title: "Uncertainty-aware communication", body: "Calibrated scores, stated uncertainty.", status: "requires-validation" },
  { title: "Better evidence integration", body: "More sources, each labelled.", status: "planned" },
  { title: "Independent validation", body: "Outside reviewers and the laboratory.", status: "requires-validation" },
  { title: "Broader disease coverage", body: "Beyond four bacteria. Needs scientific and safety review first.", status: "research-concept" },
];

export const COMPUTE_DIRECTIONS: FutureItem[] = [
  { title: "GPU-capable docking", body: "Assess alternatives to Vina. Faster is not better.", status: "requires-validation" },
  { title: "Hardware and resource visibility", body: "Hardware, health and versions in AMR Studio.", status: "planned" },
  { title: "Local and cloud compute", body: "Hybrid. Oracle Cloud is unverified.", status: "planned" },
  { title: "Reproducibility and history", body: "Vina results kept. Engines never mixed.", status: "planned" },
];

export const COMMERCIAL_DIRECTIONS: FutureItem[] = [
  { title: "Academic and institutional licensing", body: "For universities and groups.", status: "research-concept" },
  { title: "Research partnerships", body: "With laboratories and companies.", status: "research-concept" },
  { title: "Custom and private deployment", body: "Private cloud or on-premises.", status: "research-concept" },
  { title: "Intellectual-property evaluation", body: "Not yet assessed.", status: "research-concept" },
];

/** All items, for tests. */
export const ALL_ITEMS: FutureItem[] = [
  ...ECOSYSTEM,
  ...STUDIO_CAPABILITIES,
  ...ENTERPRISE_CAPABILITIES,
  ...DEVELOPER_CAPABILITIES,
  ...RESEARCH_DIRECTIONS,
  ...COMPUTE_DIRECTIONS,
  ...COMMERCIAL_DIRECTIONS,
];
