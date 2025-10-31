<script setup lang="ts">
import { useForm } from "@tanstack/vue-form";
import * as z from "zod";

definePageMeta({
  middleware: (to) => {
    if (z.string().length(16).safeParse(to.params.id).success) {
      return;
    }
    return navigateTo({ name: "index" });
  },
});

const toast = useToast();
const route = useRoute();
const clickedDate = useState<Date | undefined>("clickedDate", undefined);

const id = ref(route.params.id as string);
const isNew = ref(!records.has(id.value));
const record = records.get(id.value);

const name = ref(record?.name ?? "What was this all about?");
const notes = ref(record?.notes ?? "");
const start = ref(new Date(record?.start ?? clickedDate.value ?? new Date()));
const end = ref(
  new Date(record?.end ?? dayjs(clickedDate.value).add(1, "hour").toDate()),
);
const rating = ref(record?.rating ?? undefined);

const defaultValues = reactive({
  id,
  name,
  notes,
  start,
  end,
  rating,
});
const fo = useForm({
  defaultValues,
  async onSubmit({ value }) {
    if (isNew.value) {
      const res = records.insert({
        ...value,
        start: start.value.toISOString(),
        end: end.value.toISOString(),
      });
      await res.isPersisted.promise;
      id.value = value.id;
    } else {
      records.update([id.value], ([old]) => {
        if (!old || old.id !== value.id) {
          return;
        }
        if (old.name !== value.name) {
          old.name = value.name;
        }
        if (old.notes !== value.notes) {
          old.notes = value.notes;
        }
        if (old.start !== value.start.toISOString()) {
          old.start = value.start.toISOString();
        }
        if (old.end !== value.end.toISOString()) {
          old.end = value.end.toISOString();
        }
        if (old.rating !== value.rating) {
          old.rating = value.rating;
        }
      });
    }
    name.value = value.name;
    notes.value = value.notes;
    start.value = value.start;
    end.value = value.end;
    rating.value = value.rating;
    isNew.value = false;
    fo.reset();
  },
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between gap-4">
      <fo.Subscribe
        v-slot="{ canSubmit, isDefaultValue, isPristine, isSubmitting }"
      >
        <UButton
          variant="ghost"
          color="neutral"
          icon="i-mdi-keyboard-backspace"
          label="Back to overview"
          @click="
            async () => {
              if (!isDefaultValue) {
                toast.add({
                  id: 'application:edit:not-saved',
                  title: 'Warning',
                  color: 'error',
                  description:
                    'There are unsaved changes. Do you want to ignore them?',
                  actions: [
                    {
                      label: 'Yes, ignore',
                      color: 'error',
                      async onClick() {
                        await navigateTo({ name: 'index' });
                      },
                    },
                    {
                      label: 'No',
                      color: 'neutral',
                      variant: 'outline',
                      onClick() {
                        toast.remove('application:edit:not-saved');
                      },
                    },
                  ],
                });
              } else {
                await navigateTo({ name: 'index' });
              }
            }
          "
        />
        <div class="flex items-center gap-4 overflow-x-auto">
          <UButton
            :disabled="isPristine"
            label="Reset"
            color="neutral"
            variant="outline"
            @click="fo.reset()"
          />
          <UButton
            :disabled="!canSubmit || isDefaultValue"
            :loading="isSubmitting"
            label="Save"
            color="success"
            @click="fo.handleSubmit()"
          />
        </div>
      </fo.Subscribe>
    </div>
    <fo.Field
      name="name"
      :validators="{
        onChange: z
          .string()
          .min(1, { message: 'Name is required' })
          .max(1000, { message: 'Name is too long' }),
      }"
      v-slot="{ field: f }"
    >
      <UFormField label="Name" :error="f.state.meta.errors[0]?.message">
        <UInput
          :model-value="f.state.value"
          @update:model-value="f.handleChange($event)"
        />
      </UFormField>
    </fo.Field>
    <fo.Field name="notes" v-slot="{ field: f }">
      <UFormField label="Notes">
        <UTextarea
          :model-value="f.state.value"
          @update:model-value="f.handleChange($event)"
        />
      </UFormField>
    </fo.Field>
    <fo.Field
      name="start"
      :validators="{
        onChange: z.date(),
      }"
      v-slot="{ field: f }"
    >
      <UFormField label="Start" :error="f.state.meta.errors[0]?.message">
        <DateTimePicker
          :model-value="f.state.value"
          @update:model-value="f.handleChange($event)"
        />
      </UFormField>
    </fo.Field>
    <fo.Field
      name="end"
      :validators="{
        onChange: z.date(),
      }"
      v-slot="{ field: f }"
    >
      <UFormField label="End" :error="f.state.meta.errors[0]?.message">
        <DateTimePicker
          :model-value="f.state.value"
          @update:model-value="f.handleChange($event)"
        />
      </UFormField>
    </fo.Field>
    <fo.Field
      name="rating"
      :validators="{
        onChange: z
          .number()
          .min(1, { message: 'Rating is too low' })
          .max(5, { message: 'Rating is too high' })
          .optional(),
      }"
      v-slot="{ field: f }"
    >
      <UFormField label="Rating" :error="f.state.meta.errors[0]?.message">
        <USlider
          v-if="f.state.value !== undefined"
          :min="0"
          :max="5"
          :step="1"
          :model-value="f.state.value"
          @update:model-value="(v) => f.handleChange(v === 0 ? undefined : v)"
        />
        <UButton
          v-else
          label="Give a rating"
          size="sm"
          @click="f.handleChange(3)"
        />
      </UFormField>
    </fo.Field>
  </div>
</template>
