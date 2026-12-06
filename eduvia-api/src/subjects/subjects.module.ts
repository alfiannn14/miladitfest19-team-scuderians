import { Module } from '@nestjs/common';
import { SubjectsController } from './subjects.controller.js';
import { SubjectCatalogService } from './subjects.service.js';
import { PrismaService } from '../prisma.service.js';

@Module({
  controllers: [SubjectsController],
  providers: [SubjectCatalogService, PrismaService],
})
export class SubjectCatalogModule {}
