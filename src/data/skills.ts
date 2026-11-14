// Skills organised by category. Used by the résumé, the About page and the kitchen.
// Every ingredient in a kitchen recipe (src/game/content.ts) must appear here.
export const SKILLS: Record<string, string[]> = {
  Backend: ['Java', 'Spring Boot', 'Node.js', 'JUnit', 'Hibernate', 'Liquibase', 'Microservices', 'Testcontainers', 'ArchUnit'],
  Frontend: ['React', 'TypeScript', 'GWT', 'Tailwind CSS', 'Astro', 'Fluent UI'],
  Databases: ['PostgreSQL', 'Elastic Search', 'Firestore', 'MSSQL', 'Oracle', 'SQLite'],
  'Version Control': ['Git', 'Github'],
  AI: ['Amazon Bedrock', 'Spring AI', 'Github Copilot CLI', 'Claude code', 'Langgraph4j', 'RAG', 'MCP', 'Docling', 'LLM Evaluation'],
  'Cloud & DevOps': ['AWS', 'Docker', 'Kubernetes', 'Helm', 'ZooKeeper', 'PowerShell', 'Prometheus'],
};
