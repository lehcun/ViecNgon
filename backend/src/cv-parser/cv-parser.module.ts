import { Module } from '@nestjs/common';
import { AiModule } from 'src/ai/ai.module';
import { CloudinaryModule } from 'src/cloudinary/cloudinary.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { CvParserController } from './cv-parser.controller';
import { CvParserService } from './cv-parser.service';

@Module({
  imports: [AiModule, CloudinaryModule, PrismaModule],
  controllers: [CvParserController],
  providers: [CvParserService],
  exports: [CvParserService],
})
export class CvParserModule {}

