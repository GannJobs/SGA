import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import { toast } from "react-toastify";
import Cookies from "js-cookie";

export class Api {
  private axiosInstance: AxiosInstance;

  constructor(baseURL: string) {
    this.axiosInstance = axios.create({
      baseURL,
      headers: {
        "ngrok-skip-browser-warning": "69420",
      },
    });

    this.axiosInstance.interceptors.request.use(
      (config) => {

        const token = Cookies.get("token");
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;

        if (status === 401) {
          toast.error("Não autorizado, redirecionando para login...");
        }

        else if (status === 403) {

        }

        else if (status === 400) {

        }

        else {
          console.error('Erro na API:', error.response?.data || error.message);
        }

        return Promise.reject(error);
      }
    );
  }

  private getTokenFromCookie(): string | null {
    const tokenKey = "token";
    const match = document.cookie.match(new RegExp("(^| )" + tokenKey + "=([^;]+)"));
    return match ? match[2] : null;
  }

  public async get<T>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.axiosInstance.get<T>(url, config);
  }

  public async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.axiosInstance.post<T>(url, data, config);
  }

  public async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.axiosInstance.put<T>(url, data, config);
  }

  public async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.axiosInstance.patch<T>(url, data, config);
  }

  public async delete<T>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.axiosInstance.delete<T>(url, config);
  }
}

export const api = new Api(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000");
