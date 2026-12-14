import { AuthService } from "../services/authService";
import { api } from "../apiClient";
import { appCache } from "../appCache";
import { AttendanceQueue } from "../offlineQueue";
jest.mock("../apiClient", () => ({ api: { get: jest.fn() } }));
jest.mock("../appCache", () => ({ appCache: { get: jest.fn(), set: jest.fn() } }));
jest.mock("../offlineQueue", () => ({ AttendanceQueue: { restore: jest.fn() } }));
jest.mock("swr", () => ({ mutate: jest.fn() }));
beforeEach(() => jest.resetAllMocks());
test("strict account checks surface an outage instead of treating it as signed out", async () => {
  const failure = new Error("Network unavailable");
  jest.mocked(api.get).mockRejectedValue(failure);
  await expect(AuthService.getUser({ throwOnError: true })).rejects.toBe(failure);
  expect(appCache.set).not.toHaveBeenCalled();
});
test("existing optional account checks still return null on failure", async () => {
  jest.mocked(api.get).mockRejectedValue(new Error("Network unavailable"));
  await expect(AuthService.getUser()).resolves.toBeNull();
});
test("strict checks preserve a cached super admin account without a new request", async () => {
  const admin = { id: "super", is_admin: true, is_super_admin: true };
  jest.mocked(appCache.get).mockReturnValue(admin);
  await expect(AuthService.getUser({ throwOnError: true })).resolves.toEqual(admin);
  expect(api.get).not.toHaveBeenCalled();
});
test("a successful retry restores and caches the authorized account", async () => {
  const admin = { id: "super", is_admin: true, is_super_admin: true };
  jest.mocked(api.get).mockResolvedValue(admin);
  await expect(AuthService.getUser({ throwOnError: true })).resolves.toEqual(admin);
  expect(api.get).toHaveBeenCalledWith("/auth/me");
  expect(appCache.set).toHaveBeenCalledWith("teacher:me", admin, 300000);
  expect(AttendanceQueue.restore).toHaveBeenCalledWith("super");
});
