import { test, expect, describe, beforeEach } from "vitest";
import {
  setHasAnonWork,
  getHasAnonWork,
  getAnonWorkData,
  clearAnonWork,
} from "@/lib/anon-work-tracker";

const STORAGE_KEY = "uigen_has_anon_work";
const DATA_KEY = "uigen_anon_data";

describe("anon-work-tracker", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  describe("setHasAnonWork", () => {
    test("saves data when messages are present", () => {
      const messages = [{ role: "user", content: "hello" }];
      const fileSystemData = { "/": { type: "directory" } };

      setHasAnonWork(messages, fileSystemData);

      expect(sessionStorage.getItem(STORAGE_KEY)).toBe("true");
    });

    test("saves the serialized data to session storage", () => {
      const messages = [{ role: "user", content: "hello" }];
      const fileSystemData = { "/": { type: "directory" } };

      setHasAnonWork(messages, fileSystemData);

      const stored = JSON.parse(sessionStorage.getItem(DATA_KEY)!);
      expect(stored.messages).toEqual(messages);
      expect(stored.fileSystemData).toEqual(fileSystemData);
    });

    test("saves data when fileSystemData has more than one key", () => {
      const messages: any[] = [];
      const fileSystemData = {
        "/": { type: "directory" },
        "/App.jsx": { type: "file", content: "export default () => null" },
      };

      setHasAnonWork(messages, fileSystemData);

      expect(sessionStorage.getItem(STORAGE_KEY)).toBe("true");
    });

    test("does not save when messages empty and fileSystemData has only root", () => {
      const messages: any[] = [];
      const fileSystemData = { "/": { type: "directory" } };

      setHasAnonWork(messages, fileSystemData);

      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(sessionStorage.getItem(DATA_KEY)).toBeNull();
    });

    test("does not save when both messages and fileSystemData are empty", () => {
      setHasAnonWork([], {});

      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe("getHasAnonWork", () => {
    test("returns false when nothing is stored", () => {
      expect(getHasAnonWork()).toBe(false);
    });

    test("returns true after setHasAnonWork with content", () => {
      setHasAnonWork([{ role: "user", content: "hi" }], {});

      expect(getHasAnonWork()).toBe(true);
    });

    test("returns false after clearAnonWork", () => {
      setHasAnonWork([{ role: "user", content: "hi" }], {});
      clearAnonWork();

      expect(getHasAnonWork()).toBe(false);
    });
  });

  describe("getAnonWorkData", () => {
    test("returns null when nothing is stored", () => {
      expect(getAnonWorkData()).toBeNull();
    });

    test("returns the stored data after setHasAnonWork", () => {
      const messages = [{ role: "user", content: "hi" }];
      const fileSystemData = { "/": {}, "/App.jsx": {} };

      setHasAnonWork(messages, fileSystemData);

      const data = getAnonWorkData();
      expect(data).not.toBeNull();
      expect(data!.messages).toEqual(messages);
      expect(data!.fileSystemData).toEqual(fileSystemData);
    });

    test("returns null when stored data is corrupted JSON", () => {
      sessionStorage.setItem(DATA_KEY, "{ invalid json }");

      expect(getAnonWorkData()).toBeNull();
    });

    test("returns null when DATA_KEY is missing but STORAGE_KEY is set", () => {
      sessionStorage.setItem(STORAGE_KEY, "true");

      expect(getAnonWorkData()).toBeNull();
    });
  });

  describe("clearAnonWork", () => {
    test("removes the storage keys", () => {
      setHasAnonWork([{ role: "user", content: "hi" }], {
        "/": {},
        "/App.jsx": {},
      });

      clearAnonWork();

      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(sessionStorage.getItem(DATA_KEY)).toBeNull();
    });

    test("is idempotent when called with nothing stored", () => {
      expect(() => clearAnonWork()).not.toThrow();
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    test("after clearing, getHasAnonWork returns false", () => {
      setHasAnonWork([{ role: "user", content: "hi" }], {
        "/": {},
        "/App.jsx": {},
      });
      clearAnonWork();

      expect(getHasAnonWork()).toBe(false);
    });

    test("after clearing, getAnonWorkData returns null", () => {
      setHasAnonWork([{ role: "user", content: "hi" }], {
        "/": {},
        "/App.jsx": {},
      });
      clearAnonWork();

      expect(getAnonWorkData()).toBeNull();
    });
  });
});
