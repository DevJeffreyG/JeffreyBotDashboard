<script setup lang="ts">
import { useApi } from "@/api/useApi";
import Button from "@/components/buttons/Button.vue";
import { ChangeEnum, translateChangeType, type Change } from "@/types/Changelog";
import { parseMarkdown } from "@/utils/markdown";
import { InputText, Select, Textarea, useToast } from "primevue";
import { ref } from "vue";

const open = ref(false);
const changes = ref<Change[]>([]);

const selectedType = ref<number | null>(null);
const types = ref<{ label: string; value: number }[]>(Object.values(ChangeEnum).map((value) => Number(value)).filter((value) => !isNaN(value)).map((value) => ({ label: translateChangeType({ type: value } as Change), value })));

const titleChange = ref<string>("");
const descriptionChange = ref<string>("");

const version = ref<string>("");
const versionSlogan = ref<string>("");

const toast = useToast();

function toggleAdd() {
  open.value = !open.value;
  console.log("Admin panel toggled");
}

function mdHelp() {
  const help = `**BOLD**; *italic*; ~strikethrough~;
__underline__; _underline_; ## h2 ##; [w]whisper[/w];
\\n br; [text](url); [text](url!) new tab; [text](!url) hide url`;
  toast.add({
    severity: "info",
    summary: "Ayuda de Markdown",
    detail: help,
    life: 20000,
  });
}

function pushChange() {
  if (selectedType.value === null || titleChange.value.trim() === "") {
    toast.add({
      severity: "error",
      summary: "Faltan campos",
      life: 3000,
    });
    return;
  }

  const newChange: Change = {
    type: selectedType.value,
    title: titleChange.value.trim(),
    description: descriptionChange.value.trim() || undefined,
  };

  changes.value.push(newChange);

  // primero agregados, luego actualizados, y finalmente eliminados
  changes.value.sort((a, b) => a.type - b.type);

  // Reset fields
  selectedType.value = null;
  titleChange.value = "";
  descriptionChange.value = "";
}

function loadChange(change: Change) {
  selectedType.value = change.type;
  titleChange.value = change.title;
  descriptionChange.value = change.description || "";
  changes.value = changes.value.filter((c) => c !== change);
}

async function publishChanges(version: string, slogan: string, changes: Change[]) {
  if (version.trim() === "" || slogan.trim() === "" || changes.length === 0) {
    toast.add({
      severity: "error",
      summary: "Faltan campos",
      life: 3000,
    });
    return;
  }

  const payload: { info: { version: string, slogan: string }, changes: Change[] } = {
    info: {
      version: version.trim(),
      slogan: slogan.trim(),
    },
    changes
  };

  const { data, response } = await useApi("/api/db/global/add-changelog")
    .post(payload)
    .json();

  if (response.value?.status === 204) {
    toast.add({
      severity: "success",
      summary: "Cambios publicados",
      life: 3000,
    });
  } else {
    toast.add({
      severity: "error",
      summary: "Error al publicar cambios",
      detail: data.value?.message || "Error desconocido",
      life: 5000,
    });
  }

}
</script>

<template>
  <div class="flex flex-row absolute z-10 h-10! gap-5">
    <Button text="DEV: ADD" @click="toggleAdd" />
    <Button text="MD help" @click="mdHelp" />
  </div>

  <div v-if="open"
    class="absolute flex flex-col items-center justify-center top-30 w-full md:w-[60%] md:top-40 z-100 bg-content p-4 rounded-lg border-primary border-solid border-2">
    <h2 class="text-xl font-bold mb-2">Panel de Dev</h2>

    <div class="flex flex-col gap-5 w-full">
      <Select v-model="selectedType" :options="types" optionLabel="label" optionValue="value"
        placeholder="Selecciona un tipo de cambio" required />
      <InputText v-model="titleChange" placeholder="Título del cambio" required />
      <Textarea v-model="descriptionChange" placeholder="Descripción del cambio" fluid autoResize rows="5" cols="30" />
      <Button text="Agregar cambio" @click="pushChange" />
    </div>
    <div v-if="changes.length > 0" class="flex flex-col gap-5">
      <h3 class="text-lg font-semibold">Cambios en memoria</h3>
      <div v-for="change in changes" :key="change.title" class="border-2 border-secondary rounded p-3">
        <p>TIPO: {{ translateChangeType(change) }}</p>
        <p>TITULO: {{ change.title }}</p>
        <p v-if="change.description">
          DESCRIPCION:
        <p v-html="parseMarkdown(change.description)"></p>
        </p>
        <div class="flex gap-1 h-20 md:h-10 justify-center items-center">
          <Button text="Eliminar" @click="changes = changes.filter((c) => c !== change)" />
          <Button text="Editar" @click="loadChange(change)" />
          <Button text="Mover arriba" @click="changes = [change, ...changes.filter((c) => c !== change)]" />
          <Button text="Mover abajo" @click="changes = [...changes.filter((c) => c !== change), change]" />
        </div>
      </div>

      <div>
        <h3 class="text-lg font-semibold">Publicar cambios</h3>
        <InputText v-model="version" placeholder="Versión" />
        <InputText v-model="versionSlogan" placeholder="Slogan de la versión" />
        <Button text="Publicar cambios" @click="publishChanges(version, versionSlogan, changes)" />
      </div>
    </div>
  </div>
</template>
