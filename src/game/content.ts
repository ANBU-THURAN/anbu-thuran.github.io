// Everything the building "knows" about Anbu. Facts here are taken from the
// content collections and the About page. Keep them in sync when those change.

export interface PostInfo {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  readingTime: string;
}

export interface ExperienceInfo {
  slug: string;
  role: string;
  company: string;
  start: string;
  end?: string;
  current: boolean;
  skills: string[];
}

export interface ProjectInfo {
  slug: string;
  title: string;
  description: string;
  technologies: string[];
  github?: string;
  demo?: string;
}

export interface PortfolioData {
  posts: PostInfo[];
  experiences: ExperienceInfo[];
  projects: ProjectInfo[];
  skills: Record<string, string[]>;
}

export const PERSON = {
  name: 'Anbu Thuran',
  title: 'Software Engineer II',
  company: 'SAG ARIS GmbH',
  email: 'tanbumails@gmail.com',
  github: 'https://github.com/ANBU-THURAN',
  githubUser: 'ANBU-THURAN',
  linkedin: 'https://www.linkedin.com/in/anbu-thuran/',
  leetcode: 'https://leetcode.com/u/tanbumails/',
  medium: 'https://medium.com/@techtopics',
  summary:
    'Software Engineer II building backend and AI systems for enterprise software: Java and Spring Boot services, AI features on Claude and AWS Bedrock, RAG and agentic workflows in production, and the tooling that helps teams ship safely with AI coding agents.',
};

/* ------------------------------------------------------------------ */
/* Floors                                                              */
/* ------------------------------------------------------------------ */

export type RoomId =
  | 'lobby'
  | 'server'
  | 'kitchen'
  | 'lab'
  | 'archive'
  | 'boiler'
  | 'apartment'
  | 'roof'
  | 'finale';

export type StampId = 'server' | 'kitchen' | 'lab' | 'archive' | 'boiler' | 'apartment';

export const STAMP_ORDER: StampId[] = ['server', 'kitchen', 'lab', 'archive', 'boiler', 'apartment'];

export const FLOORS: { id: RoomId; name: string; tagline: string; stamp?: StampId }[] = [
  { id: 'roof', name: 'The Roof', tagline: 'Build the transmitter' },
  { id: 'apartment', name: 'Unit 024', tagline: 'The room that is actually me', stamp: 'apartment' },
  { id: 'lab', name: 'Rooftop Lab', tagline: 'Robots that talk back', stamp: 'lab' },
  { id: 'kitchen', name: 'The Kitchen', tagline: 'Cook a project from skills', stamp: 'kitchen' },
  { id: 'server', name: 'Server Room', tagline: 'A live production incident', stamp: 'server' },
  { id: 'lobby', name: 'Lobby', tagline: 'Where you woke up' },
  { id: 'archive', name: 'The Archive', tagline: 'Travel down through the years', stamp: 'archive' },
  { id: 'boiler', name: 'Boiler Room', tagline: 'Something enormous lives here', stamp: 'boiler' },
];

/** Which floor each stamp unlocks. */
export const UNLOCKS: Record<StampId, RoomId> = {
  server: 'kitchen',
  kitchen: 'lab',
  lab: 'archive',
  archive: 'boiler',
  boiler: 'apartment',
  apartment: 'roof',
};

/* ------------------------------------------------------------------ */
/* Server room: systems as pipe segments                               */
/* ------------------------------------------------------------------ */

export interface SystemInfo {
  id: string;
  name: string;
  short: string;
  lines: string[];
  link: string;
}

