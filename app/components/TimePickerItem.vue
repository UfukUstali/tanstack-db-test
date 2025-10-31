<script setup lang="ts">
import useEmblaCarousel from "embla-carousel-vue";
import type { EmblaCarouselType } from "embla-carousel";

const CIRCLE_DEGREES = 360;
const WHEEL_ITEM_SIZE = 32;
const WHEEL_ITEM_COUNT = 18;
const WHEEL_ITEMS_IN_VIEW = 4;

const WHEEL_ITEM_RADIUS = CIRCLE_DEGREES / WHEEL_ITEM_COUNT;
const IN_VIEW_DEGREES = WHEEL_ITEM_RADIUS * WHEEL_ITEMS_IN_VIEW;
const WHEEL_RADIUS = Math.round(
  WHEEL_ITEM_SIZE / 2 / Math.tan(Math.PI / WHEEL_ITEM_COUNT),
);

type Props = {
  label: string;
  slideCount: number;
  perspective: "left" | "right";
  defaultValue?: number;
};
const props = defineProps<Props>();
const emit = defineEmits<{
  value: [val: number];
}>();

const [emblaRef, emblaApi] = useEmblaCarousel({
  loop: false,
  axis: "y",
  dragFree: true,
  containScroll: false,
  watchSlides: false,
});

const slides = computed(() => Array.from({ length: props.slideCount }));

const totalRadius = props.slideCount * WHEEL_ITEM_RADIUS;
const rotationOffset = WHEEL_ITEM_RADIUS;

const isInView = (wheelLocation: number, slidePos: number) =>
  Math.abs(wheelLocation - slidePos) < IN_VIEW_DEGREES;

const currentIndex = ref(0);
function setCurrentIndex(emblaApi: EmblaCarouselType) {
  const progress = emblaApi.scrollProgress();
  const index = Math.round(progress * (props.slideCount - 1));
  currentIndex.value = Math.max(0, Math.min(index, props.slideCount - 1));
}
watch(currentIndex, (v) => emit("value", v));

function setContainerStyles(emblaApi: EmblaCarouselType, rot: number) {
  emblaApi
    .containerNode()
    .setAttribute(
      "style",
      `transform: translateZ(${WHEEL_RADIUS}px) rotateX(${rot}deg)`,
    );
}

function setSlideStyles(
  emblaApi: EmblaCarouselType,
  index: number,
  loop: boolean,
  slideCount: number,
  totalRadius: number,
) {
  const node = emblaApi.slideNodes()[index]!;
  const wheelLoc = emblaApi.scrollProgress() * totalRadius;
  const posDefault = emblaApi.scrollSnapList()[index]! * totalRadius;
  const posLoopStart = posDefault + totalRadius;
  const posLoopEnd = posDefault - totalRadius;
  let angle = index * -WHEEL_ITEM_RADIUS;
  let visible = false;

  if (isInView(wheelLoc, posDefault)) visible = true;

  if (loop && isInView(wheelLoc, posLoopEnd)) {
    visible = true;
    angle = -CIRCLE_DEGREES + (slideCount - index) * WHEEL_ITEM_RADIUS;
  }
  if (loop && isInView(wheelLoc, posLoopStart)) {
    visible = true;
    angle = -(totalRadius % CIRCLE_DEGREES) - index * WHEEL_ITEM_RADIUS;
  }

  if (visible) {
    node.style.opacity = "1";
    node.style.transform = `translateY(-${index * 100}%) rotateX(${angle}deg) translateZ(${WHEEL_RADIUS}px)`;
  } else {
    node.style.opacity = "0";
    node.style.transform = "none";
  }
}

function inactivateEmblaTransform(emblaApi: EmblaCarouselType) {
  const { translate, slideLooper } = emblaApi.internalEngine();
  translate.clear();
  translate.toggleActive(false);
  slideLooper.loopPoints.forEach(({ translate }) => {
    translate.clear();
    translate.toggleActive(false);
  });
}

function rotateWheel(emblaApi: EmblaCarouselType) {
  const rotation = props.slideCount * WHEEL_ITEM_RADIUS - rotationOffset;
  const wheelRotation = rotation * emblaApi.scrollProgress();
  setContainerStyles(emblaApi, wheelRotation);
  emblaApi
    .slideNodes()
    .forEach((_, index) =>
      setSlideStyles(emblaApi, index, false, props.slideCount, totalRadius),
    );
  setCurrentIndex(emblaApi);
}

onMounted(() => {
  if (!emblaApi.value) return;
  const api = emblaApi.value;

  api.on("pointerUp", (emblaApi) => {
    const { scrollTo, target, location } = emblaApi.internalEngine();
    const diff = target.get() - location.get();
    const factor = Math.abs(diff) < WHEEL_ITEM_SIZE / 2.5 ? 10 : 0.1;
    scrollTo.distance(diff * factor, true);
  });

  api.on("scroll", rotateWheel);
  api.on("reInit", (e) => {
    inactivateEmblaTransform(e);
    rotateWheel(e);
  });

  inactivateEmblaTransform(api);
  rotateWheel(api);

  if (props.defaultValue) {
    // const progress = props.defaultValue / (props.slideCount - 1);
    api.scrollTo(props.defaultValue);
  }
});
</script>

<template>
  <div
    class="flex h-full min-w-1/2 items-center justify-center text-[1.8rem] leading-none"
  >
    <div class="flex h-full w-full touch-pan-x items-center overflow-hidden">
      <div
        ref="emblaRef"
        :class="[
          'h-[32px] w-full touch-none select-none perspective-[1000px]',
          perspective === 'left' ?
            'origin-[calc(50%+130px)_50%] translate-x-[27px]'
          : 'origin-[calc(50%-130px)_50%] -translate-x-[27px]',
        ]"
      >
        <div
          class="h-full w-full will-change-transform [transform-style:preserve-3d]"
        >
          <div
            v-for="(_, index) in slides"
            :key="index"
            class="flex h-full w-full items-center justify-center text-center text-base opacity-0 backface-hidden"
          >
            {{ index }}
          </div>
        </div>
      </div>
    </div>
    <div
      class="pointer-events-none text-base font-bold"
      :class="perspective === 'left' ? '' : '-translate-x-[48px]'"
    >
      {{ label }}
    </div>
  </div>
</template>

<style scoped>
.backface-hidden {
  backface-visibility: hidden;
}
</style>
