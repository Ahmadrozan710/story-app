import { openDB } from 'idb';

const DATABASE_NAME = 'story-app-database';
const DATABASE_VERSION = 1;

// Definisikan nama-nama Object Store
const STORY_STORE_NAME = 'stories';
const FAVORITE_STORE_NAME = 'favorites';

// Buka database
const dbPromise = openDB(DATABASE_NAME, DATABASE_VERSION, {
  upgrade(database) {
    // Buat store untuk caching API
    database.createObjectStore(STORY_STORE_NAME, { keyPath: 'id' });
    
    // Buat store untuk fitur Favorites
    database.createObjectStore(FAVORITE_STORE_NAME, { keyPath: 'id' });
  },
});

// --- Caching Stories ---

const StoriesCacheDB = {
  async getAllStories() {
    return (await dbPromise).getAll(STORY_STORE_NAME);
  },
  async putAllStories(stories) {
    if (!stories || stories.length === 0) return;
    const tx = (await dbPromise).transaction(STORY_STORE_NAME, 'readwrite');
    await Promise.all(stories.map((story) => tx.store.put(story)));
    return tx.done;
  },
};

// --- Fitur Favorites ---

const FavoritesDB = {
  // Read (Get All)
  async getAllFavorites() {
    return (await dbPromise).getAll(FAVORITE_STORE_NAME);
  },
  // Read (Get One)
  async isFavorite(id) {
    return (await dbPromise).get(FAVORITE_STORE_NAME, id);
  },
  // Create (Add)
  async addFavorite(story) {
    return (await dbPromise).put(FAVORITE_STORE_NAME, story);
  },
  // Delete
  async deleteFavorite(id) {
    return (await dbPromise).delete(FAVORITE_STORE_NAME, id);
  },
};

export { StoriesCacheDB, FavoritesDB };