export const SYSTEMS: SystemInfo[] = [
  {
    id: 'idp',
    name: 'Identity & Security',
    short: 'SAML · SCIM · OAuth · JWT',
    lines: [
      '> whoami --across-providers',
      'Enabled accurate identification of user origins across multiple identity providers: SAML, SCIM, LDAP and OAuth, and resolved complex SCIM, OAuth and SAML integration issues in enterprise environments.',
      'Strengthened JWT generation and validation and the secret keys behind it.',
      'Resolved external penetration-test findings: token handling, session management, account enumeration and cookie security, plus code-scanning findings and vulnerable-dependency upgrades.',
    ],
    link: '/experience/software-engineer-i',
  },
  {
    id: 'lens',
    name: 'Process Lens',
    short: 'LLM scoring',
    lines: [
      '> lens assess --profile=compliance',
      'One of the main engineers on Process Lens, an AI product in ARIS that evaluates business processes against configurable quality and compliance criteria using large language models. I take care of its backend and its logic as a whole.',
      'Designed the scoring approach and the configurable assessment profiles, including customer-defined criteria and results in several languages.',
      'Owned production reliability for the AI features and cut per-call AI cost substantially.',
    ],
    link: '/experience/software-engineer-ii',
  },
  {
    id: 'docs',
    name: 'Document Pipeline',
    short: 'OCR · Vision · RAG',
    lines: [
      '> docs understand --unchanged=skip',
      'Built a document-understanding pipeline that combines OCR with vision models, so the AI can use attached documents as evidence. It runs efficiently at scale and skips documents that have not changed.',
      'Earlier: RAG for Document Storage across thousands of enterprise documents. Built the ingestion pipeline (parsing, chunking, embedding storage) and an LLM-as-judge evaluation framework whose results chose the production configuration.',
    ],
    link: '/experience/software-engineer-ii',
  },
  {
    id: 'search',
    name: 'Search',
    short: 'Elasticsearch',
    lines: [
      '> GET /documents/_search',
      'Enhanced document search, including full-text and presentation content search: better relevance, better performance, better overall user experience.',
    ],
    link: '/experience/software-engineer-i',
  },
  {
    id: 'data',
    name: 'Tenant Data',
    short: 'Postgres · MSSQL · Oracle',
    lines: [
      '> migrate --tenants=all --resume',
      'Built multi-tenant data foundations across PostgreSQL, MSSQL and Oracle: versioned data migrations with crash recovery, plus backup and restore.',
      'User management: environment-level limits for users and documents, audit events for SCIM bearer tokens, licensing APIs, tenant coordination and enterprise escalations.',
    ],
    link: '/experience/software-engineer-ii',
  },
  {
    id: 'deploy',
    name: 'Deploy & Config',
    short: 'K8s · Helm · ZooKeeper',
    lines: [
      '> helm upgrade --install',
      'Took the document-understanding service to production on Kubernetes (Helm) and to on-premises installations (Docker).',
      'Earlier: contributed to a core ZooKeeper-backed configuration mechanism that automatically updates production environments.',
    ],
    link: '/experience/software-engineer-ii',
  },
];

/* ------------------------------------------------------------------ */
/* Kitchen: skills are ingredients, projects are dishes                */
/* ------------------------------------------------------------------ */

export interface Recipe {
  id: string;
  dish: string;
  emoji: string;
  hint: string;
  ingredients: string[];
  blurb: string;
  link: string;
  linkLabel: string;
  secret?: boolean;
  /** Signature dishes are the kitchen puzzle; cooking all of them completes the level. */
  signature?: boolean;
}

