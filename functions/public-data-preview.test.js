const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPublicData, isPublicArticle, timestampToIso } = require("./public-data-preview");

test("public articles include published and blank-status records", () => {
  const result = buildPublicData({ articles: [
    { id: "a1", title: "Imechapishwa", status: "published" },
    { id: "a2", title: "Status haipo" },
    { id: "a3", title: "Status tupu", status: " " }
  ] });
  assert.deepEqual(result.articles.map(item => item.id), ["a1", "a2", "a3"]);
});

test("pending, rejected and isPublished false articles are excluded", () => {
  const result = buildPublicData({ articles: [
    { id: "a1", status: "pending" },
    { id: "a2", status: "rejected" },
    { id: "a3", status: "published", isPublished: false }
  ] });
  assert.equal(result.articles.length, 0);
});

test("audio articles retain audio fields and videos remain public without status", () => {
  const result = buildPublicData({
    articles: [{ id: "au1", category: "Audio", audioUrl: "https://example.test/a.mp3", imageUrl: "https://example.test/a.jpg" }],
    videos: [{ id: "v1", title: "Video", videoUrl: "https://example.test/v.mp4" }]
  });
  assert.equal(result.articles[0].audioUrl, "https://example.test/a.mp3");
  assert.equal(result.articles[0].imageUrl, "https://example.test/a.jpg");
  assert.equal(result.videos.length, 1);
});

test("private and unapproved fields are removed by allowlist", () => {
  const result = buildPublicData({
    articles: [{ id: "a1", title: "Habari", adminEmail: "private@example.test", authorId: "uid-secret", internalNote: "private" }],
    videos: [{ id: "v1", title: "Video", adminEmail: "private@example.test" }]
  });
  assert.equal("adminEmail" in result.articles[0], false);
  assert.equal("authorId" in result.articles[0], false);
  assert.equal("internalNote" in result.articles[0], false);
  assert.equal("adminEmail" in result.videos[0], false);
});

test("Firestore-like timestamps are normalized to ISO strings", () => {
  assert.equal(timestampToIso({ seconds: 1700000000, nanoseconds: 0 }), "2023-11-14T22:13:20.000Z");
  const result = buildPublicData({ articles: [{ id: "a1", createdAt: { seconds: 1700000000, nanoseconds: 0 } }] });
  assert.equal(result.articles[0].createdAt, "2023-11-14T22:13:20.000Z");
});

test("duplicate IDs and missing IDs fail closed", () => {
  assert.throws(() => buildPublicData({ articles: [{ id: "same" }, { id: "same" }] }), /duplicate ID/);
  assert.throws(() => buildPublicData({ videos: [{ title: "no id" }] }), /kosa ID/);
});

test("visibility policy keeps current explicit accepted statuses", () => {
  for (const status of ["published", "publish", "active", "live", "true"]) {
    assert.equal(isPublicArticle({ status }), true);
  }
  assert.equal(isPublicArticle({ status: "pending" }), false);
  assert.equal(isPublicArticle({ status: "published", published: false }), false);
});

test("legacy public presentation aliases survive the allowlist", () => {
  const result = buildPublicData({
    articles: [{
      id: "legacy1",
      headline: "Kichwa cha zamani",
      excerpt: "Muhtasari",
      imageURL: "https://example.test/cover.jpg",
      authorName: "Mwandishi",
      publishedAt: "2026-12-20T10:00:00.000Z",
      adminEmail: "private@example.test"
    }],
    videos: [{
      id: "legacy-video",
      youtubeId: "abc123",
      thumbnailURL: "https://example.test/thumb.jpg",
      downloadURL: "https://example.test/video.mp4",
      adminEmail: "private@example.test"
    }]
  });
  assert.equal(result.articles[0].headline, "Kichwa cha zamani");
  assert.equal(result.articles[0].imageURL, "https://example.test/cover.jpg");
  assert.equal(result.articles[0].authorName, "Mwandishi");
  assert.equal(result.videos[0].youtubeId, "abc123");
  assert.equal(result.videos[0].thumbnailURL, "https://example.test/thumb.jpg");
  assert.equal("adminEmail" in result.videos[0], false);
});

test("legacy article fields and safe media object aliases are preserved", () => {
  const result = buildPublicData({
    articles: [{
      id: "legacy-media",
      name: "Jina la habari",
      body: "Maudhui",
      article: "Maudhui mbadala",
      text: "Maandishi",
      details: "Maelezo",
      createdBy: "Mhariri",
      published: true,
      category: ["Kitaifa", "Habari"],
      audio: { url: "https://example.test/audio.mp3", privateToken: "must-not-leak" },
      image: { src: "https://example.test/image.jpg", privateToken: "must-not-leak" }
    }],
    videos: [{
      id: "legacy-video-fields",
      video: { downloadURL: "https://example.test/video.mp4", privateToken: "must-not-leak" },
      youtube: "https://youtube.com/watch?v=abc"
    }]
  });
  assert.equal(result.articles.length, 1);
  assert.deepEqual(result.articles[0].category, ["Kitaifa", "Habari"]);
  assert.equal(result.articles[0].audio, "https://example.test/audio.mp3");
  assert.equal(result.articles[0].image, "https://example.test/image.jpg");
  assert.equal("privateToken" in result.articles[0], false);
  assert.equal(result.videos[0].video, "https://example.test/video.mp4");
  assert.equal(result.videos[0].youtube, "https://youtube.com/watch?v=abc");
});


test("all supported date aliases preserve Firestore timestamp values", () => {
  const firestoreTimestamp = { seconds: 1700000000, nanoseconds: 0 };
  const result = buildPublicData({
    articles: [{
      id: "dated-article",
      date: firestoreTimestamp,
      publishDate: firestoreTimestamp,
      publishedAt: firestoreTimestamp,
      created_at: firestoreTimestamp,
      updatedAt: firestoreTimestamp,
      timestamp: firestoreTimestamp
    }],
    videos: [{
      id: "dated-video",
      date: firestoreTimestamp,
      publishedAt: firestoreTimestamp,
      created_at: firestoreTimestamp
    }]
  });
  const expected = "2023-11-14T22:13:20.000Z";
  for (const field of ["date", "publishDate", "publishedAt", "created_at", "updatedAt", "timestamp"]) {
    assert.equal(result.articles[0][field], expected, field);
  }
  for (const field of ["date", "publishedAt", "created_at"]) {
    assert.equal(result.videos[0][field], expected, field);
  }
});


test("plain date strings and numeric date values are preserved exactly", () => {
  const result = buildPublicData({
    articles: [{
      id: "plain-dates",
      date: "21/12/2026",
      publishDate: "Tarehe 21 Desemba 2026",
      publishedAt: 1797854400000
    }]
  });
  assert.equal(result.articles[0].date, "21/12/2026");
  assert.equal(result.articles[0].publishDate, "Tarehe 21 Desemba 2026");
  assert.equal(result.articles[0].publishedAt, 1797854400000);
});
