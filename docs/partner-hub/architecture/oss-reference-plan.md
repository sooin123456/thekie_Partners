# Open Source Reference Plan

## Principle
오픈소스는 그대로 붙이지 않는다. UX 패턴, 데이터 흐름, 엔진 경계, 검증 방식을 참고하고 THEKIE 요구사항에 맞춰 새로 구축한다.

## Google Keep / Keep Clone Pattern
Use for:
- fast memo creation
- masonry/card grid
- tag editing
- pin/archive/search concepts
- lightweight detail view

Do not copy:
- consumer account sharing model
- public collaboration model
- unrestricted note sharing

Reference:
- Google Keep-like clones are used only as UX pattern references for card notes, quick capture, tags, archive, and search. No product logic is copied.

## react-admin / TanStack Table
Use for:
- admin list filtering
- row selection
- status filter
- bulk operation concepts
- table density patterns

Do not copy:
- generic CRUD-first navigation
- too many columns on first screen

Reference:
- TanStack Table: https://tanstack.com/table/latest
- react-admin: https://marmelab.com/react-admin/

## Docling / PDF Extraction Stacks
Use for:
- document classification pipeline
- PDF/table/image extraction status
- extraction confidence and review queue

Do not copy:
- fully automated final judgment
- unreviewed extracted values

Reference:
- Docling GitHub: https://github.com/docling-project/docling
- Docling document converter reference: https://docling-project.github.io/docling/reference/document_converter/

## IfcOpenShell / BIM2SIM
Use for:
- IFC/BIM object parsing direction
- building area/floor/equipment candidate extraction
- handoff into energy analysis pipeline

Do not copy:
- complex simulation UI into partner app
- raw BIM concepts exposed to sales partners

Reference:
- IfcOpenShell GitHub: https://github.com/ifcopenshell/ifcopenshell
- IfcOpenShell site: https://ifcopenshell.org/

## EnergyPlus / OpenStudio
Use for:
- energy model boundary
- calculation input validation
- versioned formula/baseline thinking

Do not copy:
- full simulation interface for partners
- final certification claim

Reference:
- EnergyPlus GitHub: https://github.com/NREL/EnergyPlus
- EnergyPlus site: https://energyplus.net/
- OpenStudio GitHub: https://github.com/NREL/OpenStudio
- OpenStudio site: https://openstudio.net/

## Launch Implementation Boundary
- Partner UI only shows simple result.
- Admin UI owns review and correction.
- Engine outputs are provisional until reviewed.
- Every AI or extraction output needs traceability.
