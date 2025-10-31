import {
  createCollection,
  localStorageCollectionOptions,
} from "@tanstack/vue-db";

export const records = createCollection(
  localStorageCollectionOptions<{
    id: string;
    name: string;
    notes: string;
    start: string;
    end: string;
    rating: number | undefined;
  }>({
    storageKey: "records",
    storage: localStorage,
    getKey: (record) => record.id,
    startSync: true,
  }),
);
