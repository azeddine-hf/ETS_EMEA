export interface TestSession {
  id: string;
  language: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
  reservedCount: number;
  availablePlaces: number;
  isFull: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SessionPayload {
  language: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
}

export interface SessionListMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface SessionListResponse {
  data: TestSession[];
  meta: SessionListMeta;
}