export const RECIPES: Recipe[] = [
  {
    signature: true,
    id: 'lens',
    dish: 'AI Process Analysis',
    emoji: '🔍',
    hint: 'The enterprise language, its AI framework, and a cloud full of foundation models.',
    ingredients: ['Java', 'Spring AI', 'Amazon Bedrock'],
    blurb:
      'Process Lens: I am one of its main engineers, owning the backend and its logic. An AI product in ARIS that scores business processes against configurable quality and compliance criteria with large language models, in several languages. Per-call AI cost cut substantially along the way.',
    link: '/experience/software-engineer-ii',
    linkLabel: 'Read the case',
  },
  {
    signature: true,
    id: 'factory',
    dish: 'Dark Software Factory',
    emoji: '🏭',
    hint: 'An AI that writes code, a Windows shell to keep it running, and the place where pull requests live.',
    ingredients: ['Claude code', 'PowerShell', 'Github'],
    blurb:
      'A Claude Code plugin that runs a team of autonomous agents in the background: they fix assigned tickets test-first, open pull requests, answer review comments and report what each fix cost. A human always merges. Born at Innovation Week, now in use by my team.',
    link: '/experience/software-engineer-ii',
    linkLabel: 'Read the case',
  },
  {
    id: 'docs',
    dish: 'Document Understanding',
    emoji: '📄',
    hint: 'A converter that reads any document, a container to ship it in, and a chart to steer it onto Kubernetes.',
    ingredients: ['Docling', 'Docker', 'Helm'],
    blurb:
      'OCR plus vision models, so the AI can use attached documents as evidence. It skips documents that have not changed, and runs on Kubernetes and on-premises.',
    link: '/experience/software-engineer-ii',
    linkLabel: 'Read the case',
  },
  {
    id: 'tenants',
    dish: 'Multi-tenant Persistence',
    emoji: '🗄️',
    hint: 'The elephant database, a changelog for its schema, and an ORM to talk to it.',
    ingredients: ['PostgreSQL', 'Liquibase', 'Hibernate'],
    blurb:
      'Data foundations across PostgreSQL, MSSQL and Oracle: versioned migrations with crash recovery, plus backup and restore, for every tenant.',
    link: '/experience/software-engineer-ii',
    linkLabel: 'Read the case',
  },
  {
    signature: true,
    id: 'rag',
    dish: 'Enterprise RAG Stew',
    emoji: '🍲',
    hint: 'A sturdy backend base, its favourite framework, and something that finds things fast.',
    ingredients: ['Java', 'Spring Boot', 'Elastic Search'],
    blurb:
      'Retrieval-Augmented Generation for the ARIS Document Storage service: an ingestion pipeline and an LLM-as-judge evaluation that picked the production chunking and embedding setup.',
    link: '/experience/software-engineer-i',
    linkLabel: 'Read the case',
  },
  {
    id: 'agentic',
    dish: 'Agentic Java Curry',
    emoji: '🍛',
    hint: 'The old enterprise language, a spring of intelligence, and a graph that remembers state.',
    ingredients: ['Java', 'Spring AI', 'Langgraph4j'],
    blurb: 'An agentic workflow in Java with Spring AI, LangGraph4j and MCP tools, with a human kept in the loop.',
    link: '/blog/agentic-ai-in-java',
    linkLabel: 'Read the article',
  },
  {
    id: 'mcp',
    dish: 'MCP Resource Soup',
    emoji: '🥣',
    hint: 'Just two things. The language and the AI framework. Simmer until the docs appear.',
    ingredients: ['Java', 'Spring AI'],
    blurb: 'An MCP server that exposes text and binary files as resources over SSE, written because nobody else had.',
    link: '/blog/resources-mcp-server',
    linkLabel: 'Read the guide',
  },
  {
    id: 'skills',
    dish: 'Agent Skill Bento',
    emoji: '🍱',
    hint: 'An AI that writes code, plus the typed language the MCP servers are written in.',
    ingredients: ['Claude code', 'TypeScript'],
    blurb:
      'AI agents, reusable skills and MCP servers that speed up internal feature development, within enterprise process, test coverage and quality bars.',
    link: '/experience/software-engineer-i',
    linkLabel: 'See where',
  },
  {
    id: 'ui',
    dish: 'Enterprise UI Gratin',
    emoji: '🥘',
    hint: "Today's UI library, a typed language, and a vintage Java-to-JS toolkit.",
    ingredients: ['React', 'TypeScript', 'GWT'],
    blurb: 'Frontend work on ARIS across React and GWT, when backend work allows.',
    link: '/experience/software-engineer-ii',
    linkLabel: 'See where',
  },
  {
    id: 'building',
    dish: 'The Grand Tour',
    emoji: '🏢',
    hint: 'Secret recipe',
    ingredients: ['Astro', 'React', 'TypeScript'],
    blurb: 'You are standing inside it. Astro, React, TypeScript and a slightly unreasonable amount of three.js.',
    link: '/about',
    linkLabel: 'Meet the builder',
    secret: true,
  },
  {
    id: 'force',
    dish: 'git push --force',
    emoji: '🔥',
    hint: 'Secret recipe',
    ingredients: ['Git', 'Github'],
    blurb: 'Not a project. A lifestyle. Please never serve this to production.',
    link: 'https://github.com/ANBU-THURAN',
    linkLabel: 'Visit GitHub',
    secret: true,
  },
];

