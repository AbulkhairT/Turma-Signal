/**
 * Validates every record in data/businesses against the schema.
 * Runs before every build, so a malformed or unsourced record cannot be deployed.
 *   npm run validate:data
 */
import { DirectoryDataError, loadAllBusinesses } from "../lib/directory/data";
import { daysSince } from "../lib/directory/format";

try {
  const businesses = loadAllBusinesses();
  const published = businesses.filter((business) => business.status === "published");
  const warnings: string[] = [];

  for (const business of businesses) {
    const age = daysSince(business.lastVerified);
    if (age > 365) warnings.push(`${business.slug}: last verified ${age} days ago - re-check its sources.`);
    for (const job of business.jobs) {
      const jobAge = daysSince(job.lastChecked);
      if (jobAge > 30) warnings.push(`${business.slug}/${job.id}: listing last checked ${jobAge} days ago.`);
    }
  }

  console.log(`Directory data OK: ${businesses.length} records (${published.length} published).`);
  if (warnings.length > 0) {
    console.warn(`\nWarnings (not blocking):\n- ${warnings.join("\n- ")}`);
  }
} catch (error) {
  if (error instanceof DirectoryDataError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
