import axios, { AxiosInstance, AxiosError } from 'axios';
import { PublicClientApplication } from '@azure/msal-browser';
import { apiScopes } from './authConfig';
import type {
  AppInsightsInstance,
  Trace,
  TraceFilters,
  TraceAnalysis,
  BatchDiagnostics,
  PaginatedResponse,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

class ApiClient {
  private client: AxiosInstance;
  private msalInstance: PublicClientApplication | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use(
      async (config) => {
        const token = await this.getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Handle unauthorized - redirect to login
          window.location.href = '/';
        }
        return Promise.reject(error);
      }
    );
  }

  setMsalInstance(instance: PublicClientApplication) {
    this.msalInstance = instance;
  }

  private async getAccessToken(): Promise<string | null> {
    if (!this.msalInstance) return null;

    const accounts = this.msalInstance.getAllAccounts();
    if (accounts.length === 0) return null;

    try {
      const response = await this.msalInstance.acquireTokenSilent({
        ...apiScopes,
        account: accounts[0],
      });
      return response.accessToken;
    } catch {
      // If silent acquisition fails, return null and let interceptor handle it
      return null;
    }
  }

  // Health check
  async healthCheck(): Promise<{ status: string }> {
    const response = await this.client.get('/api/health');
    return response.data;
  }

  // Application Insights instances
  async getInstances(): Promise<AppInsightsInstance[]> {
    const response = await this.client.get('/api/insights/instances');
    return response.data;
  }

  async connectToInstance(instanceId: string): Promise<{ connected: boolean }> {
    const response = await this.client.post(`/api/insights/${instanceId}/connect`);
    return response.data;
  }

  // Traces
  async getTraces(
    filters: TraceFilters,
    page = 1,
    pageSize = 50
  ): Promise<PaginatedResponse<Trace>> {
    const response = await this.client.get('/api/traces', {
      params: {
        ...filters,
        startTime: filters.timeRange.start,
        endTime: filters.timeRange.end,
        page,
        pageSize,
      },
    });
    return response.data;
  }

  async getTrace(operationId: string): Promise<Trace> {
    const response = await this.client.get(`/api/traces/${operationId}`);
    return response.data;
  }

  // Analysis
  async analyzeTrace(operationId: string): Promise<TraceAnalysis> {
    const response = await this.client.post(`/api/traces/${operationId}/analyze`);
    return response.data;
  }

  // Diagnostics
  async runBatchDiagnostics(params: {
    instanceId: string;
    timeRange: { start: string; end: string };
    filters?: Partial<TraceFilters>;
    sampleSize?: number;
  }): Promise<BatchDiagnostics> {
    const response = await this.client.post('/api/diagnostics/batch', params);
    return response.data;
  }

  async getDiagnosticsSummary(): Promise<BatchDiagnostics | null> {
    const response = await this.client.get('/api/diagnostics/summary');
    return response.data;
  }
}

export const apiClient = new ApiClient();
