<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import Button from "@/components/buttons/Button.vue";
import Profile from "@/components/navbar/Profile.vue";
import type { MenuItem } from "@/types/MenuItem.ts";
import { useRoute } from "vue-router";
import { useDiscordUser } from "@/composables/useDiscordUser";

const defaultMenuItems: MenuItem[] = [
  { name: "Dashboard", link: "/dashboard" },
  { name: "Cambios recientes", link: "/changelogs" },
];

const { discordUser, loadDiscordUser } = useDiscordUser();
const menuItems = ref<MenuItem[]>([...defaultMenuItems]);
const route = useRoute();

watch(discordUser, (user) => {
  menuItems.value = [...defaultMenuItems];
  if (!user) return;

  localStorage.setItem(
    "discordUser",
    JSON.stringify({
      id: user.id,
      username: user.username,
      global_name: user.global_name,
      avatar: user.avatar,
    })
  );

  if (user.dev) {
    if (!menuItems.value.some((item) => item.link === "/changelogs?showAdmin=1")) {
      /* menuItems.value.push({ divider: true });
      menuItems.value.push({ name: "Admin Panel", link: "/changelogs?showAdmin=1" }); */
    }
  }
});

onMounted(() => {
  void loadDiscordUser();
});

watch(() => route.fullPath, () => {
  void loadDiscordUser(true);
});
</script>

<template>
  <nav
    class="flex flex-row items-center justify-between w-full h-20 md:h-25 bg-content-contrast"
  >
    <RouterLink to="/">
      <div class="flex flex-row items-center justify-center gap-2 ml-1 md:ml-10">
        <img
          src="@/assets/imgs/nobg_jb_logo.png"
          alt="Jeffrey Bot Logo"
          class="max-h-full w-20 object-contain"
        />
        <p class="text-2xl md:text-4xl">Jeffrey Bot</p>
      </div>
    </RouterLink>
    <div class="flex flex-row items-center justify-end mr-2 md:mr-10 h-[80%]">
      <Button
        v-if="!discordUser"
        routerLink="/login"
        text="Entra con
      Discord"
      />
      <Profile v-else :discordUser="discordUser" :menuItems="menuItems" />
    </div>
  </nav>
</template>
