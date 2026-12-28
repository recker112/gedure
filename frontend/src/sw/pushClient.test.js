import { afterEach, describe, expect, test, vi } from "vitest";
import { TEST_VAPID, createMockSubscription, mockPushEnv } from "../test/mockPush";
import {
  getBrowserSubscription,
  pushSupport,
  subscribeAndSend,
  subscribeBrowser,
  toApiBody,
  unsubscribeBrowser,
  urlBase64ToUint8Array,
} from "./pushClient";

describe("pushClient", () => {
  let pushEnv = null;

  afterEach(() => {
    pushEnv?.restore();
    pushEnv = null;
    vi.restoreAllMocks();
  });

  test("convierte clave VAPID base64url a Uint8Array de 65 bytes", () => {
    const bytes = urlBase64ToUint8Array(TEST_VAPID);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBe(65);
  });

  test("pushSupport detecta supported, unsupported e ios-install", () => {
    pushEnv = mockPushEnv();
    expect(pushSupport()).toBe("supported");

    pushEnv.restore();
    pushEnv = null;
    expect(pushSupport()).toBe("unsupported");

    const origUA = Object.getOwnPropertyDescriptor(navigator, "userAgent");
    Object.defineProperty(navigator, "userAgent", { value: "iPhone", configurable: true });
    expect(pushSupport()).toBe("ios-install");
    if (origUA) Object.defineProperty(navigator, "userAgent", origUA);
  });

  test("subscribeBrowser renueva suscripción si cambió la clave VAPID", async () => {
    const oldSub = createMockSubscription({ applicationServerKey: new Uint8Array([1, 2, 3]) });
    pushEnv = mockPushEnv({ initialSubscription: oldSub });

    const nextSub = await subscribeBrowser(TEST_VAPID);
    expect(oldSub.unsubscribe).toHaveBeenCalledTimes(1);
    expect(pushEnv.pushManager.subscribe).toHaveBeenCalledTimes(1);
    expect(nextSub).not.toBe(oldSub);
  });

  test("toApiBody y subscribeAndSend revierten la suscripción local si el servidor falla", async () => {
    pushEnv = mockPushEnv();
    const okSub = createMockSubscription();
    expect(toApiBody(okSub)).toEqual({
      endpoint: okSub.endpoint,
      keys: { p256dh: "p256dh-demo", auth: "auth-demo" },
      contentEncoding: "aes128gcm",
    });

    const failed = await subscribeAndSend(TEST_VAPID, async () => ({ error: { status: 422 } }));
    expect(failed).toBe(false);
    expect(pushEnv.getSubscription().unsubscribe).toHaveBeenCalledTimes(1);

    const succeeded = await subscribeAndSend(TEST_VAPID, async () => ({ data: { status: 200 } }));
    expect(succeeded).toBe(true);
  });

  test("getBrowserSubscription y unsubscribeBrowser manejan presencia y ausencia", async () => {
    pushEnv = mockPushEnv({ initialSubscription: null });
    expect(await getBrowserSubscription()).toBeNull();
    expect(await unsubscribeBrowser()).toBe(false);

    const sub = createMockSubscription();
    pushEnv.setSubscription(sub);
    expect(await getBrowserSubscription()).toBe(sub);
    expect(await unsubscribeBrowser()).toBe(true);
    expect(sub.unsubscribe).toHaveBeenCalledTimes(1);
  });
});
