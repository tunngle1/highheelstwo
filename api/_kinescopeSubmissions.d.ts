export interface InitKinescopeUploadInput {
  filename: string;
  filesize: number;
  title?: string;
  description?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}

export interface InitKinescopeUploadResult {
  ok: boolean;
  statusCode: number;
  videoId?: string;
  uploadEndpoint?: string;
  parentId?: string;
  error?: string;
}

export interface KinescopeVideoInfoResult {
  ok: boolean;
  statusCode: number;
  videoId?: string;
  status?: string;
  embedUrl?: string;
  playUrl?: string;
  title?: string;
  durationSeconds?: number;
  posterUrl?: string;
  error?: string;
}

export function resolveKinescopeSubmissionsParentId(params: {
  token: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<string>;

export function initKinescopeTusUpload(
  params: InitKinescopeUploadInput
): Promise<InitKinescopeUploadResult>;

export interface KinescopeVideoListItem {
  videoId: string;
  title: string;
  description: string;
  durationSeconds?: number;
  status: string;
  embedUrl: string;
  playUrl: string;
  posterUrl?: string;
  createdAt?: string;
  folderId?: string;
  projectId?: string;
}

export interface ListKinescopeVideosResult {
  ok: boolean;
  statusCode: number;
  videos: KinescopeVideoListItem[];
  submissionsFolderId?: string;
  error?: string;
}

export function fetchKinescopeVideoInfo(params: {
  videoId: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<KinescopeVideoInfoResult>;

export function listKinescopeVideos(params?: {
  perPage?: number;
  projectId?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<ListKinescopeVideosResult>;
