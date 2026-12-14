import { expect, it } from "vitest";
import { contactEmailHref } from "../lib/contactEmail";

it("keeps a single address separator and encodes address components", () => {
  expect(contactEmailHref("studio+bookings@example.com")).toBe("mailto:studio%2Bbookings@example.com");
  expect(contactEmailHref("ą?bcc=x#y@example.com")).toBe("mailto:%C4%85%3Fbcc%3Dx%23y@example.com");
  expect(contactEmailHref("literal%40value@example.com")).toBe("mailto:literal%2540value@example.com");
});

it.each(["", "@domain", "bad@", "one@@two", "one,two@domain", "one;two@domain", "one\r\n@domain", "x\0y@domain"])(
  "does not turn a malformed address into a mail action (%j)", value => {
    expect(contactEmailHref(value)).toBeUndefined();
  },
);
