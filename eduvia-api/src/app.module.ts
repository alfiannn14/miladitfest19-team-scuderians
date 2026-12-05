import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma.service.js';
import { RegisterModule } from './auth/register/register.module.js';

@Module({
  imports: [RegisterModule],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
