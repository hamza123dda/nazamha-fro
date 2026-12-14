import { NextRequest } from "next/server";
import { middleware } from "../../middleware";
import { api, resetAuthFailureGuard } from "../apiClient";
import { appCache } from "../appCache";

const originalFetch = global.fetch;
const replace = jest.fn();
const location = { pathname: "/admin", replace };
const adminCookie = "token=header." + Buffer.from(JSON.stringify({
  user_type: "admin", exp: Math.floor(Date.now() / 1000) + 600,
})).toString("base64url") + ".signature";

function visit(path: string, cookie = adminCookie) {
  return middleware(new NextRequest(new URL(path, "https://app.example.test"), {
    headers: { cookie },
  }));
}

beforeEach(() => {
  location.pathname = "/admin";
  Object.defineProperty(global, "window", { configurable: true, value: { location } });
  replace.mockClear();
  resetAuthFailureGuard();
});

afterEach(() => {
  Reflect.deleteProperty(global, "window");
  global.fetch = originalFetch;
  appCache.clear();
});

test("server-rendered metadata can fetch settings using an absolute URL", async () => {
  Reflect.deleteProperty(global, "window");
  global.fetch = jest.fn(async () => Response.json({}));
  await api.get("/settings");
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringMatching(/^https?:\/\/.+\/settings$/), expect.anything(),
  );
});

test("login, session checks, CSRF and admin writes use the same browser origin", async () => {
  global.fetch = jest.fn(async () => Response.json({ csrfToken: "test-csrf" }));
  await api.post("/auth/admin-login", {});
  await api.get("/auth/me");
  await api.patch("/settings", {});
  const calls = jest.mocked(global.fetch).mock.calls;
  expect(calls.map(([url]) => url)).toEqual([
    "/api/auth/admin-login", "/api/auth/me", "/api/csrf-token", "/api/settings",
  ]);
  for (const [, init] of calls) expect(init?.credentials).toBe("include");
  expect(calls[3][1]?.headers).toMatchObject({ "x-csrf-token": "test-csrf" });
});

test("a rejected unexpired admin session reaches login exactly once and never resolves as data", async () => {
  appCache.set("teacher:me", { is_admin: true });
  global.fetch = jest.fn(async () => new Response(null, { status: 401 }));
  const request = api.get("/auth/me");
  const duplicate = api.get("/auth/me");
  await expect(request).rejects.toMatchObject({ status: 401 });
  await expect(duplicate).rejects.toMatchObject({ status: 401 });
  await expect(api.get("/teachers")).rejects.toMatchObject({ status: 401 });
  expect(appCache.get("teacher:me")).toBeNull();
  expect(replace).toHaveBeenCalledTimes(1);
  const target = replace.mock.calls[0][0];
  expect(target).toBe("/admin/login?expired=1");
  expect(visit(target).headers.get("location")).toBeNull();
  expect(visit("/admin/teachers?expired=1", "").headers.get("location")).toBe("https://app.example.test/admin/login");
  expect(visit("/admin/login").headers.get("location")).toBe("https://app.example.test/admin");
});

test("invalid credentials and outages do not trigger a redirect", async () => {
  location.pathname = "/admin/login";
  global.fetch = jest.fn(async () => new Response(null, { status: 401 }));
  await expect(api.post("/auth/admin-login", {})).rejects.toMatchObject({ status: 401 });
  location.pathname = "/admin";
  global.fetch = jest.fn(async () => new Response(null, { status: 503 }));
  await expect(api.get("/auth/me")).rejects.toMatchObject({ status: 503 });
  expect(replace).not.toHaveBeenCalled();
});

test("a 401 on the CSRF retry also stops at sign-in", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(Response.json({ csrfToken: "first" }))
    .mockResolvedValueOnce(Response.json({ error_code: "EBADCSRFTOKEN" }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ csrfToken: "refreshed" }))
    .mockResolvedValueOnce(new Response(null, { status: 401 }));
  await expect(api.patch("/settings", {})).rejects.toMatchObject({ status: 401 });
  expect(replace).toHaveBeenCalledTimes(1);
  expect(replace).toHaveBeenCalledWith("/admin/login?expired=1");
});
