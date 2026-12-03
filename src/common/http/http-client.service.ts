// 外部接口调用
import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios';

@Injectable()
export class HttpClientService {
  private readonly client: AxiosInstance;

  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(HttpClientService.name);

    this.client = axios.create({
      timeout: 10_000,
      headers: { 'Content-Type': 'application/json' },
    });

    // ① 请求前：记录开始时间
    this.client.interceptors.request.use((config) => {
      (config as any).metadata = { start: Date.now() };
      return config;
    });

    // ② 响应成功
    this.client.interceptors.response.use(
      (res: AxiosResponse) => {
        const start = (res.config as any).metadata?.start;
        this.logger.info(
          {
            action: 'http.outbound',
            target: res.config.url,
            method: res.config.method?.toUpperCase(),
            status: res.status,
            duration: start ? Date.now() - start : undefined,
          },
          '外部调用成功',
        );
        return res;
      },
      // ③ 响应失败
      (err) => {
        const start = (err.config as any)?.metadata?.start;
        this.logger.warn(
          {
            action: 'http.outbound',
            target: err.config?.url,
            method: err.config?.method?.toUpperCase(),
            status: err.response?.status,
            code: err.code,             // ECONNABORTED / ETIMEDOUT
            duration: start ? Date.now() - start : undefined,
            err,
          },
          '外部调用失败',
        );
        return Promise.reject(err);
      },
    );
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.get<T>(url, config);
    return res.data;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.post<T>(url, data, config);
    return res.data;
  }

  async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.put<T>(url, data, config);
    return res.data;
  }

  async patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.patch<T>(url, data, config);
    return res.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.delete<T>(url, config);
    return res.data;
  }

  /** 需要拿完整响应（headers、status）时用这个 */
  async request<T>(config: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.client.request<T>(config);
  }
}