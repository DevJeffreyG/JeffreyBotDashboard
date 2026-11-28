<script setup lang="ts">
import SaveButton from "@/components/buttons/SaveButton.vue";
import Card from "@/components/content/Card.vue";
import LoadingCircle from "@/components/content/LoadingCircle.vue";
import {
  useSettingsSchema,
  type ApiError,
  type SettingsSchemaConfig,
} from "@/composables/useSettingsSchema";
import type { DiscordGuild } from "@/types/Guild";
import SettingsSection from "@/components/dashboard/SettingsSection.vue";
import { useToast } from "primevue";
import { watch } from "vue";

const toast = useToast();

const props = withDefaults(
  defineProps<{
    sectionName?: string;
    guild?: DiscordGuild | null;
    config: SettingsSchemaConfig;
    description?: string;
  }>(),
  {
    sectionName: "Sección",
    description: "",
  }
);

const {
  groups,
  values,
  hasChanges,
  isLoading,
  isSaving,
  error,
  setOption,
  save,
} = useSettingsSchema({
  guild: () => props.guild,
  config: () => props.config,
});

async function handleSave() {
  let result = await save();

  if(result) {
    toast.add({
      severity: "success",
      summary: "Configuración guardada",
      detail: "Los cambios se han guardado correctamente.",
      life: 5000,
    });
  }
}

watch(error, (err) => {
  if (!err) return;

  console.log(err);

  const status = (err as ApiError | null)?.response?.status;

  toast.add({
    severity: "error",
    summary: `Error al guardar${status ? ` (${status})` : ""}`,
    detail:
      err instanceof Error
        ? err.message
        : "No se pudo cargar la configuración de esta sección.",
    life: 5000,
  });
});
</script>

<template>
  <section v-if="!props.guild || isLoading">
    <LoadingCircle />
  </section>
  <div v-else class="flex flex-col gap-5">
    <section class="flex flex-col gap-10 w-full items-center">
      <Card
        :title="props.sectionName"
        :description="props.description || props.config.description || undefined"
        :footer="`Estás configurando ${props.guild.name}.`"
      />
    </section>

    <SettingsSection
      v-for="group in groups"
      :key="group.sectionName"
      :section-name="group.sectionName"
      :path-prefix="props.config.pathPrefix"
      :mongo-helpers="group.helpers"
      :values="values"
      @update:value="setOption"
    />

    <SaveButton :show="hasChanges" :loading="isSaving" @click="handleSave" />
  </div>
</template>
