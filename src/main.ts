import { NestFactory, Reflector } from "@nestjs/core";
import { ClassSerializerInterceptor, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.enableCors({
    origin: configService.get("CORS_ORIGIN") || true,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-internal-api-key"],
  });

  if (configService.get("SWAGGER_ENABLED") !== "false") {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("JITU AI Service")
        .setDescription("Internal generation service for UTBK tryout drafts")
        .setVersion("0.1.0")
        .addApiKey(
          { type: "apiKey", name: "x-internal-api-key", in: "header" },
          "internal-api-key",
        )
        .build(),
    );
    SwaggerModule.setup("docs", app, document);
  }

  await app.listen(
    configService.get("PORT") || 3010,
    configService.get<string>("HOST") || "127.0.0.1",
  );
}

bootstrap();
