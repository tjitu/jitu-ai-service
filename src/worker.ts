import { NestFactory } from "@nestjs/core";
import { WorkerAppModule } from "./worker.module";

async function bootstrap() {
  await NestFactory.createApplicationContext(WorkerAppModule);
}

bootstrap();
