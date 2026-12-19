import React from 'react';
import {
  CheckSquare,
  FileText,
  Repeat,
  Target,
  ArrowUpRight,
  ArrowDownLeft,
  HeartPulse,
  Dumbbell,
  GraduationCap,
  BookOpen,
  Lightbulb,
  CalendarClock,
  FolderKanban,
  Award,
  BellRing,
  ShoppingBag,
  Plane,
  Trophy,
  MessageSquareMore,
  Sparkles,
} from 'lucide-react';
import { getRecordCategoryMeta } from '../core/recordCategories';
import { RecordType } from '../types/zero';

export const CategoryIcon: React.FC<{
  type: RecordType;
  className?: string;
}> = ({ type, className = 'w-4 h-4' }) => {
  switch (type) {
    case RecordType.TASK:
      return <CheckSquare className={className} />;
    case RecordType.NOTE:
      return <FileText className={className} />;
    case RecordType.HABIT:
      return <Repeat className={className} />;
    case RecordType.GOAL:
      return <Target className={className} />;
    case RecordType.EXPENSE:
      return <ArrowUpRight className={className} />;
    case RecordType.INCOME:
      return <ArrowDownLeft className={className} />;
    case RecordType.HEALTH:
      return <HeartPulse className={className} />;
    case RecordType.FITNESS:
      return <Dumbbell className={className} />;
    case RecordType.EDUCATION:
      return <GraduationCap className={className} />;
    case RecordType.READING:
      return <BookOpen className={className} />;
    case RecordType.IDEAS:
      return <Lightbulb className={className} />;
    case RecordType.APPOINTMENTS:
      return <CalendarClock className={className} />;
    case RecordType.PROJECTS:
      return <FolderKanban className={className} />;
    case RecordType.SKILLS:
      return <Award className={className} />;
    case RecordType.REMINDERS:
      return <BellRing className={className} />;
    case RecordType.SHOPPING:
      return <ShoppingBag className={className} />;
    case RecordType.TRAVEL:
      return <Plane className={className} />;
    case RecordType.ACHIEVEMENTS:
      return <Trophy className={className} />;
    case RecordType.FOLLOW_UPS:
      return <MessageSquareMore className={className} />;
    case RecordType.GRATITUDE:
      return <Sparkles className={className} />;
    default:
      return <CheckSquare className={className} />;
  }
};

export const CategoryBadge: React.FC<{
  type: RecordType;
  isAr: boolean;
  compact?: boolean;
}> = ({ type, isAr, compact = false }) => {
  const meta = getRecordCategoryMeta(type);
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-semibold"
      style={{
        backgroundColor: `${meta.color}18`,
        color: meta.color,
      }}
    >
      <CategoryIcon type={type} className="w-3 h-3 shrink-0" />
      {!compact && <span>{isAr ? meta.labelAr : meta.labelEn}</span>}
    </span>
  );
};
