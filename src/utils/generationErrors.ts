import type {LessonReview} from './lessonReview';
export class InvalidGenerationError extends Error {
  visualIssues?: Array<{ path: Array<string | number>; code: string; message?: string }>;
  repairableGraph?: boolean;
}
export class LessonQualityError extends InvalidGenerationError { constructor(public review:LessonReview){super('Lesson did not pass review.');} }
export class LessonReviewTimeoutError extends Error {}
export class ProviderConfigurationError extends Error {}

export function generationFailure(error: any) {
  const status = Number(error?.status || error?.code);
  const message = String(error?.message || '').toLowerCase();
  if (error instanceof ProviderConfigurationError) return { status: 503, code: 'PROVIDER_CONFIG', error: 'AI generation settings are incomplete. The app owner needs to check the provider configuration.' };
  if (status === 402) return { status: 503, code: 'PROVIDER_BILLING', error: 'The AI provider requires available credits or billing setup. The app owner needs to check the provider account.' };
  if (error instanceof LessonQualityError) return {status:502,code:'QUALITY_REVIEW',error:'This lesson did not pass its visual and interaction checks. Your previous work is safe. Try another question or generate again.'};
  if(error instanceof LessonReviewTimeoutError)return{status:504,code:'REVIEW_TIMEOUT',error:'The visual was generated, but its quality review took too long. Your previous work is safe. Please try again.'};
  if (error instanceof InvalidGenerationError) return { status: 502, code: 'INVALID_GENERATION', error: 'The AI returned an incomplete visual. Your previous work is safe. Try generating again.' };
  if (status === 401 || status === 403 || message.includes('api_key') || message.includes('permission_denied')) return { status: 503, code: 'PROVIDER_AUTH', error: 'AI generation is not configured correctly. The app owner needs to check the selected AI provider’s key and permissions.' };
  if (status === 429 || message.includes('resource_exhausted')) return { status: 429, code: 'PROVIDER_QUOTA', error: 'The AI service has reached its request or usage limit. Please try again later.' };
  if (status === 404 || message.includes('not found') || message.includes('not supported')) return { status: 503, code: 'MODEL_UNAVAILABLE', error: 'The configured AI models are unavailable. The app owner needs to check the model settings.' };
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError' || status === 504 || message.includes('timeout') || message.includes('timed out')) return { status: 504, code: 'PROVIDER_TIMEOUT', error: 'The AI service took too long to respond. Your previous work is safe. Please try again.' };
  if (status === 400) return { status: 502, code: 'PROVIDER_REQUEST', error: 'The AI service could not accept this generation request. Try a shorter question; if it continues, the app owner needs to check the generation settings.' };
  return { status: 503, code: 'PROVIDER_UNAVAILABLE', error: 'The AI service is temporarily unavailable. Your previous work is safe. Please try again shortly.' };
}
