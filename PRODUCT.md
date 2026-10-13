# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Existing codebase is a React + Vite single-page application using React Router, local CSV/Excel-based datasets, and browser-side rendering. The chosen stack is therefore the current project stack rather than a new greenfield recommendation.

## Users

Primary users are Indonesian residents, local communities, and public-sector stakeholders who need a quick way to understand the flood or landslide risk profile of a chosen province, district, or subdistrict. The app is designed for lightweight, browser-based fact checking in a decision-support context rather than live operational monitoring.

## Product Purpose

This product helps people inspect and compare disaster-risk information by location. A user can choose a region, review flood or landslide conditions, and assess a summarized risk interpretation built from regional datasets and historical disaster records. Success means the user can understand the relative risk context of their area in a few clicks without needing specialized GIS tools.

## Positioning

The product is a public-facing awareness and triage tool for regional disaster risk. Its differentiated mechanism is region-based selection with tied historical event summaries and a simple risk-classification view, rather than a broad national dashboard or a live forecasting system.

## Operating Context

Users access the app in a standard desktop or mobile web browser. The experience is organized around quick region narrowing (province → district → subdistrict), then a detail page that toggles between flood and landslide views. The app loads static local datasets and filtered event data to support a fast informational workflow, usually outside a formal emergency operations center.

## Capabilities and Constraints

- Select a province, district, and optionally subdistrict from hierarchical location data.
- Toggle between flood and landslide views on the detail page.
- View region summaries, historical event counts, and mitigation guidance.
- Use browser-side routing with `HomePage` and `DisasterDetailPage` flows.
- Rely on local data files in `src/data` rather than live APIs or remote sensors.
- Present advisory information, not authoritative emergency alerts or safety warnings.
- Current datasets appear to be static and curated rather than continuously updated.

## Brand Commitments

No explicit brand system, logo, or formal identity guidelines were found in the repository. The interface uses a practical civic/alert visual language, but no binding brand identity has been confirmed beyond the product’s disaster-awareness purpose.

## Evidence on Hand

- `src/pages/HomePage.jsx`: region-selection home experience and quick-select flow
- `src/pages/DisasterDetailPage.jsx`: detail view, toggle between disaster types, mitigation messaging
- `src/App.jsx`: route structure for landing and detail experiences
- `src/data/loadDatasets.js`: dataset loading and region normalization logic
- `src/data/` CSV and region data files for Indonesian provinces, districts, and subdistricts

## Product Principles

1. Make regional risk information understandable in seconds.
2. Prefer clear public-facing guidance over technical complexity.
3. Keep the experience useful for everyday awareness, not only expert analysis.
4. Use data-informed summaries while remaining transparent that the product is informational and not a live alert system.
5. Support region-based decision making across Indonesia’s administrative hierarchy.

## Accessibility & Inclusion

No product-specific accessibility requirements were explicitly documented in the repository. The app should remain keyboard-usable, readable, and broadly compatible with assistive technology as a baseline, but the current codebase does not establish a formal accessibility mandate beyond standard web best practices.
