/**
 * SUSAMÁ® — Bulk Invitee Creator
 * Paste this into your browser DevTools console while on admin.html (unlocked)
 * It creates all General invitees in Firestore and prints their personalized links.
 */
(async () => {
  const { createInvitee } = await import("./firebase.js");

  const names = [
    
  ];

  const baseUrl = window.location.href.replace(/admin\.html.*$/, "");
  const results = [];
  let success = 0;
  let failed = 0;

  console.log(`\n🚀 Creating ${names.length} General invitees...\n`);

  for (const rawName of names) {
    const name = rawName.trim();
    try {
      const id = await createInvitee(name, "General");
      const url = `${baseUrl}index.html?invite=${encodeURIComponent(id)}`;
      results.push({ name, id, url });
      success++;
      console.log(`✓ ${name}`);
      console.log(`   ${url}`);
    } catch (err) {
      failed++;
      console.error(`✗ ${name}: ${err.message}`);
    }
  }

  console.log(`\n=== SUMMARY: ${success} created, ${failed} failed ===\n`);
  console.log("=== ALL INVITE LINKS ===\n");
  results.forEach((r) => {
    console.log(`${r.name}`);
    console.log(`${r.url}\n`);
  });

  // Also copy all links to clipboard as a formatted list
  const linksText = results
    .map((r, i) => `${i + 1}. ${r.name}\n   ${r.url}`)
    .join("\n\n");
  try {
    await navigator.clipboard.writeText(linksText);
    console.log("📋 All links copied to clipboard!");
  } catch {
    console.log("(Could not auto-copy to clipboard)");
  }
})();
