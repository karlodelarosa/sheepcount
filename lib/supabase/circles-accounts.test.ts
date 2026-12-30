import { describe, expect, it } from "vitest";

import { formatCirclesCredentials } from "./circles-accounts";

describe("Circles accounts", () => {
  it("formats sign-in details for sharing", () => {
    expect(
      formatCirclesCredentials("jamie.cruz", "temp", "https://circles.test"),
    ).toBe(
      'Circles username (enter under "Email or Member ID"): jamie.cruz\nTemporary password: temp\nSign in: https://circles.test/sign-in',
    );
  });
});
