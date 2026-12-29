import { Controller, Post, Get, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { DashboardAccessGuard } from '../common/guards/dashboard-access.guard';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

@Controller('api/classes')
@UseGuards(JwtAuthGuard, DashboardAccessGuard)
export class AnnouncementsController {
  constructor(private announcementsService: AnnouncementsService) {}

  @Post(':id/announcements')
  async create(
    @Param('id') classId: string,
    @Body() createAnnouncementDto: CreateAnnouncementDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    const created = await this.announcementsService.create(createAnnouncementDto.message, classId, userId);
    return { announcement: created };
  }

  @Get(':id/announcements')
  async findByClass(@Param('id') classId: string) {
    const announcements = await this.announcementsService.findByClass(classId);
    return { announcements };
  }
}

@Controller('api/announcements')
@UseGuards(JwtAuthGuard)
export class GeneralAnnouncementsController {
  constructor(private announcementsService: AnnouncementsService) {}

  @Get()
  async findForUser(@Request() req: any) {
    const user = req.user;
    
    // If user has a class, get announcements for that class
    if (user?.tuitionClass) {
      const announcements = await this.announcementsService.findByClass(user.tuitionClass);
      return { announcements };
    }
    
    // Otherwise return empty array
    return { announcements: [] };
  }
}
