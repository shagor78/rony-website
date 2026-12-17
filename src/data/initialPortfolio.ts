import type {
  BlogPostItem,
  EducationItem,
  ExperienceItem,
  ProfileData,
  ProjectItem,
  SkillItem,
  TaxonomyCategory,
} from '../types/portfolio.ts';

export const INITIAL_PROFILE: ProfileData = {
  id: 'main',
  fullName: 'MD. RONI',
  designation: 'Sales Representative (SR)',
  company: 'Bashundhara Khata Company',
  heroSummary:
    'Bridging frontline commercial execution at Bashundhara Khata Company with formal Computer Science & Engineering studies at Uttara University.',
  aboutBio:
    'I am MD. RONI, currently serving as a Sales Representative (SR) at Bashundhara Khata Company while pursuing a B.Sc. in Computer Science and Engineering at Uttara University. Having completed my Diploma in Engineering in Computer Technology at GOV Graphic Art Institute in 2024, I combine practical client communication, teamwork, and field reliability with hands-on IT support, office productivity tooling, WordPress, and web development.',
  location: 'Kamrangir Char, Dhaka, Bangladesh',
  publicEmail: 'ronitalukdar286@gmail.com',
  publicPhone: '01304139450',
  showPublicContact: true,
  avatarUrl: '/assets/aistudio/image_5293c367.png',
  githubUsername: '',
  linkedinUrl: '',
  facebookUrl: '',
  websiteUrl: '',
  typingRoles: [
    'Sales Representative',
    'Computer Science Student',
    'IT Enthusiast',
    'Aspiring Technology Professional',
  ],
  languages: ['Bangla', 'English'],
  strengths: [
    'Teamwork and collaboration',
    'Ability to work under pressure',
    'Positive attitude',
    'Strong interpersonal skills',
    'Communication skills',
    'Hardworking and dedicated',
  ],
};

export const INITIAL_EXPERIENCES: ExperienceItem[] = [
  {
    id: 'exp-bashundhara-sr',
    organization: 'Bashundhara Khata Company',
    designation: 'Sales Representative (SR)',
    location: 'Dhaka, Bangladesh',
    startDate: '',
    endDate: '',
    isCurrent: true,
    summary:
      'Representing Bashundhara Khata Company in field sales operations. Detailed employment dates, verified responsibilities, and achievements can be updated directly through the Admin Dashboard.',
    responsibilities: [
      'Editable placeholder: Add verified territory coverage and client account responsibilities via Admin Dashboard.',
      'Editable placeholder: Add verified order coordination, reporting, and customer follow-up duties via Admin Dashboard.',
    ],
    achievements: [
      'Editable placeholder: Add verified performance highlights or recognition once entered by the portfolio owner.',
    ],
    isEditablePlaceholder: true,
    sortOrder: 1,
    published: true,
  },
];

export const INITIAL_EDUCATION: EducationItem[] = [
  {
    id: 'edu-uttara-bsc',
    institution: 'Uttara University',
    degree: 'B.Sc. in Computer Science and Engineering',
    departmentOrGroup: 'Computer Science and Engineering',
    board: 'University Program',
    result: 'Ongoing',
    yearOrStatus: 'Ongoing',
    details:
      'Currently pursuing undergraduate engineering studies in Computer Science and Engineering while working in commercial sales.',
    sortOrder: 1,
    published: true,
  },
  {
    id: 'edu-diploma-2024',
    institution: 'GOV Graphic Art Institute',
    degree: 'Diploma in Engineering',
    departmentOrGroup: 'Computer Technology',
    board: 'Bangladesh Technical Education Board, Dhaka',
    result: '3.26 out of 4.00',
    yearOrStatus: '2024',
    details:
      'Completed four-year technical diploma in Computer Technology covering programming fundamentals, IT support, office systems, and web technologies.',
    sortOrder: 2,
    published: true,
  },
  {
    id: 'edu-ssc-2020',
    institution: 'Kathaltoli High School',
    degree: 'Secondary School Certificate (SSC)',
    departmentOrGroup: 'Vocational',
    board: 'Technical',
    result: '4.57 out of 5.00',
    yearOrStatus: '2020',
    details:
      'Completed Secondary School Certificate in the Vocational stream under the Technical Education Board.',
    sortOrder: 3,
    published: true,
  },
];

export const INITIAL_SKILL_CATEGORIES: TaxonomyCategory[] = [
  { id: 'scat-office', name: 'Office Applications', slug: 'office-applications', sortOrder: 1 },
  { id: 'scat-design', name: 'Design Tools', slug: 'design-tools', sortOrder: 2 },
  { id: 'scat-it', name: 'IT Support', slug: 'it-support', sortOrder: 3 },
  { id: 'scat-web', name: 'Web Development', slug: 'web-development', sortOrder: 4 },
  { id: 'scat-comm', name: 'Communication Skills', slug: 'communication-skills', sortOrder: 5 },
  { id: 'scat-strengths', name: 'Personal Strengths', slug: 'personal-strengths', sortOrder: 6 },
];

