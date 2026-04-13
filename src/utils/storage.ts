/**
 * Centralized Storage Singleton
 * Ensures the same storage adapter instance is used throughout the app.
 */

import { createStorageAdapter, IStorage } from '../services/StorageAdapter';

export const STORAGE: IStorage = createStorageAdapter();
