import * as SecureStore from 'expo-secure-store';
import api from './api';

export interface LoginResponse {
  access: string;
  refresh: string;
  cep?: string;
  role?: number;
}

export const loginService = async (email: string, password: string): Promise<LoginResponse> => {
  try {
    const response = await api.post<LoginResponse>('api/access/usuarios/login/', {
      email,
      password,
    });

    const { access, refresh, cep } = response.data;

    await SecureStore.setItemAsync('userToken', access);
    await SecureStore.setItemAsync('refreshToken', refresh);
    if (cep) await SecureStore.setItemAsync('userCep', cep);

    return response.data;
  } catch (error: any) {
    throw error.response ? error.response.data : new Error('Falha na conexão');
  }
};
