import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformResponseInterceptor } from './shared/interfaces/transform-response.interceptor';

async function bootstrap() {
  // Create the NestJS application instance from the root module (AppModule)
  const app = await NestFactory.create(AppModule);

  /**
   * Enable global validation pipe for DTO (Data Transfer Object) validation.
   * - whitelist: removes any properties that are not defined in the DTO
   * - forbidNonWhitelisted: throws an error if extra fields are provided
   * - transform: automatically transform payloads to DTO instances
   * - enableImplicitConversion: allows implicit type conversion (e.g. "123" -> number)
   */
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  /**
   * Swagger configuration for API documentation
   * - Title: "Sell Unic App."
   * - Description: Instructions on using the API
   * - Terms of Service: link to terms & conditions
   * - Server: Defines the base API server URL
   * - Version: Version of the API
   */
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Sell Unic App.')
    .setDescription('Use the base API URL as http://localhost:5000/api/v1')
    .setTermsOfService('http://localhost:5000/api/v1/terms-of-conditons')
    .addServer('http://localhost:5000/api/v1')
    .setVersion('1.0')
    .build();

  // Generate the Swagger document based on the above configuration
  const document = SwaggerModule.createDocument(app, swaggerConfig);

  // Setup the Swagger UI at /api/v1/swagger
  SwaggerModule.setup('/api/v1/swagger', app, document);

  // Middleware placeholder: Cookie Parser (you can add later if required)

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformResponseInterceptor());

  // Set a global prefix for all API routes → all routes will start with "/api/v1"
  app.setGlobalPrefix('/api/v1');

  /**
   * Enable CORS (Cross-Origin Resource Sharing) to allow frontend requests
   * - origin: only allow requests from http://localhost:3000
   * - methods: allow these HTTP methods
   * - credentials: allow cookies and authentication headers
   */
  app.enableCors({
    origin: 'http://localhost:3000',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Start the application on port 5000
  await app.listen(5000);
}

// Call the bootstrap function to start the app
bootstrap();
