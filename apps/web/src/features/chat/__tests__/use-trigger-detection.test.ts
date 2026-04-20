import { detectTrigger } from "../hooks/use-trigger-detection";

describe("detectTrigger", () => {
  describe("no trigger", () => {
    it("returns null type for empty text", () => {
      const result = detectTrigger("", 0);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });

    it("returns null type for plain text", () => {
      const result = detectTrigger("hello world", 11);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });

    it("returns null type when cursor is at position 0", () => {
      const result = detectTrigger("/hello", 0);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });
  });

  describe("slash trigger", () => {
    it("activates when / is at start of text", () => {
      const result = detectTrigger("/", 1);

      expect(result).toEqual({
        type: "slash",
        query: "",
        triggerIndex: 0,
      });
    });

    it("includes query text after /", () => {
      const result = detectTrigger("/comp", 5);

      expect(result).toEqual({
        type: "slash",
        query: "comp",
        triggerIndex: 0,
      });
    });

    it("activates when / follows a space", () => {
      const result = detectTrigger("hello /cmd", 10);

      expect(result).toEqual({
        type: "slash",
        query: "cmd",
        triggerIndex: 6,
      });
    });

    it("activates when / follows a newline", () => {
      const result = detectTrigger("hello\n/cmd", 10);

      expect(result).toEqual({
        type: "slash",
        query: "cmd",
        triggerIndex: 6,
      });
    });

    it("does not activate for / in the middle of a word", () => {
      const result = detectTrigger("http://example.com", 7);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });

    it("deactivates when space is typed after query", () => {
      const result = detectTrigger("/comp ", 6);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });

    it("deactivates when cursor moves before /", () => {
      const result = detectTrigger("hello /cmd", 3);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });
  });

  describe("mention trigger", () => {
    it("activates when @ appears at start of text", () => {
      const result = detectTrigger("@", 1);

      expect(result).toEqual({
        type: "mention",
        query: "",
        triggerIndex: 0,
      });
    });

    it("activates when @ appears after a space", () => {
      const result = detectTrigger("hello @", 7);

      expect(result).toEqual({
        type: "mention",
        query: "",
        triggerIndex: 6,
      });
    });

    it("includes query text after @", () => {
      const result = detectTrigger("@john", 5);

      expect(result).toEqual({
        type: "mention",
        query: "john",
        triggerIndex: 0,
      });
    });

    it("activates for @ in the middle of text", () => {
      const result = detectTrigger("hey @john", 9);

      expect(result).toEqual({
        type: "mention",
        query: "john",
        triggerIndex: 4,
      });
    });

    it("deactivates when space is typed after query", () => {
      const result = detectTrigger("@john ", 6);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });

    it("does not activate when @ is not at the start of the token", () => {
      const result = detectTrigger("user@domain.com", 15);

      expect(result).toEqual({
        type: null,
        query: "",
        triggerIndex: -1,
      });
    });
  });

  describe("edge cases", () => {
    it("detects the @ the cursor is inside when multiple @ exist", () => {
      const result = detectTrigger("@alice hey @bob", 15);

      expect(result).toEqual({
        type: "mention",
        query: "bob",
        triggerIndex: 11,
      });
    });

    it("detects the first @ when cursor is inside the first mention", () => {
      const result = detectTrigger("@alice hey @bob", 4);

      expect(result).toEqual({
        type: "mention",
        query: "ali",
        triggerIndex: 0,
      });
    });

    it("handles cursor right after trigger with trailing text", () => {
      const result = detectTrigger("/cmd some text", 4);

      expect(result).toEqual({
        type: "slash",
        query: "cmd",
        triggerIndex: 0,
      });
    });

    it("prefers slash when / is the token start character", () => {
      const result = detectTrigger("/", 1);

      expect(result.type).toBe("slash");
    });
  });
});
