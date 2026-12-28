import { vi } from "vitest";

export const TEST_VAPID = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U";
export const TEST_ENDPOINT = "https://fcm.googleapis.com/fcm/send/demo-device-1";

export function createMockSubscription({
  endpoint = TEST_ENDPOINT,
  p256dh = "p256dh-demo",
  auth = "auth-demo",
  applicationServerKey = null,
} = {}) {
  return {
    endpoint,
    options: { applicationServerKey },
    toJSON: () => ({ endpoint, keys: { p256dh, auth } }),
    unsubscribe: vi.fn(async () => true),
  };
}

/**
 * Simula `navigator.serviceWorker`, `PushManager` y `Notification` en jsdom.
 * Devuelve una función `restore()` para llamar en `afterEach`.
 */
export function mockPushEnv({ permission = "default", initialSubscription = null } = {}) {
  const originalSW = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
  const originalPushManager = Object.getOwnPropertyDescriptor(globalThis, "PushManager");
  const originalNotification = Object.getOwnPropertyDescriptor(globalThis, "Notification");

  let currentSubscription = initialSubscription;
  const messageListeners = new Set();

  const pushManager = {
    getSubscription: vi.fn(async () => currentSubscription),
    subscribe: vi.fn(async ({ applicationServerKey }) => {
      currentSubscription = createMockSubscription({ applicationServerKey });
      return currentSubscription;
    }),
  };

  const registration = { pushManager };

  const serviceWorker = {
    register: vi.fn(async () => registration),
    getRegistration: vi.fn(async () => registration),
    ready: Promise.resolve(registration),
    addEventListener: vi.fn((type, cb) => {
      if (type === "message") messageListeners.add(cb);
    }),
    removeEventListener: vi.fn((type, cb) => {
      if (type === "message") messageListeners.delete(cb);
    }),
    dispatchMessage(data) {
      for (const cb of messageListeners) cb({ data });
    },
  };

  class MockPushManager {}
  MockPushManager.supportedContentEncodings = ["aes128gcm"];

  const MockNotification = {
    permission,
    requestPermission: vi.fn(async () => MockNotification.permission),
  };

  Object.defineProperty(navigator, "serviceWorker", { value: serviceWorker, configurable: true });
  Object.defineProperty(globalThis, "PushManager", { value: MockPushManager, configurable: true });
  Object.defineProperty(globalThis, "Notification", { value: MockNotification, configurable: true });

  return {
    serviceWorker,
    registration,
    pushManager,
    Notification: MockNotification,
    setSubscription(sub) {
      currentSubscription = sub;
    },
    getSubscription() {
      return currentSubscription;
    },
    restore() {
      if (originalSW) Object.defineProperty(navigator, "serviceWorker", originalSW);
      else delete navigator.serviceWorker;

      if (originalPushManager) Object.defineProperty(globalThis, "PushManager", originalPushManager);
      else delete globalThis.PushManager;

      if (originalNotification) Object.defineProperty(globalThis, "Notification", originalNotification);
      else delete globalThis.Notification;
    },
  };
}
