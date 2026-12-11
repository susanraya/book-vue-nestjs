/**
 * US-002: Sign in to my account.
 *
 * Covers POST /auth/login and GET /me end to end: a correct sign-in opens a usable
 * session (AC-004), and a failed sign-in (unregistered email or wrong password) is
 * rejected with the same generic failure message, naming no field (AC-005, NFR-003).
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us002 sign in", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("TC-007 correct email and password signs in and opens a session", async () => {
    const pw = randomUUID();
    const email = "alice@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body).toHaveProperty("token");
    expect(typeof loginResponse.body.token).toBe("string");
    const tok = loginResponse.body.token;

    const meResponse = await request(app.getHttpServer())
      .get("/me")
      .set("Authorization", `Bearer ${tok}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.email).toBe(email);

    const shelvesResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);

    expect(shelvesResponse.status).toBe(200);
    expect(Array.isArray(shelvesResponse.body)).toBe(true);
  });

  it("TC-009 sign-in with an unregistered email fails with a generic message", async () => {
    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: "ghost@example.com", password: "AnyPass123!" });

    expect(loginResponse.status).toBe(401);
    expect(loginResponse.body).not.toHaveProperty("token");
    expect(loginResponse.body).toHaveProperty("message");
    expect(loginResponse.body.message).not.toMatch(/email/i);
    expect(loginResponse.body.message).not.toMatch(/password/i);
    expect(loginResponse.body.message).not.toMatch(/regist/i);
  });

  it("TC-010 sign-in with a wrong password fails with the same generic message", async () => {
    const pw = randomUUID();
    const email = "alice@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const unregisteredResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: "ghost@example.com", password: "AnyPass123!" });
    expect(unregisteredResponse.status).toBe(401);

    const wrongPasswordResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: "WrongPass999" });

    expect(wrongPasswordResponse.status).toBe(401);
    expect(wrongPasswordResponse.body).not.toHaveProperty("token");
    expect(wrongPasswordResponse.body.message).toBe(unregisteredResponse.body.message);
  });
});
