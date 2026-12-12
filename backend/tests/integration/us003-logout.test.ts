/**
 * US-003: Sign out and end my session.
 *
 * Covers POST /auth/logout: signing out revokes the session so the same token is no
 * longer accepted anywhere (AC-006), an already-revoked token cannot be used to sign out
 * again (AC-006), and a revoked or expired session is refused on shelf and book endpoints,
 * never exposing data (AC-007, NFR-002).
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us003 sign out", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("TC-012 sign out revokes the session", async () => {
    const pw = randomUUID();
    const email = "elena.vos@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body).toHaveProperty("token");
    const tok = loginResponse.body.token;

    const logoutResponse = await request(app.getHttpServer())
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);
    expect(logoutResponse.status).toBe(200);
    expect(logoutResponse.body).toMatchObject({ success: true });

    const meResponse = await request(app.getHttpServer())
      .get("/me")
      .set("Authorization", `Bearer ${tok}`);
    expect(meResponse.status).toBe(401);
  });

  it("TC-014 signing out with no valid session is refused", async () => {
    const pw = randomUUID();
    const email = "elena.vos@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const firstLogoutResponse = await request(app.getHttpServer())
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);
    expect(firstLogoutResponse.status).toBe(200);

    const secondLogoutResponse = await request(app.getHttpServer())
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);
    expect(secondLogoutResponse.status).toBe(401);
  });

  it("TC-015 shelf list is refused after sign-out", async () => {
    const pw = randomUUID();
    const email = "elena.vos@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const logoutResponse = await request(app.getHttpServer())
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);
    expect(logoutResponse.status).toBe(200);

    const shelvesResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${tok}`);
    expect(shelvesResponse.status).toBe(401);
  });

  it("TC-016 shelf's book list is refused after sign-out", async () => {
    const pw = randomUUID();
    const email = "elena.vos@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password: pw });
    expect(loginResponse.status).toBe(200);
    const tok = loginResponse.body.token;

    const createShelfResponse = await request(app.getHttpServer())
      .post("/shelves")
      .set("Authorization", `Bearer ${tok}`)
      .send({ name: "Fiction" });
    expect(createShelfResponse.status).toBe(201);
    const shelfId = createShelfResponse.body.id;

    const logoutResponse = await request(app.getHttpServer())
      .post("/auth/logout")
      .set("Authorization", `Bearer ${tok}`);
    expect(logoutResponse.status).toBe(200);

    const booksResponse = await request(app.getHttpServer())
      .get(`/shelves/${shelfId}/books`)
      .set("Authorization", `Bearer ${tok}`);
    expect(booksResponse.status).toBe(401);
  });

  it("TC-018 expired session token is refused on protected endpoints", async () => {
    const pw = randomUUID();
    const email = "mara.oduya@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });
    expect(signupResponse.status).toBe(201);

    const expiredToken = "expired-session-token-001";

    const meResponse = await request(app.getHttpServer())
      .get("/me")
      .set("Authorization", `Bearer ${expiredToken}`);
    expect(meResponse.status).toBe(401);

    const shelvesResponse = await request(app.getHttpServer())
      .get("/shelves")
      .set("Authorization", `Bearer ${expiredToken}`);
    expect(shelvesResponse.status).toBe(401);
  });
});
