import { Injectable, NotFoundException, Query } from '@nestjs/common';
import { CreateReportDto } from './dto/create-report.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Report } from './entities/report.entity';
import { ILike, Repository } from 'typeorm';
import { UsersService } from 'src/users/users.service';
import { User } from 'src/users/entities/user.entity';
import { REPORT_STATUSES } from '@app/common';
import { FilterReportDto } from './dto/filter-report.dto';
import { ReportImage } from 'src/report_images/entities/report_image.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report)
    private readonly reportRepository: Repository<Report>,
    private readonly userService: UsersService,
    @InjectRepository(ReportImage)
    private readonly reportImageRepository: Repository<ReportImage>,
  ) {}

  async create(
    user: User,
    body: CreateReportDto,
    files: Express.Multer.File[],
  ) {
    const { reason, reportedUserId } = body;
    const reportedUser = await this.userService.findBy({
      where: { id: reportedUserId },
    });
    if (!reportedUser) throw new NotFoundException('Reported user not found');

    const report = await this.reportRepository.save({
      reportedUser: { id: reportedUser.id },
      reportedBy: { id: user.id },
      reason,
    });

    if (files && files.length > 0) {
      const imageEntities = files.map((file) =>
        this.reportImageRepository.create({
          report,
          image_url: file.path,
        }),
      );
      await this.reportImageRepository.save(imageEntities);
    }

    return report;
  }

  // Admin fetches all reports
  async getAllReports(query: FilterReportDto) {
    const { search, page, perPage } = query;
    const skip = (page - 1) * perPage;
    const filters = search
      ? [
          { reportedUser: { name: ILike(`%${search}%`) } },
          { reportedUser: { email: ILike(`%${search}%`) } },
          { reportedUser: { phone_number: ILike(`%${search}%`) } },
          { reportedBy: { name: ILike(`%${search}%`) } },
          { reportedBy: { email: ILike(`%${search}%`) } },
          { reportedBy: { phone_number: ILike(`%${search}%`) } },
        ]
      : {}; // If no search, filter only by isAdmin
    const [results, count] = await this.reportRepository.findAndCount({
      where: filters,
      relations: ['reportedUser', 'reportedBy', 'images'],
      order: { created_at: 'DESC' },
      take: perPage,
      skip,
      withDeleted: true,
      select: {
        reportedBy: {
          id: true,
          name: true,
          email: true,
          profile_pic: true,
        },
        reportedUser: {
          id: true,
          name: true,
          email: true,
          profile_pic: true,
        },
        images: true,
      },
    });
    return {
      results,
      count,
    };
  }

  async getAllReportsByUserId(userId: number) {
    const results = await this.reportRepository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.reportedBy', 'reportedBy')
      .leftJoinAndSelect('report.reportedUser', 'reportedUser')
      .leftJoinAndSelect('report.images', 'images')
      .where('reportedBy.id = :userId', { userId })
      .orderBy('report.created_at', 'DESC')
      .withDeleted() // includes soft-deleted if your entity has soft delete enabled
      .select([
        'report.id',
        'report.reason',
        'report.created_at',
        'report.status',
        'reportedBy.id',
        'reportedBy.name',
        'reportedBy.email',
        'reportedBy.profile_pic',
        'reportedUser.id',
        'reportedUser.name',
        'reportedUser.email',
        'reportedUser.profile_pic',
      ])
      .getMany();

    return { results };
  }

  async approved(id: number) {
    const report = await this.reportRepository.findOne({
      where: { id, status: REPORT_STATUSES.PENDING },
      relations: ['reportedUser'],
    });
    if (!report) throw new NotFoundException('Report not found');
    const [updatedReport, user] = await Promise.all([
      this.reportRepository.save({
        ...report,
        status: REPORT_STATUSES.SUSPENDED,
      }),
      this.userService.saveUser({ ...report.reportedUser, status: false }),
    ]);
    return updatedReport;
  }

  async reject(id: number) {
    const report = await this.reportRepository.findOne({
      where: { id, status: REPORT_STATUSES.PENDING },
    });
    if (!report) throw new NotFoundException('Report not found');
    return await this.reportRepository.save({
      ...report,
      status: REPORT_STATUSES.REJECTED,
    });
  }
}
