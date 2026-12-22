/**
 * Pure, offline-safe helpers for the Binsoud Habari JSON migration preview.
 * No Firebase imports and no filesystem writes: callers provide records and
 * decide where/how to publish the returned data.
 */

const ARTICLE_FIELDS = [
  "title", "headline", "heading", "name", "intro", "content", "body",
  "article", "text", "details", "description", "excerpt", "summary",
  "shortDescription", "caption", "category", "categoryName", "category_name",
  "categories", "kategoria", "kategoriaName", "newsCategory", "news_category",
  "section", "sectionName", "section_name", "image", "imageUrl", "imageURL",
  "image_url", "imageLink", "featuredImage", "featured_image", "cover",
  "coverImage", "coverUrl", "photo", "photoURL", "photoUrl", "picture",
  "pictureUrl", "img", "thumbnail", "thumbnailURL", "thumbnailUrl", "urlImage",
  "author", "authorName", "byline", "reporter", "writer", "createdBy",
  "status", "isPublished", "published", "date", "publishDate", "publishedAt",
  "createdAt", "created_at", "updatedAt", "updated_at", "timestamp", "readTime", "read_time",
  "readingTime", "audioUrl", "audioURL", "audio_url", "audio", "audioLink",
  "audio_link", "audioFile", "audioFileUrl", "audioFileURL", "audioSrc",
  "audioSource", "soundUrl", "sound", "podcastUrl", "podcast", "audioTopic",
  "videoUrl", "videoURL", "video_url", "video", "videoLink", "video_link",
  "videoFile", "videoFileUrl", "videoFileURL", "videoSrc", "videoSource",
  "youtubeID", "youtubeId", "youtubeURL", "youtubeUrl", "youtube", "youtube_id",
  "videoId", "video_id", "mediaUrl", "mediaURL", "media_url", "fileUrl",
  "fileURL", "file_url", "downloadURL", "downloadUrl", "attachmentUrl", "url"
];

const VIDEO_FIELDS = [
  "title", "headline", "name", "description", "intro", "content", "category",
  "categoryName", "category_name", "author", "authorName", "byline", "reporter",
  "date", "publishDate", "publishedAt", "createdAt", "created_at", "updatedAt",
  "timestamp", "updated_at", "thumbnail", "thumbnailUrl", "thumbnailURL", "image", "imageUrl",
  "imageURL", "image_url", "poster", "videoUrl", "videoURL", "video_url", "video",
  "videoLink", "video_link", "videoFile", "videoFileUrl", "videoFileURL",
  "videoSrc", "videoSource", "youtubeID", "youtubeId", "youtubeURL", "youtubeUrl",
  "youtube", "youtube_id", "videoId", "video_id", "mediaUrl", "mediaURL",
  "media_url", "fileUrl", "fileURL", "file_url", "downloadUrl", "downloadURL",
  "download_url", "attachmentUrl", "url"
];

const PUBLIC_STATUSES = new Set(["published", "publish", "active", "live", "true"]);

function timestampToIso(value) {
  if (value == null || value === "") return null;

  let date = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string" || typeof value === "number") {
    date = new Date(value);
  } else if (typeof value.toDate === "function") {
    date = value.toDate();
  } else if (typeof value.toMillis === "function") {
    date = new Date(value.toMillis());
  } else if (typeof value.seconds === "number") {
    date = new Date(value.seconds * 1000 + (Number(value.nanoseconds) || 0) / 1e6);
  } else if (typeof value._seconds === "number") {
    date = new Date(value._seconds * 1000 + (Number(value._nanoseconds) || 0) / 1e6);
  }

  return date && Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function cleanRecord(record, fields) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new TypeError("Kila rekodi lazima iwe object.");
  }
  const id = String(record.id || "").trim();
  if (!id) throw new Error("Rekodi imekosa document ID.");

  const result = { id };
  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(record, field)) continue;
    const value = record[field];
    if (["date", "publishDate", "publishedAt", "createdAt", "created_at", "updatedAt", "updated_at", "timestamp"].includes(field) && value && typeof value === "object") {
      result[field] = timestampToIso(value);
    } else if (value == null || ["string", "number", "boolean"].includes(typeof value)) {
      result[field] = value;
    } else if (["category", "categoryName", "category_name", "categories", "kategoria",
      "kategoriaName", "newsCategory", "news_category", "section", "sectionName",
      "section_name"].includes(field) && Array.isArray(value)) {
      result[field] = value.filter(item => typeof item === "string");
    } else if (typeof value === "object" && [
      "image", "imageUrl", "imageURL", "image_url", "imageLink", "featuredImage",
      "featured_image", "cover", "coverImage", "coverUrl", "photo", "photoURL",
      "photoUrl", "picture", "pictureUrl", "img", "thumbnail", "thumbnailURL",
      "thumbnailUrl", "urlImage", "audioUrl", "audioURL", "audio_url", "audio",
      "audioLink", "audio_link", "audioFile", "audioFileUrl", "audioFileURL",
      "audioSrc", "audioSource", "soundUrl", "sound", "podcastUrl", "podcast",
      "videoUrl", "videoURL", "video_url", "video", "videoLink", "video_link",
      "videoFile", "videoFileUrl", "videoFileURL", "videoSrc", "videoSource",
      "youtubeURL", "youtubeUrl", "youtube", "mediaUrl", "mediaURL", "media_url",
      "fileUrl", "fileURL", "file_url", "downloadURL", "downloadUrl", "attachmentUrl",
      "poster", "url"
    ].includes(field)) {
      const mediaUrl = value.url || value.downloadURL || value.downloadUrl || value.src;
      if (typeof mediaUrl === "string") result[field] = mediaUrl;
    }
  }
  return result;
}

/**
 * Mirrors the permissive public-article visibility used by the homepage and
 * article detail page: missing/blank status is visible; explicit non-public
 * statuses and isPublished:false are excluded. Other pages may still apply
 * their own stricter filter after loading this safe public subset.
 */
function isPublicArticle(record) {
  if (record.isPublished === false || record.published === false) return false;
  const status = String(record.status ?? "").trim().toLowerCase();
  return status === "" || PUBLIC_STATUSES.has(status);
}

function buildPublicData({ articles = [], videos = [] } = {}) {
  if (!Array.isArray(articles) || !Array.isArray(videos)) {
    throw new TypeError("articles na videos lazima ziwe arrays.");
  }

  const unique = (records, label) => {
    const seen = new Set();
    for (const record of records) {
      const id = String(record?.id || "").trim();
      if (!id) throw new Error(label + ": rekodi imekosa ID.");
      if (seen.has(id)) throw new Error(label + ": duplicate ID " + id);
      seen.add(id);
    }
  };

  unique(articles, "articles");
  unique(videos, "videos");

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    articles: articles
      .filter(isPublicArticle)
      .map(record => cleanRecord(record, ARTICLE_FIELDS)),
    // Admin policy: all saved videos are public immediately; do not filter status.
    videos: videos.map(record => cleanRecord(record, VIDEO_FIELDS))
  };
}

module.exports = {
  ARTICLE_FIELDS,
  VIDEO_FIELDS,
  isPublicArticle,
  timestampToIso,
  buildPublicData
};
