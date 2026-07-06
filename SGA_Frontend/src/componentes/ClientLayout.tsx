"use client";

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createPageUrl } from "@/utils/createPageUrl";
import Image from 'next/image'
import { FileCheck, FilePlus2, ClipboardList, BookOpen, Leaf, LogOut, Gavel, User2, LucideIcon, Receipt } from "lucide-react";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import Link from "next/link";
import { AuthService } from "@/services/AuthService";
import { previewUrlFromAnexo } from "@/utils/getImageFromS3";


type RoleKey = "1" | "2" | "3";
type RoleName = "user-externo" | "perito" | "prefeitura";

interface NavigationItem {
  title: string;
  url: string;
  icon: LucideIcon;
  roles: RoleName[];
}

interface LayoutContextValue {
  userRole: string;
  filteredItems: NavigationItem[];
  filteredModulosItems: NavigationItem[];
  logout: () => void;
}


const PUBLIC_ROUTES = ["/login", "/cadastro", "/home"];

const ROLE_MAP: Record<RoleKey, RoleName> = {
  "1": "user-externo",
  "2": "perito",
  "3": "prefeitura",
} as const;

const DEFAULT_ROLE: RoleKey = "1";

const navigationItems: NavigationItem[] = [
  { title: "Licenciamento", url: createPageUrl("licenciamento"), icon: ClipboardList, roles: ['user-externo', 'prefeitura', 'perito'] },
  { title: "Solicitação", url: createPageUrl("solicitacao"), icon: FilePlus2, roles: ['user-externo', 'prefeitura', 'perito'] },
  { title: "Fiscalização", url: createPageUrl("fiscalizacao"), icon: Gavel, roles: ['user-externo', 'prefeitura', 'perito'] },
  { title: "Pareceres", url: createPageUrl("pareceres"), icon: BookOpen, roles: ['perito'] },
  { title: "Multas", url: createPageUrl("multas"), icon: Receipt, roles: ['user-externo', 'prefeitura', 'perito'] },
  { title: "Usuário", url: createPageUrl("usuario"), icon: User2, roles: ['user-externo', 'prefeitura', 'perito'] },
];

const navigationItemsModulos: NavigationItem[] = [
  {
    title: "Condicionantes",
    url: createPageUrl("modulos/condicionante"),
    icon: FileCheck,
    roles: ["prefeitura", "perito"],
  },
  {
    title: "Formulário",
    url: createPageUrl("modulos/formulario"),
    icon: ClipboardList,
    roles: ["prefeitura", "perito"],
  }
];


export const LayoutContext = createContext<LayoutContextValue | null>(null);
export const useLayout = () => {
  const context = useContext(LayoutContext);
  if (!context) {
    throw new Error("useLayout deve ser usado dentro de um ClientLayout");
  }
  return context;
};


const getRoleName = (roleId: string): RoleName | null => {
  const roleKey = roleId as RoleKey;
  return ROLE_MAP[roleKey] || null;
};


const filterItemsByRole = (items: NavigationItem[], roleName: RoleName | null): NavigationItem[] => {
  if (!roleName) return [];
  return items.filter(item => item.roles.includes(roleName));
};