export const KITCHEN_FAILS = [
  'The pot belches smoke. Something in there does not compile.',
  'A small grease fire. The smoke detector files a ticket.',
  'It smells like a merge conflict.',
  'The pot returns 500 Internal Stew Error.',
  'Edible, technically. Shippable, no.',
];

/* ------------------------------------------------------------------ */
/* Rooftop lab: the offline concierge brain                            */
/* ------------------------------------------------------------------ */

export interface KbEntry {
  keys: string[];
  answer: string;
  proof?: { label: string; href: string };
}

export const KB: KbEntry[] = [
  {
    keys: ['hardest', 'bug', 'debug', 'nasty', 'incident', 'production'],
    answer:
      'They live between systems, not inside them. First it was between identity providers: SCIM, OAuth and SAML, where one user can come from four places. Now it is in AI pipelines, where one small failure in the bookkeeping around an LLM call can sink an otherwise successful run. Beat the giant bug in the Boiler Room and it drops the full write-up.',
    proof: { label: 'Experience: SE II', href: '/experience/software-engineer-ii' },
  },
  {
    keys: ['lens', 'process', 'bpm', 'scoring', 'compliance', 'current', 'now', 'working'],
    answer:
      "Right now I'm one of the main engineers on Process Lens, an AI product in ARIS that scores business processes against configurable quality and compliance criteria with LLMs. I take care of its backend and its logic as a whole: I designed the scoring and assessment profiles, built the document-understanding pipeline with OCR and vision models, built its multi-tenant data foundations, and own its production reliability. I also cut its per-call AI cost substantially.",
    proof: { label: 'Experience: SE II', href: '/experience/software-engineer-ii' },
  },
  {
    keys: ['agentic', 'transformation', 'automation', 'redesign', 'p2a', 'impact'],
    answer:
      'Process-to-Agentic Automation, from Innovation Week 2026. I was on the team behind the idea and built its backend. Organisations already have their processes modelled in ARIS, so an AI agent analyses an existing process, redesigns it so AI agents handle the suitable steps, estimates the business impact, and writes the new process back into ARIS. It turns the process models people already have into a concrete plan for agentic transformation, and it now continues as product work.',
    proof: { label: 'Experience: SE II', href: '/experience/software-engineer-ii' },
  },
  {
    keys: ['factory', 'dark', 'autonomous', 'hackathon', 'plugin', 'unattended'],
    answer:
      'The Dark Software Factory started as my Innovation Week 2026 idea: I led the team and presented it live to company leadership. It is a Claude Code plugin that runs a team of agents in the background. They fix tickets test-first, open pull requests, answer review comments and report what each fix cost, and a human always merges. It is not just a demo any more: my team uses it now, and it has been working well.',
    proof: { label: 'Experience: SE II', href: '/experience/software-engineer-ii' },
  },
  {
    keys: ['kubernetes', 'k8s', 'helm', 'docker', 'devops', 'deploy', 'cloud', 'aws', 'database', 'sql', 'postgres', 'oracle'],
    answer:
      'I took an AI service to production on Kubernetes with Helm and to on-premises installations with Docker. I also built multi-tenant data foundations across PostgreSQL, MSSQL and Oracle, with versioned migrations, crash recovery, and backup and restore.',
    proof: { label: 'Experience: SE II', href: '/experience/software-engineer-ii' },
  },
  {
    keys: ['pr', 'prs', 'pull', 'review', 'reviews', 'merged', 'numbers'],
    answer: "300+ merged pull requests, and I'm a regular reviewer of my teammates' code.",
  },
  {
    keys: ['go', 'golang', 'rust', 'python', 'kotlin', 'c#', 'php', 'ruby'],
    answer:
      "That's not on my list yet. My primary stack is Java and Spring Boot, plus TypeScript, React and Node.js. Java to TypeScript was a short hop, so another language would be too.",
  },
  {
    keys: ['java', 'spring', 'boot', 'backend', 'microservice'],
    answer:
      'Yes, Java and Spring Boot are home, with Spring AI, Hibernate, Liquibase, Testcontainers and ArchUnit around them. I build backend microservices behind ARIS, from user and tenant management to AI-powered process analysis.',
    proof: { label: 'Experience', href: '/experience' },
  },
  {
    keys: ['team', 'hire', 'good', 'why', 'should', 'recruit', 'fit'],
    answer:
      'I was promoted to Software Engineer II in December 2025 for consistent, impactful contributions since joining. I have 300+ merged pull requests, I review my teammates’ code, I own production reliability for AI features, and I led the effort to make our codebase ready for AI coding agents. You can judge the rest after the boss fight.',
    proof: { label: 'One-page résumé', href: '/resume' },
  },
  {
    keys: ['ai', 'agent', 'agents', 'mcp', 'rag', 'llm', 'claude', 'agentic'],
    answer:
      "I build AI features on Claude and AWS Bedrock that run in production: LLM-based process scoring, document understanding, RAG (with an LLM-as-judge evaluation that picked the production setup), and an agent that redesigns business processes for agentic automation. I also build the harness around coding agents: instructions, architecture rules and guardrails, so their code meets enterprise standards.",
    proof: { label: 'Agentic AI in Java', href: '/blog/agentic-ai-in-java' },
  },
  {
    keys: ['react', 'frontend', 'typescript', 'ui', 'gwt', 'css'],
    answer:
      'I do frontend work on ARIS with React and GWT when needed. I am expanding further into TypeScript and Next.js, and this whole building runs on Astro, React and three.js.',
  },
  {
    keys: ['work', 'company', 'job', 'experience', 'aris', 'software ag', 'sag', 'role'],
    answer:
      'SAG ARIS GmbH, on ARIS, an enterprise business process management suite. I started as an intern in July 2023, became Software Engineer I in June 2024 and Software Engineer II in December 2025.',
    proof: { label: 'Take the Archive lift', href: '/experience' },
  },
  {
    keys: ['education', 'college', 'degree', 'university', 'cgpa', 'study'],
    answer: 'B.E. in Computer Science at Bannari Amman Institute of Technology, 2020 to 2024, with a CGPA of 8.9 / 10.',
    proof: { label: 'About', href: '/about' },
  },
  {
    keys: ['leetcode', 'dsa', 'algorithm', 'problem', 'competitive'],
    answer: 'I have solved 500+ problems on LeetCode. I love data structures and algorithms, and I competed all through college.',
    proof: { label: 'LeetCode', href: 'https://leetcode.com/u/tanbumails/' },
  },
  {
    keys: ['hobby', 'hobbies', 'football', 'chess', 'fun', 'free time', 'sport'],
    answer: 'I have played football regularly for over 10 years and follow the leagues. In chess my rapid rating peaked at 1924 on chess.com, the top 0.1% of players there.',
  },
  {
    keys: ['write', 'blog', 'medium', 'article', 'writing'],
    answer:
      'I write when something is worth sharing, usually when the docs were missing and I had to figure it out myself. The lobby mailboxes hold my articles.',
    proof: { label: 'Blog', href: '/blog' },
  },
  {
    keys: ['germany', 'travel', 'trip', 'onsite'],
    answer:
      'I went on a one-week on-site business trip to Germany, working closely with cross-functional stakeholders.',
  },
  {
    keys: ['contact', 'email', 'reach', 'linkedin', 'talk', 'mail'],
    answer:
      'Fix the satellite dish on the roof and you can transmit straight to my inbox. Or, the boring way: tanbumails@gmail.com.',
    proof: { label: 'Email', href: 'mailto:tanbumails@gmail.com' },
  },
  {
    keys: ['who', 'about', 'yourself', 'introduce', 'hello', 'hi', 'hey'],
    answer:
      "Hi, I'm a pocket-sized Anbu. Software Engineer II at SAG ARIS GmbH, building backend and AI systems. Ask me what I'm working on now, about the Dark Software Factory, the hardest bug, or whether I'd fit your team.",
  },
];