export const INITIAL_SKILLS: SkillItem[] = [
  { id: 'sk-word', name: 'Microsoft Word', categoryId: 'scat-office', categoryName: 'Office Applications', proficiency: 85, isEditableEstimate: true, isPublic: true, sortOrder: 1 },
  { id: 'sk-excel', name: 'Microsoft Excel', categoryId: 'scat-office', categoryName: 'Office Applications', proficiency: 80, isEditableEstimate: true, isPublic: true, sortOrder: 2 },
  { id: 'sk-ppt', name: 'Microsoft PowerPoint', categoryId: 'scat-office', categoryName: 'Office Applications', proficiency: 80, isEditableEstimate: true, isPublic: true, sortOrder: 3 },
  { id: 'sk-ps', name: 'Adobe Photoshop', categoryId: 'scat-design', categoryName: 'Design Tools', proficiency: 72, isEditableEstimate: true, isPublic: true, sortOrder: 4 },
  { id: 'sk-it-support', name: 'IT Support', categoryId: 'scat-it', categoryName: 'IT Support', proficiency: 80, isEditableEstimate: true, isPublic: true, sortOrder: 5 },
  { id: 'sk-browsing', name: 'Internet Browsing & Research', categoryId: 'scat-it', categoryName: 'IT Support', proficiency: 90, isEditableEstimate: true, isPublic: true, sortOrder: 6 },
  { id: 'sk-email', name: 'Email Communication', categoryId: 'scat-it', categoryName: 'IT Support', proficiency: 85, isEditableEstimate: true, isPublic: true, sortOrder: 7 },
  { id: 'sk-wp', name: 'WordPress', categoryId: 'scat-web', categoryName: 'Web Development', proficiency: 75, isEditableEstimate: true, isPublic: true, sortOrder: 8 },
  { id: 'sk-webdev', name: 'Web Design and Development', categoryId: 'scat-web', categoryName: 'Web Development', proficiency: 75, isEditableEstimate: true, isPublic: true, sortOrder: 9 },
  { id: 'sk-bangla', name: 'Bangla & English Communication', categoryId: 'scat-comm', categoryName: 'Communication Skills', proficiency: 88, isEditableEstimate: true, isPublic: true, sortOrder: 10 },
  { id: 'sk-interpersonal', name: 'Strong Interpersonal Skills', categoryId: 'scat-comm', categoryName: 'Communication Skills', proficiency: 86, isEditableEstimate: true, isPublic: true, sortOrder: 11 },
  { id: 'sk-teamwork', name: 'Teamwork and Collaboration', categoryId: 'scat-strengths', categoryName: 'Personal Strengths', proficiency: 90, isEditableEstimate: true, isPublic: true, sortOrder: 12 },
  { id: 'sk-pressure', name: 'Ability to Work Under Pressure', categoryId: 'scat-strengths', categoryName: 'Personal Strengths', proficiency: 85, isEditableEstimate: true, isPublic: true, sortOrder: 13 },
  { id: 'sk-attitude', name: 'Positive Attitude & Dedication', categoryId: 'scat-strengths', categoryName: 'Personal Strengths', proficiency: 90, isEditableEstimate: true, isPublic: true, sortOrder: 14 },
];

export const INITIAL_PROJECT_CATEGORIES: TaxonomyCategory[] = [
  { id: 'pcat-web', name: 'Web Development', slug: 'web-development', sortOrder: 1 },
  { id: 'pcat-ops', name: 'Business & Sales Tools', slug: 'business-sales-tools', sortOrder: 2 },
  { id: 'pcat-cms', name: 'WordPress & CMS', slug: 'wordpress-cms', sortOrder: 3 },
];

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-demo-sales-log',
    title: 'Field Sales & Order Logbook (Editable Demo)',
    slug: 'field-sales-order-logbook-demo',
    summary:
      'Sample editable demonstration project illustrating how retail order tracking and Excel export workflows can support stationery distribution.',
    description:
      'This entry is clearly marked as editable demo content for the portfolio template. It demonstrates a responsive web dashboard concept designed for organizing daily retail store visits, recording SKU order quantities, and exporting structured spreadsheets compatible with Microsoft Excel. Replace or update this project anytime from the Admin Dashboard once real repositories and live deployments are ready.',
    categoryId: 'pcat-ops',
    categoryName: 'Business & Sales Tools',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Excel CSV'],
    thumbnailUrl: '/src/assets/images/project_sales_portal_1797496522810.jpg',
    githubUrl: '',
    demoUrl: '',
    isDemoContent: true,
    published: true,
    viewCount: 0,
    sortOrder: 1,
  },
  {
    id: 'proj-demo-portfolio-cms',
    title: 'Personal Portfolio & Editorial CMS (Editable Demo)',
    slug: 'personal-portfolio-editorial-cms-demo',
    summary:
      'Sample editable demonstration project showcasing a responsive full-stack portfolio architecture with Markdown blogging and role-protected admin management.',
    description:
      'This entry is clearly marked as editable demo content. It highlights the architecture of an academic Computer Science & Engineering portfolio featuring database-driven sections, CV PDF generation, Markdown technical writing with syntax highlighting, and an administrative management console. Edit or unpublish this sample card directly in /admin.',
    categoryId: 'pcat-web',
    categoryName: 'Web Development',
    technologies: ['TypeScript', 'React', 'Node.js', 'SQLite / PostgreSQL'],
    thumbnailUrl: '/src/assets/images/project_web_platform_1797496523910.jpg',
    githubUrl: '',
    demoUrl: '',
    isDemoContent: true,
    published: true,
    viewCount: 0,
    sortOrder: 2,
  },
];

