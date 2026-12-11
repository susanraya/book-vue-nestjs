/**
 * US-001: Sign up with email and password.
 *
 * Covers POST /auth/signup: successful creation, duplicate email rejection, and
 * validation failures for missing/malformed input (AC-001, AC-002, AC-003).
 */
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../../src/app";

describe("us001 signup", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("TC-029 sign up with a new, valid email and password succeeds", async () => {
    const pw = randomUUID();
    const email = "newuser1@example.com";

    const signupResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw });

    expect(signupResponse.status).toBe(201);
    expect(signupResponse.body.user).toMatchObject({ email });

    // The API spec has no /me endpoint, so there is no documented way to confirm the
    // resulting session state from the contract alone; see risk note from the test writer.
    if (signupResponse.body.token) {
      const meResponse = await request(app.getHttpServer())
        .get("/me")
        .set("Authorization", `Bearer ${signupResponse.body.token}`);

      expect(meResponse.status).toBe(200);
      expect(meResponse.body.email).toBe(email);
    } else {
      const meResponse = await request(app.getHttpServer()).get("/me");

      expect(meResponse.status).toBe(401);
    }
  });

  it("TC-031 signup rejected when the email is already registered", async () => {
    const pw1 = randomUUID();
    const pw2 = randomUUID();
    const email = "existing.user@example.com";

    const firstSignup = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw1 });
    expect(firstSignup.status).toBe(201);

    const secondSignup = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email, password: pw2 });

    expect(secondSignup.status).toBe(409);
    expect(secondSignup.body).toMatchObject({
      message: expect.stringMatching(/already registered/i),
    });
  });

  it("TC-033 signup rejected for missing or malformed input", async () => {
    const pw = randomUUID();

    const blankEmailResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email: "", password: pw });

    expect(blankEmailResponse.status).toBe(400);
    expect(blankEmailResponse.body).toMatchObject({
      message: expect.stringMatching(/email.*required/i),
    });

    const blankPasswordResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email: "newuser5@example.com", password: "" });

    expect(blankPasswordResponse.status).toBe(400);
    expect(blankPasswordResponse.body).toMatchObject({
      message: expect.stringMatching(/password.*required/i),
    });

    const malformedEmailResponse = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ email: "not-an-email", password: pw });

    expect(malformedEmailResponse.status).toBe(400);
    expect(malformedEmailResponse.body).toMatchObject({
      message: expect.stringMatching(/email/i),
    });
  });
});
