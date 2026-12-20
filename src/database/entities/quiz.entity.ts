import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  JoinColumn,
} from 'typeorm';
import { Class } from './class.entity';
import { User } from './user.entity';

@Entity('quizzes')
export class Quiz {
  @PrimaryColumn('text')
  id: string;

  @Column('text')
  title: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('text', { name: 'class_id' })
  classId: string;

  @Column('text')
  grade: string;

  @Column({ name: 'duration_minutes', default: 15 })
  durationMinutes: number;

  @Column({ name: 'opens_at', type: 'timestamptz', nullable: true })
  opensAt?: Date;

  @Column({ name: 'closes_at', type: 'timestamptz', nullable: true })
  closesAt?: Date;

  @Column({ name: 'is_published', default: false })
  isPublished: boolean;

  @Column({ name: 'shuffle_questions', default: false })
  shuffleQuestions: boolean;

  @Column({ name: 'release_answers_after_submit', default: true })
  releaseAnswersAfterSubmit: boolean;

  @Column({ name: 'max_attempts', default: 1 })
  maxAttempts: number;

  @Column({ name: 'created_by_id', type: 'text', nullable: true })
  createdById?: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => Class)
  @JoinColumn({ name: 'class_id' })
  class: Class;

  @OneToMany(() => Question, (q) => q.quiz)
  questions: Question[];
}

@Entity('questions')
export class Question {
  @PrimaryColumn('text')
  id: string;

  @Column({ name: 'quiz_id', type: 'text' })
  quizId: string;

  @Column('text')
  prompt: string;

  @Column({ name: 'question_type', type: 'text', default: 'single_choice' })
  questionType: string;

  @Column({ type: 'text', nullable: true })
  explanation?: string;

  @Column({ default: 1 })
  marks: number;

  @Column({ name: 'order_index', default: 0 })
  orderIndex: number;

  @ManyToOne(() => Quiz, (q) => q.questions)
  @JoinColumn({ name: 'quiz_id' })
  quiz: Quiz;

  @OneToMany(() => QuizOption, (o) => o.question)
  options: QuizOption[];
}

@Entity('quiz_options')
export class QuizOption {
  @PrimaryColumn('text')
  id: string;

  @Column({ name: 'question_id', type: 'text' })
  questionId: string;

  @Column('text')
  label: string;

  @Column({ name: 'is_correct', default: false })
  isCorrect: boolean;

  @Column({ name: 'order_index', default: 0 })
  orderIndex: number;

  @ManyToOne(() => Question, (q) => q.options)
  @JoinColumn({ name: 'question_id' })
  question: Question;
}

@Entity('quiz_attempts')
@Index(['quizId', 'studentId'])
export class QuizAttempt {
  @PrimaryColumn('text')
  id: string;

  @Column({ name: 'quiz_id', type: 'text' })
  quizId: string;

  @Column({ name: 'student_id', type: 'text' })
  studentId: string;

  @Column({ type: 'text', default: 'in_progress' })
  status: string;

  @Column({ name: 'random_seed', type: 'int', nullable: true })
  randomSeed?: number;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'submitted_at', type: 'timestamptz', nullable: true })
  submittedAt?: Date;

  @Column({ default: 0 })
  score: number;

  @Column({ name: 'max_score', default: 0 })
  maxScore: number;

  @Column({ type: 'float', default: 0 })
  percentage: number;

  @Column({ name: 'tab_switch_count', default: 0 })
  tabSwitchCount: number;

  @ManyToOne(() => Quiz)
  @JoinColumn({ name: 'quiz_id' })
  quiz: Quiz;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'student_id' })
  student: User;

  @OneToMany(() => QuizAnswer, (a) => a.attempt)
  answers: QuizAnswer[];
}

@Entity('quiz_answers')
@Index(['attemptId', 'questionId'], { unique: true })
export class QuizAnswer {
  @PrimaryColumn('text')
  id: string;

  @Column({ name: 'attempt_id', type: 'text' })
  attemptId: string;

  @Column({ name: 'question_id', type: 'text' })
  questionId: string;

  @Column({ name: 'selected_option_id', type: 'text', nullable: true })
  selectedOptionId?: string;

  @Column({ name: 'selected_option_ids', type: 'text', nullable: true })
  selectedOptionIds?: string | null;

  @Column({ name: 'is_correct', type: 'boolean', nullable: true })
  isCorrect?: boolean;

  @Column({ name: 'awarded_marks', default: 0 })
  awardedMarks: number;

  @UpdateDateColumn({ name: 'saved_at', type: 'timestamptz' })
  savedAt: Date;

  @ManyToOne(() => QuizAttempt, (a) => a.answers)
  @JoinColumn({ name: 'attempt_id' })
  attempt: QuizAttempt;
}
