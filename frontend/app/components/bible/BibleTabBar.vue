<template>
  <div class="bible-tab-bar" role="tablist" aria-label="성경 본문 탭">
    <div ref="listEl" class="bible-tab-list" @touchmove="onTouchMove">
      <div
        v-for="tab in orderedTabs"
        :key="tab.id"
        :data-tab-id="tab.id"
        class="bible-tab"
        :class="{ 'is-active': tab.id === activeTabId, 'is-dragging': drag?.tabId === tab.id && drag.active }"
        :style="drag?.tabId === tab.id && drag.active ? { transform: `translateX(${drag.offset}px)` } : undefined"
        role="tab"
        :aria-selected="tab.id === activeTabId"
        :tabindex="tab.id === activeTabId ? 0 : -1"
        title="길게 눌러 끌면 순서를 바꿀 수 있어요"
        @pointerdown="onPointerDown($event, tab.id)"
        @click="onTabClick(tab.id)"
        @keydown.enter="$emit('switch', tab.id)"
        @keydown.space.prevent="$emit('switch', tab.id)"
        @keydown.alt.left.prevent="moveByKey(tab.id, -1)"
        @keydown.alt.right.prevent="moveByKey(tab.id, 1)"
      >
        <span class="bible-tab-label">{{ tab.label }}</span>
        <button
          class="bible-tab-close"
          type="button"
          :aria-label="`${tab.label} 탭 닫기`"
          @pointerdown.stop
          @click.stop="$emit('close', tab.id)"
        >
          <XMarkIcon :size="12" />
        </button>
      </div>
      <button
        class="bible-tab-add"
        type="button"
        aria-label="새 탭 추가"
        title="새 탭 추가"
        @click="$emit('add')"
      >
        <PlusIcon :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { PlusIcon } from '@lucide/vue';
import XMarkIcon from '~/components/icons/XMarkIcon.vue';
import { computed, onBeforeUnmount, ref } from 'vue';
import type { BibleTab } from '~/utils/bibleTabs';

interface Props {
  tabs: BibleTab[];
  activeTabId: string | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  switch: [tabId: string];
  close: [tabId: string];
  add: [];
  reorder: [tabId: string, toIndex: number];
}>();

// 마우스는 조금만 움직여도, 터치는 길게 눌러야 끌기가 시작된다(터치 가로 스크롤과 구분).
const MOUSE_DRAG_THRESHOLD = 5;
const TOUCH_SLOP = 8;
const TOUCH_HOLD_MS = 300;

interface DragState {
  tabId: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  /** 끌기 시작 시점에 탭의 (변환 없는) 왼쪽 좌표 */
  originLeft: number;
  offset: number;
  active: boolean;
  order: string[];
}

const listEl = ref<HTMLElement | null>(null);
const drag = ref<DragState | null>(null);
let holdTimer: ReturnType<typeof setTimeout> | null = null;
let suppressClick = false;

const orderedTabs = computed(() => {
  const order = drag.value?.active ? drag.value.order : null;
  if (!order) return props.tabs;
  const byId = new Map(props.tabs.map((tab) => [tab.id, tab]));
  return order.map((id) => byId.get(id)).filter((tab): tab is BibleTab => !!tab);
});

const tabElement = (tabId: string): HTMLElement | null =>
  listEl.value?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(tabId)}"]`) ?? null;

const clearHold = () => {
  if (holdTimer) clearTimeout(holdTimer);
  holdTimer = null;
};

const removeWindowListeners = () => {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerCancel);
};

const activateDrag = () => {
  const state = drag.value;
  if (!state || state.active) return;
  state.active = true;
  state.order = props.tabs.map((tab) => tab.id);
};

function onPointerDown(event: PointerEvent, tabId: string) {
  if (event.button !== 0 || props.tabs.length < 2) return;
  const el = tabElement(tabId);
  if (!el) return;
  drag.value = {
    tabId,
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    startX: event.clientX,
    startY: event.clientY,
    originLeft: el.getBoundingClientRect().left,
    offset: 0,
    active: false,
    order: [],
  };
  if (event.pointerType === 'touch') {
    holdTimer = setTimeout(activateDrag, TOUCH_HOLD_MS);
  }
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
}

function updateOrder(state: DragState, pointerX: number) {
  // 끌리는 탭을 뺀 나머지 탭들의 중심선과 비교해 들어갈 자리를 정한다
  const others = state.order.filter((id) => id !== state.tabId);
  let insertAt = others.length;
  for (let i = 0; i < others.length; i += 1) {
    const rect = tabElement(others[i]!)?.getBoundingClientRect();
    if (rect && pointerX < rect.left + rect.width / 2) {
      insertAt = i;
      break;
    }
  }
  const next = [...others.slice(0, insertAt), state.tabId, ...others.slice(insertAt)];
  if (next.join() !== state.order.join()) state.order = next;
}