export const KB_FALLBACK =
  "I run offline inside your browser, so I only know what is in this building. Try asking about Java, AI agents, the hardest bug, education, hobbies, or how to get in touch.";

export const KB_SUGGESTIONS = [
  'What are you working on now?',
  "What's the hardest bug you've fixed?",
  'What is the Dark Software Factory?',
  'What is process-to-agentic transformation?',
  'Would you be good on my team?',
  'Do you know Go?',
];

/* ------------------------------------------------------------------ */
/* Archive: the years                                                  */
/* ------------------------------------------------------------------ */

export interface YearRoom {
  year: string;
  title: string;
  light: number; // 0..1 how bright the room is
  palette: { floor: string; wall: string; accent: string };
  memories: string[];
  lesson: string;
  props: ('badge' | 'laptop' | 'flag' | 'cap' | 'books' | 'trophy' | 'chess' | 'crt' | 'plant' | 'boxes')[];
  link?: { label: string; href: string };
}

export const YEARS: YearRoom[] = [
  {
    year: '2026',
    title: 'Software Engineer II · SAG ARIS GmbH',
    light: 1,
    palette: { floor: '#e9ede8', wall: '#fcfcf9', accent: '#dd784b' },
    memories: [
      'One of the main engineers on Process Lens, owning its backend and logic: LLM-based scoring of business processes against quality and compliance criteria.',
      'Built a document-understanding pipeline (OCR + vision models) and took it to Kubernetes and on-premises.',
      'Multi-tenant data foundations across PostgreSQL, MSSQL and Oracle, with crash-safe migrations and backup and restore.',
      'Dark Software Factory: proposed at Innovation Week, presented to company leadership, and now used by my team.',
      'Innovation Week: built the backend for Process-to-Agentic Automation, an agent that redesigns business processes for AI agents and writes them back into ARIS. It now continues as product work.',
      'Led the effort to make the codebase ready for AI coding agents.',
      '300+ merged pull requests.',
    ],
    lesson: 'Structured agents beat clever prompts. A good harness beats both.',
    props: ['badge', 'laptop', 'plant'],
    link: { label: 'Open the SE II file', href: '/experience/software-engineer-ii' },
  },
  {
    year: '2025',
    title: 'Software Engineer I · SAG ARIS GmbH',
    light: 0.85,
    palette: { floor: '#e3e5dc', wall: '#f2f0e6', accent: '#dd784b' },
    memories: [
      'Designed and implemented RAG for the Document Storage service, with an LLM-as-judge evaluation that chose the production setup.',
      'Core member of one of the early Agentic AI teams. Led an AI innovation award entry on spec-driven agents, from idea to pull request.',
      'Resolved external penetration-test findings across tokens, sessions and cookies.',
      'One-week on-site business trip to Germany.',
      'Published three articles on agents and MCP between July and September.',
      'Promoted to Software Engineer II at the end of the year.',
    ],
    lesson: 'If the docs are missing, write them.',
    props: ['badge', 'laptop', 'flag', 'books'],
    link: { label: 'Open the SE I file', href: '/experience/software-engineer-i' },
  },
  {
    year: '2024',
    title: 'Graduated · Joined full-time',
    light: 0.7,
    palette: { floor: '#d9d8cc', wall: '#e6e2d3', accent: '#c9a227' },
    memories: [
      'Graduated: B.E. Computer Science, Bannari Amman Institute of Technology, CGPA 8.9 / 10.',
      'Joined SAG ARIS GmbH as Software Engineer I in June.',
    ],
    lesson: 'Write clean, maintainable code.',
    props: ['cap', 'badge', 'boxes'],
    link: { label: 'About me', href: '/about' },
  },
  {
    year: '2023',
    title: 'SWE Intern · SAG ARIS GmbH',
    light: 0.52,
    palette: { floor: '#c9c5b5', wall: '#d6d0bc', accent: '#b9773f' },
    memories: [
      'Started the Software Engineer internship in July.',
      'Environment-level limits for users and documents.',
      'Audit events for SCIM bearer token generation and deletion.',
      'Fixed security vulnerabilities and upgraded dependencies.',
    ],
    lesson: 'Audit everything sensitive.',
    props: ['laptop', 'badge', 'books'],
    link: { label: 'Open the internship file', href: '/experience/swe-internship' },
  },
  {
    year: '2022',
    title: 'College · Competitions',
    light: 0.36,
    palette: { floor: '#aaa594', wall: '#bab39d', accent: '#9a6b3c' },
    memories: [
      'Coding competitions and hackathons.',
      'Data structures and algorithms, the habit that became 500+ LeetCode problems.',
    ],
    lesson: 'Fundamentals compound.',
    props: ['trophy', 'books', 'laptop'],
  },
  {
    year: '2021',
    title: 'College · Foundations',
    light: 0.24,
    palette: { floor: '#8e8a7b', wall: '#9d9784', accent: '#7c5a36' },
    memories: [
      'Algorithms, data structures, operating systems, software engineering.',
      'Chess on the side, the habit that became a 1924 rapid peak on chess.com (top 0.1%).',
    ],
    lesson: 'Understand how things work underneath.',
    props: ['chess', 'books'],
  },
  {
    year: '2020',
    title: 'Day one',
    light: 0.14,
    palette: { floor: '#6f6c60', wall: '#7c7869', accent: '#5f4a32' },
    memories: [
      'Started a B.E. in Computer Science at Bannari Amman Institute of Technology.',
      'A curiosity about how things work, which turned into a career.',
    ],
    lesson: 'Stay curious.',
    props: ['boxes', 'books'],
  },
  {
    year: '????',
    title: 'The very bottom',
    light: 0.02,
    palette: { floor: '#3a3a34', wall: '#45443c', accent: '#46ff9a' },
    memories: ['A single glowing CRT. Everyone starts somewhere.'],
    lesson: 'Missing semicolons are a rite of passage.',
    props: ['crt'],
  },
];

