import { useApi } from "@/api/useApi";
import type { DiscordUser } from "@/types/User";
import { decodeJwt, discordUserFromJwt, isExpired } from "@/utils/jwt";
import { computed, ref } from "vue";

const discordUser = ref<DiscordUser | null>(null);
const isLoading = ref(false);

let initialized = false;
let pendingRequest: Promise<void> | null = null;

async function fetchDiscordUser(): Promise<void> {
  isLoading.value = true;

  try {
    const { data, response } = await useApi("/api/discord/me", {
      credentials: "include",
    }).json();

    const status = response.value?.status;
    if (status === 401 || status === 403 || status === 204) {
      discordUser.value = null;
      return;
    }

    // /api/discord/me devuelve un JWT firmado como string JSON.
    const token = typeof data.value === "string" ? data.value : null;
    if (!token) {
      discordUser.value = null;
      return;
    }

    try {
      const claims = decodeJwt(token);
      discordUser.value = isExpired(claims) ? null : discordUserFromJwt(claims);
    } catch (err) {
      console.error("No se pudo decodificar el JWT de sesión:", err);
      discordUser.value = null;
    }
  } finally {
    isLoading.value = false;
  }
}

export function loadDiscordUser(force = false): Promise<void> {
  if (initialized && !force) return Promise.resolve();
  if (pendingRequest) return pendingRequest;

  initialized = true;
  pendingRequest = fetchDiscordUser().finally(() => {
    pendingRequest = null;
  });

  return pendingRequest;
}

export function resetDiscordUser(): void {
  initialized = false;
  discordUser.value = null;
}

if (typeof window !== "undefined") {
  window.addEventListener("auth-changed", resetDiscordUser);
}

export function useDiscordUser() {
  return {
    discordUser,
    isLoading,
    isDev: computed(() => discordUser.value?.dev === true),
    loadDiscordUser,
    resetDiscordUser,
  };
}
