import {
  createCollection,
  localStorageCollectionOptions,
} from "@tanstack/vue-db";

type Record = {
  id: string;
  name: string;
  notes: string;
  start: Date;
  end: Date;
  rating: number | undefined;
};
type RecordSerialized = {
  id: string;
  name: string;
  notes: string;
  start: string;
  end: string;
  rating: number | undefined;
};

export const records = createCollection(
  localStorageCollectionOptions<Record>({
    storageKey: "records",
    storage: localStorage,
    getKey: (record) => record.id,
    startSync: true,
    parser: {
      parse(data) {
        const d = JSON.parse(data) as RecordSerialized;
        return {
          ...d,
          start: new Date(d.start),
          end: new Date(d.end),
        };
      },
      stringify(data) {
        const d = data as Record;
        return JSON.stringify({
          ...d,
          start: d.start.toISOString(),
          end: d.end.toISOString(),
        });
      },
    },
  }),
);
