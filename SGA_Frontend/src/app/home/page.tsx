"use client";

import { Leaf } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-emerald-50 to-green-100 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-emerald-200 rounded-full blur-3xl opacity-40"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-green-300 rounded-full blur-3xl opacity-40"></div>
      </div>

      <main className="relative flex flex-1 items-center justify-center px-6 md:px-20 lg:px-32">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="text-center md:text-left space-y-6">
            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-green-700 rounded-2xl flex items-center justify-center shadow-lg">
                <Leaf className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900">
                SGA
              </h1>
            </div>

            <h2 className="text-4xl md:text-5xl font-bold leading-tight text-gray-900">
              Sistema de Gestão Ambiental
            </h2>

            <p className="text-lg text-gray-600 max-w-lg">
              Uma plataforma inovadora para auxiliar prefeituras e órgãos
              ambientais a gerenciar licenciamento, fiscalização e relatórios de
              forma integrada, simples e eficiente.
            </p>

            <button
              onClick={() => router.push("/login")}
              className="mt-4 px-8 py-4 text-lg font-semibold text-white rounded-xl shadow-md bg-gradient-to-r from-emerald-600 to-green-700 hover:opacity-90 transition-all duration-300 hover:scale-110"
            >
              Acessar Sistema
            </button>
          </div>

          <div className="flex justify-center md:justify-end">
            <Image
              src="/images/sustentabilidade.webp"
              alt="Ilustração ambiental"
              width={500}
              height={500}
              className="drop-shadow-2xl rounded-4xl hover:scale-105 transition-all duration-500"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
