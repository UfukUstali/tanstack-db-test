<script setup lang="ts">
import { useLiveQuery } from "@tanstack/vue-db";

import type { CalendarOptions } from "@fullcalendar/core";
import FullCalendar from "@fullcalendar/vue3";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { OverviewModal } from "#components";

const colorMode = useColorMode();
const overlay = useOverlay();
const overviewModal = overlay.create(OverviewModal);

const isDark = computed({
  get() {
    return colorMode.value === "dark";
  },
  set(_isDark) {
    colorMode.preference = _isDark ? "dark" : "light";
  },
});

const viewDate = ref(dayjs());

const data = useLiveQuery((q) => {
  return q.from({ record: records }).fn.select(({ record }) => {
    return {
      ...record,
      start: new Date(record.start),
      end: new Date(record.end),
    };
  });
});
const ratingColorMap = new Map<undefined | number, string>([
  [undefined, "var(--ui-info)"],
  [1, "var(--ui-error)"],
  [2, "var(--ui-warning)"],
  [3, "var(--ui-warning)"],
  [4, "var(--ui-warning)"],
  [5, "var(--ui-success)"],
]);
const events = computed<CalendarOptions["events"]>(() => {
  return Array.from(data.state.value.entries()).map(([_, v]) => {
    return {
      id: v.id,
      start: v.start,
      end: v.end,
      title: v.name,
      alllDay: false,
      color: ratingColorMap.get(v.rating),
    };
  });
});

const clickedDate = useState<Date | undefined>("clickedDate", undefined);
const cal = useTemplateRef("calendar");
const _api = computed(() => cal.value?.getApi()!);
const calendarOptions = ref<CalendarOptions>({
  plugins: [dayGridPlugin, interactionPlugin],
  initialView: "dayGridMonth",
  initialDate: viewDate.value.toDate(),
  async eventClick(arg) {
    switch (arg.jsEvent.button) {
      case 0: {
        overviewModal.open({
          id: arg.event.id,
        });
        return;
      }
      default: {
      }
    }
  },
  async dateClick(arg) {
    clickedDate.value = arg.date;
    await newRecord();
    clickedDate.value = undefined;
  },
});
watch(
  events,
  () => {
    calendarOptions.value.events = events.value;
  },
  { immediate: true },
);
async function newRecord() {
  await navigateTo({ name: "save-record-id", params: { id: nanoid() } });
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div
      class="flex items-center justify-between gap-2 border-b border-gray-200 py-2"
    >
      <h1 class="text-2xl font-bold">Zeiterfassung</h1>
      <div class="flex items-end gap-2">
        <UButton
          icon="i-lucide-calendar-plus"
          label="Add"
          color="neutral"
          variant="outline"
          @click="newRecord"
        />
        <ClientOnly v-if="!colorMode?.forced">
          <UButton
            :icon="isDark ? 'i-lucide-moon' : 'i-lucide-sun'"
            color="neutral"
            variant="ghost"
            :aria-label="`Switch to ${isDark ? 'light' : 'dark'} mode`"
            @click="isDark = !isDark"
          />

          <template #fallback>
            <div class="size-8" />
          </template>
        </ClientOnly>
      </div>
    </div>
    <FullCalendar ref="calendar" :options="calendarOptions" />
  </div>
</template>