export const FIRST_PROGRAM = `#include <stdio.h>

int main() {
    printf("Hello, World!")
    return 0;
}

main.c:4:28: error: expected ';' before 'return'`;

/* ------------------------------------------------------------------ */
/* Boiler room: the scroll                                             */
/* ------------------------------------------------------------------ */

export const BUG_SCROLL = {
  title: 'They live between systems.',
  subtitle: 'Field notes on the bugs that hurt most',
  paragraphs: [
    'The hardest bugs never sit inside one service. They live between systems, in the seams nobody owns.',
    'First it was identity. Enterprise customers sign in through SAML, provision users through SCIM, sync them from LDAP and authenticate through OAuth, sometimes all at once. I made the platform know, accurately, where every user came from, fixed a long tail of SCIM, OAuth and SAML integration issues, tightened JWT handling, and closed penetration-test findings on tokens, sessions and cookies.',
    'Now it is AI pipelines. A model call can succeed, and the run can still fail because one small piece of bookkeeping around that call went wrong. Owning production reliability for AI features meant diagnosing real incidents in exactly those seams, and making every LLM call cheaper while I was in there.',
    'Lesson: read the seams first. Then build the harness so the next bug has nowhere to hide.',
  ],
  link: '/experience/software-engineer-ii',
};

export const RESTART_MOCKS = [
  'Restarting server… it did not help.',
  'Have you tried turning it off and on again? You have. Twice.',
  'The bug survived the restart. It always does.',
  'Uptime reset to 0s. Bug uptime: unchanged.',
  'Restart #4. The bug is starting to feel sorry for you.',
];

