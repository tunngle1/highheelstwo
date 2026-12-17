export interface GetCourseDealPayloadInput {
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  telegramId?: string;
  offerCode?: string;
  productTitle?: string;
  dealCost?: string | number;
  telegramFieldName?: string;
}

export interface GetCourseDealPayload {
  user: {
    email: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    addfields?: Record<string, string>;
  };
  system: {
    refresh_if_exists: number;
    return_payment_link: number;
  };
  deal: {
    offer_code?: string;
    product_title?: string;
    deal_cost?: number;
    deal_status: string;
    deal_is_paid: number;
    deal_comment: string;
  };
}

export interface CreateGetCourseDealResult {
  ok: boolean;
  statusCode: number;
  paymentLink?: string;
  dealId?: string;
  dealNumber?: string;
  gcUserId?: string;
  error?: string;
  gcErrorCode?: unknown;
}

export function resolveGetCourseBaseUrl(accountName?: string): string;
export function isGetCourseApiConfigured(env?: Record<string, string | undefined>): boolean;
export function buildGetCourseDealPayload(input: GetCourseDealPayloadInput): GetCourseDealPayload;
export function encodeGetCourseParams(payload: GetCourseDealPayload): string;
export function createGetCourseDeal(params: {
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  telegramId?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<CreateGetCourseDealResult>;
