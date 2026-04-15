---
description: Comprehensive SOP for Staff-level project analysis, auditing, and high-fidelity report generation.
---

# SOP: Exhaustive Technical Project Analysis

This workflow outlines the rigorous process for audit-level project analysis. Focus on the "Why" and the "Friction Points," not just the "What."

## Phase 1: Environmental & Dependency Awareness
1.  **Dependency Inventory**: 
    - Check for hidden integrations (Redis, email providers, cloud storage).
    - Analyze version constraints (e.g., Bcrypt 4.0 fixes, Pydantic V2 migrations) to identify technical debt.
2.  **Config Safety**:
    - Trace how secrets are loaded (`BaseSettings` or raw `os.getenv`).
    - Identify production-only guards (e.g., system crashes if default keys are used in prod).

## Phase 2: Deep Data Flow & State Machine Mapping
1.  **State Transitions**:
    - List every possible status of a core entity (e.g., `CandidateStatus: Pending -> Applied -> Reviewed -> ...`).
    - Verify which action triggers the transition (User action vs. AI background logic).
2.  **Session Lifecycle**:
    - Map Token issuance -> Storage (HttpOnly Cookies vs LocalStorage) -> Refresh loop -> Logout.
    - **MFA Check**: Locate the specific verification endpoint and how it blocks subsequent session actions.

## Phase 3: AI Persistence & Determinism Audit
1.  **Statefulness**: 
    - Is AI stateless per-call or does it utilize "Chat History" or "Context Windows" from the DB?
2.  **Resilience**:
    - Check for **Circuit Breakers** (failures, cooldowns, half-open states).
    - Analyze **Retries** (Exponential backoff vs simple loop).
3.  **Sanitization**: 
    - Verify input cleaning before LLM submission (defense against prompt injection).

## Phase 4: Performance & Concurrency Profiling
1.  **Blocking Paths**: Locate AI calls on the critical HTTP thread.
2.  **Async Readiness**: Check if Background Workers (Celery/RQ) are actually wired into the API or if the logic is isolated in unused service classes.
3.  **Database Concurrency**: Check for row-locking (`select for update`) in high-concurrency state transitions.

## Phase 5: Security & Threat Modeling
1.  **Role Leaks**: Verify if a standard user can call endpoints intended for admins by exploiting missing role-checks in decorators.
2.  **PII Handling**: Identify plain-text storage of sensitive data (Full names, emails, resumes).
3.  **API Abuse**: Verify rate-limiting implementation (Global vs Endpoint-specific).

## Phase 6: Synthesis & Architectural Evaluation
1.  **Architectural Pattern**: Classify as Monolith, Modular Monolith, or Microservices.
2.  **Production Rating**: Provide a percentage-based score across:
    - **Architecture Maturity**
    - **Scalability Readiness**
    - **Security/Reliability**
3.  **Roadmap Generation**: Prioritize P0 (Bugs/Security) -> P1 (Performance) -> P2 (Feature/Scale).