const normalizeMediaUrl = (value: unknown): string | null => {
  if (!value) return null;

  if (typeof value === "string") {
    if (value.startsWith("http://") || value.startsWith("https://")) return value;
    const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    if (!baseUrl) return value;
    return `${baseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
  }

  if (typeof value === "object") {
    const media = value as Record<string, unknown>;
    const rawPath = media.arquivo || media.url || media.path || media.href;
    if (typeof rawPath === "string") {
      return normalizeMediaUrl(rawPath);
    }
  }

  return null;
};

const getUserDisplayName = (userData: any): string => {
  const firstName = userData?.usuario?.usuario_sistema?.first_name?.trim?.() || "";
  const lastName = userData?.usuario?.usuario_sistema?.last_name?.trim?.() || "";
  const fullName = `${firstName} ${lastName}`.trim();

  if (fullName) return fullName;
  return userData?.usuario?.usuario_sistema?.username || userData?.usuario?.usuario_sistema?.email || "Usuário logado";
};

const getUserPhotoUrl = async (userData: any): Promise<string | null> => {
  const value =
    userData?.usuario?.imagem ||
    userData?.usuario?.foto ||
    userData?.usuario?.assinatura ||
    userData?.usuario?.usuario_sistema?.avatar ||
    userData?.usuario?.usuario_sistema?.foto ||
    null;

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  const fromAnexo = await previewUrlFromAnexo(value, baseUrl);
  if (fromAnexo) return fromAnexo;
  return normalizeMediaUrl(value);
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const authService = useMemo(() => new AuthService(), []);
  const [userRoleId, setUserRoleId] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>("Usuário logado");
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [isLoadingUserData, setIsLoadingUserData] = useState(true);


  const hasFetchedUserData = useRef(false);
  const isPublicNow = PUBLIC_ROUTES.includes(pathname);


  useEffect(() => {
    const fetchUserData = async () => {

      const token = AuthService.getToken();
      if (!token) {
        setIsLoadingUserData(false);
        setUserRoleId(null);
        return;
      }

      try {
        setIsLoadingUserData(true);
        const userData = await authService.getMe();

        if (userData?.role?.id) {
          const roleId = String(userData.role.id);
          setUserRoleId(roleId);
        } else {

          setUserRoleId(DEFAULT_ROLE);
        }

        setUserDisplayName(getUserDisplayName(userData));
        setUserPhotoUrl(await getUserPhotoUrl(userData));
      } catch (error) {
        console.error("Erro ao buscar dados do usuário:", error);

        setUserRoleId(DEFAULT_ROLE);
      } finally {
        setIsLoadingUserData(false);
      }
    };


    if (isPublicNow) {
      hasFetchedUserData.current = false;
      setIsLoadingUserData(false);
      setUserRoleId(null);
      setUserDisplayName("Usuário logado");
      setUserPhotoUrl(null);
      return;
    }


    if (!hasFetchedUserData.current) {
      hasFetchedUserData.current = true;
      fetchUserData();
    }
  }, [authService, isPublicNow]);


  const roleName = useMemo(() => {
    if (!userRoleId) return null;
    return getRoleName(userRoleId);
  }, [userRoleId]);


  const filteredItems = useMemo(
    () => {
      if (!roleName) return [];
      return filterItemsByRole(navigationItems, roleName);
    },
    [roleName]
  );

  const filteredModulosItems = useMemo(
    () => {
      if (!roleName) return [];
      return filterItemsByRole(navigationItemsModulos, roleName);
    },
    [roleName]
  );

  const isTecnico = userRoleId === "2";


  const handleLogout = useCallback(() => {
    authService.logout();
    router.push("/login");
  }, [authService, router]);


  const contextValue: LayoutContextValue = useMemo(
    () => ({
      userRole: userRoleId || DEFAULT_ROLE,
      filteredItems,
      filteredModulosItems,
      logout: handleLogout,
    }),
    [userRoleId, filteredItems, filteredModulosItems, handleLogout]
  );


  const isPublicRoute = useMemo(
    () => PUBLIC_ROUTES.includes(pathname),
    [pathname]
  );

  if (isPublicRoute) {
    return <>{children}</>;
  }


  if (isLoadingUserData || !userRoleId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-green-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <LayoutContext.Provider value={contextValue}>
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-emerald-50 to-green-50 print:block print:min-h-0 print:bg-white">
          <Sidebar className="border-r border-emerald-200 bg-white/80 backdrop-blur-sm">
            <SidebarHeader className="border-b border-emerald-100 p-6">
              <div className="flex flex-col items-center ">
                <Image
                  src="/images/logo_sem_fundo.png"
                  alt="SGA Logo"
                  width={90}
                  height={90}
                  className="rounded-xl"
                />

                <div>
                  <p className=" text-[#6fa83f] font-bold text-sm mt-2 text-center">
                    Sistema de Gestão Ambiental
                  </p>
                </div>
              </div>
            </SidebarHeader>

            <SidebarContent className="pl-4 pr-4 pb-4">
              <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2">
                  Sistema
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {filteredItems.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={`hover:bg-emerald-100 hover:text-emerald-800 transition-all duration-200 rounded-xl mb-1 h-auto ${pathname === item.url
                            ? "bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 shadow-sm"
                            : "text-gray-700"
                            }`}
                        >
                          <Link
                            href={item.url}
                            className="flex items-center gap-3 px-4 py-2"
                          >
                            <item.icon className="w-5 h-5" />
                            <span className="font-medium break-words whitespace-normal leading-snug">
                              {isTecnico && item.url === createPageUrl("usuario") ? "Usuário/Entidade" : item.title}
                            </span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                    <SidebarGroupLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2">
                      Módulos
                    </SidebarGroupLabel>
                    {filteredModulosItems.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={`hover:bg-emerald-100 hover:text-emerald-800 transition-all duration-200 rounded-xl mb-1 ${pathname === item.url
                            ? "bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 shadow-sm"
                            : "text-gray-700"
                            }`}
                        >
                          <Link
                            href={item.url}
                            className="flex items-center gap-3 px-4 py-2.5"
                          >
                            <item.icon className="w-5 h-5" />
                            <span className="font-medium break-words whitespace-normal leading-snug">
                              {item.title}
                            </span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                    <SidebarMenuItem key="logout">
                      <SidebarMenuButton
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-3 text-red-700 hover:bg-emerald-100 hover:text-emerald-800 transition-all duration-200 rounded-xl mb-1 w-full"
                      >
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium">Sair</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t border-emerald-100 p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden shrink-0">
                  {userPhotoUrl ? (
                    <img
                      src={userPhotoUrl}
                      alt={userDisplayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-700 font-semibold text-sm">
                      {userDisplayName
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2) || "U"}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">
                    {userDisplayName}
                  </p>
                  <p className="text-xs text-gray-500 truncate">Usuário logado</p>
                </div>
              </div>
            </SidebarFooter>
          </Sidebar>

          <main className="flex-1 flex flex-col print:block print:h-auto print:overflow-visible">
            <header className="bg-white/80 backdrop-blur-sm border-b border-emerald-100 px-6 py-4 md:hidden print:hidden">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="hover:bg-emerald-100 p-2 rounded-lg transition-colors duration-200" />
                <div className="flex items-center gap-2">
                  <Leaf className="w-6 h-6 text-emerald-600" />
                  <h1 className="text-xl font-bold text-gray-900">SGA</h1>
                </div>
              </div>
            </header>

            <div className="flex-1 overflow-auto print:overflow-visible print:h-auto print:w-full">{children}</div>
          </main>
        </div>
      </SidebarProvider>
    </LayoutContext.Provider>
  );
}