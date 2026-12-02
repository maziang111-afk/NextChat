/** @jest-environment node */

import { jest } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { OpenaiPath } from "../app/constant";
import { ACCOUNT_CHAT_HEADER } from "../app/config/site";
import { register, usesAccountRelay } from "../app/api/account/new-api";
import { nowSeconds, writeAccountSession } from "../app/api/account/session";
import { authOpenAI } from "../app/api/auth";
import { POST } from "../app/api/account/[action]/route";
import { accountRequest } from "../app/store/account";

describe("New API account contract", () => {
  it("accepts a slow email confirmation through the public registration route", async () => {
    const previous = process.env.ACCOUNT_SESSION_SECRET;
    process.env.ACCOUNT_SESSION_SECRET = "a".repeat(64);
    jest.useFakeTimers();
    const request = jest.spyOn(globalThis, "fetch").mockImplementationOnce(
      (_url, init) =>
        new Promise<Response>((resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
          setTimeout(() => resolve(Response.json({ success: true })), 12_000);
        }),
    );
    try {
      const origin = "https://preview.example.com";
      const req = new NextRequest(origin + "/api/account/send-code", {
        method: "POST",
        headers: {
          host: "preview.example.com",
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: " Reader+Test@Example.ORG " }),
      });
      const operation = POST(req, { params: { action: "send-code" } });
      await jest.advanceTimersByTimeAsync(12_001);
      const response = await operation;
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ success: true });
      expect(request).toHaveBeenCalledTimes(1);
      const url = new URL(String(request.mock.calls[0][0]));
      expect(url.pathname).toBe("/api/verification");
      expect(url.searchParams.get("email")).toBe("reader+test@example.org");
    } finally {
      request.mockRestore();
      jest.useRealTimers();
      if (previous === undefined) delete process.env.ACCOUNT_SESSION_SECRET;
      else process.env.ACCOUNT_SESSION_SECRET = previous;
    }
  });

  it("handles an unconfirmed delivery and preserves the gateway rate-limit message", async () => {
    const request = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Gateway Timeout", { status: 504 }))
      .mockRejectedValueOnce(new TypeError("network error"))
      .mockResolvedValueOnce(
        Response.json({ error: "操作过于频繁，请稍后再试。" }, { status: 429 }),
      );
    try {
      const send = () =>
        accountRequest("send-code", { email: "reader@example.org" });
      await expect(send()).rejects.toThrow("请先查看收件箱");
      await expect(send()).rejects.toThrow("请先查看收件箱");
      await expect(send()).rejects.toThrow("操作过于频繁");
      expect(request).toHaveBeenCalledTimes(3);
    } finally {
      request.mockRestore();
    }
  });

  it("sends the upstream verification_code field", async () => {
    const request = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ success: true }));
    try {
      await register({
        username: "sample-user",
        email: "sample@example.com",
        password: "fixture-password",
        verification: "example",
      });
      const [url, options] = request.mock.calls[0];
      expect(String(url)).toMatch(/\/api\/user\/register$/);
      expect(JSON.parse(String(options?.body))).toEqual({
        username: "sample-user",
        email: "sample@example.com",
        password: "fixture-password",
        verification_code: "example",
      });
    } finally {
      request.mockRestore();
    }
  });

  it("accepts the configured relay root and rejects other upstream hosts", () => {
    const before = process.env.NEW_API_ACCOUNT_ORIGIN;
    process.env.NEW_API_ACCOUNT_ORIGIN = "https://relay.example.com";
    try {
      expect(usesAccountRelay("https://relay.example.com")).toBe(true);
      expect(usesAccountRelay("https://relay.example.com/v1/")).toBe(true);
      expect(usesAccountRelay("https://other.example.com")).toBe(false);
      expect(usesAccountRelay("https://relay.example.com/unrelated")).toBe(
        false,
      );
    } finally {
      if (before === undefined) delete process.env.NEW_API_ACCOUNT_ORIGIN;
      else process.env.NEW_API_ACCOUNT_ORIGIN = before;
    }
  });

  it("rejects an older account's chat after the browser signs in to another", async () => {
    const settings = {
      BASE_URL: "https://relay.example.com",
      NEW_API_ACCOUNT_ORIGIN: "https://relay.example.com",
      ACCOUNT_SESSION_SECRET: "a".repeat(64),
    };
    const previous = Object.keys(settings).map(
      (key) => [key, process.env[key]] as const,
    );
    Object.assign(process.env, settings);
    const upstream = jest.spyOn(globalThis, "fetch");

    try {
      const response = await writeAccountSession(new NextResponse(), {
        id: 52,
        username: "second",
        sid: "fixture-session",
        access: "fixture-access",
        refresh: "fixture-refresh",
        accessExpires: nowSeconds() + 3600,
        expires: nowSeconds() + 7200,
        chatKey: "sk-fixture-key",
      });
      const [cookie] = response.cookies.getAll();
      const request = new NextRequest(
        "https://site.example.com/api/openai/v1/chat/completions",
        { headers: { [ACCOUNT_CHAT_HEADER]: "51" } },
      );
      request.cookies.set(cookie.name, cookie.value);

      await expect(authOpenAI(request, OpenaiPath.ChatPath)).resolves.toEqual({
        error: true,
        msg: "账号已切换，请刷新后重试。",
        status: 401,
      });
      expect(upstream).not.toHaveBeenCalled();
    } finally {
      upstream.mockRestore();
      for (const [key, value] of previous) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});
