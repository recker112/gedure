import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("../notify/notify", () => ({
  notify: { newVersion: vi.fn() },
}));

import { notify } from "../notify/notify";
import {
  announceIfNewer,
  announceNewVersion,
  resetVersionNotice,
} from "./versionNotice";

describe("versionNotice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetVersionNotice();
  });

  test("no avisa si la versión es igual, vacía o DEV", () => {
    expect(announceIfNewer("v5.1.0", "5.1.0")).toBe(false);
    expect(announceIfNewer("v5.1.0", "DEV")).toBe(false);
    expect(announceIfNewer("", "v5.1.0")).toBe(false);
    expect(notify.newVersion).not.toHaveBeenCalled();
  });

  test("avisa una sola vez entre announceIfNewer y announceNewVersion", () => {
    expect(announceIfNewer("v5.2.0", "v5.1.0")).toBe(true);
    expect(announceIfNewer("v5.3.0", "v5.1.0")).toBe(false);
    expect(announceNewVersion()).toBe(false);
    expect(notify.newVersion).toHaveBeenCalledTimes(1);
  });

  test("announceNewVersion bloquea avisos posteriores por cabecera", () => {
    expect(announceNewVersion()).toBe(true);
    expect(announceIfNewer("v5.2.0", "v5.1.0")).toBe(false);
    expect(notify.newVersion).toHaveBeenCalledTimes(1);
  });
});
