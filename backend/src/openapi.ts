/**
 * The API's OpenAPI document, the source of the frontend's typed API client.
 *
 * `@nestjs/swagger` reads it from the controllers and their DTO classes;
 * `src/export-openapi.ts` writes it.
 */
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from "@nestjs/swagger";

export function openApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder().setTitle("book vue nestjs").setVersion("1.0.0").build();
  return SwaggerModule.createDocument(app, config);
}