export const INITIAL_BLOG_CATEGORIES: TaxonomyCategory[] = [
  { id: 'bcat-cse', name: 'Computer Science', slug: 'computer-science', sortOrder: 1 },
  { id: 'bcat-ops', name: 'Sales & Productivity', slug: 'sales-productivity', sortOrder: 2 },
  { id: 'bcat-web', name: 'Web Development', slug: 'web-development', sortOrder: 3 },
];

export const INITIAL_BLOG_TAGS = [
  { id: 'btag-excel', name: 'Excel', slug: 'excel', sortOrder: 1 },
  { id: 'btag-typescript', name: 'TypeScript', slug: 'typescript', sortOrder: 2 },
  { id: 'btag-web', name: 'Web Design', slug: 'web-design', sortOrder: 3 },
  { id: 'btag-workflow', name: 'Productivity', slug: 'productivity', sortOrder: 4 },
];

export const INITIAL_BLOG_POSTS: BlogPostItem[] = [
  {
    id: 'post-cse-clean-validation',
    title: 'Writing Defensive Form Validation in TypeScript Web Applications',
    slug: 'defensive-form-validation-typescript',
    excerpt:
      'Practical patterns for validating user inputs consistently across React interfaces and backend persistence layers.',
    contentMarkdown: `## Why Input Validation Matters

Whether building an academic Computer Science project or a business contact portal, treating every incoming field as untrusted keeps applications reliable and predictable.

### Shared Validation Rules

By keeping validation functions in a pure TypeScript module, both the browser UI and server endpoints enforce identical boundaries:

\`\`\`ts
export function validateMessageLength(text: string, min = 10, max = 4000): boolean {
  const normalized = text.trim();
  return normalized.length >= min && normalized.length <= max;
}
\`\`\`

### Key Takeaways

- Validate length and format before persisting records.
- Sanitize Markdown or rich text before rendering in the DOM.
- Apply sliding-window rate limits to protect public forms from automated spam.`,
    coverImageUrl: '/src/assets/images/blog_engineering_notes_1797496523867.jpg',
    categoryId: 'bcat-cse',
    categoryName: 'Computer Science',
    tags: ['TypeScript', 'Web Design'],
    readingTimeMinutes: 2,
    status: 'published',
    viewCount: 0,
    createdAt: '2026-03-10T09:00:00.000Z',
    updatedAt: '2026-03-10T09:00:00.000Z',
  },
  {
    id: 'post-sales-excel-organization',
    title: 'Structuring Daily Field Notes with Spreadsheets and Office Tools',
    slug: 'structuring-daily-field-notes-spreadsheets',
    excerpt:
      'How consistent spreadsheet formatting, clear naming conventions, and digital documentation support organized sales follow-ups.',
    contentMarkdown: `## Bridging Field Work and Digital Organization

Working in commercial sales while studying Computer Technology builds a practical appreciation for clean data structure. Even simple tools like **Microsoft Excel** and **Microsoft Word** become dramatically more effective when rows and columns follow consistent rules.

### Practical Checklist

1. Keep one value per column (date, outlet name, item code, quantity).
2. Avoid mixing notes inside numeric quantity columns so formulas remain reliable.
3. Back up weekly summaries using standardized file naming such as \`YYYY-MM-DD_territory_summary.xlsx\`.

### Simple CSV Formatting Helper

\`\`\`ts
export function toCsvRow(columns: string[]): string {
  return columns
    .map((col) => \`"\${col.replace(/"/g, '""')}"\`)
    .join(',');
}
\`\`\`

Clean habits in everyday office software translate directly into better database modeling as a CSE student.`,
    coverImageUrl: '/src/assets/images/blog_field_operations_1797496524735.jpg',
    categoryId: 'bcat-ops',
    categoryName: 'Sales & Productivity',
    tags: ['Excel', 'Productivity'],
    readingTimeMinutes: 2,
    status: 'published',
    viewCount: 0,
    createdAt: '2026-03-18T10:30:00.000Z',
    updatedAt: '2026-03-18T10:30:00.000Z',
  },
];