/* ------------------------------------------------------------------ */
/* Apartment                                                           */
/* ------------------------------------------------------------------ */

/** The record crate next to the turntable in Unit 024: songs on repeat. */
export const RECORDS: { title: string; artist: string; color: string }[] = [
  { title: 'Perfect', artist: 'Ed Sheeran', color: '#c9a227' },
  { title: "Fallin' All In You", artist: 'Shawn Mendes', color: '#3f6f6a' },
  { title: 'Ordinary', artist: 'Alex Warren', color: '#dd784b' },
  { title: 'Another Love', artist: 'Tom Odell', color: '#5b6f8f' },
  { title: 'Imagination', artist: 'Shawn Mendes', color: '#8f3f4f' },
];

export const BOOKS = [
  {
    id: 'problem',
    spine: 'Problem Solving',
    color: '#dd784b',
    text: 'I love solving problems, data structures and algorithms. 500+ problems on LeetCode, and coding competitions all through college.',
  },
  {
    id: 'ai',
    spine: 'AI, Hands-On',
    color: '#3f6f6a',
    text: "I keep up with emerging technology by building with it: Claude Code, AI agents, skills and structured workflows rather than simple prompt-based systems, and MCP servers in TypeScript and Spring AI. These days that includes the harness around coding agents (agent instructions, architecture decision records, automated architecture rules and test-quality guardrails), plus the shared skills, plugins and guides that help colleagues adopt AI-assisted development.",
  },
  {
    id: 'writing',
    spine: 'Writing',
    color: '#c9a227',
    text: 'I write technical articles when I find something worth sharing that could help others. Find them on Medium under techtopics.',
  },
  {
    id: 'fundamentals',
    spine: 'Clean Code',
    color: '#5b6f8f',
    text: 'Reliable backend systems and thoughtful solutions. I believe in writing clean, maintainable code and in projects that prioritise fundamentals.',
  },
  {
    id: 'secret',
    spine: 'Football & Chess',
    color: '#8f3f4f',
    text: '',
  },
];

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export const ACHIEVEMENTS: Record<string, { title: string; desc: string }> = {
  spawned: { title: 'Spawned', desc: 'Woke up in the lobby.' },
  plant: { title: 'Green Thumb', desc: 'Watered the plant until it broke the ceiling.' },
  mail: { title: 'Postman', desc: 'Read every mailbox.' },
  guestbook: { title: 'Was Here', desc: 'Signed the guestbook.' },
  incident: { title: 'On-Call Hero', desc: 'Resolved the production incident.' },
  fastfix: { title: 'Better Than Most', desc: 'Fixed production in under 90 seconds.' },
  chef: { title: 'Line Cook', desc: 'Cooked your first signature dish.' },
  masterchef: { title: 'Head Chef', desc: 'Cooked all three signature dishes.' },
  secret: { title: 'Secret Recipe', desc: 'Discovered an unlisted dish.' },
  smoke: { title: 'Smoke Detector', desc: 'Burned three dishes.' },
  chat: { title: 'Small Talk', desc: 'Asked the robot a question.' },
  mechanic: { title: 'Mechanic', desc: 'Fixed the broken robot.' },
  timetravel: { title: 'Time Traveller', desc: 'Visited every year in the archive.' },
  helloworld: { title: 'Hello, World', desc: 'Found the very first program.' },
  boss: { title: 'Exterminator', desc: 'Defeated the giant bug.' },
  noduck: { title: 'No Duck Needed', desc: 'Beat the bug without the rubber duck.' },
  restart: { title: 'Insanity', desc: 'Restarted the server 5 times.' },
  coffee: { title: 'Jittery', desc: 'Drank too much coffee.' },
  bookworm: { title: 'Wrong Book', desc: 'Found the hidden room behind the shelf.' },
  vinyl: { title: 'Crate Digger', desc: 'Flipped through the record collection.' },
  transmit: { title: 'Signal Sent', desc: 'Fixed the dish and transmitted a message.' },
  express: { title: 'Busy Person', desc: 'Took the Recruiter Express.' },
  credits: { title: 'Thanks For Playing', desc: 'Watched the credits roll.' },
};
