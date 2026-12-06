import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CandidateService } from './candidate.service';
import {
  createCandidateLanguageHelper,
  deleteCandidateLanguageHelper,
  getFollowedCompaniesHelper,
  replaceCandidateSkillsHelper,
  setDefaultCvFileHelper,
  updateCandidateLanguageHelper,
} from './candidate-engagement.helper';
import {
  getSavedJobIdsHelper,
  getSavedJobsHelper,
  toggleSavedJobHelper,
} from './candidate-saved-jobs.helper';
import {
  CreateLanguageDto,
  ReplaceCandidateSkillsDto,
  UpdateLanguageDto,
} from './dto/skills-languages.dto';

@Injectable()
export class CandidateEngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly candidateService: CandidateService,
  ) {}

  async replaceSkills(userId: string, dto: ReplaceCandidateSkillsDto) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return replaceCandidateSkillsHelper(this.prisma, candidate.maUngVien, dto);
  }

  async createLanguage(userId: string, dto: CreateLanguageDto) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return createCandidateLanguageHelper(this.prisma, candidate.maUngVien, dto);
  }

  async updateLanguage(userId: string, id: string, dto: UpdateLanguageDto) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return updateCandidateLanguageHelper(
      this.prisma,
      candidate.maUngVien,
      id,
      dto,
    );
  }

  async deleteLanguage(userId: string, id: string) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return deleteCandidateLanguageHelper(this.prisma, candidate.maUngVien, id);
  }

  async setDefaultCvFile(userId: string, id: string) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return setDefaultCvFileHelper(this.prisma, candidate.maUngVien, id);
  }

  async getSavedJobs(userId: string) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return getSavedJobsHelper(this.prisma, candidate.maUngVien);
  }

  async getSavedJobIds(userId: string) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return getSavedJobIdsHelper(this.prisma, candidate.maUngVien);
  }

  async toggleSavedJob(userId: string, jobId: string) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return toggleSavedJobHelper(this.prisma, candidate.maUngVien, jobId);
  }

  async getFollowedCompanies(userId: string) {
    const candidate = await this.candidateService.getCandidateByUserId(userId);
    return getFollowedCompaniesHelper(this.prisma, candidate.maUngVien);
  }
}
