import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ClassesModule } from './classes/classes.module';
import { AnnouncementsModule } from './classes/announcements.module';
import { AssignmentsModule } from './assignments/assignments.module';
import { NotesModule } from './notes/notes.module';
import { VideosModule } from './videos/videos.module';
import { PaymentsModule } from './payments/payments.module';
import { UsersModule } from './users/users.module';
import { PapersModule } from './papers/papers.module';
import { NotificationsModule } from './notifications/notifications.module';
import { StatsModule } from './stats/stats.module';
import { AdminModule } from './admin/admin.module';
import { MessagesModule } from './messages/messages.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { PingModule } from './ping/ping.module';

// Entity imports
import { User } from './database/entities/user.entity';
import { Class } from './database/entities/class.entity';
import { Assignment } from './database/entities/assignment.entity';
import { Submission } from './database/entities/submission.entity';
import { Note } from './database/entities/note.entity';
import { Video } from './database/entities/video.entity';
import { Payment } from './database/entities/payment.entity';
import { Paper } from './database/entities/paper.entity';
import { Notification } from './database/entities/notification.entity';
import { Quiz, Question, QuizOption, QuizAttempt, QuizAnswer } from './database/entities/quiz.entity';
import { Announcement } from './database/entities/announcement.entity';
import { Message } from './database/entities/message.entity';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: {
        fallthrough: true,
      },
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: () => {
        const dbType = (process.env.DB_TYPE || 'postgres') as 'postgres' | 'mysql';
        const baseConfig = {
          entities: [
            User,
            Class,
            Assignment,
            Submission,
            Note,
            Video,
            Payment,
            Paper,
            Notification,
            Announcement,
            Message,
            Quiz,
            Question,
            QuizOption,
            QuizAttempt,
            QuizAnswer,
          ],
          synchronize: false,
          autoLoadEntities: true,
          logging: process.env.DB_LOGGING === 'true',
        };

        if (dbType === 'postgres') {
          return {
            ...baseConfig,
            type: 'postgres' as const,
            url: process.env.DATABASE_URL,
            ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
            extra: {
              max: 2,
              connectionTimeoutMillis: 8000,
              idleTimeoutMillis: 30000,
            },
          };
        }

        return {
          ...baseConfig,
          type: 'mysql' as const,
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '3306'),
          username: process.env.DB_USER || 'root',
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME || 'mydb',
        };
      },
    }),
    AuthModule,
    AnnouncementsModule,
    ClassesModule,
    AssignmentsModule,
    NotesModule,
    VideosModule,
    PaymentsModule,
    UsersModule,
    PapersModule,
    NotificationsModule,
    StatsModule,
    AdminModule,
    MessagesModule,
    PingModule,
    QuizzesModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }