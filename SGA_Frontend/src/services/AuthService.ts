import { api } from "./Api";
import { toast } from "react-toastify";

export interface ILoginResponse {
  access: string;
  refresh: string;
  cep?: string;
  role?: number;
}

export class AuthService {
  private static TOKEN_KEY = "token";

  async login(email: string, password: string): Promise<ILoginResponse | null> {
    document.cookie = `${AuthService.TOKEN_KEY}=; Max-Age=0; path=/;`;

    try {
      const response = await api.post<ILoginResponse>("api/access/usuarios/login/", {
        email,
        password,
      });

      const { access, refresh, role } = response.data;

      document.cookie = `${AuthService.TOKEN_KEY}=${access}; path=/;`;

      toast.success("Login realizado com sucesso!");
      return { access, refresh, role };
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao fazer login ❌");
      return null;
    }
  }

  async externalAcess(formdata: FormData): Promise<any> {
    try {
      const response = await api.post<ILoginResponse>("api/access/usuarios/cadastro_externo/", formdata);

      toast.success("Cadastro realizado com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao realizar cadastro ❌");
      throw error;
    }
  }

  logout() {
    document.cookie = `${AuthService.TOKEN_KEY}=; Max-Age=0; path=/;`;
    toast.info("Você saiu da conta.");
  }

  static getToken(): string | null {
    const match = document.cookie.match(new RegExp("(^| )" + AuthService.TOKEN_KEY + "=([^;]+)"));
    return match ? match[2] : null;
  }

  static isAuthenticated(): boolean {
    return !!this.getToken();
  }

  async getMe(): Promise<any> {
    try {
      const response = await api.get("api/access/usuarios/me/");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao obter dados do usuário ❌");
      return null;
    }
  }
}

