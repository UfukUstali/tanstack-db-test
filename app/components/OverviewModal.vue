<script setup lang="ts">
const props = defineProps<{
  id: string;
}>();
const emit = defineEmits<{
  close: [];
}>();

const record = records.get(props.id)!;
if (!record) {
  emit("close");
}
</script>

<template>
  <UModal title="Event Overview">
    <template #close>
      <div class="flex w-full justify-end gap-2">
        <UButton
          icon="i-lucide-pencil"
          label="Edit"
          color="neutral"
          variant="outline"
          @click="
            async () => {
              await navigateTo({
                name: 'save-record-id',
                params: { id: props.id },
              });
            }
          "
        />
        <UButton
          icon="i-mdi-close"
          label="Close"
          color="neutral"
          variant="ghost"
          @click="emit('close')"
        />
      </div>
    </template>
    <template #body>
      <div class="flex flex-col gap-6">
        <UFormField label="Name">
          <h1>{{ record.name }}</h1>
        </UFormField>
        <UFormField label="Notes">
          <pre>{{ record.notes }}</pre>
        </UFormField>
        <UFormField label="Start">
          <p>{{ dayjs(record.start).format("DD MMM YYYY HH:mm") }}</p>
        </UFormField>
        <UFormField label="End">
          <p>{{ dayjs(record.end).format("DD MMM YYYY HH:mm") }}</p>
        </UFormField>
        <UFormField label="Rating">
          <p>{{ record.rating }}</p>
        </UFormField>
      </div>
    </template>
  </UModal>
</template>
