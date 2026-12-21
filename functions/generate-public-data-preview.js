/**
 * Builds a local sample-only JSON preview. It never connects to Firebase.
 * Output is isolated in /data-preview-sample and never touches /share.
 */
const fs = require("node:fs/promises");
const path = require("node:path");
const { buildPublicData } = require("./public-data-preview");

const ROOT = path.resolve(__dirname, "..");
const INPUT = path.join(__dirname, "fixtures", "public-data-sample.json");
const OUTPUT = path.join(ROOT, "data-preview-sample");
const TEMP = path.join(ROOT, "data-preview-sample.tmp-" + process.pid);
const BACKUP = path.join(ROOT, "data-preview-sample.backup-" + process.pid);

async function exists(target) {
  try { await fs.lstat(target); return true; }
  catch (error) { if (error.code === "ENOENT") return false; throw error; }
}

async function main() {
  if (await exists(TEMP) || await exists(BACKUP)) {
    throw new Error("Folda ya muda/backup ipo tayari; simamisha ili kuepusha kufuta data.");
  }

  const fixture = JSON.parse(await fs.readFile(INPUT, "utf8"));
  const data = buildPublicData(fixture);
  const articles = JSON.stringify(data.articles, null, 2) + "\n";
  const videos = JSON.stringify(data.videos, null, 2) + "\n";
  const manifest = JSON.stringify({
    schemaVersion: data.schemaVersion,
    generatedAt: data.generatedAt,
    source: "sanitized-sample-only",
    counts: { articles: data.articles.length, videos: data.videos.length }
  }, null, 2) + "\n";

  await fs.mkdir(TEMP);
  try {
    await Promise.all([
      fs.writeFile(path.join(TEMP, "articles.json"), articles, { flag: "wx" }),
      fs.writeFile(path.join(TEMP, "videos.json"), videos, { flag: "wx" }),
      fs.writeFile(path.join(TEMP, "manifest.json"), manifest, { flag: "wx" })
    ]);

    const checkedArticles = JSON.parse(await fs.readFile(path.join(TEMP, "articles.json"), "utf8"));
    const checkedVideos = JSON.parse(await fs.readFile(path.join(TEMP, "videos.json"), "utf8"));
    const checkedManifest = JSON.parse(await fs.readFile(path.join(TEMP, "manifest.json"), "utf8"));
    if (!Array.isArray(checkedArticles) || !Array.isArray(checkedVideos) ||
        checkedArticles.length !== checkedManifest.counts.articles ||
        checkedVideos.length !== checkedManifest.counts.videos) {
      throw new Error("Uthibitishaji wa JSON umeshindwa.");
    }
    const serialized = JSON.stringify({ articles: checkedArticles, videos: checkedVideos });
    if (/adminEmail|authorId|private-user-id|private@example\.test/i.test(serialized)) {
      throw new Error("JSON inaonekana kuwa na taarifa za ndani; sitachapisha.");
    }

    let hadOutput = false;
    if (await exists(OUTPUT)) {
      const stat = await fs.lstat(OUTPUT);
      if (!stat.isDirectory() || stat.isSymbolicLink()) {
        throw new Error("Folda lengwa si directory salama; hakuna kilichobadilishwa.");
      }
      await fs.rename(OUTPUT, BACKUP);
      hadOutput = true;
    }

    try {
      await fs.rename(TEMP, OUTPUT);
    } catch (error) {
      if (hadOutput) await fs.rename(BACKUP, OUTPUT);
      throw error;
    }
    if (hadOutput) await fs.rm(BACKUP, { recursive: true, force: false });

    process.stdout.write(JSON.stringify({
      output: path.relative(ROOT, OUTPUT),
      articles: checkedArticles.length,
      videos: checkedVideos.length,
      source: "sample-only",
      status: "validated"
    }, null, 2) + "\n");
  } catch (error) {
    if (await exists(TEMP)) await fs.rm(TEMP, { recursive: true, force: true });
    throw error;
  }
}

main().catch(error => {
  console.error("JSON preview imesimama kwa usalama:", error.message);
  process.exitCode = 1;
});
