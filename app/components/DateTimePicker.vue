<script setup lang="ts">
import { CalendarDate, getLocalTimeZone } from "@internationalized/date";

const props = defineProps<{
  modelValue: Date;
}>();
const emit = defineEmits<{
  "update:modelValue": [val: Date];
}>();

const datetime = computed(() => dayjs(props.modelValue));
const date = computed(
  () =>
    new CalendarDate(
      datetime.value.year(),
      datetime.value.month() + 1,
      datetime.value.date(),
    ),
);

function setHour(v: number) {
  let _datetime = dayjs(datetime.value);
  _datetime = _datetime.hour(v);
  emit("update:modelValue", _datetime.toDate());
}
function setMinute(v: number) {
  let _datetime = dayjs(datetime.value);
  _datetime = _datetime.minute(v);
  emit("update:modelValue", _datetime.toDate());
}
</script>

<template>
  <UDrawer>
    <UButton color="neutral" variant="subtle" icon="i-lucide-calendar">
      {{ datetime.format("YYYY-MM-DD HH:mm") }}
    </UButton>

    <template #content>
      <div class="flex w-full flex-col gap-2 md:flex-row md:justify-center">
        <UCalendar
          :multiple="false"
          :range="false"
          :model-value="date"
          @update:model-value="
            (v) => {
              let _datetime = dayjs(v?.toDate(getLocalTimeZone()));
              _datetime = _datetime.hour(datetime.hour());
              _datetime = _datetime.minute(datetime.minute());
              emit('update:modelValue', _datetime.toDate());
            }
          "
          class="p-2 pr-0"
        />
        <div class="flex h-48 min-w-80 md:h-auto">
          <TimePickerItem
            :slide-count="24"
            label="Hour"
            perspective="left"
            :default-value="datetime.hour()"
            @value="setHour"
          />
          <TimePickerItem
            :slide-count="60"
            label="Minute"
            perspective="right"
            :default-value="datetime.minute()"
            @value="setMinute"
          />
        </div>
      </div>
    </template>
  </UDrawer>
</template>
