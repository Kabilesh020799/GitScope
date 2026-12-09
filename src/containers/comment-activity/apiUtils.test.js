import api from "../../requests";
import { getAllComments } from "./apiUtils";

jest.mock("../../requests", () => ({ get: jest.fn() }));
jest.mock("../../constants/api", () => ({ isGitHubPages: true }));

it("starts at the selected year even when older comments were recently edited", async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn(async (url) => ({
    ok: true,
    text: async () => url.includes("positive") ? "great" : "broken",
  }));

  try {
    api.get.mockImplementation(async (url) => {
      const page = Number(url.match(/&page=(\d+)/)[1]);
      const created = page <= 20 ? "2022-02-01" : "2026-02-01";
      return {
        headers: {
          get: () => `<https://api.github.com/?page=${page + 1}>; rel="next", <https://api.github.com/?page=30>; rel="last"`,
        },
        json: async () => [{ created_at: `${created}T00:00:00Z`, body: "Great! Broken." }],
      };
    });

    await expect(getAllComments({ year: 2026, repoUrl: "https://github.com/react/react" }))
      .resolves.toEqual({
        extractPositiveWords: { great: 5 },
        extractNegativeWords: { broken: 5 },
        commentCount: 5,
        truncated: true,
      });

    expect(api.get.mock.calls.length).toBeLessThan(12);
  } finally {
    global.fetch = originalFetch;
  }
});
