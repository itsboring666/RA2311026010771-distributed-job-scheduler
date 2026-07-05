export interface JobPayload {
  id: string;
  type: string;
  data: Record<string, any>;
}

export enum JobStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface JobResult {
  jobId: string;
  status: JobStatus;
  result?: Record<string, any>;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}
