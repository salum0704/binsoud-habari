import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

/*
 * Shared browser cache for public Firestore collections.
 * Fresh data is reused for 3 minutes; expired cache is refreshed.
 * If refresh fails, the last saved copy is returned when available.
 */
const DEFAULT_TTL = 3 * 60 * 1000;
const CACHE_PREFIX = "binsoud_habari_firestore_cache_v1:";

function makeSnapshot(rows) {
  const docs = rows.map(row => ({
    id: row.id,
    data: () => row.data
  }));

  return {
    docs,
    forEach(callback) {
      docs.forEach(callback);
    },
    get size() {
      return docs.length;
    },
    get empty() {
      return docs.length === 0;
    }
  };
}

export async function getCachedSnapshot(db, collectionName, ttl = DEFAULT_TTL) {
  const key = CACHE_PREFIX + collectionName;
  let cachedRows = null;
  let savedAt = 0;

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw, (key, value) => {
        if (
          value &&
          typeof value === "object" &&
          typeof value.seconds === "number" &&
          typeof value.nanoseconds === "number" &&
          (value.type === "firestore/timestamp/1.0" || Object.keys(value).length <= 3)
        ) {
          const seconds = value.seconds;
          const nanoseconds = value.nanoseconds;
          return {
            seconds,
            nanoseconds,
            toMillis() {
              return seconds * 1000 + nanoseconds / 1000000;
            },
            toDate() {
              return new Date(seconds * 1000 + nanoseconds / 1000000);
            }
          };
        }
        return value;
      });
      if (parsed && Array.isArray(parsed.rows)) {
        cachedRows = parsed.rows;
        savedAt = Number(parsed.savedAt) || 0;
      }
    }
  } catch (error) {
    console.warn("Cache haikuweza kusomwa:", collectionName, error);
  }

  if (cachedRows && Date.now() - savedAt < ttl) {
    return makeSnapshot(cachedRows);
  }

  try {
    const snapshot = await getDocs(collection(db, collectionName));
    const rows = snapshot.docs.map(doc => ({
      id: doc.id,
      data: doc.data()
    }));

    try {
      localStorage.setItem(key, JSON.stringify({
        savedAt: Date.now(),
        rows
      }));
    } catch (error) {
      console.warn("Cache haikuweza kuhifadhiwa:", collectionName, error);
    }

    return makeSnapshot(rows);
  } catch (error) {
    if (cachedRows) {
      console.warn("Firestore haipatikani; tunatumia cache ya zamani:", collectionName);
      return makeSnapshot(cachedRows);
    }
    throw error;
  }
}
