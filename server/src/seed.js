import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { query, testDbConnection } from './db.js';

const DEFAULT_SETTINGS = [
  ['contact_email', ''],
  ['contact_phone', ''],
  ['contact_address', ''],
  ['social_github', ''],
  ['social_linkedin', ''],
  ['organisation_note', 'Configure contact details inside Developer Settings or server .env. No placeholder contact details are claimed as real.'],
];

const SAMPLE_PORTFOLIO = [
  {
    title: 'Sample Drafting Brief Flow (Demo Entry)',
    description: 'Demonstration entry illustrating how BriefReady structures a clothing store project brief before development begins.',
    details: 'Clearly labelled demo entry — replace or remove this record from the Developer Dashboard once real organisation projects are supplied.',
    image_path_or_url: '',
    project_url: '',
    technology_stack: 'React, Express, MySQL, Three.js',
    is_sample_demo: 1,
    visibility: 'public',
  },
  {
    title: 'Sample Clinic Booking Specification (Demo Entry)',
    description: 'Demonstration entry showing how vague client requests like "clean site" and "next month" are clarified into approved FR/NFR records.',
    details: 'Clearly labelled demo entry — not a completed client project. Editable and removable by the website owner.',
    image_path_or_url: '',
    project_url: '',
    technology_stack: 'React, Tailwind CSS, Node.js, MySQL',
    is_sample_demo: 1,
    visibility: 'public',
  },
];

async function seed() {
  const status = await testDbConnection();
  if (!status.connected) {
    console.error(`[BriefReady Seed] Cannot connect to MySQL: ${status.error}`);
    console.error('Make sure MySQL is running and DB_* variables in .env are correct, then run `npm run db:init`.');
    process.exit(1);
  }

  // Seed default empty site settings (never fabricates real contact info)
  for (const [k, v] of DEFAULT_SETTINGS) {
    await query(
      `INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES (?, ?)`,
      [k, v],
    );
  }

  // Seed clearly labelled sample portfolio entries only if empty
  const existingPortfolio = await query('SELECT COUNT(*) AS count FROM portfolio_projects');
  if (Number(existingPortfolio[0]?.count || 0) === 0) {
    for (const entry of SAMPLE_PORTFOLIO) {
      await query(
        `INSERT INTO portfolio_projects
          (title, description, details, image_path_or_url, project_url, technology_stack, is_sample_demo, visibility)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.title,
          entry.description,
          entry.details,
          entry.image_path_or_url,
          entry.project_url,
          entry.technology_stack,
          entry.is_sample_demo,
          entry.visibility,
        ],
      );
    }
    console.log('[BriefReady Seed] Added clearly labelled sample/demo portfolio entries.');
  }

  // Seed initial developer account strictly from environment variables
  if (config.devSeed.email && config.devSeed.password) {
    const email = config.devSeed.email.trim().toLowerCase();
    const existing = await query('SELECT id, role FROM users WHERE email = ?', [email]);
    if (existing.length === 0) {
      const hash = await bcrypt.hash(config.devSeed.password, 12);
      await query(
        `INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'developer')`,
        [config.devSeed.name, email, hash],
      );
      console.log(`[BriefReady Seed] Created developer account for ${email}.`);
    } else if (existing[0].role !== 'developer') {
      throw new Error('DEV_EMAIL is already a customer. Use a separate developer email.');
    } else {
      console.log(`[BriefReady Seed] Developer account ${email} already exists (skipped).`);
    }
  } else {
    console.log('[BriefReady Seed] DEV_EMAIL / DEV_PASSWORD not set in .env — skipped developer account seed.');
  }

  console.log('[BriefReady Seed] Done.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('[BriefReady Seed] Error:', err);
  process.exit(1);
});
