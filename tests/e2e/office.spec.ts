import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";

test("two members share a durable office and optional real local media", async ({ page, browser }) => {
  const ignoreHTTPSErrors = process.env.NODAL_TEST_HTTPS === "1";
  const password = randomBytes(24).toString("base64url");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/office");
  const displayName = page.getByLabel("ชื่อที่แสดง");
  await expect(displayName).toBeVisible({ timeout: 15000 });
  await displayName.fill("Pilot Owner");
  const username = page.getByLabel("ชื่อผู้ใช้", { exact: true });
  await username.fill("pilot owner");
  await expect.poll(() => username.evaluate((input) => (input as HTMLInputElement).validity.patternMismatch)).toBe(true);
  await username.fill("pilot-owner");
  await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
  await page.getByRole("button", { name: "สร้างบัญชีเจ้าของทีม" }).click();
  await expect(page.getByRole("heading", { name: "Shared Office" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "สร้างรหัสเชิญ" }).click();
  const invite = await page.locator(".office-invite textarea").inputValue();
  await page.getByRole("button", { name: "ซ่อนรหัส" }).click();

  const second = await browser.newContext({ ignoreHTTPSErrors });
  const member = await second.newPage();
  await member.goto("/office");
  await member.getByRole("button", { name: "มีรหัสเชิญเข้าทีม" }).click();
  await member.getByLabel("ชื่อที่แสดง").fill("Pilot Member");
  await member.getByLabel("ชื่อผู้ใช้", { exact: true }).fill("pilot_member");
  await member.getByLabel("รหัสผ่าน", { exact: true }).fill(randomBytes(24).toString("base64url"));
  await member.getByLabel("รหัสเชิญ", { exact: true }).fill(invite);
  await member.getByRole("button", { name: "เข้าร่วมทีม", exact: true }).click();
  await expect(member.getByRole("heading", { name: "Shared Office" })).toBeVisible();
  await expect(page.locator(".office-person")).toHaveCount(2, { timeout: 15000 });
  await expect(member.getByRole("button", { name: "สร้างรหัสเชิญ" })).toHaveCount(0);

  await page.getByRole("button", { name: /^Lounge/ }).click();
  await member.getByRole("button", { name: /^Lounge/ }).click();
  await expect(page.locator(".office-person")).toHaveCount(2, { timeout: 15000 });
  const map = page.getByRole("application", { name: "แผนผังห้อง" });
  const position = page.getByRole("status").filter({ hasText: "ตำแหน่งของคุณ" });
  const remoteOwner = member.locator(".office-person").filter({ hasText: "Pilot Owner" });
  await page.getByRole("link", { name: "เปิด Engineering signals" }).focus();
  await page.keyboard.press("Tab");
  await expect(map).toBeFocused();
  await expect(map).toHaveAccessibleDescription(/ใช้ปุ่มลูกศรเพื่อย้ายตำแหน่ง/);
  await page.keyboard.press("ArrowRight");
  await expect(position).toHaveText("ตำแหน่งของคุณ 55%, 50%");
  await expect(remoteOwner).toHaveAttribute("style", /left:\s*55%/);
  await page.keyboard.press("ArrowUp");
  await expect(position).toHaveText("ตำแหน่งของคุณ 55%, 45%");
  await expect(remoteOwner).toHaveAttribute("style", /top:\s*45%/);
  await page.keyboard.press("Tab");
  await expect(map).not.toBeFocused();
  const mapSize = await map.boundingBox();
  if (!mapSize) throw new Error("Office map is hidden");
  await map.click({ position: { x: Math.round(mapSize.width / 4), y: Math.round(mapSize.height * 3 / 4) } });
  await expect(position).toHaveText("ตำแหน่งของคุณ 25%, 75%");
  await expect(remoteOwner).toHaveAttribute("style", /left:\s*25%;\s*top:\s*75%/);
  await page.getByLabel("ข้อความ", { exact: true }).fill("Shared room message");
  await page.getByRole("button", { name: "ส่งข้อความ" }).click();
  await expect(member.getByText("Shared room message", { exact: true })).toBeVisible({ timeout: 15000 });

  await page.route("**/api/office/state", (route) => route.abort("failed"));
  await expect(page.getByText("การเชื่อมต่อขาดหาย", { exact: true })).toBeVisible({ timeout: 10000 });
  await page.unroute("**/api/office/state");
  await expect(page.getByText("เชื่อมต่อ · อัปเดตทุก 2 วินาที", { exact: true })).toBeVisible({ timeout: 15000 });
  await page.route("**/api/office/state", (route) => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }),
  }));
  await expect(page.getByText("การเชื่อมต่อขาดหาย", { exact: true })).toBeVisible({ timeout: 10000 });
  await page.unroute("**/api/office/state");
  await expect(page.getByText("เชื่อมต่อ · อัปเดตทุก 2 วินาที", { exact: true })).toBeVisible({ timeout: 15000 });
  await page.route("**/api/office/state", (route) => route.fulfill({
    status: 200, contentType: "text/html", body: "<html>temporarily unavailable</html>",
  }));
  await expect(page.getByText("การเชื่อมต่อขาดหาย", { exact: true })).toBeVisible({ timeout: 10000 });
  await page.unroute("**/api/office/state");
  await expect(page.getByText("เชื่อมต่อ · อัปเดตทุก 2 วินาที", { exact: true })).toBeVisible({ timeout: 15000 });

  if (process.env.NODAL_TEST_MEDIA === "1") {
    await test.step(`LiveKit over ${ignoreHTTPSErrors ? "WSS" : "WS"} sends audio and video to a second browser`, async () => {
      let signalingOrigin: string | undefined;
      member.on("websocket", (socket) => {
        const url = new URL(socket.url());
        if (url.pathname === "/rtc" || url.pathname === "/rtc/v1") signalingOrigin = url.origin;
      });

      await page.getByRole("button", { name: "เข้าร่วมเสียง / วิดีโอ" }).click();
      await member.getByRole("button", { name: "เข้าร่วมเสียง / วิดีโอ" }).click();
      await expect(page.locator(".office-call-members")).toHaveText("connected · 2 คนในการสนทนา", { timeout: 30000 });
      await expect(member.locator(".office-call-members")).toHaveText("connected · 2 คนในการสนทนา", { timeout: 30000 });
      expect(signalingOrigin).toBe(ignoreHTTPSErrors ? "wss://127.0.0.1:3413" : "ws://127.0.0.1:7880");
      await expect(member.locator(".lk-grid-layout")).toHaveAttribute("data-lk-pagination", "false");

      const microphone = page.locator('button[data-lk-source="microphone"]');
      const camera = page.locator('button[data-lk-source="camera"]');
      await expect(microphone).toHaveAttribute("aria-pressed", "false");
      await expect(camera).toHaveAttribute("aria-pressed", "false");
      await microphone.click();
      await camera.click();
      await expect(microphone).toHaveAttribute("aria-pressed", "true");
      await expect(camera).toHaveAttribute("aria-pressed", "true");

      await expect.poll(() => member.locator(".office-call audio").evaluateAll((audio) => audio.some((element) => {
        if (!(element instanceof HTMLAudioElement) || element.currentTime <= 0) return false;
        const stream = element.srcObject;
        return stream instanceof MediaStream && stream.getAudioTracks().some((track) => track.readyState === "live" && !track.muted);
      })), { timeout: 15000, message: "The second browser plays the remote audio track" }).toBe(true);
      const remoteCamera = member.locator('video[data-lk-local-participant="false"][data-lk-source="camera"]');
      await member.bringToFront();
      await remoteCamera.scrollIntoViewIfNeeded({ timeout: 12000 });
      await expect(remoteCamera).toBeInViewport();
      await expect.poll(() => remoteCamera.evaluate((video: HTMLVideoElement) => ({
        multipleFrames: video.getVideoPlaybackQuality().totalVideoFrames >= 2,
        readyState: video.readyState,
        paused: video.paused,
        width: video.videoWidth,
        visibility: document.visibilityState,
      })), { timeout: 15000, message: "The second browser decodes frames from the visible remote camera" })
        .toMatchObject({ multipleFrames: true });

      const desktopViewport = member.viewportSize();
      await member.setViewportSize({ width: 375, height: 844 });
      await expect.poll(() => member.locator(".lk-control-bar").evaluate((toolbar) => ({
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        toolbarOverflow: toolbar.scrollWidth > toolbar.clientWidth || toolbar.scrollHeight > toolbar.clientHeight,
      })), { message: "Call controls fit a mobile viewport" }).toEqual({ pageOverflow: false, toolbarOverflow: false });
      if (desktopViewport) await member.setViewportSize(desktopViewport);

      const leave = page.getByRole("button", { name: "ออกจากการสนทนา", exact: true });
      const callLayout = await page.locator(".office-call").evaluate((call) => ({
        toolbarBottom: call.querySelector(".lk-control-bar")?.getBoundingClientRect().bottom ?? Infinity,
        actionsTop: call.querySelector(".office-call-actions")?.getBoundingClientRect().top ?? -Infinity,
      }));
      expect(callLayout.toolbarBottom, "The call toolbar must leave room for the office call actions").toBeLessThanOrEqual(callLayout.actionsTop);
      await leave.click({ timeout: 10000 });
      await expect(page.locator(".office-call")).toHaveCount(0);
      await expect(member.locator(".office-call-members")).toHaveText("connected · 1 คนในการสนทนา", { timeout: 15000 });
    });
  }
  await page.reload();
  await expect(page.getByRole("heading", { name: "Shared Office" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lounge", exact: true })).toBeVisible();
  await expect(position).toHaveText("ตำแหน่งของคุณ 25%, 75%");
  await expect(page.getByText("Shared room message", { exact: true })).toBeVisible({ timeout: 15000 });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: "/tmp/nodal-office-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "/tmp/nodal-office-mobile.png" });
  await member.goto("/engineering");
  await expect(member.getByRole("button", { name: "Owner approval required" })).toBeDisabled();
  await page.goto("/engineering");
  await page.getByRole("button", { name: "Approve decision" }).click();
  await expect(page.getByText("บันทึกการอนุมัติของคุณแล้ว", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Approved for sync" })).toBeDisabled();
  const guest = await browser.newContext({ ignoreHTTPSErrors });
  expect((await guest.request.get(new URL("/api/workspace", page.url()).toString())).status()).toBe(401);
  await guest.close();
  await page.getByRole("button", { name: "Organization graph", exact: true }).click();
  await expect(page.getByRole("img", { name: "Engineering room organization graph" })).toHaveCount(1);
  expect(errors).toEqual([]);
  await second.close();
});
