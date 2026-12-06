import { Module } from '@nestjs/common';
import { CandidateController } from './candidate.controller';
import { CandidateEngagementController } from './candidate-engagement.controller';
import { CandidateEngagementService } from './candidate-engagement.service';
import { CandidateService } from './candidate.service';
import { CloudinaryModule } from 'src/cloudinary/cloudinary.module';

@Module({
  imports: [CloudinaryModule],
  controllers: [CandidateController, CandidateEngagementController],
  providers: [CandidateService, CandidateEngagementService],
})
export class CandidateModule {}
