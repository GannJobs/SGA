import { toast } from "react-toastify";
import { api } from "./Api";

export interface IUser {
    id: number;
    name: string;
    email: string;
}

export class UserService {
    async getUsers() {
        try {
            const response = await api.get<IUser[]>("/users");
            return response.data;
        } catch (error: any) {
            toast.error("Erro ao buscar usuários");
            throw error;
        }
    }

    async createUser(user: { name: string; email: string }) {
        try {
            const response = await api.post("/users", user);
            toast.success("Usuário criado com sucesso!");
            return response.data;
        } catch (error: any) {
            toast.error("Erro ao criar usuário");
            throw error;
        }
    }

}

