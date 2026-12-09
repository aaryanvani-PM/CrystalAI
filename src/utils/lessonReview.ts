import {z} from 'zod';
export const lessonReviewSchema=z.strictObject({
  summary:z.string().trim().min(1).max(240),
  issues:z.array(z.strictObject({category:z.enum(['structure','labels','facts','interaction','consistency']),severity:z.enum(['blocking','advisory']),detail:z.string().trim().min(1).max(240),fix:z.string().trim().min(1).max(240)})).max(6),
});
export type LessonReview=z.infer<typeof lessonReviewSchema>;
/** A reviewer cannot waive a defect it classified as factual or contradictory. */
export function normalizeReview(review:LessonReview):LessonReview{return{...review,issues:review.issues.map(issue=>['facts','consistency'].includes(issue.category)?{...issue,severity:'blocking'}:issue)};}
export const qualityRecordSchema=z.strictObject({reviewer:z.literal('model'),scope:z.enum(['rendered-frames-and-contract','model-and-contract']),rounds:z.number().int().min(1).max(2),repaired:z.boolean(),frames:z.number().int().min(0).max(3),result:lessonReviewSchema,initialIssues:lessonReviewSchema.shape.issues});
export type QualityRecord=z.infer<typeof qualityRecordSchema>;