function onPointerMove(event: PointerEvent) {
  const state = drag.value;
  if (!state || event.pointerId !== state.pointerId) return;
  const dx = event.clientX - state.startX;
  const dy = event.clientY - state.startY;
  if (!state.active) {
    if (state.pointerType === 'touch') {
      // 홀드 전에 움직이면 스크롤 의도로 보고 끌기를 포기한다
      if (Math.hypot(dx, dy) > TOUCH_SLOP) cancelDrag();
      return;
    }
    if (Math.abs(dx) < MOUSE_DRAG_THRESHOLD) return;
    activateDrag();
  }
  updateOrder(state, event.clientX);
  // DOM 순서가 바뀌어도 탭이 포인터를 따라가도록, 현재 자연 위치 기준으로 오프셋을 계산한다
  requestAnimationFrame(() => {
    const current = drag.value;
    const el = current?.active ? tabElement(current.tabId) : null;
    if (!current || !el) return;
    const naturalLeft = el.getBoundingClientRect().left - current.offset;
    current.offset = event.clientX - current.startX - (naturalLeft - current.originLeft);
  });
}

function onPointerUp(event: PointerEvent) {
  const state = drag.value;
  if (!state || event.pointerId !== state.pointerId) return;
  if (state.active) {
    suppressClick = true;
    const toIndex = state.order.indexOf(state.tabId);
    const fromIndex = props.tabs.findIndex((tab) => tab.id === state.tabId);
    if (toIndex !== -1 && toIndex !== fromIndex) emit('reorder', state.tabId, toIndex);
  }
  cancelDrag();
}

function onPointerCancel(event: PointerEvent) {
  if (drag.value && event.pointerId === drag.value.pointerId) cancelDrag();
}

function cancelDrag() {
  clearHold();
  removeWindowListeners();
  drag.value = null;
}

// 터치 끌기 중에는 탭 목록이 가로 스크롤되지 않게 막는다
function onTouchMove(event: TouchEvent) {
  if (drag.value?.active && event.cancelable) event.preventDefault();
}

function onTabClick(tabId: string) {
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  emit('switch', tabId);
}

function moveByKey(tabId: string, delta: number) {
  const from = props.tabs.findIndex((tab) => tab.id === tabId);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= props.tabs.length) return;
  emit('reorder', tabId, to);
}

onBeforeUnmount(cancelDrag);
</script>

<style scoped>
.bible-tab-bar {
  background: color-mix(in srgb, var(--color-bg-primary, #f9fafb) 92%, #f3f0ea 8%);
  border-bottom: 1px solid rgba(17, 24, 39, 0.045);
  padding: 0.125rem 0.5rem;
}

.bible-tab-list {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.bible-tab-list::-webkit-scrollbar {
  display: none;
}

.bible-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.125rem;
  max-width: 10rem;
  min-height: 28px;
  padding: 0.125rem 0.25rem 0.125rem 0.5rem;
  border-radius: 8px;
  border: 1px solid transparent;
  color: var(--text-primary, #1f2937);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}

.bible-tab.is-dragging {
  position: relative;
  z-index: 1;
  cursor: grabbing;
  background: var(--color-bg-primary, #fff);
  box-shadow: 0 4px 12px rgba(17, 24, 39, 0.16);
  transition: background 0.15s ease, box-shadow 0.15s ease;
}

.bible-tab:hover {
  background: var(--color-bg-hover, #f3f4f6);
}

.bible-tab.is-active {
  background: var(--primary-light, rgba(42, 17, 17, 0.08));
  border-color: var(--primary-color, #2A1111);
  color: var(--primary-color, #2A1111);
}

.bible-tab-label {
  font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bible-tab.is-active .bible-tab-label {
  color: var(--primary-color, #2A1111);
}

.bible-tab-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--text-secondary, #6b7280);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s ease, color 0.15s ease;
}

.bible-tab-close:hover {
  background: var(--color-bg-active, #e5e7eb);
  color: var(--text-primary, #1f2937);
}

.bible-tab-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 8px;
  border: 1px dashed var(--color-border, #d1d5db);
  background: transparent;
  color: var(--text-secondary, #6b7280);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.bible-tab-add:hover {
  background: var(--color-bg-hover, #f3f4f6);
  border-color: var(--text-secondary, #6b7280);
  color: var(--text-primary, #1f2937);
}

.bible-tab-add:active {
  transform: scale(0.94);
}

[data-theme="dark"] .bible-tab-bar {
  background: var(--color-bg-primary);
  border-bottom-color: rgba(255, 255, 255, 0.06);
}

[data-theme="dark"] .bible-tab {
  color: var(--color-text-secondary);
}

[data-theme="dark"] .bible-tab:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

[data-theme="dark"] .bible-tab.is-active {
  background: rgba(255, 255, 255, 0.12);
  border-color: var(--color-accent-primary);
  color: var(--color-accent-primary);
}

[data-theme="dark"] .bible-tab.is-active .bible-tab-label {
  color: var(--color-accent-primary);
}

[data-theme="dark"] .bible-tab-close {
  color: var(--color-text-tertiary);
}

[data-theme="dark"] .bible-tab-close:hover {
  background: rgba(255, 255, 255, 0.14);
  color: var(--color-text-primary);
}

[data-theme="dark"] .bible-tab-add {
  color: var(--color-text-secondary);
  border-color: rgba(255, 255, 255, 0.2);
}

[data-theme="dark"] .bible-tab-add:hover {
  background: var(--color-bg-hover);
  border-color: var(--color-text-secondary);
  color: var(--color-text-primary);
}

/* 모바일 터치 타깃 확보 */
@media (max-width: 767px) {
  .bible-tab {
    min-height: 36px;
  }

  .bible-tab-close {
    width: 28px;
    height: 28px;
  }

  .bible-tab-add {
    width: 36px;
    height: 36px;
  }
}
</style>
