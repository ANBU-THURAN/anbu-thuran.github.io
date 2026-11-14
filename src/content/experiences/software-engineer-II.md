---
title: "Software Engineer - II"
company: "SAG ARIS GmbH"
role: "Software Engineer - II"
startDate: 2025-12-20
current: true
description: "Backend and AI systems for ARIS: AI-powered process analysis in production, and the tooling that helps teams ship safely with AI coding agents."
skills: ["Java", "Spring", "Spring boot", "Spring AI", "Amazon Bedrock", "Claude Code", "PostgreSQL", "MSSQL", "Oracle", "Kubernetes", "Helm", "Docker", "ReactJS", "TypeScript", "Micro services"]
---

### ARIS

I work on ARIS, an enterprise business process management (BPM) suite. ARIS helps organisations define, analyse, simulate, optimise and control their processes across the entire process lifecycle.

I build backend and AI systems for enterprise software: Java and Spring Boot services, AI features on Claude and AWS Bedrock, RAG and agentic workflows in production, and the tooling that helps teams ship safely with AI coding agents. Promoted to **Software Engineer II** in December 2025 in recognition of consistent, impactful contributions since joining.

### AI-powered process analysis

I'm one of the main engineers on **Process Lens**, an AI product in ARIS that evaluates business processes against configurable quality and compliance criteria using large language models. I take care of its backend and its logic as a whole: how processes are assessed and scored, how documents become evidence, how data is stored per tenant, and how it all runs reliably in production.

- ***Scoring and assessment*** :
  - Designed the scoring approach and the configurable assessment profiles, including support for customer-defined criteria and results in several languages.
- ***Document understanding*** :
  - Built a document-understanding pipeline that combines OCR with vision models, so the AI can use attached documents as evidence.
  - It runs efficiently at scale and doesn't reprocess documents that haven't changed.
  - Took the service to production on Kubernetes (Helm) and to on-premises installations (Docker).
- ***Data foundations*** :
  - Built multi-tenant data foundations across PostgreSQL, MSSQL and Oracle: versioned data migrations with crash recovery, plus backup and restore.
- ***Reliability and cost*** :
  - Owned production reliability for the AI features: diagnosed and fixed real incidents, and made LLM usage cheaper, cutting per-call AI cost substantially.
  - Kept the platform current, including Java and Spring AI upgrades, and strengthened quality with integration tests and automated architecture rules.
- Some frontend work in React.

### Process-to-Agentic Automation

Every organisation using ARIS already has its processes modelled. The hard question is which of those steps AI agents should take over, and what that change is worth. Process-to-Agentic Automation answers it inside the tool where the processes already live.

- ***Innovation Week 2026*** : Part of the team behind the idea, and built its backend.
- An AI agent analyses an existing business process, redesigns it so AI agents handle suitable steps, estimates the business impact, and writes the new process back into ARIS.
- It turns an organisation's existing process models into a concrete, reviewable plan for agentic transformation, instead of a slide deck.
- The idea now continues as product work.

### Agentic AI and innovation

- ***Coding agents in the codebase*** : Led the effort to make our codebase ready for AI coding agents: clear agent instructions, architecture decision records, automated architecture rules and test-quality guardrails, so agents produce code that meets enterprise standards.
- ***Dark Software Factory*** : Proposed the idea at Innovation Week 2026, led the team, presented it live to company leadership, and took it from a demo to a tool my team now uses.
  - A Claude Code plugin that runs a team of autonomous agents in the background.
  - The agents pick up assigned tickets, fix them test-first, open pull requests, respond to review comments and report what each fix cost.
  - A human always approves and merges.
  - It delivered real fixes to the product during the demo, and it has kept delivering since: my team now works with it, and it has been working well.
- ***Team enablement*** : Built shared tools and guides that help colleagues adopt AI-assisted development, including reusable skills, plugins, review automation and setups for running agents unattended.

### In numbers

- 300+ merged pull requests, and a regular reviewer of teammates' code.

## Key Technologies Used

**Primary Stack**:
- Java, Spring Boot & Spring AI for backend services
- Claude and AWS Bedrock for AI features
- PostgreSQL, MSSQL & Oracle for data
- Kubernetes, Helm & Docker for deployment
- React for frontend work

**Development Tools**:
- IntelliJ IDEA, VS Code as IDE
- Git & GitHub for version control
- Claude Code & Github Copilot CLI
